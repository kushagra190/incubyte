import { useEffect, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import api from "../api/client";
import { formatDateTime, formatPrice } from "../utils/format";
import { inputClass, primaryButtonClass, secondaryButtonClass } from "../utils/ui";

export default function CheckoutPage() {
  const { eventId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const stateEvent = location.state?.event;
  const [event, setEvent] = useState(stateEvent ?? null);
  const [tickets, setTickets] = useState(location.state?.tickets ?? 1);
  const [method, setMethod] = useState("upi");
  const [paymentValue, setPaymentValue] = useState("");
  const [loading, setLoading] = useState(!stateEvent);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  useEffect(() => {
    if (stateEvent) return;
    api
      .get(`/events/${eventId}`)
      .then(({ data }) => setEvent(data))
      .catch((requestError) =>
        setError(requestError.response?.data?.detail ?? "Could not load event")
      )
      .finally(() => setLoading(false));
  }, [eventId, stateEvent]);

  const payAndBook = async (submitEvent) => {
    submitEvent.preventDefault();
    setError(null);
    if (method === "upi" && !paymentValue.includes("@")) {
      setError("Enter a valid UPI ID, for example name@upi");
      return;
    }
    if (method === "card" && paymentValue.replace(/\s/g, "").length < 12) {
      setError("Enter a valid card number");
      return;
    }
    setSubmitting(true);
    try {
      await new Promise((resolve) => setTimeout(resolve, 900));
      const { data } = await api.post(`/events/${eventId}/book`, { tickets });
      setSuccess(`Payment successful. ${data.tickets} ticket(s) booked for ${formatPrice(data.total_price)}.`);
    } catch (requestError) {
      setError(requestError.response?.data?.detail ?? "Payment or booking failed");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <main className="mx-auto max-w-4xl px-4 py-12 text-slate-400">Loading checkout…</main>;
  }
  if (!event) {
    return <main className="mx-auto max-w-4xl px-4 py-12 text-rose-300">{error ?? "Event not found"}</main>;
  }

  const total = Number(event.ticket_price) * tickets;

  return (
    <main className="mx-auto max-w-4xl px-4 py-8">
      <button onClick={() => navigate(-1)} className={secondaryButtonClass}>← Back</button>
      <div className="mt-6 grid gap-6 md:grid-cols-[1fr_340px]">
        <form onSubmit={payAndBook} className="rounded-2xl border border-white/10 bg-white/5 p-6">
          <p className="text-xs uppercase tracking-widest text-violet-300">Secure checkout</p>
          <h1 className="mt-1 text-2xl font-bold text-white">Payment</h1>
          <div className="mt-6 grid grid-cols-3 gap-2">
            {[
              ["upi", "UPI"],
              ["card", "Card"],
              ["netbanking", "Net Banking"],
            ].map(([value, label]) => (
              <button
                type="button"
                key={value}
                onClick={() => { setMethod(value); setPaymentValue(""); }}
                className={`rounded-lg border px-3 py-3 text-sm font-medium ${
                  method === value
                    ? "border-violet-400 bg-violet-500/20 text-white"
                    : "border-white/10 text-slate-300 hover:bg-white/5"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          {method !== "netbanking" && (
            <input
              className={`${inputClass} mt-5`}
              value={paymentValue}
              onChange={(change) => setPaymentValue(change.target.value)}
              placeholder={method === "upi" ? "UPI ID (name@upi)" : "Card number"}
              inputMode={method === "card" ? "numeric" : "text"}
              required
            />
          )}
          {method === "netbanking" && (
            <select className={`${inputClass} mt-5`} defaultValue="HDFC Bank">
              <option>HDFC Bank</option>
              <option>ICICI Bank</option>
              <option>State Bank of India</option>
              <option>Axis Bank</option>
            </select>
          )}
          {error && <p className="mt-4 rounded-lg bg-rose-500/10 px-3 py-2 text-sm text-rose-300">{error}</p>}
          {success && (
            <div className="mt-4 rounded-lg bg-emerald-500/10 px-3 py-3 text-sm text-emerald-300">
              <p>{success}</p>
              <button type="button" onClick={() => navigate("/bookings")} className={`${primaryButtonClass} mt-3`}>
                View My Bookings
              </button>
            </div>
          )}
          {!success && (
            <button type="submit" disabled={submitting} className={`${primaryButtonClass} mt-5 w-full`}>
              {submitting ? "Processing payment…" : `Pay ${formatPrice(total)}`}
            </button>
          )}
        </form>
        <aside className="h-fit rounded-2xl border border-white/10 bg-night-900 p-5">
          <p className="text-xs uppercase tracking-widest text-slate-500">{event.event_code}</p>
          <h2 className="mt-1 text-lg font-semibold text-white">{event.name}</h2>
          <p className="mt-2 text-sm text-slate-400">{event.venue}</p>
          <p className="mt-1 text-sm text-slate-400">{formatDateTime(event.starts_at)}</p>
          <label className="mt-5 block text-sm text-slate-400">
            Tickets
            <input
              type="number"
              min="1"
              max={event.seats_available}
              value={tickets}
              onChange={(change) => setTickets(Math.max(1, Math.min(event.seats_available, Number(change.target.value) || 1)))}
              className={`${inputClass} mt-2`}
            />
          </label>
          <div className="mt-5 flex justify-between border-t border-white/10 pt-4">
            <span className="text-sm text-slate-400">Total</span>
            <strong className="text-lg text-violet-300">{formatPrice(total)}</strong>
          </div>
        </aside>
      </div>
    </main>
  );
}
