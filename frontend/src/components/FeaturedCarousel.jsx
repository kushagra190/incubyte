import { useEffect, useRef, useState } from "react";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import { Link } from "react-router-dom";
import { Badge, Button, EmptyState, Skeleton } from "./ui";
import PosterImage from "./PosterImage";
import { formatCategory, formatEventDate, formatPrice } from "../utils/format";

export default function FeaturedCarousel({ events, loading, error }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const touchStart = useRef(null);

  useEffect(() => {
    setActiveIndex(0);
  }, [events]);

  if (loading) {
    return (
      <section aria-label="Featured events" aria-busy="true">
        <Skeleton className="aspect-[4/5] w-full md:aspect-[2.4/1]" />
      </section>
    );
  }

  if (error) {
    return (
      <p role="alert" className="rounded-control border border-border bg-surface px-4 py-3 text-sm text-danger">
        {error}
      </p>
    );
  }

  if (!events.length) {
    return (
      <EmptyState
        title="No featured events yet"
        description="Upcoming events will appear here when they are available."
      />
    );
  }

  const event = events[activeIndex];
  const started = new Date(event.starts_at) <= new Date();
  const soldOut = Number(event.seats_available) === 0;
  const changeSlide = (direction) => {
    setActiveIndex((current) => (current + direction + events.length) % events.length);
  };
  const handleTouchStart = (event) => {
    touchStart.current = event.touches[0]?.clientX ?? null;
  };
  const handleTouchEnd = (event) => {
    if (touchStart.current === null) return;
    const distance = event.changedTouches[0].clientX - touchStart.current;
    if (Math.abs(distance) > 40) changeSlide(distance < 0 ? 1 : -1);
    touchStart.current = null;
  };

  return (
    <section
      aria-label="Featured events"
      aria-roledescription="carousel"
      className="overflow-hidden rounded-card border border-border bg-surface"
    >
      <div className="grid md:min-h-[30rem] md:grid-cols-[0.95fr_1.05fr]">
        <div className="flex flex-col justify-center p-5 sm:p-8 lg:p-10">
          <div className="flex flex-wrap items-center gap-2">
            <Badge>Featured</Badge>
            <Badge>{formatCategory(event.category)}</Badge>
          </div>
          <p className="mt-7 text-xs font-semibold uppercase tracking-[0.18em] text-content-secondary">
            {formatEventDate(event.starts_at)}
          </p>
          <h1 aria-live="polite" aria-atomic="true" className="mt-3 text-3xl font-semibold leading-tight tracking-tight text-content-primary sm:text-4xl lg:text-5xl">
            {event.name}
          </h1>
          {event.performer && (
            <p className="mt-2 text-base text-content-secondary">{event.performer}</p>
          )}
          <p className="mt-4 text-sm leading-6 text-content-secondary">{event.venue}</p>
          <div className="mt-6 flex items-end justify-between gap-4">
            <p>
              <span className="block text-xs text-content-muted">From</span>
              <span className="text-xl font-semibold tabular-nums text-accent">
                {formatPrice(event.ticket_price)}
              </span>
            </p>
            {started || soldOut ? (
              <Button variant="secondary" disabled>
                {soldOut ? "Sold out" : "Started"}
              </Button>
            ) : (
              <Link
                to={`/events/${event.id}`}
                className="inline-flex min-h-11 items-center gap-2 rounded-control bg-accent px-5 text-sm font-semibold text-primary-ink transition-colors hover:bg-accent-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                Book tickets
                <ArrowRight aria-hidden="true" size={16} />
              </Link>
            )}
          </div>
          <div className="mt-8 flex items-center justify-between border-t border-border pt-4">
            <p className="text-xs tabular-nums text-content-muted" aria-live="polite">
              {activeIndex + 1} / {events.length}
            </p>
            <div className="flex items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                aria-label="Previous featured event"
                onClick={() => changeSlide(-1)}
                className="h-9 min-h-9 w-9 px-0"
              >
                <ChevronLeft aria-hidden="true" size={18} />
              </Button>
              <Button
                variant="secondary"
                size="sm"
                aria-label="Next featured event"
                onClick={() => changeSlide(1)}
                className="h-9 min-h-9 w-9 px-0"
              >
                <ChevronRight aria-hidden="true" size={18} />
              </Button>
            </div>
          </div>
          <div className="mt-3 flex justify-end gap-2" aria-label="Choose featured event">
            {events.map((item, index) => (
              <button
                key={item.id}
                type="button"
                aria-label={`Show featured event ${index + 1}: ${item.name}`}
                aria-pressed={index === activeIndex}
                onClick={() => setActiveIndex(index)}
                className={`h-2.5 w-2.5 rounded-full border focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                  index === activeIndex
                    ? "border-accent bg-accent"
                    : "border-border bg-surface-raised"
                }`}
              />
            ))}
          </div>
        </div>
        <figure
          className="relative min-h-72 touch-pan-y bg-surface-raised md:min-h-full"
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          <PosterImage
            key={event.id}
            event={event}
            alt={`${event.name} event poster`}
            loading="eager"
            fetchPriority="high"
            className="absolute inset-0 h-full w-full object-cover"
          />
        </figure>
      </div>
    </section>
  );
}
