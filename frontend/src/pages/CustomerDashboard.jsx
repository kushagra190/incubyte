import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, Outlet } from "react-router-dom";
import api from "../api/client";
import EventCard from "../components/EventCard";
import TicketConfirmation from "../components/TicketConfirmation";
import WorkspaceLayout from "../components/WorkspaceLayout";
import { Button, EmptyState as EmptyStatePanel, Rail, Skeleton, Tabs, Toast } from "../components/ui";
import {
  formatDateTime,
  formatPrice,
  getApiErrorMessage,
} from "../utils/format";

export const customerDashboardLinks = [
  { label: "Overview", to: "/dashboard", end: true },
  { label: "Discover Events", to: "/dashboard/discover" },
  { label: "My Bookings", to: "/dashboard/bookings" },
  { label: "My Tickets", to: "/dashboard/tickets" },
  { label: "Wishlist", to: "/dashboard/wishlist" },
  { label: "Notifications · Coming soon", to: "/dashboard/notifications" },
  { label: "Profile · Coming soon", to: "/dashboard/profile" },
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
  const [wishlist, setWishlist] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [wishlistError, setWishlistError] = useState(null);
  const [actionError, setActionError] = useState(null);
  const [activeTab, setActiveTab] = useState("upcoming");
  const [cancellingId, setCancellingId] = useState(null);

  useEffect(() => {
    let active = true;
    Promise.allSettled([
      api.get("/bookings/me"),
      api.get("/wishlist"),
      api.get("/auth/me"),
    ])
      .then(([bookingResult, wishlistResult, accountResult]) => {
        if (!active) return;
        if (bookingResult.status === "fulfilled") {
          setBookings(bookingResult.value.data);
        } else {
          setError(
            getApiErrorMessage(bookingResult.reason, "Could not load your bookings")
          );
        }
        if (wishlistResult.status === "fulfilled") {
          setWishlist(wishlistResult.value.data);
        } else {
          setWishlistError(
            getApiErrorMessage(wishlistResult.reason, "Could not load your wishlist")
          );
        }
        if (accountResult.status === "fulfilled") {
          setAccount(accountResult.value.data);
        } else {
          setError((current) =>
            current ??
            getApiErrorMessage(accountResult.reason, "Could not load your account")
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const confirmed = useMemo(
    () => bookings.filter((booking) => booking.status === "confirmed"),
    [bookings]
  );
  const now = new Date();
  const upcoming = confirmed
    .filter((booking) => new Date(booking.event.starts_at) > now)
    .sort(
      (first, second) =>
        new Date(first.event.starts_at) - new Date(second.event.starts_at)
    );
  const past = confirmed.filter(
    (booking) => new Date(booking.event.starts_at) <= now
  );
  const cancelled = bookings.filter((booking) => booking.status === "cancelled");
  const totalSpent = confirmed.reduce(
    (sum, booking) => sum + Number(booking.total_price),
    0
  );
  const nextBooking = upcoming[0];
  const recentActivity = useMemo(
    () =>
      [...bookings]
        .sort((first, second) => new Date(second.booked_at) - new Date(first.booked_at))
        .slice(0, 5),
    [bookings]
  );
  const bookingTabs = [
    { value: "upcoming", label: `Upcoming (${upcoming.length})` },
    { value: "past", label: `Past (${past.length})` },
    { value: "cancelled", label: `Cancelled (${cancelled.length})` },
  ];
  const displayedBookings =
    activeTab === "upcoming"
      ? upcoming
      : activeTab === "past"
        ? past
        : cancelled;

  const cancelBooking = async (bookingId) => {
    setCancellingId(bookingId);
    setActionError(null);
    try {
      const { data } = await api.post(`/bookings/${bookingId}/cancel`);
      setBookings((current) =>
        current.map((booking) => (booking.id === bookingId ? data : booking))
      );
    } catch (requestError) {
      setActionError(
        getApiErrorMessage(requestError, "Could not cancel this booking")
      );
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <section>
      <PageHeading
        eyebrow="Your Riwayaat"
        title="Your dashboard"
        description={`Welcome back${account?.email ? `, ${account.email}` : ""}.`}
      />
      {error && <Toast variant="danger" className="mt-5">{error}</Toast>}
      {actionError && <Toast variant="danger" className="mt-5">{actionError}</Toast>}
      {loading ? (
        <div role="status" className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {[1, 2, 3, 4].map((item) => (
            <Skeleton key={item} className="h-24 rounded-card" />
          ))}
        </div>
      ) : (
        <>
          <section className="mt-7">
            <h2 className="text-xl font-semibold text-content-primary">Your next event</h2>
            {nextBooking ? (
              <div className="mt-3 max-w-3xl">
                <TicketConfirmation booking={nextBooking} />
              </div>
            ) : (
              <EmptyStatePanel
                className="mt-3"
                title="No upcoming bookings"
                description="Browse events to find your next one."
                action={
                  <Link
                    to="/dashboard/discover"
                    className="mt-2 inline-flex min-h-10 items-center rounded-control bg-accent px-4 text-sm font-semibold text-primary-ink hover:bg-accent-hover"
                  >
                    Explore events
                  </Link>
                }
              />
            )}
          </section>

          <div className="mt-7 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label="Upcoming bookings" value={upcoming.length} />
            <StatCard label="Past bookings" value={past.length} />
            <StatCard label="Cancelled bookings" value={cancelled.length} />
            <StatCard
              label="Total spent"
              value={formatPrice(totalSpent)}
              note="Confirmed booking totals"
            />
          </div>

          <section className="mt-8">
            <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="text-xl font-semibold text-content-primary">Your bookings</h2>
                <p className="mt-1 text-sm text-content-secondary">
                  Cancel upcoming bookings before their event starts.
                </p>
              </div>
              <Link
                to="/dashboard/bookings"
                className="text-sm font-semibold text-content-secondary hover:text-content-primary"
              >
                All bookings
              </Link>
            </div>
            <Tabs
              items={bookingTabs}
              value={activeTab}
              onChange={setActiveTab}
              label="Booking status"
            />
            <div role="tabpanel" aria-label={`${activeTab} bookings`} className="mt-4">
              {displayedBookings.length ? (
                <div className="space-y-3">
                  {displayedBookings.map((booking) => {
                    const cancellable =
                      booking.status === "confirmed" &&
                      new Date(booking.event.starts_at) > new Date();
                    return (
                      <article
                        key={booking.id}
                        className="flex flex-wrap items-center justify-between gap-4 border-b border-border py-4 last:border-0"
                      >
                        <div className="min-w-0">
                          <h3 className="truncate font-semibold text-content-primary">
                            {booking.event.name}
                          </h3>
                          <p className="mt-1 text-sm text-content-secondary">
                            {formatDateTime(booking.event.starts_at)} · {booking.event.venue}
                          </p>
                          <p className="mt-1 text-xs text-content-muted">
                            {booking.tickets} ticket(s) · {formatPrice(booking.total_price)}
                          </p>
                        </div>
                        <div className="flex items-center gap-3">
                          <Link
                            to="/dashboard/tickets"
                            className="text-sm font-semibold text-content-secondary hover:text-content-primary"
                          >
                            Ticket
                          </Link>
                          {cancellable && (
                            <Button
                              variant="danger"
                              size="sm"
                              loading={cancellingId === booking.id}
                              onClick={() => cancelBooking(booking.id)}
                            >
                              Cancel
                            </Button>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>
              ) : (
                <EmptyStatePanel
                  title={`No ${activeTab} bookings`}
                  description="Bookings in this category will appear here."
                />
              )}
            </div>
          </section>

          <section className="mt-8">
            <div className="mb-4 flex items-end justify-between gap-3">
              <div>
                <h2 className="text-xl font-semibold text-content-primary">Wishlist</h2>
                <p className="mt-1 text-sm text-content-secondary">Saved events.</p>
              </div>
              <Link
                to="/dashboard/wishlist"
                className="text-sm font-semibold text-content-secondary hover:text-content-primary"
              >
                View wishlist
              </Link>
            </div>
            {wishlistError && <Toast variant="danger">{wishlistError}</Toast>}
            {wishlist.length ? (
              <Rail label="Wishlist events" trackClassName="items-start">
                {wishlist.map((event) => (
                  <div
                    key={event.id}
                    className="w-[68%] max-w-[280px] shrink-0 snap-start sm:w-[42%] lg:w-[30%]"
                  >
                    <EventCard event={event} />
                  </div>
                ))}
              </Rail>
            ) : (
              !wishlistError && (
                <EmptyStatePanel
                  title="Your wishlist is empty"
                  description="Save events to keep them close."
                />
              )
            )}
          </section>

          <section className="mt-8">
            <h2 className="text-xl font-semibold text-content-primary">Recent activity</h2>
            {recentActivity.length ? (
              <ol className="mt-3 divide-y divide-border">
                {recentActivity.map((booking) => (
                  <li key={booking.id} className="flex flex-wrap justify-between gap-2 py-3">
                    <div>
                      <p className="text-sm font-medium text-content-primary">
                        {booking.event.name}
                      </p>
                      <p className="mt-1 text-xs text-content-secondary">
                        Booked {formatDateTime(booking.booked_at)}
                      </p>
                    </div>
                    <span className="text-xs font-semibold capitalize text-content-secondary">
                      {booking.status}
                    </span>
                  </li>
                ))}
              </ol>
            ) : (
              <EmptyStatePanel
                className="mt-3"
                title="No recent activity"
                description="Your booking activity will appear here."
              />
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
      .catch((requestError) => setError(getApiErrorMessage(requestError, "Could not load tickets")))
      .finally(() => setLoading(false));
  }, []);

  return (
    <section>
      <PageHeading
        eyebrow="At the door"
        title="My tickets"
        description="Booking references and event details for your tickets."
      />
      {loading && (
        <div role="status" className="mt-5 grid gap-4">
          <Skeleton className="h-40 rounded-card" />
          <Skeleton className="h-40 rounded-card" />
        </div>
      )}
      {error && <Toast variant="danger" className="mt-5">{error}</Toast>}
      {!loading && !error && !bookings.length && (
        <EmptyStatePanel
          className="mt-5"
          title="No tickets yet"
          description="Confirmed booking tickets will appear here."
        />
      )}
      <div className="mt-5 grid gap-4 lg:grid-cols-2">
        {bookings.map((booking) => (
          <TicketConfirmation key={booking.id} booking={booking} />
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
      setError(getApiErrorMessage(requestError, "Could not load your wishlist"));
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
      setError(getApiErrorMessage(requestError, "Could not remove this event"));
    } finally {
      setRemovingId(null);
    }
  };

  return (
    <section>
      <PageHeading
        eyebrow="Keep close"
        title="Wishlist"
        description="Events you’ve saved for another look."
      />
      {loading && (
        <div role="status" className="mt-5 flex gap-4 overflow-hidden">
          {[1, 2, 3].map((item) => (
            <Skeleton key={item} className="aspect-[4/5] w-56 shrink-0 rounded-card" />
          ))}
        </div>
      )}
      {error && <Toast variant="danger" className="mt-5">{error}</Toast>}
      {!loading && !error && !events.length && (
        <EmptyStatePanel
          className="mt-5"
          title="Your wishlist is empty"
          description="Save events to keep them close."
        />
      )}
      {!loading && !error && events.length > 0 && (
      <Rail label="Wishlist events" className="mt-5" trackClassName="items-start">
        {events.map((event) => (
          <div
            key={event.id}
            className="w-[68%] max-w-[280px] shrink-0 snap-start sm:w-[42%] lg:w-[30%]"
          >
            <EventCard event={event} />
            <Button
              variant="secondary"
              size="sm"
              loading={removingId === event.id}
              onClick={() => remove(event.id)}
              className="mt-2 w-full"
            >
              Remove from wishlist
            </Button>
          </div>
        ))}
      </Rail>
      )}
    </section>
  );
}

export function CustomerNotifications() {
  return (
    <section>
      <PageHeading
        eyebrow="Coming soon"
        title="Notifications"
        description="Notification delivery is not currently supported."
      />
      <EmptyStatePanel
        className="mt-5"
        title="Coming soon"
        description="Email and push notifications are not available in the current account API."
      />
    </section>
  );
}

export function ProfilePage() {
  const [account, setAccount] = useState(null);
  const [error, setError] = useState(null);
  useEffect(() => {
    api.get("/auth/me")
      .then(({ data }) => setAccount(data))
      .catch((requestError) => setError(getApiErrorMessage(requestError, "Could not load profile")));
  }, []);
  return (
    <section>
      <PageHeading
        eyebrow="Profile editing coming soon"
        title="My profile"
        description="Account details currently associated with your Riwayaat login."
      />
      {error && <Toast variant="danger" className="mt-5">{error}</Toast>}
      {!account && !error && <p role="status" className="mt-5 text-sm text-content-secondary">Loading profile…</p>}
      {account && (
        <dl className="mt-5 max-w-2xl divide-y divide-line rounded-xl border border-line bg-surface px-5">
          <ProfileRow label="Email address" value={account.email} />
          <ProfileRow label="Account type" value={account.role} />
          <ProfileRow label="Member since" value={formatDateTime(account.created_at)} />
        </dl>
      )}
      <p className="mt-4 text-sm text-content-secondary">
        Profile editing and password management are coming soon.
      </p>
    </section>
  );
}

function StatCard({ label, value, note }) {
  return (
    <article className="rounded-card border border-border bg-surface p-4">
      <p className="text-sm text-content-secondary">{label}</p>
      <p className="mt-2 text-2xl font-semibold tabular-nums text-content-primary">{value}</p>
      {note && <p className="mt-1 text-xs text-content-muted">{note}</p>}
    </article>
  );
}

function PageHeading({ eyebrow, title, description }) {
  return (
    <>
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-content-secondary">
        {eyebrow}
      </p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight text-content-primary sm:text-4xl">
        {title}
      </h1>
      <p className="mt-2 text-sm text-content-secondary">{description}</p>
    </>
  );
}

function ProfileRow({ label, value }) {
  return <div className="flex flex-wrap justify-between gap-2 py-4"><dt className="text-sm text-muted">{label}</dt><dd className="text-sm font-semibold capitalize text-ink">{value}</dd></div>;
}
