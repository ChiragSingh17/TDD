import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CalendarClock,
  CalendarDays,
  MapPin,
  Ticket,
  TicketX,
} from 'lucide-react';

import ConfirmDialog from '../components/ConfirmDialog.jsx';
import EmptyState from '../components/EmptyState.jsx';
import PageLoader from '../components/PageLoader.jsx';
import { useToast } from '../context/ToastContext';
import { api } from '../lib/api';
import {
  formatBookedAt,
  formatEventDate,
  formatPrice,
  isPast,
} from '../lib/format';

function StatusPill({ status }) {
  const confirmed = status === 'confirmed';
  return (
    <span
      className={`badge ${
        confirmed
          ? 'border border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
          : 'border border-rose-500/30 bg-rose-500/10 text-rose-300'
      }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${confirmed ? 'bg-emerald-400' : 'bg-rose-400'}`}
      />
      {confirmed ? 'Confirmed' : 'Cancelled'}
    </span>
  );
}

function BookingCard({ booking, onCancel }) {
  const event = booking.event;
  const date = event ? formatEventDate(event.dateTime) : null;
  const cancellable =
    booking.status === 'confirmed' && event && !isPast(event.dateTime);

  return (
    <article className="card overflow-hidden transition hover:border-white/20">
      <div className="flex flex-col gap-5 p-5 lg:flex-row lg:items-center">
        <div className="flex min-w-0 items-center gap-4 lg:w-[38%]">
          <div className="flex h-16 w-14 shrink-0 flex-col items-center justify-center rounded-xl border border-white/10 bg-ink-950">
            <span className="text-[9px] font-bold tracking-[0.18em] text-brand-300">
              {date?.month || '—'}
            </span>
            <span className="font-display text-xl font-bold leading-none text-white">
              {date?.day || '—'}
            </span>
          </div>
          <div className="min-w-0">
            <h3 className="truncate font-display text-base font-semibold text-white">
              {event?.name || 'Event no longer available'}
            </h3>
            {event && (
              <>
                <p className="mt-1 flex items-center gap-1.5 truncate text-xs text-slate-500">
                  <MapPin className="h-3.5 w-3.5 shrink-0" />
                  {event.venue}
                </p>
                <p className="mt-1 flex items-center gap-1.5 truncate text-xs text-slate-500">
                  <CalendarClock className="h-3.5 w-3.5 shrink-0" />
                  {date.full}
                </p>
              </>
            )}
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3 border-t border-white/10 pt-4 text-sm lg:flex-1 lg:border-l lg:border-t-0 lg:pl-5 lg:pt-0">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-500">
              Tickets
            </p>
            <p className="mt-1 font-display text-lg font-semibold text-white">
              {booking.tickets}
            </p>
          </div>
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-500">
              Total paid
            </p>
            <p className="mt-1 font-display text-lg font-semibold text-white">
              {formatPrice(booking.totalPrice)}
            </p>
          </div>
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-500">
              Status
            </p>
            <div className="mt-1">
              <StatusPill status={booking.status} />
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-white/10 pt-4 lg:w-40 lg:flex-col lg:items-end lg:border-l lg:border-t-0 lg:pl-5 lg:pt-0">
          <p className="text-[11px] text-slate-600">
            Booked {formatBookedAt(booking.bookedAt)}
          </p>
          {cancellable ? (
            <button
              type="button"
              onClick={() => onCancel(booking)}
              className="btn-secondary px-3.5 py-2 text-xs"
            >
              <TicketX className="h-3.5 w-3.5" />
              Cancel booking
            </button>
          ) : booking.status === 'cancelled' ? (
            <span className="text-[11px] text-slate-500">Seats released</span>
          ) : null}
        </div>
      </div>
    </article>
  );
}

export default function MyBookingsPage() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelling, setCancelling] = useState(false);
  const toast = useToast();

  const loadBookings = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.myBookings();
      setBookings(data);
      setError('');
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  const handleCancel = async () => {
    if (!cancelTarget) return;
    setCancelling(true);
    try {
      const { data } = await api.cancelBooking(cancelTarget.id);
      setBookings((current) =>
        current.map((booking) => (booking.id === data.id ? data : booking))
      );
      toast.success('Booking cancelled — your seats are back on sale.');
      setCancelTarget(null);
    } catch (requestError) {
      toast.error(requestError.message);
    } finally {
      setCancelling(false);
    }
  };

  const confirmedCount = bookings.filter((booking) => booking.status === 'confirmed').length;

  return (
    <div className="container-page py-10 sm:py-14">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-brand-300">
            Your tickets
          </p>
          <h1 className="mt-1.5 font-display text-3xl font-bold text-white sm:text-4xl">
            My bookings
          </h1>
          <p className="mt-2 text-sm text-slate-400">
            {loading
              ? 'Loading your plans…'
              : `${confirmedCount} active booking${confirmedCount === 1 ? '' : 's'} · ${bookings.length} total`}
          </p>
        </div>
        <Link to="/" className="btn-secondary">
          Browse events
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {error && (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
          <span>{error}</span>
          <button
            type="button"
            onClick={loadBookings}
            className="font-semibold underline underline-offset-4"
          >
            Try again
          </button>
        </div>
      )}

      <div className="mt-8 space-y-4">
        {loading ? (
          <PageLoader label="Fetching your bookings" />
        ) : bookings.length > 0 ? (
          bookings.map((booking) => (
            <BookingCard key={booking.id} booking={booking} onCancel={setCancelTarget} />
          ))
        ) : (
          <EmptyState
            icon={CalendarDays}
            title="No bookings yet"
            description="Once you book an event, your tickets and totals will show up here."
            action={
              <Link to="/" className="btn-primary mt-2">
                <Ticket className="h-4 w-4" />
                Find an event
              </Link>
            }
          />
        )}
      </div>

      <ConfirmDialog
        open={Boolean(cancelTarget)}
        title="Cancel this booking?"
        description={
          cancelTarget
            ? `Your ${cancelTarget.tickets} ticket(s) for ${cancelTarget.event?.name || 'this event'} will be released and the seats returned to sale.`
            : ''
        }
        confirmLabel="Yes, cancel booking"
        cancelLabel="Keep my tickets"
        loading={cancelling}
        onConfirm={handleCancel}
        onClose={() => setCancelTarget(null)}
      />
    </div>
  );
}
