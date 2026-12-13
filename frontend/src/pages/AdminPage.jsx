import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import api from "../api/client";
import AdminEventForm from "../components/AdminEventForm";
import { useAuth } from "../context/AuthContext";
import { formatDateTime, formatPrice } from "../utils/format";
import { primaryButtonClass, secondaryButtonClass } from "../utils/ui";

export default function AdminPage({ embedded = false, section = "all" }) {
  const { isAdmin, isManager } = useAuth();
  const showApplications = section !== "events";
  const showEvents = section !== "applications";
  const [events, setEvents] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [managerApplications, setManagerApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [applicationsLoading, setApplicationsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [seatInputs, setSeatInputs] = useState({});
  const [applicationActionId, setApplicationActionId] = useState(null);
  const [searchParams, setSearchParams] = useSearchParams();

  const load = useCallback(async () => {
    if (!showEvents) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const [eventResponse, bookingResponse] = await Promise.all([
        api.get("/events/manage", { params: { limit: 100 } }),
        api.get("/bookings/manage"),
      ]);
      setEvents(eventResponse.data);
      setBookings(bookingResponse.data);
    } catch (requestError) {
      setError(requestError.response?.data?.detail ?? "Failed to load events");
    } finally {
      setLoading(false);
    }
  }, [showEvents]);

  const loadManagerApplications = useCallback(async () => {
    if (!isAdmin || !showApplications) {
      setApplicationsLoading(false);
      return;
    }
    setApplicationsLoading(true);
    try {
      const { data } = await api.get("/auth/manager-applications");
      setManagerApplications(data);
    } catch (requestError) {
      setError(requestError.response?.data?.detail ?? "Failed to load manager applications");
    } finally {
      setApplicationsLoading(false);
    }
  }, [isAdmin, showApplications]);

  useEffect(() => {
    load();
    loadManagerApplications();
  }, [load, loadManagerApplications]);

  useEffect(() => {
    if (searchParams.get("create") === "1") {
      setEditing(null);
      setFormOpen(true);
      const nextParams = new URLSearchParams(searchParams);
      nextParams.delete("create");
      setSearchParams(nextParams, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const reviewManagerApplication = async (applicationId, approve) => {
    setApplicationActionId(applicationId);
    setError(null);
    setNotice(null);
    try {
      if (approve) {
        await api.post(`/auth/manager-applications/${applicationId}/approve`);
        setNotice("Manager account approved");
      } else {
        await api.delete(`/auth/manager-applications/${applicationId}`);
        setNotice("Manager request declined");
      }
      await loadManagerApplications();
    } catch (requestError) {
      setError(requestError.response?.data?.detail ?? "Could not update manager request");
    } finally {
      setApplicationActionId(null);
    }
  };

  const remove = async (eventId) => {
    if (!window.confirm("Delete this event?")) {
      return;
    }
    setError(null);
    setNotice(null);
    try {
      await api.delete(`/events/${eventId}`);
      setNotice("Event deleted");
      await load();
    } catch (requestError) {
      setError(requestError.response?.data?.detail ?? "Delete failed");
    }
  };

  const addSeats = async (eventId) => {
    const seats = Number(seatInputs[eventId]);
    setError(null);
    setNotice(null);
    if (!Number.isInteger(seats) || seats < 1) {
      setError("Seats must be a positive integer");
      return;
    }
    try {
      await api.post(`/events/${eventId}/add-seats`, { seats });
      setSeatInputs({ ...seatInputs, [eventId]: "" });
      setNotice(`Added ${seats} seat(s)`);
      await load();
    } catch (requestError) {
      setError(requestError.response?.data?.detail ?? "Could not add seats");
    }
  };

  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };

  const openEdit = (event) => {
    setEditing(event);
    setFormOpen(true);
  };

  const onSaved = async () => {
    setFormOpen(false);
    setEditing(null);
    setNotice("Event saved");
    await load();
  };

  const confirmedTicketsByEvent = new Map();
  const bookingsByEvent = new Map();
  for (const booking of bookings) {
    bookingsByEvent.set(
      booking.event.id,
      (bookingsByEvent.get(booking.event.id) ?? 0) + 1
    );
    if (booking.status === "confirmed") {
      confirmedTicketsByEvent.set(
        booking.event.id,
        (confirmedTicketsByEvent.get(booking.event.id) ?? 0) + booking.tickets
      );
    }
  }

  return (
    <main className={embedded ? "py-2" : "mx-auto max-w-6xl px-4 py-8 sm:py-12"}>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary-text">
            {section === "applications" ? "Access control" : isManager ? "Event manager" : "Riwayaat administration"}
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-ink">
            {section === "applications" ? "Manager applications" : isManager ? "Manage events" : "Event management"}
          </h1>
        </div>
        {showEvents && (
          <button onClick={openCreate} className={primaryButtonClass}>
            New event
          </button>
        )}
      </div>
      {notice && (
        <p role="status" className="mt-4 rounded-lg bg-success-soft px-4 py-3 text-sm text-success">
          {notice}
        </p>
      )}
      {error && (
        <p role="alert" className="mt-4 rounded-lg bg-danger-soft px-4 py-3 text-sm text-danger">{error}</p>
      )}
      {isAdmin && showApplications && (
        <section className="mt-8">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h2 className="text-xl font-semibold text-ink">Manager access requests</h2>
              <p className="mt-1 text-sm text-muted">Review requests before granting event-management access.</p>
            </div>
            <span className="rounded-full bg-secondary px-3 py-1 text-xs font-semibold text-ink">
              {managerApplications.length} pending
            </span>
          </div>
          {applicationsLoading ? (
            <p role="status" className="mt-4 text-sm text-muted">Loading access requests…</p>
          ) : managerApplications.length === 0 ? (
            <p className="mt-4 rounded-xl border border-line bg-surface px-4 py-5 text-sm text-muted">
              No manager access requests are waiting for review.
            </p>
          ) : (
            <div className="mt-4 grid gap-3 md:grid-cols-2">
              {managerApplications.map((application) => (
                <article key={application.id} className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-line bg-surface p-4 shadow-soft">
                  <div>
                    <p className="font-semibold text-ink">{application.email}</p>
                    <p className="mt-1 text-xs text-muted">
                      Requested {formatDateTime(application.created_at)}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => reviewManagerApplication(application.id, false)}
                      disabled={applicationActionId === application.id}
                      className="rounded-lg bg-danger-soft px-3 py-2 text-sm font-semibold text-danger transition-colors hover:bg-danger hover:text-white disabled:opacity-50"
                    >
                      Decline
                    </button>
                    <button
                      onClick={() => reviewManagerApplication(application.id, true)}
                      disabled={applicationActionId === application.id}
                      className={primaryButtonClass}
                    >
                      {applicationActionId === application.id ? "Saving…" : "Approve"}
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}
      {showEvents && (
        <>
      {loading && <p role="status" className="mt-6 text-sm text-muted">Loading events…</p>}
      {!loading && (
        <div className="mt-6 overflow-x-auto rounded-2xl border border-line bg-surface shadow-soft">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead>
              <tr className="border-b border-line bg-canvas text-xs uppercase tracking-widest text-muted">
                <th className="px-4 py-3">Code</th>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Price</th>
                <th className="px-4 py-3">Sold / capacity</th>
                <th className="px-4 py-3">Available</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {events.map((event) => (
                <tr key={event.id} className="border-b border-line last:border-0 hover:bg-canvas">
                  <td className="px-4 py-3 font-mono text-xs text-muted">
                    {event.event_code}
                  </td>
                  <td className="px-4 py-3 font-medium text-ink">
                    {event.name}
                    <span className="mt-1 block text-xs font-normal text-muted">{event.venue}</span>
                  </td>
                  <td className="px-4 py-3 capitalize text-muted">{event.category}</td>
                  <td className="px-4 py-3 text-muted">{formatDateTime(event.starts_at)}</td>
                  <td className="px-4 py-3 font-semibold text-primary-text">{formatPrice(event.ticket_price)}</td>
                  <td className="px-4 py-3">
                    <span className="font-medium text-ink">
                      {confirmedTicketsByEvent.get(event.id) ?? 0} / {(confirmedTicketsByEvent.get(event.id) ?? 0) + event.seats_available}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span className="rounded-full bg-secondary px-2.5 py-1 text-xs font-semibold text-ink">
                      {event.seats_available}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-muted">
                    {new Date(event.starts_at) > new Date() ? "Upcoming" : "Past start time"}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <button onClick={() => openEdit(event)} className={secondaryButtonClass}>
                        Edit
                      </button>
                      {bookingsByEvent.get(event.id) ? (
                        <span
                          tabIndex={0}
                          title="This event cannot be deleted because it has booking records."
                          aria-label="Delete unavailable: this event has booking records."
                          className="cursor-not-allowed"
                        >
                          <button
                            type="button"
                            disabled
                            aria-describedby={`delete-event-${event.id}-help`}
                            className="rounded-lg bg-danger-soft px-3 py-2 text-xs font-semibold text-danger opacity-50"
                          >
                            Delete
                          </button>
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => remove(event.id)}
                          className="rounded-lg bg-danger-soft px-3 py-2 text-xs font-semibold text-danger transition-colors hover:bg-danger hover:text-white"
                        >
                          Delete
                        </button>
                      )}
                      {bookingsByEvent.get(event.id) > 0 && (
                        <span
                          id={`delete-event-${event.id}-help`}
                          className="sr-only"
                        >
                          This event cannot be deleted because it has booking records.
                        </span>
                      )}
                      <input
                        type="number"
                        min="1"
                        step="1"
                        value={seatInputs[event.id] ?? ""}
                        onChange={(change) =>
                          setSeatInputs({ ...seatInputs, [event.id]: change.target.value })
                        }
                        placeholder="+seats"
                        className="w-20 rounded-lg border border-line bg-surface px-2 py-2 text-xs text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-accent-soft"
                      />
                      <button
                        onClick={() => addSeats(event.id)}
                        className="rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-primary-ink transition-colors hover:bg-primary-hover hover:text-white"
                      >
                        Add seats
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {events.length === 0 && (
                <tr>
                  <td colSpan={9} className="px-4 py-8 text-center text-sm text-muted">
                    No events yet. Create the first one.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
      {formOpen && (
        <AdminEventForm
          initial={editing}
          onClose={() => {
            setFormOpen(false);
            setEditing(null);
          }}
          onSaved={onSaved}
        />
      )}
        </>
      )}
    </main>
  );
}
