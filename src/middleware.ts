import { NextRequest, NextResponse } from "next/server";
import { jwtVerify } from "jose";

// JWT secret key (same as in login API)
const JWT_SECRET = (
  process.env.JWT_SECRET || "your-secret-key-change-in-production"
).trim();
const secretKey = new TextEncoder().encode(JWT_SECRET);

// Define protected routes and their required roles
const protectedRoutes = {
  "/api/admin": ["ADMIN"],
  "/api/seats": ["ADMIN", "INTERN"],
  "/api/reservations": ["ADMIN", "INTERN"],
  "/api/users": ["ADMIN"],
};

// Define public routes that don't need authentication
const publicRoutes = ["/api/auth/login", "/api/auth/register"];

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Allow public routes
  if (publicRoutes.includes(pathname)) {
    return NextResponse.next();
  }

  // Check if route needs protection
  const routeNeedsProtection = Object.keys(protectedRoutes).some((route) =>
    pathname.startsWith(route)
  );
  if (!routeNeedsProtection) {
    return NextResponse.next();
  }

  // Get JWT token from Authorization header or cookie
  let token = request.headers.get("authorization")?.replace("Bearer ", "");
  if (!token) token = request.cookies.get("auth-token")?.value;

  if (!token) {
    return NextResponse.json(
      { error: "Access token required" },
      { status: 401 }
    );
  }

  try {
    // Verify JWT using jose (Edge-safe)
    const { payload } = await jwtVerify(token, secretKey);

    const userId = payload.userId as string | undefined;
    const role = payload.role as string | undefined;
    const email = payload.email as string | undefined;

    if (!userId || !role) {
      return NextResponse.json(
        { error: "Invalid token format" },
        { status: 401 }
      );
    }

    // Find the required role for this route
    const requiredRoles =
      (Object.entries(protectedRoutes).find(([route]) =>
        pathname.startsWith(route)
      )?.[1] as string[]) || [];

    // Check if user has required role
    if (!requiredRoles.includes(role)) {
      return NextResponse.json(
        { error: "Insufficient permissions" },
        { status: 403 }
      );
    }

    // Add user info to request headers for use in API routes
    const requestHeaders = new Headers(request.headers);
    requestHeaders.set("x-user-id", userId);
    requestHeaders.set("x-user-role", role);
    if (email) requestHeaders.set("x-user-email", email);

    return NextResponse.next({ request: { headers: requestHeaders } });
  } catch (err: unknown) {
    let msg = "Token verification failed";

    // Narrow the error type
    if (err instanceof Error && "code" in err) {
      msg =
        err.code === "ERR_JWT_EXPIRED"
          ? "Token expired"
          : "Token verification failed";
    }
    return NextResponse.json({ error: msg }, { status: 401 });
  }
}

export const config = {
  matcher: ["/api/:path*", "/((?!_next/static|_next/image|favicon.ico).*)"],
};
