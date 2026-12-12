import { CalendarClock, MapPin, Ticket, Users } from 'lucide-react';

import { CATEGORY_META, formatEventDate, formatPrice, isPast } from '../lib/format';

export default function EventCard({ event, onBook, index = 0 }) {
  const meta = CATEGORY_META[event.category] || CATEGORY_META.other;
  const date = formatEventDate(event.dateTime);
  const started = isPast(event.dateTime);
  const soldOut = event.seatsAvailable <= 0;
  const disabled = started || soldOut;
  const lowSeats = !soldOut && event.seatsAvailable <= 10;

  return (
    <article
      className="group card relative flex flex-col overflow-hidden transition duration-300 hover:-translate-y-1 hover:border-white/20 hover:shadow-glow animate-fade-up"
      style={{ animationDelay: `${Math.min(index, 8) * 55}ms` }}
    >
      <div className={`relative h-24 overflow-hidden bg-gradient-to-br ${meta.theme}`}>
        <div className="absolute inset-0 bg-grid opacity-50" />
        <span className="absolute left-5 top-4 rounded-lg border border-white/10 bg-ink-950/50 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-300">
          {event.eventCode}
        </span>
        <span className={`badge absolute right-4 top-4 ${meta.badge}`}>
          <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} />
          {meta.label}
        </span>
        {soldOut && (
          <span className="badge absolute bottom-4 right-4 border border-rose-500/30 bg-rose-500/15 text-rose-200">
            Sold out
          </span>
        )}
      </div>

      <div className="relative -mt-10 flex flex-1 flex-col px-5 pb-5">
        <div className="flex items-end gap-3">
          <div className="flex h-20 w-16 flex-col items-center justify-center rounded-2xl border border-white/10 bg-ink-900/95 shadow-lg">
            <span className="text-[10px] font-bold tracking-[0.18em] text-brand-300">
              {date.month}
            </span>
            <span className="font-display text-2xl font-bold leading-none text-white">
              {date.day}
            </span>
          </div>
          <div className="pb-1">
            <p className="flex items-center gap-1.5 text-xs font-medium text-slate-300">
              <CalendarClock className="h-3.5 w-3.5 text-slate-500" />
              {date.weekday} · {date.time}
            </p>
            <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
              <MapPin className="h-3.5 w-3.5" />
              <span className="line-clamp-1">{event.venue}</span>
            </p>
          </div>
        </div>

        <h3 className="mt-4 line-clamp-2 font-display text-lg font-semibold leading-snug text-white">
          {event.name}
        </h3>

        <div className="mt-4 flex items-center justify-between">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500">
              From
            </p>
            <p className="font-display text-xl font-bold text-white">
              {formatPrice(event.ticketPrice)}
            </p>
          </div>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${
              soldOut
                ? 'bg-rose-500/10 text-rose-300'
                : lowSeats
                  ? 'bg-amber-500/10 text-amber-300'
                  : 'bg-emerald-500/10 text-emerald-300'
            }`}
          >
            <Users className="h-3.5 w-3.5" />
            {soldOut ? 'No seats left' : `${event.seatsAvailable} seats left`}
          </span>
        </div>

        <div className="my-4 h-px bg-gradient-to-r from-transparent via-white/10 to-transparent" />

        <button
          type="button"
          onClick={() => onBook(event)}
          disabled={disabled}
          className="btn-primary mt-auto w-full"
        >
          <Ticket className="h-4 w-4" />
          {started ? 'Event started' : soldOut ? 'Sold out' : 'Book tickets'}
        </button>
      </div>
    </article>
  );
}
