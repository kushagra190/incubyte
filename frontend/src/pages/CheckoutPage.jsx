import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import api from "../api/client";
import TicketConfirmation from "../components/TicketConfirmation";
import { Button } from "../components/ui";
import {
  formatDateTime,
  formatPrice,
  getApiErrorMessage,
} from "../utils/format";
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
  const [booking, setBooking] = useState(null);

  useEffect(() => {
    if (stateEvent) return;
    api
      .get(`/events/${eventId}`)
      .then(({ data }) => setEvent(data))
      .catch((requestError) =>
        setError(getApiErrorMessage(requestError, "Could not load event"))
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
      setBooking(data);
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, "Payment or booking failed"));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <main role="status" className="mx-auto max-w-4xl px-4 py-12 text-muted">Loading checkout…</main>;
  }
  if (!event) {
    return <main role="alert" className="mx-auto max-w-4xl px-4 py-12 text-danger">{error ?? "Event not found"}</main>;
  }

  if (booking) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-12">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-content-secondary">
          Booking confirmed
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-content-primary sm:text-4xl">
          Your ticket is ready
        </h1>
        <p className="mt-2 text-sm text-content-secondary">
          Keep the booking reference available for this event.
        </p>
        <div className="mt-6">
          <TicketConfirmation booking={booking} />
        </div>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link
            to="/bookings"
            className={`${primaryButtonClass} inline-flex`}
          >
            View bookings
          </Link>
          <Link to="/search" className={`${secondaryButtonClass} inline-flex`}>
            Find another event
          </Link>
        </div>
      </main>
    );
  }

  const total = Number(event.ticket_price) * tickets;

  return (
    <main className="mx-auto max-w-4xl px-4 py-8 sm:py-12">
      <button onClick={() => navigate(-1)} className={secondaryButtonClass}>← Back</button>
      <div className="mt-6 grid gap-6 md:grid-cols-[1fr_340px]">
        <form onSubmit={payAndBook} className="rounded-2xl border border-line bg-surface p-5 shadow-soft sm:p-7">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary-text">Secure checkout</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-ink">Payment</h1>
          <div className="mt-6 grid grid-cols-1 gap-2 sm:grid-cols-3">
            {[
              ["upi", "UPI"],
              ["card", "Card"],
              ["netbanking", "Net Banking"],
            ].map(([value, label]) => (
              <button
                type="button"
                key={value}
                onClick={() => { setMethod(value); setPaymentValue(""); }}
                className={`min-h-11 rounded-lg border px-3 py-3 text-sm font-semibold transition-colors ${
                  method === value
                    ? "border-primary bg-accent-soft text-primary-text"
                    : "border-line bg-surface text-muted hover:bg-secondary"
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
          {error && <p role="alert" className="mt-4 rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger">{error}</p>}
          <Button type="submit" loading={submitting} className="mt-5 w-full">
            {submitting ? "Processing payment…" : `Pay ${formatPrice(total)}`}
          </Button>
        </form>
        <aside className="h-fit rounded-2xl border border-line bg-surface p-5 shadow-soft">
          <p className="text-xs font-semibold uppercase tracking-widest text-muted">{event.event_code}</p>
          <h2 className="mt-2 text-xl font-semibold text-ink">{event.name}</h2>
          <p className="mt-2 text-sm text-muted">{event.venue}</p>
          <p className="mt-1 text-sm text-muted">{formatDateTime(event.starts_at)}</p>
          <label className="mt-5 block text-sm font-medium text-ink">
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
          <div className="mt-5 flex justify-between border-t border-line pt-4">
            <span className="text-sm text-muted">Total</span>
            <strong className="text-lg text-primary-text">{formatPrice(total)}</strong>
          </div>
        </aside>
      </div>
    </main>
  );
}
