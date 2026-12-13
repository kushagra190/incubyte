import { Heart } from "lucide-react";
import { Link } from "react-router-dom";
import { Badge, Button } from "./ui";
import PosterImage from "./PosterImage";
import { formatCategory, formatEventDate, formatPrice } from "../utils/format";

export default function EventCard({
  event,
  wishlisted = false,
  onWishlistToggle,
}) {
  const started = new Date(event.starts_at) <= new Date();
  const soldOut = Number(event.seats_available) === 0;
  const eventUrl = `/events/${event.id}`;

  return (
    <article className="min-w-0">
      <div className="group relative aspect-[4/5] overflow-hidden rounded-card bg-surface-raised">
        <Link to={eventUrl} aria-label={`View ${event.name}`}>
          <PosterImage
            event={event}
            alt={`${event.name} event poster`}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03] motion-reduce:transform-none"
          />
        </Link>
        <div className="absolute left-3 top-3">
          <Badge>{formatCategory(event.category)}</Badge>
        </div>
        {onWishlistToggle && (
          <button
            type="button"
            onClick={() => onWishlistToggle(event)}
            aria-pressed={wishlisted}
            aria-label={`${wishlisted ? "Remove" : "Add"} ${event.name} ${wishlisted ? "from" : "to"} wishlist`}
            className="absolute right-3 top-3 flex h-10 w-10 items-center justify-center rounded-control border border-border bg-surface text-content-primary transition-colors hover:bg-surface-raised focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            <Heart
              aria-hidden="true"
              size={18}
              fill={wishlisted ? "currentColor" : "none"}
            />
          </button>
        )}
        {soldOut && (
          <div className="absolute bottom-3 left-3">
            <Badge variant="cancelled">Sold out</Badge>
          </div>
        )}
      </div>

      <div className="pt-3">
        <p className="text-xs font-medium text-content-secondary">
          {formatEventDate(event.starts_at)}
        </p>
        <h3 className="mt-1 line-clamp-2 text-lg font-semibold leading-snug text-content-primary">
          <Link to={eventUrl} className="hover:text-accent-hover">
            {event.name}
          </Link>
        </h3>
        {event.performer && (
          <p className="mt-1 truncate text-sm text-content-secondary">
            {event.performer}
          </p>
        )}
        <p className="mt-1 truncate text-sm text-content-muted">{event.venue}</p>
        <div className="mt-3 flex items-center justify-between gap-2">
          <p className="min-w-0">
            <span className="block text-xs text-content-muted">From</span>
            <span className="text-base font-semibold tabular-nums text-accent">
              {formatPrice(event.ticket_price)}
            </span>
          </p>
          {started || soldOut ? (
            <Button variant="secondary" size="sm" disabled>
              {soldOut ? "Sold out" : "Started"}
            </Button>
          ) : (
            <Link
              to={eventUrl}
              className="inline-flex min-h-9 items-center justify-center rounded-control bg-accent px-4 text-sm font-semibold text-primary-ink transition-colors hover:bg-accent-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              Book
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}
