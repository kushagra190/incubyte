import { useState } from "react";
import api from "../api/client";
import { inputClass, primaryButtonClass, secondaryButtonClass } from "../utils/ui";

const categories = ["concert", "conference", "sports", "theatre", "other"];

function toInputDateTime(iso) {
  if (!iso) {
    return "";
  }
  const date = new Date(iso);
  const pad = (value) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
}

export default function AdminEventForm({ initial, onClose, onSaved }) {
  const isEdit = Boolean(initial?.id);
  const [form, setForm] = useState({
    event_code: initial?.event_code ?? "",
    name: initial?.name ?? "",
    venue: initial?.venue ?? "",
    category: initial?.category ?? "concert",
    starts_at: toInputDateTime(initial?.starts_at),
    ticket_price: initial?.ticket_price ?? "",
    seats_available: initial?.seats_available ?? 0,
  });
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const update = (field) => (event) => setForm({ ...form, [field]: event.target.value });

  const submit = async (submitEvent) => {
    submitEvent.preventDefault();
    setSubmitting(true);
    setError(null);
    const payload = {
      event_code: form.event_code.trim(),
      name: form.name.trim(),
      venue: form.venue.trim(),
      category: form.category,
      starts_at: new Date(form.starts_at).toISOString(),
      ticket_price: Number(form.ticket_price),
      seats_available: Number(form.seats_available),
    };
    try {
      if (isEdit) {
        await api.put(`/events/${initial.id}`, payload);
      } else {
        await api.post("/events", payload);
      }
      onSaved();
    } catch (requestError) {
      const data = requestError.response?.data;
      const first = data?.errors?.[0];
      setError(first ? `${first.field}: ${first.message}` : data?.detail ?? "Save failed");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-night-950/80 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-2xl border border-white/10 bg-night-900 p-6 shadow-velvet">
        <h2 className="bg-gradient-to-r from-indigo-300 via-violet-300 to-purple-300 bg-clip-text text-xl font-bold text-transparent">
          {isEdit ? "Edit event" : "Create event"}
        </h2>
        <form onSubmit={submit} className="mt-5 space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <input
              required
              value={form.event_code}
              onChange={update("event_code")}
              placeholder="Event code (e.g. EVT-2026)"
              className={inputClass}
            />
            <select value={form.category} onChange={update("category")} className={inputClass}>
              {categories.map((category) => (
                <option key={category} value={category} className="bg-night-900 capitalize">
                  {category}
                </option>
              ))}
            </select>
          </div>
          <input
            required
            value={form.name}
            onChange={update("name")}
            placeholder="Event name"
            className={inputClass}
          />
          <input
            required
            value={form.venue}
            onChange={update("venue")}
            placeholder="Venue"
            className={inputClass}
          />
          <label className="block text-xs text-slate-400">
            Date and time
            <input
              required
              type="datetime-local"
              value={form.starts_at}
              onChange={update("starts_at")}
              className={`${inputClass} mt-1`}
            />
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-xs text-slate-400">
              Ticket price
              <input
                required
                type="number"
                min="0.01"
                step="0.01"
                value={form.ticket_price}
                onChange={update("ticket_price")}
                className={`${inputClass} mt-1`}
              />
            </label>
            <label className="block text-xs text-slate-400">
              Seats available
              <input
                required
                type="number"
                min="0"
                step="1"
                value={form.seats_available}
                onChange={update("seats_available")}
                className={`${inputClass} mt-1`}
              />
            </label>
          </div>
          {error && (
            <p className="rounded-lg bg-rose-500/10 px-3 py-2 text-sm text-rose-300">{error}</p>
          )}
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className={secondaryButtonClass}>
              Cancel
            </button>
            <button type="submit" disabled={submitting} className={primaryButtonClass}>
              {submitting ? "Saving…" : isEdit ? "Save changes" : "Create event"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
