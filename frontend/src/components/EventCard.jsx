import { useState } from "react";
import api from "../api/client";
import { formatDateTime, formatPrice } from "../utils/format";

const categoryStyles = {
  concert: "from-fuchsia-600 to-purple-600",
  conference: "from-indigo-600 to-blue-600",
  sports: "from-emerald-600 to-teal-600",
  theatre: "from-rose-600 to-pink-600",
  other: "from-slate-600 to-slate-500",
};

export default function EventCard({ event, onBooked }) {
  const [tickets, setTickets] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState(null);

  const started = new Date(event.starts_at) <= new Date();
  const soldOut = event.seats_available === 0;
  const disabled = started || soldOut || submitting;

  const book = async () => {
    setSubmitting(true);
    setMessage(null);
    try {
      const { data } = await api.post(`/events/${event.id}/book`, { tickets });
      setMessage({
        kind: "success",
        text: `Booked ${data.tickets} ticket(s) for ${formatPrice(data.total_price)}`,
      });
      setTickets(1);
      onBooked?.();
    } catch (error) {
      setMessage({
        kind: "error",
        text: error.response?.data?.detail ?? "Booking failed, please try again",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <article className="flex flex-col rounded-2xl border border-white/10 bg-white/5 p-5 backdrop-blur transition hover:border-violet-400/40 hover:shadow-velvet">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-widest text-slate-500">{event.event_code}</p>
          <h3 className="mt-1 text-lg font-semibold text-white">{event.name}</h3>
        </div>
        <span
          className={`rounded-full bg-gradient-to-r px-2.5 py-0.5 text-xs font-semibold capitalize text-white ${
            categoryStyles[event.category] ?? categoryStyles.other
          }`}
        >
          {event.category}
        </span>
      </div>
      <dl className="mt-4 space-y-1.5 text-sm text-slate-300">
        <div className="flex justify-between gap-2">
          <dt className="text-slate-500">Venue</dt>
          <dd className="text-right">{event.venue}</dd>
        </div>
        <div className="flex justify-between gap-2">
          <dt className="text-slate-500">Date</dt>
          <dd className="text-right">{formatDateTime(event.starts_at)}</dd>
        </div>
        <div className="flex justify-between gap-2">
          <dt className="text-slate-500">Price</dt>
          <dd className="font-semibold text-violet-300">{formatPrice(event.ticket_price)}</dd>
        </div>
        <div className="flex items-center justify-between gap-2">
          <dt className="text-slate-500">Seats</dt>
          <dd>
            <span
              className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                soldOut
                  ? "bg-rose-500/20 text-rose-300"
                  : "bg-gradient-to-r from-velvet-indigo to-velvet-purple text-white"
              }`}
            >
              {soldOut ? "Sold out" : `${event.seats_available} left`}
            </span>
          </dd>
        </div>
      </dl>
      <div className="mt-4 flex items-center gap-2">
        <input
          type="number"
          min="1"
          max={event.seats_available}
          value={tickets}
          onChange={(change) =>
            setTickets(Math.max(1, Math.floor(Number(change.target.value)) || 1))
          }
          className="w-20 rounded-lg border border-white/10 bg-night-900 px-3 py-2 text-sm text-white focus:border-violet-400 focus:outline-none"
          aria-label="Ticket count"
        />
        <button
          onClick={book}
          disabled={disabled}
          className="flex-1 rounded-lg bg-gradient-to-r from-velvet-indigo via-velvet-violet to-velvet-purple px-3 py-2 text-sm font-semibold text-white shadow-velvet transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {started ? "Started" : soldOut ? "Sold Out" : submitting ? "Booking…" : "Book"}
        </button>
      </div>
      {message && (
        <p
          className={`mt-3 rounded-lg px-3 py-2 text-xs ${
            message.kind === "success"
              ? "bg-emerald-500/10 text-emerald-300"
              : "bg-rose-500/10 text-rose-300"
          }`}
        >
          {message.text}
        </p>
      )}
    </article>
  );
}
