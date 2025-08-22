# Seat Reservation API Documentation

## 🎯 **API Overview**

The Seat Reservation API allows interns and admins to manage seat reservations with strict business rules and validation. **Users select seats by seat number (1-20) instead of internal IDs.**

## 🔒 **Business Rules Enforced**

1. **One Seat Per Day**: An intern can only reserve one seat per day
2. **No Double Booking**: Seats cannot be reserved if already booked
3. **Advance Booking**: Seats must be reserved at least 1 hour in advance
4. **No Past Dates**: Past dates cannot be booked

## 📡 **API Endpoints**

### **1. Create Reservation** (`POST /api/reservations`)

**Description**: Create a new seat reservation using seat number

**Authentication**: Required (INTERN or ADMIN)

**Request Body**:

```json
{
  "seatNumber": 5,
  "date": "2024-01-20T10:00:00.000Z",
  "timeSlot": "09:00-17:00"
}
```

**Response** (Success - 201):

```json
{
  "message": "Seat 5 reserved successfully",
  "reservation": {
    "id": "reservation_id",
    "internId": "user_id",
    "seatId": "seat_id",
    "date": "2024-01-20T10:00:00.000Z",
    "timeSlot": "09:00-17:00",
    "status": "ACTIVE",
    "createdAt": "2024-01-15T...",
    "updatedAt": "2024-01-15T...",
    "seat": {
      "seatNumber": "5",
      "location": "Seat 5"
    },
    "intern": {
      "name": "John Doe",
      "email": "john@example.com"
    }
  }
}
```

**Error Responses**:

- **400**: Missing fields, past date, less than 1 hour advance
- **401**: Unauthorized
- **404**: Seat number not found
- **409**: Seat already reserved or user already has daily reservation

### **2. Get Available Seats** (`GET /api/seats/available`)

**Description**: Get seat availability for a specific date

**Authentication**: Required (INTERN or ADMIN)

**Query Parameters**:

- `date` (required): Date to check availability (YYYY-MM-DD)
- `available` (optional): Set to "true" to show only available seats

**Examples**:

```
GET /api/seats/available?date=2024-01-20
GET /api/seats/available?date=2024-01-20&available=true
```

**Response**:

```json
{
  "date": "2024-01-20",
  "totalSeats": 20,
  "availableSeats": 15,
  "reservedSeats": 5,
  "seats": [
    {
      "seatNumber": "1",
      "location": "Seat 1",
      "status": "AVAILABLE",
      "isAvailable": true,
      "isReserved": false,
      "reservation": null
    },
    {
      "seatNumber": "2",
      "location": "Seat 2",
      "status": "AVAILABLE",
      "isAvailable": false,
      "isReserved": true,
      "reservation": {
        "intern": {
          "name": "John Doe",
          "email": "john@example.com"
        }
      }
    }
  ]
}
```

### **3. Get Reservations** (`GET /api/reservations`)

**Description**: Retrieve reservations with optional filters

**Authentication**: Required (INTERN or ADMIN)

**Query Parameters**:

- `date` (optional): Filter by specific date (YYYY-MM-DD)
- `status` (optional): Filter by status (ACTIVE, CANCELLED)
- `userId` (optional): Filter by user ID (ADMIN only)

**Examples**:

```
GET /api/reservations
GET /api/reservations?date=2024-01-20
GET /api/reservations?status=ACTIVE
GET /api/reservations?userId=user_id_here
```

**Response**:

```json
[
  {
    "id": "reservation_id",
    "internId": "user_id",
    "seatId": "seat_id",
    "date": "2024-01-20T10:00:00.000Z",
    "timeSlot": "09:00-17:00",
    "status": "ACTIVE",
    "createdAt": "2024-01-15T...",
    "updatedAt": "2024-01-15T...",
    "seat": {
      "seatNumber": "5",
      "location": "Seat 5"
    },
    "intern": {
      "name": "John Doe",
      "email": "john@example.com",
      "role": "INTERN"
    }
  }
]
```

**Access Control**:

- **INTERN**: Can only see their own reservations
- **ADMIN**: Can see all reservations and filter by user

### **4. Update Reservation** (`PATCH /api/reservations/[id]`)

**Description**: Update reservation status (cancel/activate)

**Authentication**: Required (INTERN or ADMIN)

**Request Body**:

```json
{
  "status": "CANCELLED"
}
```

**Response**:

