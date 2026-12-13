import { useEffect, useMemo, useState } from "react";
import { Filter } from "lucide-react";
import { useSearchParams, useNavigate } from "react-router-dom";
import api from "../api/client";
import EventCard from "../components/EventCard";
import SearchFilters from "../components/SearchFilters";
import {
  Button,
  Drawer,
  EmptyState,
  Skeleton,
  Toast,
} from "../components/ui";
import useEventWishlist from "../hooks/useEventWishlist";
import { useAuth } from "../context/AuthContext";
import { getApiErrorMessage } from "../utils/format";

const emptyFilters = {
  name: "",
  performer: "",
  venue: "",
  category: "",
  dateFrom: "",
  dateTo: "",
  priceMin: "",
  priceMax: "",
  sort: "soonest",
};

function readFilters(params) {
  return {
    ...emptyFilters,
    name: params.get("q") ?? params.get("name") ?? "",
    performer: params.get("performer") ?? "",
    venue: params.get("venue") ?? "",
    category: params.get("category") ?? "",
    dateFrom: params.get("date_from") ?? "",
    dateTo: params.get("date_to") ?? "",
    priceMin: params.get("price_min") ?? "",
    priceMax: params.get("price_max") ?? "",
    sort: params.get("sort") ?? "soonest",
  };
}

function buildUrlParams(filters) {
  const params = new URLSearchParams();
  if (filters.name.trim()) params.set("q", filters.name.trim());
  if (filters.performer.trim()) params.set("performer", filters.performer.trim());
  if (filters.venue.trim()) params.set("venue", filters.venue.trim());
  if (filters.category) params.set("category", filters.category);
  if (filters.dateFrom) params.set("date_from", filters.dateFrom);
  if (filters.dateTo) params.set("date_to", filters.dateTo);
  if (filters.priceMin !== "") params.set("price_min", filters.priceMin);
  if (filters.priceMax !== "") params.set("price_max", filters.priceMax);
  if (filters.sort !== "soonest") params.set("sort", filters.sort);
  return params;
}

function buildApiParams(filters) {
  const params = { limit: 100 };
  if (filters.name) params.name = filters.name;
  if (filters.venue) params.venue = filters.venue;
  if (filters.category) params.category = filters.category;
  if (filters.dateFrom) {
    params.date_from = new Date(`${filters.dateFrom}T00:00:00+05:30`).toISOString();
  }
  if (filters.dateTo) {
    params.date_to = new Date(`${filters.dateTo}T23:59:59+05:30`).toISOString();
  }
  if (filters.priceMin !== "") params.price_min = filters.priceMin;
  if (filters.priceMax !== "") params.price_max = filters.priceMax;
  return params;
}

function sortEvents(events, sort) {
  return [...events].sort((first, second) => {
    if (sort === "price-low") {
      return Number(first.ticket_price) - Number(second.ticket_price);
    }
    if (sort === "price-high") {
      return Number(second.ticket_price) - Number(first.ticket_price);
    }
    if (sort === "name") return first.name.localeCompare(second.name);
    return new Date(first.starts_at) - new Date(second.starts_at);
  });
}

function ResultsSkeleton() {
  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-4">
      {Array.from({ length: 8 }, (_, index) => (
        <div key={index}>
          <Skeleton className="aspect-[4/5] w-full rounded-card" />
          <Skeleton className="mt-3 h-4 w-2/3" />
          <Skeleton className="mt-2 h-5 w-full" />
          <Skeleton className="mt-2 h-4 w-3/4" />
        </div>
      ))}
    </div>
  );
}

