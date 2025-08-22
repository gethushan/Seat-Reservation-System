import { NextRequest, NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const date = searchParams.get("date");

    if (!date) {
      return NextResponse.json({ error: "Date is required" }, { status: 400 });
    }

    const targetDate = new Date(date);

    // Get reservations for that date
    const reservations = await prisma.reservation.findMany({
      where: {
        date: {
          gte: new Date(targetDate.setHours(0, 0, 0, 0)),
          lt: new Date(targetDate.setHours(23, 59, 59, 999)),
        },
        status: "ACTIVE",
      },
      select: { seatId: true },
    });

    const reservedSeatIds = reservations.map((r) => r.seatId);

    // Get all seats
    const seats = await prisma.seat.findMany({
      select: { id: true, seatNumber: true },
    });

    // Mark availability
    const seatsWithAvailability = seats.map((seat) => ({
      ...seat,
      available: !reservedSeatIds.includes(seat.id),
    }));

    return NextResponse.json(seatsWithAvailability);
  } catch (error) {
    console.error("Error fetching seats:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  } finally {
    await prisma.$disconnect();
  }
}
