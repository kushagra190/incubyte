import { useCallback, useEffect, useState } from "react";
import api from "../api/client";
import EventCard from "../components/EventCard";
import SearchFilters from "../components/SearchFilters";
import { primaryButtonClass, secondaryButtonClass } from "../utils/ui";

const emptyFilters = {
  name: "",
  venue: "",
  category: "",
  dateFrom: "",
  dateTo: "",
  priceMin: "",
  priceMax: "",
};

function hasActiveFilters(filters) {
  return Object.values(filters).some((value) => value !== "");
}

function buildParams(filters) {
  const params = { limit: 100 };
  if (filters.name) params.name = filters.name;
  if (filters.venue) params.venue = filters.venue;
  if (filters.category) params.category = filters.category;
  if (filters.dateFrom) params.date_from = new Date(filters.dateFrom).toISOString();
  if (filters.dateTo) params.date_to = new Date(`${filters.dateTo}T23:59:59`).toISOString();
  if (filters.priceMin !== "") params.price_min = filters.priceMin;
  if (filters.priceMax !== "") params.price_max = filters.priceMax;
  return params;
}

export default function EventsPage() {
  const [events, setEvents] = useState([]);
  const [filters, setFilters] = useState(emptyFilters);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = useCallback(async (currentFilters) => {
    setLoading(true);
    setError(null);
    try {
      const response = hasActiveFilters(currentFilters)
        ? await api.get("/events/search", { params: buildParams(currentFilters) })
        : await api.get("/events");
      setEvents(response.data);
    } catch (requestError) {
      setError(requestError.response?.data?.detail ?? "Failed to load events");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load(emptyFilters);
  }, [load]);

  return (
    <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-10">
      <section className="grid overflow-hidden rounded-2xl bg-hero md:min-h-[540px] md:grid-cols-[1.02fr_0.98fr]">
        <div className="flex flex-col justify-center px-6 py-10 sm:px-10 sm:py-14 lg:px-14">
          <p className="flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.24em] text-champagne">
            <span className="h-px w-8 bg-champagne" aria-hidden="true" />
            Live a little louder
          </p>
          <h1 className="mt-6 max-w-xl text-4xl font-medium leading-[1.12] tracking-tight text-ink sm:text-5xl lg:text-6xl">
            Find moments worth <span className="italic text-primary">remembering.</span>
          </h1>
          <p className="mt-6 max-w-lg text-base leading-7 text-muted sm:text-lg sm:leading-8">
            From live music and cultural gatherings to unforgettable nights out, discover experiences that bring people together.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <a href="#events" className={primaryButtonClass}>
              Explore Events
              <span className="ml-2" aria-hidden="true">↗</span>
            </a>
            <a href="#event-list" className={secondaryButtonClass}>
              Discover More
              <span className="ml-2" aria-hidden="true">↓</span>
            </a>
          </div>
          <div className="mt-10 flex items-start gap-4 border-t border-line/70 pt-5">
            <span className="mt-1 h-8 w-px bg-champagne" aria-hidden="true" />
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-champagne">
                Made for going out
              </p>
              <p className="mt-1 text-sm leading-6 text-muted">
                Handpicked experiences. Simple, secure booking.
              </p>
            </div>
          </div>
        </div>
        <figure className="relative min-h-[300px] overflow-hidden bg-card sm:min-h-[420px] md:min-h-full">
          <img
            src="https://images.unsplash.com/photo-1501386761578-eac5c94b800a?auto=format&fit=crop&w=1400&q=85"
            alt="A crowd enjoying a live music performance under warm lights"
            className="absolute inset-0 h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/5" aria-hidden="true" />
          <figcaption className="absolute bottom-5 left-5 right-5 border-l-2 border-champagne pl-4 text-white sm:bottom-8 sm:left-8 sm:right-8">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-champagne">
              Gather for the feeling
            </p>
            <p className="mt-2 font-display text-xl sm:text-2xl">
              The best nights become stories.
            </p>
          </figcaption>
        </figure>
      </section>
      <div id="events" className="mt-8 sm:mt-10">
        <SearchFilters
          filters={filters}
          onChange={setFilters}
          onApply={() => load(filters)}
          onClear={() => {
            setFilters(emptyFilters);
            load(emptyFilters);
          }}
        />
      </div>
      {loading && <p className="mt-8 text-sm text-muted" role="status">Loading events…</p>}
      {error && (
        <p role="alert" className="mt-8 rounded-lg bg-danger-soft px-4 py-3 text-sm text-danger">{error}</p>
      )}
      {!loading && !error && events.length === 0 && (
        <p className="mt-8 rounded-2xl border border-line bg-surface px-5 py-8 text-center text-sm text-muted">
          No events match your search.
        </p>
      )}
      <div id="event-list" className="mt-6 grid gap-5 sm:grid-cols-2 lg:mt-8 lg:grid-cols-3">
        {events.map((event) => <EventCard key={event.id} event={event} />)}
      </div>
    </main>
  );
}
