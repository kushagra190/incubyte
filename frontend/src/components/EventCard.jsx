import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { formatDateTime, formatPrice } from "../utils/format";

const categoryStyles = {
  concert: "bg-accent-soft text-primary-text",
  conference: "bg-secondary text-muted",
  sports: "bg-success-soft text-success",
  theatre: "bg-danger-soft text-danger",
  other: "bg-secondary text-ink",
};

export default function EventCard({ event, wishlisted = false, onWishlistToggle }) {
  const [tickets, setTickets] = useState(1);
  const navigate = useNavigate();

  const started = new Date(event.starts_at) <= new Date();
  const soldOut = event.seats_available === 0;
  const proceedToCheckout = () => {
    navigate(`/checkout/${event.id}`, { state: { event, tickets } });
  };

  return (
    <article className="flex flex-col rounded-2xl border border-line bg-surface p-5 shadow-soft transition duration-200 hover:-translate-y-0.5 hover:border-primary hover:shadow-lg">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted">{event.event_code}</p>
          <h3 className="mt-1 text-lg font-semibold leading-snug text-ink">
            <Link to={`/events/${event.id}`} className="hover:text-primary-text">{event.name}</Link>
          </h3>
        </div>
        <span
          className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${
            categoryStyles[event.category] ?? categoryStyles.other
          }`}
        >
          {event.category}
        </span>
      </div>
      {onWishlistToggle && (
        <button
          type="button"
          onClick={() => onWishlistToggle(event)}
          aria-pressed={wishlisted}
          aria-label={`${wishlisted ? "Remove" : "Save"} ${event.name} ${wishlisted ? "from" : "to"} wishlist`}
          className="mt-3 self-start text-xs font-semibold text-primary-text transition-colors hover:text-ink"
        >
          {wishlisted ? "♥ Saved to wishlist" : "♡ Save to wishlist"}
        </button>
      )}
      <dl className="mt-5 space-y-2.5 text-sm text-ink">
        <div className="flex justify-between gap-2">
          <dt className="text-muted">Venue</dt>
          <dd className="max-w-[70%] text-right">{event.venue}</dd>
        </div>
        <div className="flex justify-between gap-2">
          <dt className="text-muted">Date</dt>
          <dd className="text-right">{formatDateTime(event.starts_at)}</dd>
        </div>
        <div className="flex justify-between gap-2">
          <dt className="text-muted">Price</dt>
          <dd className="font-semibold text-primary-text">{formatPrice(event.ticket_price)}</dd>
        </div>
        <div className="flex items-center justify-between gap-2">
          <dt className="text-muted">Seats</dt>
          <dd>
            <span
              className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                soldOut
                  ? "bg-danger-soft text-danger"
                  : "bg-secondary text-ink"
              }`}
            >
              {soldOut ? "Sold out" : `${event.seats_available} left`}
            </span>
          </dd>
        </div>
      </dl>
      <div className="mt-5 flex items-center gap-2 border-t border-line pt-4">
        <input
          type="number"
          min="1"
          max={event.seats_available}
          value={tickets}
          onChange={(change) =>
            setTickets(Math.max(1, Math.floor(Number(change.target.value)) || 1))
          }
          className="w-20 rounded-lg border border-line bg-surface px-3 py-2.5 text-sm text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-accent-soft"
          aria-label="Ticket count"
        />
        <button
          onClick={proceedToCheckout}
          disabled={started || soldOut}
          className="min-h-10 flex-1 rounded-lg bg-primary px-3 py-2 text-sm font-semibold text-primary-ink transition-colors hover:bg-primary-hover hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50"
        >
          {started ? "Started" : soldOut ? "Sold Out" : "Proceed to Pay"}
        </button>
      </div>
    </article>
  );
}
