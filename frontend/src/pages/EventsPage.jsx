import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../api/client";
import EventCard from "../components/EventCard";
import FeaturedCarousel from "../components/FeaturedCarousel";
import { EmptyState, Rail, Skeleton, Toast } from "../components/ui";
import useEventWishlist from "../hooks/useEventWishlist";
import { useAuth } from "../context/AuthContext";
import { formatCategory, getApiErrorMessage } from "../utils/format";

function getWeekendEvents(events) {
  const dateParts = new Intl.DateTimeFormat("en", {
    timeZone: "Asia/Kolkata",
    weekday: "short",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const now = Object.fromEntries(dateParts.map(({ type, value }) => [type, value]));
  const weekdayIndex = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(
    now.weekday
  );
  const daysUntilSaturday = weekdayIndex === 0 ? -1 : 6 - weekdayIndex;
  const saturday = new Date(
    Date.UTC(Number(now.year), Number(now.month) - 1, Number(now.day) + daysUntilSaturday)
  );
  const monday = new Date(saturday);
  monday.setUTCDate(saturday.getUTCDate() + 2);
  const dateKey = (value) => {
    const parts = new Intl.DateTimeFormat("en", {
      timeZone: "Asia/Kolkata",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).formatToParts(new Date(value));
    const date = Object.fromEntries(parts.map(({ type, value: part }) => [type, part]));
    return `${date.year}-${date.month}-${date.day}`;
  };
  const startKey = saturday.toISOString().slice(0, 10);
  const endKey = monday.toISOString().slice(0, 10);

  return events.filter((event) => {
    const startsAt = dateKey(event.starts_at);
    return startsAt >= startKey && startsAt < endKey;
  });
}

function RailSkeleton({ title }) {
  return (
    <section className="mt-10" aria-label={`${title} loading`} aria-busy="true">
      <div className="mb-4 flex items-center justify-between">
        <Skeleton className="h-7 w-48" />
        <Skeleton className="h-5 w-16" />
      </div>
      <div className="flex gap-4 overflow-hidden">
        {[0, 1, 2, 3].map((item) => (
          <div key={item} className="w-[68%] shrink-0 sm:w-[42%] lg:w-[24%]">
            <Skeleton className="aspect-[4/5] w-full rounded-card" />
            <Skeleton className="mt-3 h-4 w-2/3" />
            <Skeleton className="mt-2 h-5 w-full" />
          </div>
        ))}
      </div>
    </section>
  );
}

function EventRail({
  title,
  events,
  loading,
  category,
  subtitle,
  wishlistIds,
  onWishlistToggle,
}) {
  if (loading) return <RailSkeleton title={title} />;
  if (!events.length) return null;

  const searchUrl = category
    ? `/search?category=${encodeURIComponent(category)}`
    : "/search";

  return (
    <section className="mt-10">
      <div className="mb-4 flex items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-content-primary sm:text-3xl">
            {title}
          </h2>
          {subtitle && (
            <p className="mt-1 text-xs text-content-muted">{subtitle}</p>
          )}
        </div>
        <Link
          to={searchUrl}
          className="shrink-0 text-sm font-semibold text-content-secondary hover:text-content-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
        >
          See all
        </Link>
      </div>
      <Rail label={title} trackClassName="items-start">
        {events.map((event) => (
          <div
            key={event.id}
            className="w-[68%] max-w-[320px] shrink-0 snap-start sm:w-[42%] lg:w-[24%]"
          >
            <EventCard
              event={event}
              wishlisted={wishlistIds.has(event.id)}
              onWishlistToggle={onWishlistToggle}
            />
          </div>
        ))}
      </Rail>
    </section>
  );
}

function PerformerRail({ events }) {
  const performers = useMemo(() => {
    const unique = new Map();
    events.forEach((event) => {
      const name = event.performer?.trim();
      if (name && !unique.has(name.toLocaleLowerCase())) {
        unique.set(name.toLocaleLowerCase(), name);
      }
    });
    return [...unique.values()].slice(0, 12);
  }, [events]);

  if (!performers.length) return null;

  return (
    <section className="mt-10">
      <div className="mb-4">
        <h2 className="text-2xl font-semibold tracking-tight text-content-primary sm:text-3xl">
          Performers
        </h2>
      </div>
      <Rail label="Performers" trackClassName="items-start">
        {performers.map((name) => {
          const initials = name
            .split(/\s+/)
            .slice(0, 2)
            .map((part) => part[0])
            .join("")
            .toLocaleUpperCase();
          return (
            <Link
              key={name}
              to={`/search?performer=${encodeURIComponent(name)}`}
              className="flex w-28 shrink-0 snap-start flex-col items-center gap-3 text-center focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
            >
              <span className="flex h-20 w-20 items-center justify-center rounded-full border border-border bg-surface-raised font-display text-xl font-semibold text-content-primary">
                {initials}
              </span>
              <span className="line-clamp-2 text-sm font-medium text-content-secondary">
                {name}
              </span>
            </Link>
          );
        })}
      </Rail>
    </section>
  );
}

export default function EventsPage() {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const { wishlistIds, error: wishlistError, toggleWishlist } =
    useEventWishlist(isAuthenticated);
  const [events, setEvents] = useState([]);
  const [featured, setFeatured] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [featuredError, setFeaturedError] = useState(null);
  const [catalogError, setCatalogError] = useState(null);
  const [categoriesError, setCategoriesError] = useState(null);

  useEffect(() => {
    let active = true;
    Promise.allSettled([
      api.get("/events"),
      api.get("/events/featured"),
      api.get("/events/categories"),
    ]).then(([catalogResult, featuredResult, categoriesResult]) => {
      if (!active) return;
      if (catalogResult.status === "fulfilled") {
        setEvents(catalogResult.value.data);
      } else {
        setCatalogError(
          getApiErrorMessage(catalogResult.reason, "Could not load upcoming events")
        );
      }
      if (featuredResult.status === "fulfilled") {
        setFeatured(featuredResult.value.data);
      } else {
        setFeaturedError(
          getApiErrorMessage(featuredResult.reason, "Could not load featured events")
        );
      }
      if (categoriesResult.status === "fulfilled") {
        setCategories(categoriesResult.value.data);
      } else {
        setCategoriesError(
          getApiErrorMessage(categoriesResult.reason, "Could not load event categories")
        );
      }
      setLoading(false);
    });

    return () => {
      active = false;
    };
  }, []);

  const upcomingEvents = useMemo(
    () =>
      [...events]
        .filter((event) => new Date(event.starts_at) > new Date())
        .sort((first, second) => new Date(first.starts_at) - new Date(second.starts_at)),
    [events]
  );
  const weekendEvents = useMemo(
    () => getWeekendEvents(upcomingEvents),
    [upcomingEvents]
  );
  const underFiveHundred = useMemo(
    () => upcomingEvents.filter((event) => Number(event.ticket_price) < 500),
    [upcomingEvents]
  );
  const limitedInventory = useMemo(
    () =>
      upcomingEvents
        .filter((event) => Number(event.seats_available) > 0)
        .sort((first, second) => Number(first.seats_available) - Number(second.seats_available)),
    [upcomingEvents]
  );
  const onWishlistToggle = (event) => {
    if (!isAuthenticated) {
      navigate("/login");
      return;
    }
    toggleWishlist(event);
  };

  if (!loading && catalogError && !events.length) {
    return (
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12">
        <Toast variant="danger">{catalogError}</Toast>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-7xl px-4 py-7 sm:px-6 sm:py-10">
      <header className="mb-7 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-content-secondary">
            Riwayaat · Event discovery
          </p>
          <h2 className="mt-2 text-3xl font-semibold tracking-tight text-content-primary sm:text-4xl">
            Upcoming events
          </h2>
        </div>
        <Link
          to="/search"
          className="inline-flex min-h-10 items-center rounded-control border border-border px-4 text-sm font-semibold text-content-primary transition-colors hover:bg-surface-raised focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          Search all events
        </Link>
      </header>

      {wishlistError && (
        <Toast variant="danger" className="mb-6">
          {wishlistError}
        </Toast>
      )}
      {catalogError && <Toast variant="danger" className="mb-6">{catalogError}</Toast>}

      <FeaturedCarousel
        events={featured}
        loading={loading}
        error={featuredError}
      />

      {!loading && !catalogError && !upcomingEvents.length && (
        <EmptyState
          className="mt-8"
          title="No upcoming events"
          description="There are no upcoming events to show right now."
        />
      )}

      <EventRail
        title="Popular events"
        subtitle="Limited inventory first"
        events={limitedInventory.slice(0, 10)}
        loading={loading}
        wishlistIds={wishlistIds}
        onWishlistToggle={onWishlistToggle}
      />
      <EventRail
        title="This weekend"
        events={weekendEvents}
        loading={loading}
        wishlistIds={wishlistIds}
        onWishlistToggle={onWishlistToggle}
      />
      <EventRail
        title="Under ₹500"
        events={underFiveHundred}
        loading={loading}
        wishlistIds={wishlistIds}
        onWishlistToggle={onWishlistToggle}
      />
      <EventRail
        title="Coming up next"
        events={upcomingEvents.slice(0, 10)}
        loading={loading}
        wishlistIds={wishlistIds}
        onWishlistToggle={onWishlistToggle}
      />

      {categoriesError && (
        <Toast variant="danger" className="mt-8">
          {categoriesError}
        </Toast>
      )}
      {!loading &&
        categories
          .filter((item) => item.upcoming_count > 0)
          .sort((first, second) => second.upcoming_count - first.upcoming_count)
          .slice(0, 4)
          .map((item) => (
            <EventRail
              key={item.category}
              title={item.label || formatCategory(item.category)}
              category={item.category}
              events={upcomingEvents.filter(
                (event) => event.category === item.category
              )}
              wishlistIds={wishlistIds}
              onWishlistToggle={onWishlistToggle}
            />
          ))}
      <PerformerRail events={upcomingEvents} />
    </main>
  );
}
