# JWT Authentication & Middleware Setup

## 🔐 **Authentication System Overview**

Your seat reservation system now includes:

- **JWT-based authentication** with secure token generation
- **Role-based access control** (ADMIN & INTERN)
- **Middleware protection** for API routes
- **Bcrypt password hashing** for security

## 🚀 **Setup Instructions**

### 1. **Environment Variables**

Create a `.env` file in your project root:

```env
# JWT Configuration
JWT_SECRET=your-super-secure-jwt-secret-key-here

# Database Configuration
DATABASE_URL=mongodb://localhost:27017/seat_reservation_db

# Environment
NODE_ENV=development
```

**⚠️ Important**: Change the JWT_SECRET to a strong, random string in production!

### 2. **API Endpoints Created**

#### **Login API** (`POST /api/auth/login`)

```json
{
  "email": "user@example.com",
  "password": "password123"
}
```

**Response:**

```json
{
  "message": "Login successful",
  "user": {
    "id": "user_id",
    "name": "John Doe",
    "email": "user@example.com",
    "role": "INTERN"
  },
  "token": "jwt_token_here"
}
```

#### **Create User API** (`POST /api/users`)

```json
{
  "name": "New User",
  "email": "newuser@example.com",
  "password": "password123",
  "role": "INTERN"
}
```

## 🛡️ **Route Protection & Middleware**

### **Protected Routes:**

- `/api/admin/*` - **ADMIN only**
- `/api/seats/*` - **ADMIN & INTERN**
- `/api/reservations/*` - **ADMIN & INTERN**
- `/api/users/*` - **ADMIN only**

### **Public Routes:**

- `/api/auth/login` - No authentication required
- `/api/auth/register` - No authentication required

## 🔒 **How Authentication Works**

### **1. Login Flow:**

1. User sends credentials to `/api/auth/login`
2. System validates email/password with bcrypt
3. Generates JWT with user info (id, email, role)
4. Returns JWT in response body AND sets httpOnly cookie
5. Client stores token for future requests

### **2. Protected Route Access:**

1. Client sends JWT in `Authorization: Bearer <token>` header
2. Middleware intercepts request and verifies JWT
3. If valid, adds user info to request headers
4. API route can access user info via `getAuthenticatedUser()`

### **3. Role-Based Access:**

- **ADMIN**: Access to all routes
- **INTERN**: Access to seats and reservations only
- **Unauthenticated**: Access to public routes only

## 📝 **Usage in API Routes**

### **Accessing User Info:**

```typescript
import { getAuthenticatedUser, isAdmin } from "@/lib/auth";

export async function GET(request: NextRequest) {
  const user = getAuthenticatedUser(request);

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Check role
  if (isAdmin(user)) {
    // Admin-only logic
  }

  // Use user info
  console.log(`User ${user.email} (${user.role}) accessed this route`);
}
```

### **Client-Side Usage:**

```typescript
// Login
const response = await fetch("/api/auth/login", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ email, password }),
});

const { token, user } = await response.json();

// Use token in subsequent requests
const protectedResponse = await fetch("/api/seats", {
  headers: {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
  },
});
```

## 🔧 **Middleware Configuration**

The middleware automatically:

- ✅ Verifies JWT tokens
- ✅ Checks user roles
- ✅ Protects specified routes
- ✅ Adds user info to request headers
- ✅ Handles token expiration
- ✅ Supports both header and cookie tokens

## 🚨 **Security Features**

- **httpOnly Cookies**: Prevents XSS attacks
- **Secure Cookies**: HTTPS-only in production
- **SameSite**: Prevents CSRF attacks
- **Token Expiration**: 24-hour token lifetime
- **Role Validation**: Server-side permission checks
- **Password Hashing**: Bcrypt with 12 salt rounds

## 🧪 **Testing Your Setup**

1. **Create a user** via `/api/users`
2. **Login** via `/api/auth/login`
3. **Access protected routes** with the returned token
4. **Test role restrictions** with different user types

Your authentication system is now production-ready! 🎉
