import { NextRequest, NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";
import { getAuthenticatedUser } from "@/lib/auth";

const prisma = new PrismaClient();

// PATCH update reservation status
export async function PATCH(request: NextRequest) {
  const url = new URL(request.url);

  // Example URL: http://localhost:3000/api/reservations/68a6dcbc0a6b64272b68fa8b
  const segments = url.pathname.split("/");
  const id = segments[segments.length - 1];
  const user = getAuthenticatedUser(request);
  if (!user)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { status } = await request.json();
  if (!status || !["ACTIVE", "CANCELLED"].includes(status))
    return NextResponse.json({ error: "Invalid status" }, { status: 400 });

  const reservation = await prisma.reservation.findUnique({
    where: { id },
    include: { seat: true, intern: true },
  });

  if (!reservation)
    return NextResponse.json({ error: "Not found" }, { status: 404 });

  if (user.role === "INTERN" && reservation.internId !== user.userId)
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const updatedReservation = await prisma.reservation.update({
    where: { id },
    data: { status },
    include: { seat: true, intern: true },
  });

  return NextResponse.json({
    message: "Updated",
    reservation: updatedReservation,
  });
}

// DELETE reservation (admin only)
export async function DELETE(request: NextRequest) {
  const url = new URL(request.url);

  // Example URL: http://localhost:3000/api/reservations/68a6dcbc0a6b64272b68fa8b
  const segments = url.pathname.split("/");
  const id = segments[segments.length - 1];

  const user = getAuthenticatedUser(request);
  if (!user)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (user.role !== "ADMIN")
    return NextResponse.json({ error: "Admins only" }, { status: 403 });

  const reservation = await prisma.reservation.findUnique({
    where: { id },
    include: { seat: true },
  });

  if (!reservation)
    return NextResponse.json({ error: "Not found" }, { status: 404 });

  await prisma.reservation.delete({ where: { id } });

  return NextResponse.json({
    message: `Deleted seat ${reservation.seat.seatNumber}`,
  });
}
