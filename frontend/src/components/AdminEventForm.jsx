import { useState } from "react";
import api from "../api/client";
import PosterImage from "./PosterImage";
import { Button, Input, Modal, Select, Toast } from "./ui";
import { getApiErrorMessage } from "../utils/format";

const categories = [
  ["concert", "Music"],
  ["comedy", "Comedy"],
  ["theatre", "Theatre"],
  ["sports", "Sports"],
  ["workshop", "Workshops"],
  ["festival", "Festivals"],
  ["conference", "Conference"],
  ["other", "Other"],
];

function toInputDateTime(iso) {
  if (!iso) return "";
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
    image_url: initial?.image_url ?? "",
    performer: initial?.performer ?? "",
    description: initial?.description ?? "",
  });
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const update = (field) => (event) => {
    setForm((current) => ({ ...current, [field]: event.target.value }));
  };

  const submit = async (event) => {
    event.preventDefault();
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
      image_url: form.image_url.trim() || null,
      performer: form.performer.trim() || null,
      description: form.description.trim() || null,
    };

    try {
      if (isEdit) {
        await api.put(`/events/${initial.id}`, payload);
      } else {
        await api.post("/events", payload);
      }
      await onSaved();
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, "Could not save event"));
    } finally {
      setSubmitting(false);
    }
  };

  const previewEvent = {
    name: form.name || "Event poster preview",
    category: form.category,
    image_url: form.image_url.trim() || null,
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={isEdit ? "Edit event" : "Create event"}
      className="max-w-4xl"
    >
      <form onSubmit={submit} className="grid gap-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(14rem,0.7fr)]">
        <div className="grid content-start gap-4 sm:grid-cols-2">
          <Input
            label="Event code"
            required
            maxLength={32}
            value={form.event_code}
            onChange={update("event_code")}
            placeholder="EVT-2026"
          />
          <Select
            label="Category"
            value={form.category}
            onChange={update("category")}
          >
            {categories.map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </Select>
          <Input
            label="Event name"
            required
            maxLength={200}
            value={form.name}
            onChange={update("name")}
          />
          <Input
            label="Venue"
            required
            maxLength={200}
            value={form.venue}
            onChange={update("venue")}
          />
          <Input
            label="Date and time"
            required
            type="datetime-local"
            value={form.starts_at}
            onChange={update("starts_at")}
          />
          <Input
            label="Ticket price (₹)"
            required
            type="number"
            min="0.01"
            step="0.01"
            value={form.ticket_price}
            onChange={update("ticket_price")}
          />
          <Input
            label="Seats available"
            required
            type="number"
            min="0"
            step="1"
            value={form.seats_available}
            onChange={update("seats_available")}
          />
          <Input
            label="Performer"
            maxLength={100}
            value={form.performer}
            onChange={update("performer")}
            placeholder="Optional"
          />
          <div className="sm:col-span-2">
            <Input
              label="Poster image URL"
              maxLength={2048}
              value={form.image_url}
              onChange={update("image_url")}
              placeholder="/posters/music.jpg"
              hint="Use a /posters/ path or an http(s) URL you provide."
            />
          </div>
          <label className="grid gap-2 text-sm font-medium text-content-primary sm:col-span-2">
            Short description
            <textarea
              maxLength={2000}
              rows={4}
              value={form.description}
              onChange={update("description")}
              placeholder="Optional event details"
              className="w-full rounded-control border border-border bg-surface px-4 py-3 text-sm text-content-primary placeholder:text-content-muted focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent-soft"
            />
            <span className="text-xs font-normal text-content-muted">
              {form.description.length}/2000 characters
            </span>
          </label>
        </div>

        <aside>
          <p className="mb-2 text-sm font-semibold text-content-primary">
            Poster preview
          </p>
          <div className="relative aspect-[4/5] overflow-hidden rounded-card border border-border bg-surface-raised">
            <PosterImage
              key={`${form.category}:${form.image_url}`}
              event={previewEvent}
              alt={`${previewEvent.name} poster preview`}
              loading="eager"
              className="absolute inset-0 h-full w-full object-cover"
            />
          </div>
        </aside>

        {error && (
          <div className="lg:col-span-2">
            <Toast variant="danger">{error}</Toast>
          </div>
        )}
        <div className="flex flex-wrap justify-end gap-3 lg:col-span-2">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={submitting}>
            {isEdit ? "Save changes" : "Create event"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
