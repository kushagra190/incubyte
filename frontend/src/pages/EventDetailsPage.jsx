import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import api from "../api/client";
import { useAuth } from "../context/AuthContext";
import { formatDateTime, formatPrice } from "../utils/format";
import { primaryButtonClass, secondaryButtonClass } from "../utils/ui";

export default function EventDetailsPage() {
  const { eventId } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const [event, setEvent] = useState(null);
  const [tickets, setTickets] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let active = true;
    api.get(`/events/${eventId}`)
      .then(({ data }) => { if (active) setEvent(data); })
      .catch((requestError) => { if (active) setError(requestError.response?.data?.detail ?? "Could not load event details"); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [eventId]);

  if (loading) return <main className="mx-auto max-w-4xl px-4 py-10"><p role="status" className="text-sm text-muted">Loading event…</p></main>;
  if (error || !event) return <main className="mx-auto max-w-4xl px-4 py-10"><p role="alert" className="text-sm text-danger">{error ?? "Event not found"}</p><Link to="/" className="mt-4 inline-block text-sm font-semibold text-primary-text">Back to events</Link></main>;

  const started = new Date(event.starts_at) <= new Date();
  const soldOut = event.seats_available === 0;
  const book = () => {
    if (!isAuthenticated) {
      navigate("/login", { state: { from: { pathname: `/checkout/${event.id}`, state: { event, tickets } } } });
      return;
    }
    navigate(`/checkout/${event.id}`, { state: { event, tickets } });
  };

  return (
    <main className="mx-auto max-w-4xl px-4 py-8 sm:py-12">
      <Link to="/" className="text-sm font-semibold text-primary-text hover:text-ink">← Back to events</Link>
      <article className="mt-5 overflow-hidden rounded-xl border border-line bg-surface shadow-soft">
        <div className="bg-hero px-6 py-10 sm:px-10 sm:py-14">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-champagne">{event.category} · {event.event_code}</p>
          <h1 className="mt-3 text-3xl font-medium text-ink sm:text-5xl">{event.name}</h1>
          <p className="mt-4 text-base text-muted">{formatDateTime(event.starts_at)}</p>
        </div>
        <div className="grid gap-8 p-6 sm:grid-cols-[1fr_auto] sm:p-10">
          <dl className="grid gap-5 sm:grid-cols-2">
            <Detail label="Venue" value={event.venue} />
            <Detail label="Category" value={event.category} />
            <Detail label="Ticket price" value={formatPrice(event.ticket_price)} />
            <Detail label="Availability" value={soldOut ? "Sold out" : `${event.seats_available} seats`} />
          </dl>
          <div className="sm:min-w-56">
            <label className="block text-sm font-medium text-ink" htmlFor="event-ticket-count">Tickets</label>
            <input id="event-ticket-count" type="number" min="1" max={event.seats_available} value={tickets} onChange={(change) => setTickets(Math.max(1, Math.min(event.seats_available || 1, Number(change.target.value) || 1)))} className="mt-2 w-full rounded-lg border border-line bg-surface px-3 py-2.5 text-sm text-ink focus:border-primary focus:outline-none" />
            <button type="button" onClick={book} disabled={started || soldOut} className={`${primaryButtonClass} mt-3 w-full disabled:cursor-not-allowed disabled:opacity-50`}>
              {started ? "Event started" : soldOut ? "Sold out" : "Book tickets"}
            </button>
            <Link to="/" className={`${secondaryButtonClass} mt-2 w-full`}>Discover more</Link>
          </div>
        </div>
      </article>
    </main>
  );
}

function Detail({ label, value }) {
  return <div><dt className="text-xs uppercase tracking-wider text-muted">{label}</dt><dd className="mt-1 text-sm font-semibold capitalize text-ink">{value}</dd></div>;
}
