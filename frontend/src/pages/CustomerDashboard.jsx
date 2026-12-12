import { useCallback, useEffect, useState } from "react";
import { Link, Outlet } from "react-router-dom";
import api from "../api/client";
import EventCard from "../components/EventCard";
import WorkspaceLayout from "../components/WorkspaceLayout";
import { formatDateTime, formatPrice } from "../utils/format";
import { primaryButtonClass, secondaryButtonClass } from "../utils/ui";

export const customerDashboardLinks = [
  { label: "Overview", to: "/dashboard", end: true },
  { label: "Discover Events", to: "/dashboard/discover" },
  { label: "My Bookings", to: "/dashboard/bookings" },
  { label: "My Tickets", to: "/dashboard/tickets" },
  { label: "Wishlist", to: "/dashboard/wishlist" },
  { label: "Notifications", to: "/dashboard/notifications" },
  { label: "My Profile", to: "/dashboard/profile" },
];

export function CustomerDashboardLayout({ children }) {
  return (
    <WorkspaceLayout title="Your Riwayaat" links={customerDashboardLinks}>
      {children ?? <Outlet />}
    </WorkspaceLayout>
  );
}

export function CustomerOverview() {
  const [account, setAccount] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let active = true;
    Promise.all([api.get("/bookings/me"), api.get("/events"), api.get("/auth/me")])
      .then(([bookingResponse, eventResponse, accountResponse]) => {
        if (!active) return;
        setBookings(bookingResponse.data);
        setEvents(eventResponse.data);
        setAccount(accountResponse.data);
      })
      .catch((requestError) => {
        if (active) {
          setError(requestError.response?.data?.detail ?? "Could not load your dashboard");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const confirmed = bookings.filter((booking) => booking.status === "confirmed");
  const upcoming = confirmed.filter(
    (booking) => new Date(booking.event.starts_at) > new Date()
  );
  const purchased = confirmed.reduce((sum, booking) => sum + booking.tickets, 0);
  const bookingValue = confirmed.reduce(
    (sum, booking) => sum + Number(booking.total_price),
    0
  );
  const bookedEventIds = new Set(bookings.map((booking) => booking.event.id));
  const recommendations = events
    .filter((event) => !bookedEventIds.has(event.id))
    .slice(0, 3);

  return (
    <section>
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-champagne">
        The moments ahead
      </p>
      <h1 className="mt-2 text-3xl font-medium text-ink sm:text-4xl">Your dashboard</h1>
      <p className="mt-2 text-sm text-muted">
        Welcome back{account?.email ? `, ${account.email}` : ""}. Here’s what’s happening with your Riwayaat plans.
      </p>
      {error && <p role="alert" className="mt-5 rounded-lg bg-danger-soft p-3 text-sm text-danger">{error}</p>}
      {loading ? (
        <div role="status" className="mt-6 grid animate-pulse gap-4 sm:grid-cols-3">
          {[1, 2, 3].map((item) => <div key={item} className="h-24 rounded-xl bg-secondary" />)}
        </div>
      ) : (
        <>
          <div className="mt-6 grid gap-3 sm:grid-cols-3">
            <StatCard label="Total bookings" value={bookings.length} />
            <StatCard label="Tickets booked" value={purchased} />
            <StatCard label="Confirmed booking value" value={formatPrice(bookingValue)} />
          </div>
          <section className="mt-8">
            <div className="flex items-end justify-between gap-3">
              <div>
                <h2 className="text-2xl font-medium text-ink">Coming up</h2>
                <p className="mt-1 text-sm text-muted">Your next confirmed experiences.</p>
              </div>
              <Link to="/dashboard/bookings" className={secondaryButtonClass}>All bookings</Link>
            </div>
            {upcoming.length ? (
              <div className="mt-4 grid gap-3">
                {upcoming.slice(0, 3).map((booking) => (
                  <article key={booking.id} className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-line bg-surface p-4 shadow-soft">
                    <div>
                      <p className="font-semibold text-ink">{booking.event.name}</p>
                      <p className="mt-1 text-sm text-muted">
                        {formatDateTime(booking.event.starts_at)} · {booking.event.venue}
                      </p>
                    </div>
                    <Link to="/dashboard/tickets" className="text-sm font-semibold text-primary-text hover:text-ink">
                      View ticket
                    </Link>
                  </article>
                ))}
              </div>
            ) : (
              <p className="mt-4 rounded-xl border border-line bg-surface p-5 text-sm text-muted">
                No upcoming bookings yet. Find your next memorable night.
                <Link to="/dashboard/discover" className="ml-1 font-semibold text-primary-text">Explore events</Link>
              </p>
            )}
          </section>
          <section className="mt-8">
            <div className="flex items-end justify-between gap-3">
              <div>
                <h2 className="text-2xl font-medium text-ink">Chosen for discovery</h2>
                <p className="mt-1 text-sm text-muted">Upcoming events you haven’t booked yet.</p>
              </div>
              <Link to="/dashboard/discover" className="text-sm font-semibold text-primary-text hover:text-ink">See all</Link>
            </div>
            {recommendations.length ? (
              <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {recommendations.map((event) => <EventCard key={event.id} event={event} />)}
              </div>
            ) : (
              <p className="mt-4 text-sm text-muted">{loading ? "Loading events…" : "No new recommendations at the moment."}</p>
            )}
          </section>
        </>
      )}
    </section>
  );
}

export function CustomerTickets() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    api.get("/bookings/me")
      .then(({ data }) => setBookings(data))
      .catch((requestError) => setError(requestError.response?.data?.detail ?? "Could not load tickets"))
      .finally(() => setLoading(false));
  }, []);

  const tickets = bookings;
  return (
    <section>
      <PageHeading eyebrow="At the door" title="My tickets" description="Your confirmed booking references, ready when you need them." />
      {loading && <p role="status" className="mt-5 text-sm text-muted">Loading tickets…</p>}
      {error && <p role="alert" className="mt-5 text-sm text-danger">{error}</p>}
      {!loading && !error && !tickets.length && <EmptyState>No booking records yet. Your next experience is waiting to be found.</EmptyState>}
      <div className="mt-5 grid gap-4 lg:grid-cols-2">
        {tickets.map((booking) => (
          <article key={booking.id} className="overflow-hidden rounded-xl border border-line bg-surface shadow-soft">
            <div className="border-b border-dashed border-line bg-hero px-5 py-4">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-champagne">Riwayaat digital ticket</p>
              <h2 className="mt-2 text-xl font-medium text-ink">{booking.event.name}</h2>
            </div>
            <div className="grid gap-4 p-5 sm:grid-cols-2">
              <TicketDetail label="Ticket reference" value={`RIW-${booking.event.event_code}-${booking.id}`} />
              <TicketDetail label="Booking reference" value={`RW-${booking.id}`} />
              <TicketDetail label="Date & time" value={formatDateTime(booking.event.starts_at)} />
              <TicketDetail label="Venue" value={booking.event.venue} />
              <TicketDetail label="Tickets" value={booking.tickets} />
              <TicketDetail label="Status" value={booking.status} />
            </div>
            <p className="border-t border-line px-5 py-3 text-xs leading-5 text-muted">
              Keep this reference available for your booking. Riwayaat does not currently provide QR-based check-in verification.
            </p>
          </article>
        ))}
      </div>
    </section>
  );
}