```json
{
  "message": "Reservation for Seat 5 cancelled successfully",
  "reservation": {
    // Updated reservation object
  }
}
```

**Access Control**:

- **INTERN**: Can only cancel their own reservations
- **ADMIN**: Can cancel any reservation

### **5. Delete Reservation** (`DELETE /api/reservations/[id]`)

**Description**: Permanently delete a reservation

**Authentication**: Required (ADMIN only)

**Response**:

```json
{
  "message": "Reservation for Seat 5 deleted successfully"
}
```

## 🚨 **Validation Rules**

### **Date Validation**:

- ❌ Past dates are rejected
- ❌ Less than 1 hour in advance is rejected
- ✅ Future dates with 1+ hour advance are accepted

### **Seat Validation**:

- ❌ Non-existent seat numbers are rejected
- ❌ Already reserved seats are rejected
- ❌ Unavailable seats are rejected

### **User Validation**:

- ❌ Multiple reservations per day per user are rejected
- ❌ Users can only modify their own reservations (INTERN)
- ✅ Admins can modify any reservation

## 📝 **Usage Examples**

### **Frontend Integration**:

```typescript
// Get available seats for a date
const getAvailableSeats = async (date: string) => {
  const response = await fetch(`/api/seats/available?date=${date}`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (response.ok) {
    const data = await response.json();
    console.log(
      "Available seats:",
      data.seats.filter((s) => s.isAvailable)
    );
  }
};

// Create a reservation using seat number
const createReservation = async (
  seatNumber: number,
  date: string,
  timeSlot: string
) => {
  const response = await fetch("/api/reservations", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ seatNumber, date, timeSlot }),
  });

  if (response.ok) {
    const data = await response.json();
    console.log("Reservation created:", data.reservation);
  } else {
    const error = await response.json();
    console.error("Error:", error.error);
  }
};

// Get user's reservations
const getMyReservations = async () => {
  const response = await fetch("/api/reservations", {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (response.ok) {
    const reservations = await response.json();
    console.log("My reservations:", reservations);
  }
};

// Cancel a reservation
const cancelReservation = async (reservationId: string) => {
  const response = await fetch(`/api/reservations/${reservationId}`, {
    method: "PATCH",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ status: "CANCELLED" }),
  });

  if (response.ok) {
    console.log("Reservation cancelled successfully");
  }
};
```

### **Time Slot Examples**:

```typescript
const timeSlots = [
  "09:00-12:00",
  "12:00-17:00",
  "09:00-17:00",
  "13:00-18:00",
  "10:00-16:00",
];
```

## 🔍 **Error Handling**

### **Common Error Scenarios**:

1. **Past Date Booking**:

   ```json
   { "error": "Cannot book seats for past dates" }
   ```

2. **Insufficient Advance Notice**:

   ```json
   { "error": "Seats must be reserved at least 1 hour in advance" }
   ```

3. **Seat Already Reserved**:

   ```json
   { "error": "Seat 5 is already reserved for the selected date" }
   ```

4. **Daily Limit Exceeded**:

   ```json
   { "error": "You can only reserve one seat per day" }
   ```

5. **Seat Not Found**:

   ```json
   { "error": "Seat 25 not found" }
   ```

6. **Unauthorized Access**:
   ```json
   { "error": "You can only cancel your own reservations" }
   ```

## 🧪 **Testing the API**

### **Test Flow**:

1. **Create a user** via `/api/users`
2. **Login** via `/api/auth/login` to get JWT token
3. **Check seat availability** via `GET /api/seats/available?date=2024-01-20`
4. **Create a reservation** via `POST /api/reservations` with seat number
5. **View reservations** via `GET /api/reservations`
6. **Cancel reservation** via `PATCH /api/reservations/[id]`

### **Test Cases**:

- ✅ Valid future date with 1+ hour advance
- ❌ Past date
- ❌ Less than 1 hour advance
- ❌ Double booking same seat
- ❌ Multiple reservations per day
- ❌ Invalid seat number
- ❌ Unauthorized access

## 🎯 **Key Benefits of Seat Number Approach**

1. **User-Friendly**: Users see familiar seat numbers (1-20) instead of cryptic IDs
2. **Frontend Simplicity**: Easy to create seat selection UI with numbered buttons
3. **Clear Error Messages**: Errors reference actual seat numbers users understand
4. **Intuitive**: Matches real-world seat numbering systems

Your seat reservation API is now optimized for frontend use with seat numbers! 🎉
