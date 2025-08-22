"use client";

import { useState, useEffect } from "react";
import { z } from "zod";
import { useRouter } from "next/navigation";
import Link from "next/link";

const registerSchema = z
  .object({
    name: z.string().min(2, "Name is too short"),
    email: z.string().email("Invalid email address"),
    password: z.string().min(6, "Min 6 characters"),
    confirmPassword: z.string().min(6, "Min 6 characters"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export default function RegisterPage() {
  const router = useRouter();

  // Redirect logged-in users
  useEffect(() => {
    const token = localStorage.getItem("token");
    if (token) {
      router.replace("/dashboard"); // Redirect to dashboard
    }
  }, [router]);

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string>("");
  const [serverSuccess, setServerSuccess] = useState<string>("");

  const onChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: "" }));
    setServerError("");
    setServerSuccess("");
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError("");
    setServerSuccess("");

    const parse = registerSchema.safeParse(form);
    if (!parse.success) {
      const fieldErrors: Record<string, string> = {};
      for (const issue of parse.error.issues) {
        const path = issue.path[0] as string;
        fieldErrors[path] = issue.message;
      }
      setErrors(fieldErrors);
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name.trim(),
          email: form.email.trim(),
          password: form.password,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setServerError(data?.error || "Registration failed");
        return;
      }
      setServerSuccess("Registration successful. Redirecting to login...");
      setTimeout(() => router.push("/"), 800);
    } catch (err: unknown) {
      console.error("Registration error:", err);
      setServerError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-blue-50 flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-md bg-white shadow-lg rounded-xl border border-blue-100">
        <div className="px-6 py-5 border-b border-blue-100 bg-white rounded-t-xl">
          <h1 className="text-2xl font-semibold text-blue-700">
            Create an account
          </h1>
          <p className="text-sm text-blue-600 mt-1">
            Blue and white theme • Seat Reservation System
          </p>
        </div>

        <form onSubmit={onSubmit} className="px-6 py-6 space-y-4">
          {serverError && (
            <div className="text-red-600 bg-red-50 border border-red-200 rounded-md px-3 py-2 text-sm">
              {serverError}
            </div>
          )}
          {serverSuccess && (
            <div className="text-green-700 bg-green-50 border border-green-200 rounded-md px-3 py-2 text-sm">
              {serverSuccess}
            </div>
          )}

          {/* Form fields */}
          <div>
            <label className="block text-sm font-medium text-blue-800 mb-1">
              Name
            </label>
            <input
              name="name"
              type="text"
              value={form.name}
              onChange={onChange}
              className="w-full rounded-md border border-blue-300 bg-white px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-300 text-blue-900 placeholder:text-blue-400"
              placeholder="John Doe"
            />
            {errors.name && (
              <p className="text-sm text-red-600 mt-1">{errors.name}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-blue-800 mb-1">
              Email
            </label>
            <input
              name="email"
              type="email"
              value={form.email}
              onChange={onChange}
              className="w-full rounded-md border border-blue-300 bg-white px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-300 text-blue-900 placeholder:text-blue-400"
              placeholder="john@example.com"
            />
            {errors.email && (
              <p className="text-sm text-red-600 mt-1">{errors.email}</p>
            )}
          </div>
          <div>
            <label className="block text-sm font-medium text-blue-800 mb-1">
              Password
            </label>
            <input
              name="password"
              type="password"
              value={form.password}
              onChange={onChange}
              className="w-full rounded-md border border-blue-300 bg-white px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-300 text-blue-900 placeholder:text-blue-400"
              placeholder="••••••••"
            />
            {errors.password && (
              <p className="text-sm text-red-600 mt-1">{errors.password}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-blue-800 mb-1">
              Confirm password
            </label>
            <input
              name="confirmPassword"
              type="password"
              value={form.confirmPassword}
              onChange={onChange}
              className="w-full rounded-md border border-blue-300 bg-white px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-300 text-blue-900 placeholder:text-blue-400"
              placeholder="••••••••"
            />
            {errors.confirmPassword && (
              <p className="text-sm text-red-600 mt-1">
                {errors.confirmPassword}
              </p>
            )}
          </div>

          {/* ... your existing input fields for name, email, password, confirmPassword ... */}

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-md bg-blue-500 hover:bg-blue-600 disabled:opacity-60 text-white font-medium py-2.5 transition-colors"
          >
            {submitting ? "Creating account..." : "Sign up"}
          </button>

          <p className="text-center text-sm text-blue-700">
            Already have an account?{" "}
            <Link href="/" className="underline">
              Sign in
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}
