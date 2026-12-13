import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import api from "../api/client";
import PosterImage from "../components/PosterImage";
import { Badge, Button, Skeleton, Stepper, Toast } from "../components/ui";
import { useAuth } from "../context/AuthContext";
import {
  formatCategory,
  formatEventDate,
  formatPrice,
  getApiErrorMessage,
} from "../utils/format";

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
    setLoading(true);
    setError(null);
    api.get(`/events/${eventId}`)
      .then(({ data }) => {
        if (active) {
          setEvent(data);
          setTickets(1);
        }
      })
      .catch((requestError) => {
        if (active) {
          setError(getApiErrorMessage(requestError, "Could not load event details"));
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [eventId]);

  if (loading) {
    return (
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12">
        <div className="grid gap-8 md:grid-cols-[minmax(0,1.1fr)_minmax(20rem,0.9fr)]">
          <Skeleton className="aspect-[4/5] w-full rounded-card" />
          <div className="grid content-start gap-4">
            <Skeleton className="h-6 w-32" />
            <Skeleton className="h-10 w-4/5" />
            <Skeleton className="h-5 w-2/3" />
            <Skeleton className="mt-4 h-40 w-full rounded-card" />
          </div>
        </div>
      </main>
    );
  }

  if (error || !event) {
    return (
      <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <Toast variant="danger">{error ?? "Event not found"}</Toast>
        <Link
          to="/search"
          className="mt-5 inline-flex text-sm font-semibold text-content-primary hover:text-accent-hover"
        >
          Back to events
        </Link>
      </main>
    );
  }

  const started = new Date(event.starts_at) <= new Date();
  const soldOut = Number(event.seats_available) === 0;
  const total = Number(event.ticket_price) * tickets;
  const book = () => {
    if (!isAuthenticated) {
      navigate("/login", {
        state: {
          from: {
            pathname: `/checkout/${event.id}`,
            state: { event, tickets },
          },
        },
      });
      return;
    }
    navigate(`/checkout/${event.id}`, { state: { event, tickets } });
  };
  const availability = soldOut
    ? "Sold out"
    : `${event.seats_available} ${Number(event.seats_available) === 1 ? "seat" : "seats"} available`;

  return (
    <>
      <main className="mx-auto max-w-7xl px-4 py-7 pb-28 sm:px-6 sm:py-10 sm:pb-32 md:pb-12">
        <Link
          to="/search"
          className="mb-5 inline-flex text-sm font-medium text-content-secondary hover:text-content-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
        >
          ← All events
        </Link>

        <div className="grid items-start gap-8 md:grid-cols-[minmax(0,1.1fr)_minmax(20rem,0.9fr)] lg:gap-12">
          <div>
            <figure className="relative aspect-[4/5] max-h-[850px] overflow-hidden rounded-card bg-surface-raised">
              <PosterImage
                event={event}
                alt={`${event.name} event poster`}
                loading="eager"
                fetchPriority="high"
                className="absolute inset-0 h-full w-full object-cover"
              />
            </figure>
          </div>

          <aside className="md:sticky md:top-32">
            <div className="flex flex-wrap items-center gap-2">
              <Badge>{formatCategory(event.category)}</Badge>
              <Badge>{event.event_code}</Badge>
            </div>
            <h1 className="mt-4 text-3xl font-semibold leading-tight tracking-tight text-content-primary sm:text-4xl">
              {event.name}
            </h1>
            {event.performer && (
              <p className="mt-2 text-base font-medium text-content-secondary">
                {event.performer}
              </p>
            )}

            <dl className="mt-6 grid gap-4 border-y border-border py-5 sm:grid-cols-2">
              <div>
                <dt className="text-xs uppercase tracking-wider text-content-muted">
                  Date and time
                </dt>
                <dd className="mt-1 text-sm font-medium text-content-primary">
                  {formatEventDate(event.starts_at)}
                </dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wider text-content-muted">
                  Venue
                </dt>
                <dd className="mt-1 text-sm font-medium text-content-primary">
                  {event.venue}
                </dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wider text-content-muted">
                  Availability
                </dt>
                <dd className="mt-1 text-sm font-medium text-content-primary">
                  {availability}
                </dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wider text-content-muted">
                  Category
                </dt>
                <dd className="mt-1 text-sm font-medium text-content-primary">
                  {formatCategory(event.category)}
                </dd>
              </div>
            </dl>

            <div className="mt-5">
              <Stepper
                label="Tickets"
                value={tickets}
                min={1}
                max={Math.max(1, Number(event.seats_available))}
                onChange={setTickets}
              />
            </div>

            <div className="mt-5 flex items-end justify-between gap-4 border-b border-border pb-5">
              <div>
                <p className="text-xs text-content-muted">
                  {tickets} {tickets === 1 ? "ticket" : "tickets"} · {formatPrice(event.ticket_price)} each
                </p>
                <p className="mt-1 text-2xl font-semibold tabular-nums text-accent">
                  {formatPrice(total)}
                </p>
              </div>
              <Button
                onClick={book}
                disabled={started || soldOut}
                className="min-w-40"
              >
                {started ? "Event started" : soldOut ? "Sold out" : "Book tickets"}
              </Button>
            </div>

            <div className="mt-5 divide-y divide-border border-y border-border">
              <details className="py-4" open={!event.description}>
                <summary className="cursor-pointer text-sm font-semibold text-content-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent">
                  About
                </summary>
                <p className="mt-3 text-sm leading-6 text-content-secondary">
                  {event.description || "Event details have not been provided."}
                </p>
              </details>
              <details className="py-4">
                <summary className="cursor-pointer text-sm font-semibold text-content-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent">
                  Venue &amp; timing
                </summary>
                <p className="mt-3 text-sm leading-6 text-content-secondary">
                  {event.venue} · {formatEventDate(event.starts_at)}
                </p>
              </details>
              <details className="py-4">
                <summary className="cursor-pointer text-sm font-semibold text-content-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent">
                  Terms
                </summary>
                <p className="mt-3 text-sm leading-6 text-content-secondary">
                  Review the booking summary before confirming. Ticket cancellation follows the rules shown with your booking.
                </p>
              </details>
            </div>
          </aside>
        </div>
      </main>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-surface p-3 md:hidden">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3">
          <div>
            <p className="text-xs text-content-muted">{tickets} ticket{tickets === 1 ? "" : "s"}</p>
            <p className="font-semibold tabular-nums text-accent">{formatPrice(total)}</p>
          </div>
          <Button
            onClick={book}
            disabled={started || soldOut}
            className="min-w-40"
          >
            {started ? "Event started" : soldOut ? "Sold out" : "Book tickets"}
          </Button>
        </div>
      </div>
    </>
  );
}
