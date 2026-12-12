import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/client";
import StatusBadge from "../components/StatusBadge";
import { formatDateTime, formatPrice } from "../utils/format";

export default function MyBookingsPage({ embedded = false }) {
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
    <main className={embedded ? "" : "mx-auto max-w-4xl px-4 py-8 sm:py-12"}>
      <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary-text">Your plans</p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight text-ink">
        My Bookings
      </h1>
      {loading && <p role="status" className="mt-6 text-sm text-muted">Loading bookings…</p>}
      {error && (
        <p role="alert" className="mt-6 rounded-lg bg-danger-soft px-4 py-3 text-sm text-danger">{error}</p>
      )}
      {!loading && bookings.length === 0 && (
        <p className="mt-6 rounded-2xl border border-line bg-surface px-5 py-8 text-center text-sm text-muted">
          You have no bookings yet.
        </p>
      )}
      <div className="mt-6 space-y-4">
        {bookings.map((booking) => (
          <article
            key={booking.id}
            className="flex flex-col gap-4 rounded-2xl border border-line bg-surface p-5 shadow-soft transition-shadow hover:shadow-md sm:flex-row sm:items-center sm:justify-between"
          >
            <div>
              <div className="flex items-center gap-3">
                <h3 className="text-lg font-semibold text-ink">{booking.event.name}</h3>
                <StatusBadge status={booking.status} />
              </div>
              <p className="mt-1 text-xs uppercase tracking-widest text-muted">
                {booking.event.event_code}
              </p>
              <p className="mt-1 text-xs text-muted">Booking reference: RW-{booking.id}</p>
              <p className="mt-2 text-sm text-muted">
                {booking.event.venue} · {formatDateTime(booking.event.starts_at)}
              </p>
              <Link to={`/events/${booking.event.id}`} className="mt-2 inline-flex text-sm font-semibold text-primary-text hover:text-ink">
                View event details
              </Link>
              {booking.status === "confirmed" && (
                <Link to="/dashboard/tickets" className="ml-4 inline-flex text-sm font-semibold text-primary-text hover:text-ink">
                  View ticket
                </Link>
              )}
              <p className="mt-1 text-sm text-muted">
                {booking.tickets} ticket(s) · total{" "}
                <span className="font-semibold text-primary-text">
                  {formatPrice(booking.total_price)}
                </span>{" "}
                · booked {formatDateTime(booking.booked_at)}
              </p>
            </div>
            {cancellable(booking) && (
              <button
                onClick={() => cancel(booking.id)}
                disabled={cancellingId === booking.id}
                className="self-start rounded-lg bg-danger-soft px-4 py-2.5 text-sm font-semibold text-danger transition-colors hover:bg-danger hover:text-white disabled:cursor-not-allowed disabled:opacity-50 sm:self-center"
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
