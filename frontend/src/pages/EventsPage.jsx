import { useCallback, useEffect, useState } from "react";
import api from "../api/client";
import EventCard from "../components/EventCard";
import SearchFilters from "../components/SearchFilters";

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
    <main className="mx-auto max-w-6xl px-4 py-8">
      <section className="relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-night-900 via-velvet-indigo to-velvet-violet p-8 shadow-velvet">
        <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-transparent to-velvet-purple/40" />
        <div className="relative">
          <h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Find your next unforgettable night
          </h1>
          <p className="mt-2 max-w-xl text-sm text-slate-300">
            Browse upcoming concerts, conferences, sports and theatre. Reserve seats in
            seconds with race-safe booking.
          </p>
        </div>
      </section>
      <div className="mt-6">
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
      {loading && <p className="mt-8 text-sm text-slate-400">Loading events…</p>}
      {error && (
        <p className="mt-8 rounded-lg bg-rose-500/10 px-4 py-3 text-sm text-rose-300">{error}</p>
      )}
      {!loading && !error && events.length === 0 && (
        <p className="mt-8 text-sm text-slate-400">No events match your search.</p>
      )}
      <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {events.map((event) => (
          <EventCard key={event.id} event={event} onBooked={() => load(filters)} />
        ))}
      </div>
    </main>
  );
}
