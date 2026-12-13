import { Badge } from "./ui";
import PosterImage from "./PosterImage";
import { formatDateTime, formatPrice } from "../utils/format";

const statusVariants = {
  confirmed: "confirmed",
  pending: "pending",
  cancelled: "cancelled",
};

export default function TicketConfirmation({ booking }) {
  const { event } = booking;
  const bookingReference = `RW-${booking.id}`;

  return (
    <article
      aria-label="Booking confirmation ticket"
      className="relative overflow-hidden rounded-card border border-border bg-surface"
    >
      <div className="flex flex-wrap gap-4 p-4 sm:p-5">
        <div className="relative aspect-[4/5] w-20 shrink-0 overflow-hidden rounded-control bg-surface-raised">
          <PosterImage
            event={event}
            alt={`${event.name} event poster`}
            className="absolute inset-0 h-full w-full object-cover"
          />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-wider text-content-secondary">
                Riwayaat ticket
              </p>
              <h2 className="mt-1 text-lg font-semibold leading-snug text-content-primary">
                {event.name}
              </h2>
            </div>
            <Badge variant={statusVariants[booking.status] ?? "neutral"}>
              {booking.status}
            </Badge>
          </div>
          <p className="mt-2 text-sm text-content-secondary">
            {formatDateTime(event.starts_at)}
          </p>
          <p className="mt-1 text-sm text-content-muted">{event.venue}</p>
        </div>
      </div>

      <div className="relative border-t border-dashed border-border px-4 py-4 sm:px-5">
        <span
          aria-hidden="true"
          className="absolute -left-2.5 -top-2.5 h-5 w-5 rounded-full bg-background"
        />
        <span
          aria-hidden="true"
          className="absolute -right-2.5 -top-2.5 h-5 w-5 rounded-full bg-background"
        />
        <dl className="grid gap-4 sm:grid-cols-3">
          <Detail label="Booking reference">
            <span className="font-mono text-xs">{bookingReference}</span>
          </Detail>
          <Detail label="Tickets">{booking.tickets}</Detail>
          <Detail label="Total">{formatPrice(booking.total_price)}</Detail>
        </dl>
      </div>
    </article>
  );
}

function Detail({ label, children }) {
  return (
    <div>
      <dt className="text-xs uppercase tracking-wider text-content-muted">{label}</dt>
      <dd className="mt-1 font-semibold text-content-primary">{children}</dd>
    </div>
  );
}
