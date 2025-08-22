# Prisma MongoDB Setup Guide

## 🚀 Quick Start

### 1. Environment Setup

Create a `.env` file in your project root with your MongoDB connection string:

```env
DATABASE_URL="mongodb://localhost:27017/seat_reservation_db"
```

**For MongoDB Atlas (Cloud):**

```env
DATABASE_URL="mongodb+srv://username:password@cluster.mongodb.net/seat_reservation_db?retryWrites=true&w=majority"
```

### 2. Generate Prisma Client

```bash
npm run db:generate
```

### 3. Push Schema to Database

```bash
npm run db:push
```

### 4. Seed Database (Optional)

```bash
npm run db:seed
```

### 5. Open Prisma Studio (Optional)

```bash
npm run db:studio
```

## 📁 Project Structure

```
prisma/
├── schema.prisma    # Database schema
└── seed.ts         # Database seeding script

src/
└── generated/      # Generated Prisma client (auto-created)
```

## 🗄️ Database Models

### User

- **Interns & Admins** with roles
- Fields: ID, Name, Email, Password, Role

### Seat

- **Seats** with location and availability
- Fields: ID, Seat Number, Location, Status

### Reservation

- **Reservations** linking interns to seats
- Fields: ID, Intern ID, Seat ID, Date, Time Slot, Status

## 🔧 Available Scripts

- `npm run db:generate` - Generate Prisma client
- `npm run db:push` - Push schema changes to database
- `npm run db:studio` - Open Prisma Studio (database GUI)
- `npm run db:seed` - Seed database with sample data

## 📝 Usage in Your Code

```typescript
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

// Example: Get all available seats
const availableSeats = await prisma.seat.findMany({
  where: { status: "AVAILABLE" },
});

// Example: Create a reservation
const reservation = await prisma.reservation.create({
  data: {
    internId: "user_id_here",
    seatId: "seat_id_here",
    date: new Date(),
    timeSlot: "09:00-17:00",
    status: "ACTIVE",
  },
});
```

## 🚨 Important Notes

1. **MongoDB Required**: Make sure MongoDB is running locally or you have access to MongoDB Atlas
2. **Environment Variables**: Never commit your `.env` file (already in `.gitignore`)
3. **Password Hashing**: In production, hash passwords before storing them
4. **Object IDs**: MongoDB uses ObjectId format for IDs

## 🔍 Troubleshooting

- **Connection Issues**: Check your MongoDB connection string and network access
- **Schema Errors**: Run `npm run db:generate` after schema changes
- **Database Issues**: Use `npm run db:studio` to inspect your database visually

## 📚 Next Steps

1. Set up your MongoDB database
2. Configure your connection string in `.env`
3. Run the setup commands above
4. Start building your seat reservation system!
