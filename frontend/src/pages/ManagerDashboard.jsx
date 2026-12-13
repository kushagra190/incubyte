import { useEffect, useMemo, useState } from "react";
import { Link, Outlet } from "react-router-dom";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import api from "../api/client";
import WorkspaceLayout from "../components/WorkspaceLayout";
import { formatDateTime, formatPrice } from "../utils/format";
import { secondaryButtonClass } from "../utils/ui";

export const managerDashboardLinks = [
  { label: "Overview", to: "/manager", end: true },
  { label: "Create Event", to: "/manager/events?create=1" },
  { label: "My Events", to: "/manager/events" },
  { label: "Ticket Management", to: "/manager/tickets" },
  { label: "Attendees", to: "/manager/attendees" },
  { label: "Bookings", to: "/manager/bookings" },
  { label: "Analytics", to: "/manager/analytics" },
  { label: "Profile", to: "/manager/profile" },
];

export function ManagerDashboardLayout({ children }) {
  return (
    <WorkspaceLayout title="Manager studio" links={managerDashboardLinks}>
      {children ?? <Outlet />}
    </WorkspaceLayout>
  );
}

export function useManagerData() {
  const [events, setEvents] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let active = true;
    Promise.all([api.get("/events/manage"), api.get("/bookings/manage")])
      .then(([eventResponse, bookingResponse]) => {
        if (!active) return;
        setEvents(eventResponse.data);
        setBookings(bookingResponse.data);
      })
      .catch((requestError) => {
        if (active) {
          setError(requestError.response?.data?.detail ?? "Could not load manager data");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  return { events, bookings, loading, error };
}

export function ManagerOverview() {
  const { events, bookings, loading, error } = useManagerData();
  const now = new Date();
  const upcoming = events.filter((event) => new Date(event.starts_at) > now);
  const pastStart = events.filter((event) => new Date(event.starts_at) <= now);
  const confirmed = bookings.filter((booking) => booking.status === "confirmed");
  const ticketsSold = confirmed.reduce((sum, booking) => sum + booking.tickets, 0);
  const remainingSeats = events.reduce((sum, event) => sum + event.seats_available, 0);
  const ticketInventory = ticketsSold + remainingSeats;
  const confirmedBookingValue = confirmed.reduce(
    (sum, booking) => sum + Number(booking.total_price),
    0
  );
  const bestPerformers = rankEvents(events, confirmed).slice(0, 3);

  return (
    <section>
      <PageHeading eyebrow="Event manager" title="Your event studio" description="A live view of your events, ticket inventory and confirmed bookings." />
      {error && <ErrorBanner>{error}</ErrorBanner>}
      {loading ? <LoadingGrid /> : (
        <>
          <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            <StatCard label="Events created" value={events.length} />
            <StatCard label="Upcoming events" value={upcoming.length} />
            <StatCard label="Events past start time" value={pastStart.length} note="The event model does not include end times." />
            <StatCard label="Total ticket inventory" value={ticketInventory} />
            <StatCard label="Tickets sold" value={ticketsSold} />
            <StatCard label="Remaining seats" value={remainingSeats} />
            <StatCard label="Confirmed booking value" value={formatPrice(confirmedBookingValue)} note="Booking value is not verified collected revenue." />
          </div>
          <div className="mt-8 grid gap-6 xl:grid-cols-2">
            <section className="rounded-xl border border-line bg-surface p-5">
              <div className="flex items-center justify-between gap-3">
                <div><h2 className="text-xl font-medium text-ink">Recent bookings</h2><p className="mt-1 text-sm text-muted">Latest activity across your events.</p></div>
                <Link to="/manager/bookings" className="text-sm font-semibold text-primary-text">View all</Link>
              </div>
              {bookings.length ? (
                <div className="mt-4 space-y-3">
                  {bookings.slice(0, 4).map((booking) => <BookingSummary key={booking.id} booking={booking} />)}
                </div>
              ) : <EmptyState>No bookings have been made for your events yet.</EmptyState>}
            </section>
            <section className="rounded-xl border border-line bg-surface p-5">
              <div className="flex items-center justify-between gap-3">
                <div><h2 className="text-xl font-medium text-ink">Leading events</h2><p className="mt-1 text-sm text-muted">Ranked by confirmed tickets sold.</p></div>
                <Link to="/manager/analytics" className="text-sm font-semibold text-primary-text">Analytics</Link>
              </div>
              {bestPerformers.length ? (
                <div className="mt-4 space-y-3">
                  {bestPerformers.map(({ event, tickets }) => (
                    <div key={event.id} className="flex items-center justify-between gap-3 border-b border-line pb-3 last:border-0">
                      <div><p className="font-semibold text-ink">{event.name}</p><p className="mt-1 text-xs text-muted">{formatDateTime(event.starts_at)}</p></div>
                      <span className="text-sm font-semibold text-primary-text">{tickets} sold</span>
                    </div>
                  ))}
                </div>
              ) : <EmptyState>Create an event to see performance here.</EmptyState>}
            </section>
          </div>
        </>
      )}
    </section>
  );
}

export function ManagerBookings({ attendeesOnly = false, adminView = false }) {
  const { bookings, loading, error } = useManagerData();
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [sort, setSort] = useState("recent");
  const [page, setPage] = useState(0);
  const pageSize = 10;

  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return bookings
      .filter((booking) => status === "all" || booking.status === status)
      .filter((booking) =>
        !normalized ||
        booking.event.name.toLowerCase().includes(normalized) ||
        booking.customer_email.toLowerCase().includes(normalized) ||
        String(booking.id).includes(normalized)
      )
      .sort((a, b) => sort === "event"
        ? a.event.name.localeCompare(b.event.name)
        : new Date(b.booked_at) - new Date(a.booked_at));
  }, [bookings, query, sort, status]);
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const visible = filtered.slice(page * pageSize, (page + 1) * pageSize);

  useEffect(() => { setPage(0); }, [query, status, sort]);

  return (
    <section>
      <PageHeading
        eyebrow={adminView ? "Platform operations" : attendeesOnly ? "Guest list" : "Your events"}
        title={adminView ? "All bookings" : attendeesOnly ? "Attendees" : "Bookings"}
        description={adminView ? "Search and review booking records across all events." : attendeesOnly ? "Search and review attendees from bookings for events you manage." : "Bookings for events owned by your manager account."}
      />
      {error && <ErrorBanner>{error}</ErrorBanner>}
      <div className="mt-5 grid gap-3 sm:grid-cols-3">
        <input aria-label="Search bookings" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search event, email or reference" className="rounded-lg border border-line bg-surface px-3 py-2.5 text-sm text-ink focus:border-primary focus:outline-none" />
        <select aria-label="Filter booking status" value={status} onChange={(event) => setStatus(event.target.value)} className="rounded-lg border border-line bg-surface px-3 py-2.5 text-sm text-ink">
          <option value="all">All statuses</option><option value="confirmed">Confirmed</option><option value="cancelled">Cancelled</option>
        </select>
        <select aria-label="Sort bookings" value={sort} onChange={(event) => setSort(event.target.value)} className="rounded-lg border border-line bg-surface px-3 py-2.5 text-sm text-ink">
          <option value="recent">Most recent</option><option value="event">Event name</option>
        </select>
      </div>
      {loading && <p role="status" className="mt-5 text-sm text-muted">Loading bookings…</p>}
      {!loading && !error && !filtered.length && <EmptyState>No bookings match this view.</EmptyState>}
      {!loading && visible.length > 0 && (
        <>
          <div className="mt-5 overflow-x-auto rounded-xl border border-line bg-surface">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="bg-secondary text-xs uppercase tracking-wider text-muted"><tr>
                <th className="px-4 py-3">Reference</th><th className="px-4 py-3">Customer</th><th className="px-4 py-3">Event</th><th className="px-4 py-3">Tickets</th><th className="px-4 py-3">Value</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Booked</th>
              </tr></thead>
              <tbody>
                {visible.map((booking) => (
                  <tr key={booking.id} className="border-t border-line">
                    <td className="px-4 py-3 font-mono text-xs text-muted">RW-{booking.id}</td>
                    <td className="px-4 py-3 text-ink">{booking.customer_email}</td>
                    <td className="px-4 py-3"><span className="font-medium text-ink">{booking.event.name}</span><span className="block text-xs text-muted">{booking.event.venue}</span></td>
                    <td className="px-4 py-3 text-ink">{booking.tickets}</td>
                    <td className="px-4 py-3 text-ink">{formatPrice(booking.total_price)}</td>
                    <td className="px-4 py-3"><span className="rounded-full bg-secondary px-2.5 py-1 text-xs capitalize text-ink">{booking.status}</span></td>
                    <td className="px-4 py-3 text-muted">{formatDateTime(booking.booked_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-4 flex items-center justify-between text-sm text-muted">
            <span>{filtered.length} booking(s)</span>
            <div className="flex items-center gap-2">
              <button type="button" className={secondaryButtonClass} disabled={page === 0} onClick={() => setPage((value) => value - 1)}>Previous</button>
              <span>Page {page + 1} of {pageCount}</span>
              <button type="button" className={secondaryButtonClass} disabled={page + 1 >= pageCount} onClick={() => setPage((value) => value + 1)}>Next</button>
            </div>
          </div>
        </>
      )}
    </section>
  );
}

export function ManagerTickets() {
  const { events, bookings, loading, error } = useManagerData();
  const confirmedByEvent = sumTicketsByEvent(bookings);
  return (
    <section>
      <PageHeading eyebrow="Inventory" title="Ticket management" description="Seat inventory and confirmed sales by event. Inventory is derived from the existing event capacity and booking records." />
      {error && <ErrorBanner>{error}</ErrorBanner>}
      {loading && <LoadingGrid />}
      {!loading && !events.length && <EmptyState>Create an event to manage its ticket inventory.</EmptyState>}
      {!loading && <div className="mt-5 grid gap-4 lg:grid-cols-2">
        {events.map((event) => {
          const sold = confirmedByEvent.get(event.id) ?? 0;
          return <article key={event.id} className="rounded-xl border border-line bg-surface p-5 shadow-soft">
            <div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="text-lg font-semibold text-ink">{event.name}</h2><p className="mt-1 text-sm text-muted">{event.venue} · {formatDateTime(event.starts_at)}</p></div><span className="text-sm font-semibold text-primary-text">{formatPrice(event.ticket_price)} / ticket</span></div>
            <div className="mt-5 grid grid-cols-3 gap-3 border-t border-line pt-4">
              <InventoryValue label="Capacity" value={sold + event.seats_available} />
              <InventoryValue label="Sold" value={sold} />
              <InventoryValue label="Available" value={event.seats_available} />
            </div>
            <div className="mt-4 h-2 overflow-hidden rounded-full bg-secondary" role="progressbar" aria-label={`${event.name} ticket sales`} aria-valuenow={sold} aria-valuemin={0} aria-valuemax={sold + event.seats_available}>
              <div className="h-full bg-primary" style={{ width: `${sold + event.seats_available ? (sold / (sold + event.seats_available)) * 100 : 0}%` }} />
            </div>
          </article>;
        })}
      </div>}
    </section>
  );
}

export function ManagerAnalytics({ adminView = false }) {
  const { events, bookings, loading, error } = useManagerData();
  const confirmed = bookings.filter((booking) => booking.status === "confirmed");
  const monthlyValue = groupBy(confirmed, (booking) => new Date(booking.booked_at).toLocaleDateString("en-IN", { month: "short", year: "2-digit" }), (booking) => Number(booking.total_price));
  const eventBookings = rankEvents(events, confirmed);
  const inventory = sumTicketsByEvent(bookings);
  const upcoming = events.filter((event) => new Date(event.starts_at) > new Date());

  return (
    <section>
      <PageHeading eyebrow={adminView ? "Platform operations" : "Performance"} title={adminView ? "Platform analytics" : "Event analytics"} description={`Charts and totals are calculated from ${adminView ? "platform" : "your event and"} booking records. Booking value is not a payment-provider revenue confirmation.`} />
      {error && <ErrorBanner>{error}</ErrorBanner>}
      {loading && <LoadingGrid />}
      {!loading && (
        <div className="mt-5 grid gap-4 xl:grid-cols-2">
          <ChartCard title="Ticket sales over time" subtitle="Confirmed tickets by booking date">
            <Bars data={groupBy(confirmed, (booking) => new Date(booking.booked_at).toLocaleDateString("en-IN", { month: "short", day: "numeric" }), (booking) => booking.tickets)} />
          </ChartCard>
          <ChartCard title="Event-wise bookings" subtitle="Confirmed booking count">
            <RankList rows={eventBookings.map(({ event, bookings: count }) => ({ label: event.name, value: count }))} suffix="bookings" />
          </ChartCard>
          <ChartCard title="Monthly booking value" subtitle="Confirmed booking value, not collected revenue">
            <Bars data={monthlyValue} currency />
          </ChartCard>
          <ChartCard title="Ticket inventory distribution" subtitle="Confirmed sold versus remaining seats">
            <RankList rows={events.map((event) => ({ label: event.name, value: inventory.get(event.id) ?? 0, total: (inventory.get(event.id) ?? 0) + event.seats_available }))} suffix="sold" />
          </ChartCard>
          <ChartCard title="Upcoming event performance" subtitle="Date, tickets sold and seats remaining">
            {upcoming.length ? <div className="space-y-3">{upcoming.map((event) => <div key={event.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3 last:border-0"><div><p className="font-semibold text-ink">{event.name}</p><p className="mt-1 text-xs text-muted">{formatDateTime(event.starts_at)}</p></div><p className="text-sm text-muted">{inventory.get(event.id) ?? 0} sold · {event.seats_available} remaining</p></div>)}</div> : <EmptyState>No upcoming events.</EmptyState>}
          </ChartCard>
        </div>
      )}
    </section>
  );
}

function PageHeading({ eyebrow, title, description }) {
  return <><p className="text-xs font-semibold uppercase tracking-[0.18em] text-champagne">{eyebrow}</p><h1 className="mt-2 text-3xl font-medium text-ink sm:text-4xl">{title}</h1><p className="mt-2 text-sm leading-6 text-muted">{description}</p></>;
}

function StatCard({ label, value, note }) {
  return <article className="rounded-xl border border-line bg-surface p-4 shadow-soft"><p className="text-sm text-muted">{label}</p><p className="mt-2 text-2xl font-semibold text-ink">{value}</p>{note && <p className="mt-1 text-xs text-muted">{note}</p>}</article>;
}

function BookingSummary({ booking }) {
  return <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-3 last:border-0"><div><p className="font-medium text-ink">{booking.event.name}</p><p className="mt-1 text-xs text-muted">{booking.customer_email} · {formatDateTime(booking.booked_at)}</p></div><span className="text-sm text-muted">{booking.tickets} ticket(s) · {booking.status}</span></div>;
}

function LoadingGrid() {
  return <div role="status" className="mt-6 grid animate-pulse gap-3 sm:grid-cols-3">{[1, 2, 3].map((item) => <div key={item} className="h-24 rounded-xl bg-secondary" />)}</div>;
}

function ErrorBanner({ children }) {
  return <p role="alert" className="mt-5 rounded-lg bg-danger-soft p-3 text-sm text-danger">{children}</p>;
}

function EmptyState({ children }) {
  return <p className="mt-4 rounded-lg border border-dashed border-line p-4 text-sm text-muted">{children}</p>;
}

function InventoryValue({ label, value }) {
  return <div><p className="text-xs uppercase tracking-wide text-muted">{label}</p><p className="mt-1 text-lg font-semibold text-ink">{value}</p></div>;
}

function ChartCard({ title, subtitle, children }) {
  return <section className="rounded-xl border border-line bg-surface p-5 shadow-soft"><h2 className="text-xl font-medium text-ink">{title}</h2><p className="mt-1 text-sm text-muted">{subtitle}</p><div className="mt-5">{children}</div></section>;
}

function Bars({ data, currency = false }) {
  const rows = [...data.entries()]
    .slice(-8)
    .map(([label, value]) => ({ label, value }));
  if (!rows.length) return <EmptyState>No booking data yet.</EmptyState>;

  const formatValue = (value) => currency
    ? new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        notation: "compact",
        maximumFractionDigits: 1,
      }).format(value)
    : value;

  return (
    <div>
      <div
        role="img"
        aria-label={currency ? "Confirmed booking value chart" : "Confirmed ticket sales chart"}
        className="h-64 min-w-0 w-full"
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={rows} margin={{ top: 8, right: 8, bottom: 20, left: -12 }}>
            <CartesianGrid
              stroke="var(--color-border)"
              strokeDasharray="3 3"
              vertical={false}
            />
            <XAxis
              dataKey="label"
              angle={-20}
              axisLine={false}
              tick={{ fill: "var(--color-text-secondary)", fontSize: 11 }}
              tickLine={false}
              textAnchor="end"
              interval={0}
              height={44}
            />
            <YAxis
              allowDecimals={false}
              axisLine={false}
              tick={{ fill: "var(--color-text-secondary)", fontSize: 11 }}
              tickFormatter={formatValue}
              tickLine={false}
              width={56}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: "var(--color-surface-raised)",
                border: "1px solid var(--color-border)",
                borderRadius: 12,
                color: "var(--color-text-primary)",
              }}
              formatter={(value) => [formatValue(value), currency ? "Booking value" : "Tickets"]}
              labelStyle={{ color: "var(--color-text-primary)" }}
            />
            <Bar
              dataKey="value"
              fill="var(--color-accent)"
              maxBarSize={44}
              radius={[4, 4, 0, 0]}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <ul className="sr-only">
        {rows.map(({ label, value }) => (
          <li key={label}>{label}: {formatValue(value)}</li>
        ))}
      </ul>
    </div>
  );
}

function RankList({ rows, suffix }) {
  if (!rows.length) return <EmptyState>No event data yet.</EmptyState>;
  return <div className="space-y-3">{rows.map((row) => <div key={row.label} className="flex items-center justify-between gap-3 border-b border-line pb-3 last:border-0"><span className="text-sm text-ink">{row.label}</span><span className="text-sm font-semibold text-primary-text">{row.value}{row.total !== undefined ? ` / ${row.total}` : ` ${suffix}`}</span></div>)}</div>;
}

function sumTicketsByEvent(bookings) {
  const totals = new Map();
  for (const booking of bookings) {
    if (booking.status === "confirmed") {
      totals.set(booking.event.id, (totals.get(booking.event.id) ?? 0) + booking.tickets);
    }
  }
  return totals;
}

function rankEvents(events, bookings) {
  const totals = new Map();
  for (const booking of bookings) {
    totals.set(booking.event.id, (totals.get(booking.event.id) ?? 0) + booking.tickets);
  }
  return events
    .map((event) => ({ event, tickets: totals.get(event.id) ?? 0, bookings: bookings.filter((booking) => booking.event.id === event.id).length }))
    .sort((a, b) => b.tickets - a.tickets || a.event.name.localeCompare(b.event.name));
}

function groupBy(items, keyFor, valueFor = () => 1) {
  const groups = new Map();
  for (const item of items) {
    const key = keyFor(item);
    groups.set(key, (groups.get(key) ?? 0) + valueFor(item));
  }
  return groups;
}
