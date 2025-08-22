import { NextRequest } from "next/server";

// Interface for user information from JWT
export interface AuthenticatedUser {
  userId: string;
  email: string;
  role: "ADMIN" | "INTERN";
}

// Extract user info from request headers (set by middleware)
export function getAuthenticatedUser(
  request: NextRequest
): AuthenticatedUser | null {
  const userId = request.headers.get("x-user-id");
  const email = request.headers.get("x-user-email");
  const role = request.headers.get("x-user-role") as "ADMIN" | "INTERN";

  if (!userId || !email || !role) {
    return null;
  }

  return {
    userId,
    email,
    role,
  };
}

// Check if user has specific role
export function hasRole(
  user: AuthenticatedUser | null,
  requiredRole: "ADMIN" | "INTERN"
): boolean {
  if (!user) return false;

  if (requiredRole === "INTERN") {
    return user.role === "INTERN" || user.role === "ADMIN";
  }

  return user.role === requiredRole;
}

// Check if user is admin
export function isAdmin(user: AuthenticatedUser | null): boolean {
  return hasRole(user, "ADMIN");
}

// Check if user is intern
export function isIntern(user: AuthenticatedUser | null): boolean {
  return hasRole(user, "INTERN");
}
