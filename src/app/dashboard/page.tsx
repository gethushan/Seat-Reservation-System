"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

type Seat = {
  id: string;
  seatNumber: string;
  available: boolean;
};

type Reservation = {
  id: string;
  seat: { seatNumber: string };
  date: string;
  timeSlot: string;
  status: "ACTIVE" | "CANCELLED";
  user?: { name: string; email: string }; // Added user info for admin view
};

const TIME_SLOTS = [
  "09:00 - 11:00",
  "11:00 - 13:00",
  "13:00 - 15:00",
  "15:00 - 17:00",
];

export default function SeatReservationPage() {
  const router = useRouter();

  const [authorized, setAuthorized] = useState(false);
  const [userRole, setUserRole] = useState("");
  const [date, setDate] = useState("");
  const [seats, setSeats] = useState<Seat[]>([]);
  const [selectedSeatId, setSelectedSeatId] = useState<string | null>(null);
  const [timeSlot, setTimeSlot] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [userReservations, setUserReservations] = useState<Reservation[]>([]);
  const [allReservations, setAllReservations] = useState<Reservation[]>([]);
  const [showAdminPanel, setShowAdminPanel] = useState(false);

  // Check auth
  useEffect(() => {
    const token = localStorage.getItem("token");
    const role = localStorage.getItem("role");

    if (!token) {
      toast.error("Unauthorized! Please login.");
      setTimeout(() => router.push("/"), 1500);
      return;
    }

    setAuthorized(true);
    setUserRole(role || "");
    console.log(role);
    fetchUserReservations();
  }, [router]);

  // Fetch seats for selected date
  const fetchSeats = async (d: string) => {
    if (!d) return;
    try {
      setLoading(true);
      setError("");
      const res = await fetch(`/api/seats/available?date=${d}`);
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to fetch seats");
      }
      const data = await res.json();
      setSeats(data || []);
      setSelectedSeatId(null);
      setTimeSlot("");
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("An unknown error occurred");
      }
      setSeats([]);
    } finally {
      setLoading(false);
    }
  };

  // Fetch user reservations
  const fetchUserReservations = async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await fetch("/api/reservations/my", {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok)
        throw new Error(data.error || "Failed to fetch reservations");
      setUserReservations(data);
    } catch (err: unknown) {
      console.error(err);
      if (err instanceof Error) {
        toast.error(err.message);
      } else {
        toast.error("An unknown error occurred");
      }
    }
  };
  const fetchAllReservations = async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await fetch("/api/reservations/all", {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      console.log(data);
      if (!res.ok)
        throw new Error(data.error || "Failed to fetch all reservations");
      setAllReservations(data);
    } catch (err: unknown) {
      console.error(err);
      if (err instanceof Error) {
        toast.error(err.message);
      } else {
        toast.error("An unknown error occurred");
      }
    }
  };

  const handleDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const d = e.target.value;
    setDate(d);
    setSeats([]);
    setSelectedSeatId(null);
    setTimeSlot("");
    if (d) fetchSeats(d);
  };

  const selectSeat = (seat: Seat) => {
    if (!seat.available) return;
    setSelectedSeatId(seat.id);
    setTimeSlot("");
  };

  const getSeatColor = (seat: Seat) => {
    if (!seat.available) return "red";
    if (selectedSeatId === seat.id) return "blue";
    return "gray";
  };

  const reserveSeat = async () => {
    if (!selectedSeatId || !timeSlot) return;

    const seatNumber = seats.find((s) => s.id === selectedSeatId)?.seatNumber;
    if (!seatNumber) return;

    try {
      const token = localStorage.getItem("token");
      const res = await fetch("/api/reservations", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ seatNumber, date, timeSlot }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Failed to reserve seat");
        return;
      }
      toast.success(`Seat ${seatNumber} reserved successfully!`);
      fetchSeats(date);
      fetchUserReservations();
      setSelectedSeatId(null);
      setTimeSlot("");
    } catch (err: unknown) {
      console.error(err);
      toast.error("Network error. Please try again.");
    }
  };

  const cancelReservation = async (reservationId: string) => {
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`/api/reservations/${reservationId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status: "CANCELLED" }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Failed to cancel reservation");
        return;
      }
      toast.success(data.message);
      fetchUserReservations();
      if (showAdminPanel) fetchAllReservations();
      if (selectedSeatId) fetchSeats(date);
    } catch (err: unknown) {
      console.error(err);
      toast.error("Network error. Please try again.");
    }
  };

  // Delete reservation (admin only)
  const deleteReservation = async (reservationId: string) => {
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`/api/reservations/${reservationId}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Failed to delete reservation");
        return;
      }
      toast.success(data.message);
      fetchAllReservations();
    } catch (err: unknown) {
      console.error(err);
      toast.error("Network error. Please try again.");
    }
  };

  const toggleAdminPanel = () => {
    if (showAdminPanel) {
      setShowAdminPanel(false);
    } else {
      setShowAdminPanel(true);
      fetchAllReservations();
    }
  };

  if (!authorized) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-blue-600 text-lg">Checking authorization...</p>
        <ToastContainer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-blue-50 flex flex-col items-center px-4 py-10 space-y-6">
      <div className="w-full max-w-3xl bg-white shadow-lg rounded-xl border border-blue-100 p-6">
        {/* Header */}
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-2xl font-semibold text-blue-700">
              Reserve Your Seat
            </h1>
            <p className="text-sm text-blue-600 mt-1">
              Blue and white theme • Seat Reservation System
            </p>
          </div>
          <div className="flex items-center gap-2">
            {userRole === "ADMIN" && (
              <button
                onClick={toggleAdminPanel}
                className="rounded-md bg-purple-500 hover:bg-purple-600 text-white font-medium px-4 py-2 transition-colors"
              >
                {showAdminPanel ? "User View" : "Admin Panel"}
              </button>
            )}
            <button
              onClick={() => {
                localStorage.removeItem("token");
                localStorage.removeItem("role");
                toast.success("Logged out successfully");
                setTimeout(() => router.push("/"), 500);
              }}
              className="rounded-md bg-red-500 hover:bg-red-600 text-white font-medium px-4 py-2 transition-colors"
            >
              Logout
            </button>
          </div>
        </div>

        {/* Admin Panel */}
        {showAdminPanel && userRole === "ADMIN" && (
          <div className="mb-6">
            <h2 className="text-xl font-semibold text-purple-700 mb-4">
              Admin Panel - All Reservations
            </h2>

            <button
              onClick={fetchAllReservations}
              className="mb-4 rounded-md bg-blue-500 hover:bg-blue-600 text-white font-medium px-4 py-2 transition-colors"
            >
              Refresh Reservations
            </button>

            {allReservations.length === 0 ? (
              <p className="text-blue-600 text-sm">No reservations found.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full bg-white border border-blue-200">
                  <thead>
                    <tr className="bg-blue-100">
                      <th className="py-2 px-3 border-b text-left text-xs font-medium text-blue-700 uppercase tracking-wider">
                        User
                      </th>
                      <th className="py-2 px-3 border-b text-left text-xs font-medium text-blue-700 uppercase tracking-wider">
                        Seat
                      </th>
                      <th className="py-2 px-3 border-b text-left text-xs font-medium text-blue-700 uppercase tracking-wider">
                        Date
                      </th>
                      <th className="py-2 px-3 border-b text-left text-xs font-medium text-blue-700 uppercase tracking-wider">
                        Time Slot
                      </th>
                      <th className="py-2 px-3 border-b text-left text-xs font-medium text-blue-700 uppercase tracking-wider">
                        Status
                      </th>
                      <th className="py-2 px-3 border-b text-left text-xs font-medium text-blue-700 uppercase tracking-wider">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {allReservations.map((resv) => (
                      <tr key={resv.id} className="hover:bg-blue-50">
                        <td className="py-2 px-3 border-b text-sm text-blue-900">
                          {resv.user
                            ? `${resv.user.name} (${resv.user.email})`
                            : "N/A"}
                        </td>
                        <td className="py-2 px-3 border-b text-sm text-blue-900">
                          {resv.seat.seatNumber}
                        </td>
                        <td className="py-2 px-3 border-b text-sm text-blue-900">
                          {new Date(resv.date).toLocaleDateString()}
                        </td>
                        <td className="py-2 px-3 border-b text-sm text-blue-900">
                          {resv.timeSlot}
                        </td>
                        <td className="py-2 px-3 border-b text-sm">
                          <span
                            className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                              resv.status === "ACTIVE"
                                ? "bg-green-100 text-green-800"
                                : "bg-red-100 text-red-800"
                            }`}
                          >
                            {resv.status}
                          </span>
                        </td>
                        <td className="py-2 px-3 border-b text-sm">
                          <div className="flex space-x-2">
                            <button
                              onClick={() => cancelReservation(resv.id)}
                              disabled={resv.status === "CANCELLED"}
                              className={`px-3 py-1 text-white rounded text-xs ${
                                resv.status === "CANCELLED"
                                  ? "bg-gray-400 cursor-not-allowed"
                                  : "bg-red-500 hover:bg-red-600"
                              }`}
                            >
                              Cancel
                            </button>
                            <button
                              onClick={() => deleteReservation(resv.id)}
                              className="px-3 py-1 bg-red-700 text-white rounded hover:bg-red-800 text-xs"
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* Regular User Content (hidden when admin panel is shown) */}
        {!showAdminPanel && (
          <>
            {/* Date Picker */}
            <div className="mb-4">
              <label className="block text-sm font-medium text-blue-800 mb-1">
                Select Date
              </label>
              <input
                type="date"
                value={date}
                onChange={handleDateChange}
                className="w-full rounded-md border border-blue-300 bg-white px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-300 text-blue-900"
              />
            </div>

            {/* Error */}
            {error && (
              <div className="text-red-600 bg-red-50 border border-red-200 rounded-md px-3 py-2 text-sm mb-4">
                {error}
              </div>
            )}

            {/* Seat Grid */}
            {loading ? (
              <p className="text-blue-600">Loading seats...</p>
            ) : (
              date &&
              seats?.length > 0 && (
                <div className="flex flex-col items-center">
                  <div className="grid grid-cols-10 gap-2 justify-items-center mt-4">
                    {seats.map((seat) => (
                      <svg
                        key={seat.id}
                        width={36}
                        height={36}
                        className="cursor-pointer"
                        onClick={() => selectSeat(seat)}
                      >
                        <rect
                          width={36}
                          height={36}
                          rx={6}
                          ry={6}
                          fill={getSeatColor(seat)}
                          stroke="black"
                          strokeWidth={1}
                        />
                        <text
                          x="50%"
                          y="50%"
                          dominantBaseline="middle"
                          textAnchor="middle"
                          fontSize="12"
                          fill="white"
                        >
                          {seat.seatNumber}
                        </text>
                      </svg>
                    ))}
                  </div>

                  {/* Legend */}
                  <div className="flex justify-center mt-6 gap-6 text-sm">
                    <div className="flex items-center gap-2">
                      <div className="w-4 h-4 bg-gray-500 rounded-sm"></div>
                      <span>Available</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-4 h-4 bg-blue-500 rounded-sm"></div>
                      <span>Selected</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-4 h-4 bg-red-500 rounded-sm"></div>
                      <span>Booked</span>
                    </div>
                  </div>

                  {/* Time Slot */}
                  {selectedSeatId && (
                    <div className="mt-6 w-1/2">
                      <label className="block text-sm font-medium text-blue-800 mb-1">
                        Select Time Slot
                      </label>
                      <select
                        value={timeSlot}
                        onChange={(e) => setTimeSlot(e.target.value)}
                        className="w-full rounded-md border border-blue-300 bg-white px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-300 text-blue-900"
                      >
                        <option value="">-- Select Time Slot --</option>
                        {TIME_SLOTS.map((slot) => (
                          <option key={slot} value={slot}>
                            {slot}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  {/* Reserve Button */}
                  {selectedSeatId && timeSlot && (
                    <button
                      onClick={reserveSeat}
                      className="mt-6 rounded-md bg-blue-500 hover:bg-blue-600 text-white font-medium px-6 py-2.5 transition-colors"
                    >
                      Reserve Seat{" "}
                      {seats.find((s) => s.id === selectedSeatId)?.seatNumber} (
                      {timeSlot})
                    </button>
                  )}
                </div>
              )
            )}
          </>
        )}
      </div>

      {/* User Reservation Panel (hidden when admin panel is shown) */}
      {!showAdminPanel && (
        <div className="w-full max-w-3xl">
          <div className="bg-white shadow-md rounded-lg p-4 border border-blue-100">
            <h2 className="text-lg font-semibold text-blue-700 mb-3">
              My Reservations
            </h2>

            {userReservations.length === 0 ? (
              <p className="text-blue-600 text-sm">No reservations yet.</p>
            ) : (
              <div className="space-y-2">
                {userReservations.map((resv) => (
                  <div
                    key={resv.id}
                    className="flex justify-between items-center p-2 border rounded-md bg-blue-50"
                  >
                    <div>
                      <p className="text-sm text-blue-900">
                        Seat: {resv.seat.seatNumber} | Date:{" "}
                        {new Date(resv.date).toLocaleDateString()} | Time:{" "}
                        {resv.timeSlot}
                      </p>
                      {resv.status === "CANCELLED" && (
                        <span className="inline-block mt-1 px-2 py-0.5 text-xs font-medium text-white bg-red-500 rounded-full">
                          Cancelled
                        </span>
                      )}
                    </div>

                    {resv.status !== "CANCELLED" && (
                      <button
                        onClick={() => cancelReservation(resv.id)}
                        className="px-3 py-1 bg-red-500 text-white rounded hover:bg-red-600 text-sm"
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      <ToastContainer
        position="top-right"
        autoClose={3000}
        hideProgressBar={false}
        newestOnTop={false}
        closeOnClick
        rtl={false}
        pauseOnFocusLoss
        draggable
        pauseOnHover
        theme="colored"
      />
    </div>
  );
}
