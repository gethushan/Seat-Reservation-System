import { NextRequest, NextResponse } from "next/server";
import { PrismaClient, Prisma } from "@prisma/client";
import { getAuthenticatedUser } from "@/lib/auth";

const prisma = new PrismaClient();

// IST offset in minutes (UTC+05:30)
const IST_OFFSET_MINUTES = 330;
const IST_OFFSET_MS = IST_OFFSET_MINUTES * 60 * 1000;

function getZonedDayRange(dateUtc: Date, offsetMs: number) {
  // Shift into zone
  const shifted = new Date(dateUtc.getTime() + offsetMs);
  const y = shifted.getUTCFullYear();
  const m = shifted.getUTCMonth();
  const d = shifted.getUTCDate();
  // Start/end of local day in shifted space
  const startShifted = new Date(Date.UTC(y, m, d, 0, 0, 0, 0));
  const endShifted = new Date(Date.UTC(y, m, d, 23, 59, 59, 999));
  // Convert back to UTC instants
  const startUtc = new Date(startShifted.getTime() - offsetMs);
  const endUtc = new Date(endShifted.getTime() - offsetMs);
  return { startUtc, endUtc };
}

function isAtLeastOneHourAheadInZone(
  nowUtc: Date,
  targetUtc: Date,
  offsetMs: number
): boolean {
  const nowZ = new Date(nowUtc.getTime() + offsetMs);
  const targetZ = new Date(targetUtc.getTime() + offsetMs);
  return targetZ.getTime() - nowZ.getTime() >= 60 * 60 * 1000;
}

function isInPastInZone(
  nowUtc: Date,
  targetUtc: Date,
  offsetMs: number
): boolean {
  const nowZ = new Date(nowUtc.getTime() + offsetMs);
  const targetZ = new Date(targetUtc.getTime() + offsetMs);
  return targetZ.getTime() < nowZ.getTime();
}

function parseTimeSlotStart(timeSlot: string | undefined) {
  if (!timeSlot) return null;
  const m = timeSlot.match(/^\s*(\d{2}):(\d{2})\s*-\s*(\d{2}):(\d{2})\s*$/);
  if (!m) return null;
  const hh = Number(m[1]);
  const mm = Number(m[2]);
  if (Number.isNaN(hh) || Number.isNaN(mm) || hh > 23 || mm > 59) return null;
  return { hh, mm };
}

