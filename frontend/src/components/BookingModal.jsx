import { useEffect, useState } from 'react';
import { Minus, Plus, Ticket } from 'lucide-react';

import Modal from './Modal.jsx';
import Spinner from './Spinner.jsx';
import { api } from '../lib/api';
import { CATEGORY_META, formatEventDate, formatPrice } from '../lib/format';
import { useToast } from '../context/ToastContext';

export default function BookingModal({ event, open, onClose, onBooked }) {
  const [tickets, setTickets] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const toast = useToast();

  useEffect(() => {
    if (open) {
      setTickets(1);
      setError('');
      setSubmitting(false);
    }
  }, [open, event?.id]);

  if (!event) return null;

  const meta = CATEGORY_META[event.category] || CATEGORY_META.other;
  const date = formatEventDate(event.dateTime);
  const maxTickets = Math.max(1, event.seatsAvailable);
  const quantity = Number(tickets) || 0;
  const total = Math.round((event.ticketPrice * quantity + Number.EPSILON) * 100) / 100;

  const change = (next) => {
    const value = Math.min(maxTickets, Math.max(1, next));
    setTickets(value);
    setError('');
  };

  const handleSubmit = async (submitEvent) => {
    submitEvent.preventDefault();
    if (!Number.isInteger(quantity) || quantity < 1) {
      setError('Choose a whole number of at least 1 ticket.');
      return;
    }
    if (quantity > event.seatsAvailable) {
      setError(`Only ${event.seatsAvailable} seat(s) are still available.`);
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      await api.book(event.id, quantity);
      toast.success(
        `${quantity} ticket${quantity > 1 ? 's' : ''} booked for ${event.name}!`
      );
      onBooked?.();
      onClose();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Book your tickets"
      description="Seats are reserved the moment you confirm."
    >
      <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
        <div className="flex items-center gap-3">
          <div className="flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-xl border border-white/10 bg-ink-950">
            <span className="text-[9px] font-bold tracking-widest text-brand-300">
              {date.month}
            </span>
            <span className="font-display text-lg font-bold leading-none text-white">
              {date.day}
            </span>
          </div>
          <div className="min-w-0">
            <p className="truncate font-display text-base font-semibold text-white">
              {event.name}
            </p>
            <p className="mt-0.5 truncate text-xs text-slate-400">
              {date.full} · {event.venue}
            </p>
            <span className={`badge mt-1.5 ${meta.badge}`}>{meta.label}</span>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="mt-5">
        <label className="label" htmlFor="ticket-count">
          Number of tickets
        </label>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => change(quantity - 1)}
            disabled={quantity <= 1}
            className="btn-secondary h-11 w-11 shrink-0 p-0"
            aria-label="Remove one ticket"
          >
            <Minus className="h-4 w-4" />
          </button>
          <input
            id="ticket-count"
            type="number"
            min="1"
            max={maxTickets}
            value={tickets}
            onChange={(inputEvent) => change(Number(inputEvent.target.value))}
            className="input text-center font-display text-lg font-bold"
          />
          <button
            type="button"
            onClick={() => change(quantity + 1)}
            disabled={quantity >= maxTickets}
            className="btn-secondary h-11 w-11 shrink-0 p-0"
            aria-label="Add one ticket"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>
        <p className="mt-2 text-xs text-slate-500">
          {event.seatsAvailable} seat(s) available · maximum {maxTickets} per booking
        </p>

        <dl className="mt-5 space-y-2 rounded-2xl border border-white/10 bg-ink-950/60 p-4 text-sm">
          <div className="flex justify-between text-slate-400">
            <dt>
              {formatPrice(event.ticketPrice)} × {quantity || 0} ticket
              {(quantity || 0) === 1 ? '' : 's'}
            </dt>
            <dd>{formatPrice(total)}</dd>
          </div>
          <div className="flex justify-between border-t border-white/10 pt-3 text-base font-semibold text-white">
            <dt>Total</dt>
            <dd className="font-display">{formatPrice(total)}</dd>
          </div>
        </dl>

        {error && (
          <p className="mt-4 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
            {error}
          </p>
        )}

        <div className="mt-5 flex gap-3">
          <button type="button" onClick={onClose} className="btn-secondary flex-1">
            Cancel
          </button>
          <button type="submit" disabled={submitting} className="btn-primary flex-1">
            {submitting ? <Spinner className="h-4 w-4" /> : <Ticket className="h-4 w-4" />}
            {submitting ? 'Booking…' : 'Confirm booking'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
