import { useEffect, useState } from "react";
import { Link, Outlet } from "react-router-dom";
import api from "../api/client";
import WorkspaceLayout from "../components/WorkspaceLayout";
import { formatDateTime, formatPrice } from "../utils/format";
import { secondaryButtonClass } from "../utils/ui";

const adminDashboardLinks = [
  { label: "Overview", to: "/admin", end: true },
  { label: "Manager access", to: "/admin/managers" },
  { label: "Events", to: "/admin/events" },
  { label: "Bookings", to: "/admin/bookings" },
  { label: "Analytics", to: "/admin/analytics" },
];

export function AdminDashboardLayout() {
  return (
    <WorkspaceLayout title="Admin console" links={adminDashboardLinks}>
      <Outlet />
    </WorkspaceLayout>
  );
}

export function AdminOverview() {
  const [events, setEvents] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let active = true;
    Promise.all([
      api.get("/events/manage"),
      api.get("/bookings/manage"),
      api.get("/auth/manager-applications"),
    ])
      .then(([eventResponse, bookingResponse, applicationResponse]) => {
        if (!active) return;
        setEvents(eventResponse.data);
        setBookings(bookingResponse.data);
        setApplications(applicationResponse.data);
      })
      .catch((requestError) => {
        if (active) {
          setError(requestError.response?.data?.detail ?? "Could not load admin overview");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  const confirmed = bookings.filter((booking) => booking.status === "confirmed");
  const ticketsSold = confirmed.reduce((sum, booking) => sum + booking.tickets, 0);
  const confirmedValue = confirmed.reduce(
    (sum, booking) => sum + Number(booking.total_price),
    0
  );

  return (
    <section>
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-champagne">Platform operations</p>
      <h1 className="mt-2 text-3xl font-medium text-ink sm:text-4xl">Admin overview</h1>
      <p className="mt-2 text-sm text-muted">Manage access and oversee Riwayaat activity using current platform records.</p>
      {error && <p role="alert" className="mt-5 rounded-lg bg-danger-soft p-3 text-sm text-danger">{error}</p>}
      {loading ? (
        <div role="status" className="mt-6 grid animate-pulse gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {[1, 2, 3, 4, 5].map((item) => <div key={item} className="h-24 rounded-xl bg-secondary" />)}
        </div>
      ) : (
        <>
          <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            <StatCard label="Events on platform" value={events.length} />
            <StatCard label="Manager requests" value={applications.length} note="Awaiting review" />
            <StatCard label="Bookings" value={bookings.length} />
            <StatCard label="Confirmed tickets sold" value={ticketsSold} />
            <StatCard label="Confirmed booking value" value={formatPrice(confirmedValue)} note="Not verified collected revenue." />
          </div>
          <div className="mt-8 grid gap-5 xl:grid-cols-[1.2fr_0.8fr]">
            <section className="rounded-xl border border-line bg-surface p-5 shadow-soft">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-medium text-ink">Recent bookings</h2>
                  <p className="mt-1 text-sm text-muted">Latest booking activity across all events.</p>
                </div>
                <Link to="/admin/bookings" className="text-sm font-semibold text-primary-text">View all</Link>
              </div>
              {bookings.length ? (
                <div className="mt-4 space-y-3">
                  {bookings.slice(0, 5).map((booking) => (
                    <article key={booking.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-3 last:border-0">
                      <div>
                        <p className="font-medium text-ink">{booking.event.name}</p>
                        <p className="mt-1 text-xs text-muted">{booking.customer_email} · {formatDateTime(booking.booked_at)}</p>
                      </div>
                      <p className="text-sm text-muted">{booking.tickets} ticket(s) · {booking.status}</p>
                    </article>
                  ))}
                </div>
              ) : (
                <p className="mt-4 rounded-lg border border-dashed border-line p-4 text-sm text-muted">No bookings have been recorded yet.</p>
              )}
            </section>
            <section className="rounded-xl border border-line bg-surface p-5 shadow-soft">
              <h2 className="text-xl font-medium text-ink">Admin actions</h2>
              <p className="mt-1 text-sm text-muted">Review access or manage the event catalog.</p>
              <div className="mt-4 flex flex-col gap-2">
                <Link to="/admin/managers" className={secondaryButtonClass}>
                  Review manager requests{applications.length ? ` (${applications.length})` : ""}
                </Link>
                <Link to="/admin/events" className={secondaryButtonClass}>Manage all events</Link>
                <Link to="/admin/analytics" className={secondaryButtonClass}>View platform analytics</Link>
              </div>
            </section>
          </div>
        </>
      )}
    </section>
  );
}

function StatCard({ label, value, note }) {
  return (
    <article className="rounded-xl border border-line bg-surface p-4 shadow-soft">
      <p className="text-sm text-muted">{label}</p>
      <p className="mt-2 text-2xl font-semibold text-ink">{value}</p>
      {note && <p className="mt-1 text-xs text-muted">{note}</p>}
    </article>
  );
}
