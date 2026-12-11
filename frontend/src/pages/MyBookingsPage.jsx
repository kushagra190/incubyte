import { useCallback, useEffect, useState } from "react";
import api from "../api/client";
import StatusBadge from "../components/StatusBadge";
import { formatDateTime, formatPrice } from "../utils/format";

export default function MyBookingsPage() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [cancellingId, setCancellingId] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { data } = await api.get("/bookings/me");
      setBookings(data);
    } catch (requestError) {
      setError(requestError.response?.data?.detail ?? "Failed to load bookings");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const cancel = async (bookingId) => {
    setCancellingId(bookingId);
    setError(null);
    try {
      await api.post(`/bookings/${bookingId}/cancel`);
      await load();
    } catch (requestError) {
      setError(requestError.response?.data?.detail ?? "Cancellation failed");
    } finally {
      setCancellingId(null);
    }
  };

  const cancellable = (booking) =>
    booking.status === "confirmed" && new Date(booking.event.starts_at) > new Date();

  return (
    <main className="mx-auto max-w-4xl px-4 py-8">
      <h1 className="bg-gradient-to-r from-indigo-300 via-violet-300 to-purple-300 bg-clip-text text-2xl font-bold text-transparent">
        My Bookings
      </h1>
      {loading && <p className="mt-6 text-sm text-slate-400">Loading bookings…</p>}
      {error && (
        <p className="mt-6 rounded-lg bg-rose-500/10 px-4 py-3 text-sm text-rose-300">{error}</p>
      )}
      {!loading && bookings.length === 0 && (
        <p className="mt-6 text-sm text-slate-400">You have no bookings yet.</p>
      )}
      <div className="mt-6 space-y-4">
        {bookings.map((booking) => (
          <article
            key={booking.id}
            className="flex flex-col gap-4 rounded-2xl border border-white/10 bg-white/5 p-5 backdrop-blur sm:flex-row sm:items-center sm:justify-between"
          >
            <div>
              <div className="flex items-center gap-3">
                <h3 className="text-lg font-semibold text-white">{booking.event.name}</h3>
                <StatusBadge status={booking.status} />
              </div>
              <p className="mt-1 text-xs uppercase tracking-widest text-slate-500">
                {booking.event.event_code}
              </p>
              <p className="mt-2 text-sm text-slate-300">
                {booking.event.venue} · {formatDateTime(booking.event.starts_at)}
              </p>
              <p className="mt-1 text-sm text-slate-400">
                {booking.tickets} ticket(s) · total{" "}
                <span className="font-semibold text-violet-300">
                  {formatPrice(booking.total_price)}
                </span>{" "}
                · booked {formatDateTime(booking.booked_at)}
              </p>
            </div>
            {cancellable(booking) && (
              <button
                onClick={() => cancel(booking.id)}
                disabled={cancellingId === booking.id}
                className="self-start rounded-lg border border-rose-400/30 bg-rose-500/10 px-4 py-2 text-sm font-medium text-rose-300 transition hover:bg-rose-500/20 disabled:cursor-not-allowed disabled:opacity-40 sm:self-center"
              >
                {cancellingId === booking.id ? "Cancelling…" : "Cancel"}
              </button>
            )}
          </article>
        ))}
      </div>
    </main>
  );
}