export function WishlistPage() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [removingId, setRemovingId] = useState(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const { data } = await api.get("/wishlist");
      setEvents(data);
    } catch (requestError) {
      setError(requestError.response?.data?.detail ?? "Could not load your wishlist");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const remove = async (eventId) => {
    setRemovingId(eventId);
    setError(null);
    try {
      await api.delete(`/wishlist/${eventId}`);
      setEvents((current) => current.filter((event) => event.id !== eventId));
    } catch (requestError) {
      setError(requestError.response?.data?.detail ?? "Could not remove this event");
    } finally {
      setRemovingId(null);
    }
  };

  return (
    <section>
      <PageHeading eyebrow="Keep close" title="Wishlist" description="Events you’ve saved for another look." />
      {loading && <p role="status" className="mt-5 text-sm text-muted">Loading saved events…</p>}
      {error && <p role="alert" className="mt-5 text-sm text-danger">{error}</p>}
      {!loading && !error && !events.length && <EmptyState>Your wishlist is empty. Save events that catch your eye.</EmptyState>}
      <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {events.map((event) => (
          <div key={event.id} className="relative">
            <EventCard event={event} />
            <button type="button" onClick={() => remove(event.id)} disabled={removingId === event.id} className={`${secondaryButtonClass} mt-2 w-full`}>
              {removingId === event.id ? "Removing…" : "Remove from wishlist"}
            </button>
          </div>
        ))}
      </div>
    </section>
  );
}