// Build a UTC Date from a date string and optional timeSlot start, interpreting local time as IST
function buildReservationStartUtc(
  dateInput: string,
  timeSlot?: string
): Date | null {
  // If date contains a time component, trust it as absolute (UTC/Z or with offset)
  if (dateInput.includes("T")) {
    const d = new Date(dateInput);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  // Date-only (YYYY-MM-DD). Require timeSlot to provide start time
  const ts = parseTimeSlotStart(timeSlot);
  if (!ts) return null;
  // Interpret local IST date/time, then convert to UTC by subtracting IST offset
  const [y, m, d] = dateInput.split("-").map((x) => Number(x));
  if (!y || !m || !d) return null;
  const localAsUtc = new Date(Date.UTC(y, m - 1, d, ts.hh, ts.mm, 0, 0));
  const utcInstant = new Date(localAsUtc.getTime() - IST_OFFSET_MS);
  return utcInstant;
}

// POST create new reservation
export async function POST(request: NextRequest) {
  try {
    const user = getAuthenticatedUser(request);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { seatNumber, date, timeSlot } = await request.json();

    // Validation
    if (!seatNumber || !date || !timeSlot) {
      return NextResponse.json(
        { error: "Seat number, date, and time slot are required" },
        { status: 400 }
      );
    }

    // Compute reservation start instant in UTC
    const reservationStartUtc = buildReservationStartUtc(date, timeSlot);
    if (!reservationStartUtc) {
      return NextResponse.json(
        {
          error:
            "Invalid date or timeSlot format. Use YYYY-MM-DD with HH:mm-HH:mm, or ISO date-time.",
        },
        { status: 400 }
      );
    }

    const now = new Date();

    // Past date check in IST
    if (isInPastInZone(now, reservationStartUtc, IST_OFFSET_MS)) {
      return NextResponse.json(
        { error: "Cannot book seats for past dates" },
        { status: 400 }
      );
    }

    // At least 1 hour in advance in IST
    if (!isAtLeastOneHourAheadInZone(now, reservationStartUtc, IST_OFFSET_MS)) {
      return NextResponse.json(
        { error: "Seats must be reserved at least 1 hour in advance" },
        { status: 400 }
      );
    }

    // Find seat by seat number
    const seat = await prisma.seat.findFirst({
      where: { seatNumber: seatNumber.toString() },
    });

    if (!seat) {
      return NextResponse.json(
        { error: `Seat ${seatNumber} not found` },
        { status: 404 }
      );
    }

    if (seat.status === "UNAVAILABLE") {
      return NextResponse.json(
        { error: `Seat ${seatNumber} is not available for booking` },
        { status: 400 }
      );
    }

    // Same-day window in IST based on reservation start
    const { startUtc, endUtc } = getZonedDayRange(
      reservationStartUtc,
      IST_OFFSET_MS
    );

    // No double booking for the seat on the same IST day
    const existingReservation = await prisma.reservation.findFirst({
      where: {
        seatId: seat.id,
        date: { gte: startUtc, lt: endUtc },
        status: "ACTIVE",
      },
      select: { id: true },
    });
    if (existingReservation) {
      return NextResponse.json(
        {
          error: `Seat ${seatNumber} is already reserved for the selected date`,
        },
        { status: 409 }
      );
    }

    // One reservation per intern per IST day
    const userExistingReservation = await prisma.reservation.findFirst({
      where: {
        internId: user.userId,
        date: { gte: startUtc, lt: endUtc },
        status: "ACTIVE",
      },
      select: { id: true },
    });
    if (userExistingReservation) {
      return NextResponse.json(
        { error: "You can only reserve one seat per day" },
        { status: 409 }
      );
    }

    // Create reservation (store computed UTC instant)
    const reservation = await prisma.reservation.create({
      data: {
        internId: user.userId,
        seatId: seat.id,
        date: reservationStartUtc,
        timeSlot,
        status: "ACTIVE",
      },
      include: {
        seat: { select: { seatNumber: true, location: true } },
        intern: { select: { name: true, email: true } },
      },
    });

    return NextResponse.json(
      {
        message: `Seat ${seatNumber} reserved successfully`,
        reservation,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Create reservation error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  } finally {
    await prisma.$disconnect();
  }
}

// GET all reservations (with filters)
export async function GET(request: NextRequest) {
  try {
    const user = getAuthenticatedUser(request);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const date = searchParams.get("date");
    const status = searchParams.get("status");
    const userId = searchParams.get("userId");

    // Use Prisma's generated types for type safety
    const whereClause: Prisma.ReservationWhereInput = {};

    // Date filter: interpret provided date within IST day
    if (date) {
      const target = new Date(date);
      const { startUtc, endUtc } = getZonedDayRange(target, IST_OFFSET_MS);
      whereClause.date = { gte: startUtc, lt: endUtc };
    }

    if (status) {
      // Validate status against the enum values
      if (status === "ACTIVE" || status === "CANCELLED") {
        whereClause.status = status;
      }
    }

    if (user.role === "INTERN") {
      whereClause.internId = user.userId;
    } else if (userId) {
      whereClause.internId = userId;
    }

    const reservations = await prisma.reservation.findMany({
      where: whereClause,
      include: {
        seat: { select: { seatNumber: true, location: true } },
        intern: { select: { name: true, email: true, role: true } },
      },
      orderBy: { date: "asc" },
    });

    return NextResponse.json(reservations);
  } catch (error) {
    console.error("Get reservations error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  } finally {
    await prisma.$disconnect();
  }
}
