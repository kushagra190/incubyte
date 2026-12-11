import { useCallback, useEffect, useState } from "react";
import api from "../api/client";
import AdminEventForm from "../components/AdminEventForm";
import { formatDateTime, formatPrice } from "../utils/format";
import { primaryButtonClass, secondaryButtonClass } from "../utils/ui";

export default function AdminPage() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [seatInputs, setSeatInputs] = useState({});

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { data } = await api.get("/events/search", { params: { limit: 100 } });
      setEvents(data);
    } catch (requestError) {
      setError(requestError.response?.data?.detail ?? "Failed to load events");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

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

  return (
    <main className="mx-auto max-w-6xl px-4 py-8">
      <div className="flex items-center justify-between">
        <h1 className="bg-gradient-to-r from-indigo-300 via-violet-300 to-purple-300 bg-clip-text text-2xl font-bold text-transparent">
          Admin Panel
        </h1>
        <button onClick={openCreate} className={primaryButtonClass}>
          New event
        </button>
      </div>
      {notice && (
        <p className="mt-4 rounded-lg bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300">
          {notice}
        </p>
      )}
      {error && (
        <p className="mt-4 rounded-lg bg-rose-500/10 px-4 py-3 text-sm text-rose-300">{error}</p>
      )}
      {loading && <p className="mt-6 text-sm text-slate-400">Loading events…</p>}
      {!loading && (
        <div className="mt-6 overflow-x-auto rounded-2xl border border-white/10 bg-white/5 backdrop-blur">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead>
              <tr className="border-b border-white/10 text-xs uppercase tracking-widest text-slate-500">
                <th className="px-4 py-3">Code</th>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Price</th>
                <th className="px-4 py-3">Seats</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {events.map((event) => (
                <tr key={event.id} className="border-b border-white/5 last:border-0">
                  <td className="px-4 py-3 font-mono text-xs text-slate-400">
                    {event.event_code}
                  </td>
                  <td className="px-4 py-3 text-white">{event.name}</td>
                  <td className="px-4 py-3 capitalize text-slate-300">{event.category}</td>
                  <td className="px-4 py-3 text-slate-300">{formatDateTime(event.starts_at)}</td>
                  <td className="px-4 py-3 text-violet-300">{formatPrice(event.ticket_price)}</td>
                  <td className="px-4 py-3">
                    <span className="rounded-full bg-gradient-to-r from-velvet-indigo to-velvet-purple px-2 py-0.5 text-xs font-semibold text-white">
                      {event.seats_available}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <button onClick={() => openEdit(event)} className={secondaryButtonClass}>
                        Edit
                      </button>
                      <button
                        onClick={() => remove(event.id)}
                        className="rounded-lg border border-rose-400/30 bg-rose-500/10 px-3 py-1.5 text-xs font-medium text-rose-300 transition hover:bg-rose-500/20"
                      >
                        Delete
                      </button>
                      <input
                        type="number"
                        min="1"
                        step="1"
                        value={seatInputs[event.id] ?? ""}
                        onChange={(change) =>
                          setSeatInputs({ ...seatInputs, [event.id]: change.target.value })
                        }
                        placeholder="+seats"
                        className="w-20 rounded-lg border border-white/10 bg-night-900 px-2 py-1.5 text-xs text-white focus:border-violet-400 focus:outline-none"
                      />
                      <button
                        onClick={() => addSeats(event.id)}
                        className="rounded-lg bg-gradient-to-r from-velvet-indigo to-velvet-purple px-3 py-1.5 text-xs font-semibold text-white transition hover:opacity-90"
                      >
                        Add seats
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {events.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-sm text-slate-400">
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
    </main>
  );
}
