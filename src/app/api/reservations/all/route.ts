import { NextRequest, NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";
import { getAuthenticatedUser } from "@/lib/auth";

const prisma = new PrismaClient();

export async function GET(request: NextRequest) {
  try {
    // 1. Authenticate user
    const user = getAuthenticatedUser(request);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // 2. Authorize only ADMIN
    if (user.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Forbidden: Admins only" },
        { status: 403 }
      );
    }

    // 3. Fetch all reservations
    const reservations = await prisma.reservation.findMany({
      select: {
        id: true,
        date: true,
        timeSlot: true,
        status: true,
        seat: {
          select: { seatNumber: true, location: true, status: true },
        },
        internId: true, // include the ID instead of full relation
      },
    });

    return NextResponse.json(reservations);
  } catch (error) {
    console.error("Admin get reservations error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  } finally {
    await prisma.$disconnect();
  }
}
