// app/api/reservations/user/route.ts
import { NextRequest, NextResponse } from "next/server";
import { PrismaClient, Prisma } from "@prisma/client";
import jwt from "jsonwebtoken";

const prisma = new PrismaClient();
const JWT_SECRET =
  process.env.JWT_SECRET || "your-secret-key-change-in-production";

// Helper to get authenticated user from the JWT in cookies
const getAuthenticatedUser = (request: NextRequest) => {
  try {
    const token = request.cookies.get("auth-token")?.value;
    if (!token) return null;
    const decoded = jwt.verify(token, JWT_SECRET) as {
      userId: string;
      email: string;
      role: string;
    };
    return decoded;
  } catch {
    return null;
  }
};

export async function GET(request: NextRequest) {
  try {
    const user = getAuthenticatedUser(request);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Optional: filter by date if query param is provided
    const { searchParams } = new URL(request.url);
    const date = searchParams.get("date"); // YYYY-MM-DD
    const status = searchParams.get("status"); // ACTIVE/CANCELLED

    // Use Prisma's ReservationWhereInput for type safety
    const whereClause: Prisma.ReservationWhereInput = {
      internId: user.userId, // only fetch reservations for logged-in user
    };

    if (date) {
      const start = new Date(date);
      start.setHours(0, 0, 0, 0);
      const end = new Date(date);
      end.setHours(23, 59, 59, 999);
      whereClause.date = { gte: start, lte: end };
    }

    if (status) {
      // Ensure status matches the enum values from your schema
      if (status === "ACTIVE" || status === "CANCELLED") {
        whereClause.status = status;
      }
    }

    const reservations = await prisma.reservation.findMany({
      where: whereClause,
      include: {
        seat: { select: { seatNumber: true, location: true } },
      },
      orderBy: { date: "asc" },
    });

    return NextResponse.json(reservations);
  } catch (error) {
    console.error("Get user reservations error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  } finally {
    await prisma.$disconnect();
  }
}