export default function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const { wishlistIds, error: wishlistError, toggleWishlist } =
    useEventWishlist(isAuthenticated);
  const queryString = searchParams.toString();
  const appliedFilters = useMemo(
    () => readFilters(new URLSearchParams(queryString)),
    [queryString]
  );
  const [draftFilters, setDraftFilters] = useState(appliedFilters);
  const [categories, setCategories] = useState([]);
  const [categoriesError, setCategoriesError] = useState(null);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filtersOpen, setFiltersOpen] = useState(false);

  useEffect(() => {
    setDraftFilters(appliedFilters);
  }, [appliedFilters]);

  useEffect(() => {
    let active = true;
    api.get("/events/categories")
      .then(({ data }) => {
        if (active) setCategories(data);
      })
      .catch((requestError) => {
        if (active) {
          setCategoriesError(
            getApiErrorMessage(requestError, "Could not load event categories")
          );
        }
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    let params;
    try {
      params = buildApiParams(appliedFilters);
    } catch {
      setLoading(false);
      setError("Enter valid dates to search for events.");
      return () => {
        active = false;
      };
    }

    api.get("/events/search", { params })
      .then(({ data }) => {
        if (!active) return;
        const performer = appliedFilters.performer.trim().toLocaleLowerCase();
        const matchingEvents = performer
          ? data.filter((event) =>
              event.performer?.toLocaleLowerCase().includes(performer)
            )
          : data;
        setEvents(matchingEvents);
      })
      .catch((requestError) => {
        if (active) {
          setError(getApiErrorMessage(requestError, "Could not load events"));
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [appliedFilters]);

  const sortedEvents = useMemo(
    () => sortEvents(events, appliedFilters.sort),
    [events, appliedFilters.sort]
  );
  const activeFilterCount = Object.entries(appliedFilters).filter(
    ([key, value]) => key !== "sort" && value !== ""
  ).length;

  const applyFilters = () => {
    setSearchParams(buildUrlParams(draftFilters));
    setFiltersOpen(false);
  };
  const clearFilters = () => {
    setDraftFilters(emptyFilters);
    setSearchParams(new URLSearchParams());
    setFiltersOpen(false);
  };
  const onWishlistToggle = (event) => {
    if (!isAuthenticated) {
      navigate("/login");
      return;
    }
    toggleWishlist(event);
  };

  return (
    <main className="mx-auto max-w-7xl px-4 py-7 sm:px-6 sm:py-10">
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-content-secondary">
            Browse and filter
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-content-primary sm:text-4xl">
            Find an event
          </h1>
          <p className="mt-2 text-sm text-content-secondary">
            Search upcoming events by name, performer, venue, date, and price.
          </p>
        </div>
        <Button
          variant="secondary"
          onClick={() => {
            setDraftFilters(appliedFilters);
            setFiltersOpen(true);
          }}
          aria-label={`Open filters${activeFilterCount ? `, ${activeFilterCount} active` : ""}`}
        >
          <Filter aria-hidden="true" size={16} />
          Filters{activeFilterCount > 0 ? ` · ${activeFilterCount}` : ""}
        </Button>
      </header>

      {wishlistError && <Toast variant="danger" className="mb-5">{wishlistError}</Toast>}
      {error && <Toast variant="danger" className="mb-5">{error}</Toast>}
      {categoriesError && (
        <Toast variant="danger" className="mb-5">
          {categoriesError}
        </Toast>
      )}

      <div className="mb-5 flex min-h-6 items-center justify-between gap-4">
        {!loading && !error && (
          <p className="text-sm text-content-secondary" aria-live="polite">
            {sortedEvents.length} {sortedEvents.length === 1 ? "event" : "events"}
          </p>
        )}
      </div>

      {loading ? (
        <ResultsSkeleton />
      ) : error ? null : sortedEvents.length === 0 ? (
        <EmptyState
          title="No events match these filters"
          description="Try another category, date, or price range."
          action={
            <Button variant="secondary" onClick={clearFilters} className="mt-2">
              Clear filters
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 sm:gap-x-5 lg:grid-cols-4 lg:gap-y-10">
          {sortedEvents.map((event) => (
            <EventCard
              key={event.id}
              event={event}
              wishlisted={wishlistIds.has(event.id)}
              onWishlistToggle={onWishlistToggle}
            />
          ))}
        </div>
      )}

      <Drawer
        open={filtersOpen}
        onClose={() => setFiltersOpen(false)}
        title="Filter events"
      >
        <SearchFilters
          filters={draftFilters}
          categories={categories}
          onChange={setDraftFilters}
          onApply={applyFilters}
          onClear={clearFilters}
        />
      </Drawer>
    </main>
  );
}