export function CustomerNotifications() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  useEffect(() => {
    api.get("/bookings/me")
      .then(({ data }) => setBookings(data))
      .catch((requestError) => setError(requestError.response?.data?.detail ?? "Could not load booking activity"))
      .finally(() => setLoading(false));
  }, []);

  return (
    <section>
      <PageHeading eyebrow="Stay in the know" title="Notifications" description="Booking activity and upcoming experiences from your account." />
      <p className="mt-4 rounded-lg border border-line bg-secondary p-4 text-sm leading-6 text-muted">
        Email or push notifications are not configured. This page shows booking activity from your account; it does not represent messages delivered to you.
      </p>
      {loading && <p role="status" className="mt-5 text-sm text-muted">Loading activity…</p>}
      {error && <p role="alert" className="mt-5 text-sm text-danger">{error}</p>}
      <div className="mt-5 space-y-3">
        {bookings.map((booking) => (
          <article key={booking.id} className="rounded-xl border border-line bg-surface p-4">
            <p className="font-semibold text-ink">Booking {booking.status}</p>
            <p className="mt-1 text-sm text-muted">{booking.event.name} · {formatDateTime(booking.booked_at)}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

export function ProfilePage() {
  const [account, setAccount] = useState(null);
  const [error, setError] = useState(null);
  useEffect(() => {
    api.get("/auth/me")
      .then(({ data }) => setAccount(data))
      .catch((requestError) => setError(requestError.response?.data?.detail ?? "Could not load profile"));
  }, []);
  return (
    <section>
      <PageHeading eyebrow="Your account" title="My profile" description="Account details currently associated with your Riwayaat login." />
      {error && <p role="alert" className="mt-5 text-sm text-danger">{error}</p>}
      {!account && !error && <p role="status" className="mt-5 text-sm text-muted">Loading profile…</p>}
      {account && (
        <dl className="mt-5 max-w-2xl divide-y divide-line rounded-xl border border-line bg-surface px-5">
          <ProfileRow label="Email address" value={account.email} />
          <ProfileRow label="Account type" value={account.role} />
          <ProfileRow label="Member since" value={formatDateTime(account.created_at)} />
        </dl>
      )}
      <p className="mt-4 text-sm text-muted">Profile editing and password management are not available in the current account API.</p>
    </section>
  );
}

function StatCard({ label, value }) {
  return <article className="rounded-xl border border-line bg-surface p-4 shadow-soft"><p className="text-sm text-muted">{label}</p><p className="mt-2 text-2xl font-semibold text-ink">{value}</p></article>;
}

function PageHeading({ eyebrow, title, description }) {
  return <><p className="text-xs font-semibold uppercase tracking-[0.18em] text-champagne">{eyebrow}</p><h1 className="mt-2 text-3xl font-medium text-ink sm:text-4xl">{title}</h1><p className="mt-2 text-sm text-muted">{description}</p></>;
}

function EmptyState({ children }) {
  return <p className="mt-5 rounded-xl border border-dashed border-line bg-surface p-6 text-center text-sm text-muted">{children}</p>;
}

function TicketDetail({ label, value }) {
  return <div><dt className="text-xs uppercase tracking-wider text-muted">{label}</dt><dd className="mt-1 break-words text-sm font-semibold capitalize text-ink">{value}</dd></div>;
}

function ProfileRow({ label, value }) {
  return <div className="flex flex-wrap justify-between gap-2 py-4"><dt className="text-sm text-muted">{label}</dt><dd className="text-sm font-semibold capitalize text-ink">{value}</dd></div>;
}
