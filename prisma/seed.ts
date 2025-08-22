import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Starting database seed...");

  // Create admin user
  const admin = await prisma.user.upsert({
    where: { email: "admin@company.com" },
    update: {},
    create: {
      name: "Admin User",
      email: "admin@company.com",
      password: "admin123", // In production, use hashed passwords
      role: "ADMIN",
    },
  });

  // Create some intern users
  const intern1 = await prisma.user.upsert({
    where: { email: "intern1@company.com" },
    update: {},
    create: {
      name: "John Doe",
      email: "intern1@company.com",
      password: "intern123",
      role: "INTERN",
    },
  });

  const intern2 = await prisma.user.upsert({
    where: { email: "intern2@company.com" },
    update: {},
    create: {
      name: "Jane Smith",
      email: "intern2@company.com",
      password: "intern123",
      role: "INTERN",
    },
  });

  // Create 20 seats numbered 1-20
  const seats = [];
  for (let i = 1; i <= 20; i++) {
    const seat = await prisma.seat.create({
      data: {
        seatNumber: i.toString(), // Simple numbers: 1, 2, 3, ..., 20
        location: `Seat ${i}`,
        status: "AVAILABLE",
      },
    });
    seats.push(seat);
  }

  // Create some sample reservations for different dates
  const today = new Date();
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  const timeSlots = [
    "09:00-12:00",
    "12:00-17:00",
    "09:00-17:00",
    "13:00-18:00",
  ];

  // Create sample reservations
  const reservations = [];

  // Intern 1 reserves seat 1 for today
  const reservation1 = await prisma.reservation.create({
    data: {
      internId: intern1.id,
      seatId: seats[0].id, // Seat 1
      date: today,
      timeSlot: timeSlots[0],
      status: "ACTIVE",
    },
  });
  reservations.push(reservation1);

  // Intern 2 reserves seat 5 for tomorrow
  const reservation2 = await prisma.reservation.create({
    data: {
      internId: intern2.id,
      seatId: seats[4].id, // Seat 5
      date: tomorrow,
      timeSlot: timeSlots[1],
      status: "ACTIVE",
    },
  });
  reservations.push(reservation2);

  // Intern 1 reserves seat 10 for today (different time slot)
  const reservation3 = await prisma.reservation.create({
    data: {
      internId: intern1.id,
      seatId: seats[9].id, // Seat 10
      date: today,
      timeSlot: timeSlots[2],
      status: "ACTIVE",
    },
  });
  reservations.push(reservation3);

  console.log("✅ Database seeded successfully!");
  console.log("Created users:", {
    admin: admin.name,
    intern1: intern1.name,
    intern2: intern2.name,
  });
  console.log("Created seats:", seats.length, "seats numbered 1-20");
  console.log(
    "Created reservations:",
    reservations.length,
    "active reservations"
  );
  console.log("\n📊 Seat Layout:");
  console.log("Seats 1-5:   [1] [2] [3] [4] [5]");
  console.log("Seats 6-10:  [6] [7] [8] [9] [10]");
  console.log("Seats 11-15: [11] [12] [13] [14] [15]");
  console.log("Seats 16-20: [16] [17] [18] [19] [20]");
  console.log("\n🔒 Sample Reservations:");
  console.log("- John Doe: Seat 1 (Today, 09:00-12:00)");
  console.log("- Jane Smith: Seat 5 (Tomorrow, 12:00-17:00)");
  console.log("- John Doe: Seat 10 (Today, 09:00-17:00)");
}

main()
  .catch((e) => {
    console.error("❌ Error seeding database:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
