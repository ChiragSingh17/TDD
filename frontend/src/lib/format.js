const currency = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 2,
  minimumFractionDigits: 0,
});

export const formatPrice = (value) => currency.format(Number(value) || 0);

const pad = (value) => String(value).padStart(2, '0');

export function formatEventDate(dateTime) {
  const date = new Date(dateTime);
  if (Number.isNaN(date.getTime())) {
    return { month: '—', day: '—', weekday: '', time: '', full: 'Date to be announced' };
  }
  return {
    month: date.toLocaleDateString('en-IN', { month: 'short' }).toUpperCase(),
    day: date.toLocaleDateString('en-IN', { day: '2-digit' }),
    weekday: date.toLocaleDateString('en-IN', { weekday: 'short' }),
    time: date.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' }),
    full: date.toLocaleString('en-IN', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    }),
  };
}

export function formatBookedAt(dateTime) {
  const date = new Date(dateTime);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function isPast(dateTime) {
  const time = new Date(dateTime).getTime();
  return Number.isFinite(time) && time <= Date.now();
}

/** Formats an ISO date as a value usable by <input type="datetime-local">. */
export function toDateTimeLocal(dateTime) {
  if (!dateTime) return '';
  const date = new Date(dateTime);
  if (Number.isNaN(date.getTime())) return '';
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
}

export function defaultEventDateTime() {
  const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000);
  tomorrow.setHours(19, 0, 0, 0);
  return toDateTimeLocal(tomorrow);
}

export const CATEGORY_META = {
  concert: {
    label: 'Concert',
    badge: 'bg-fuchsia-500/15 text-fuchsia-300 border border-fuchsia-500/30',
    theme: 'from-fuchsia-500/30 via-purple-500/15 to-transparent',
    dot: 'bg-fuchsia-400',
  },
  conference: {
    label: 'Conference',
    badge: 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/30',
    theme: 'from-cyan-500/30 via-sky-500/15 to-transparent',
    dot: 'bg-cyan-400',
  },
  sports: {
    label: 'Sports',
    badge: 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30',
    theme: 'from-emerald-500/30 via-teal-500/15 to-transparent',
    dot: 'bg-emerald-400',
  },
  theatre: {
    label: 'Theatre',
    badge: 'bg-amber-500/15 text-amber-300 border border-amber-500/30',
    theme: 'from-amber-500/30 via-orange-500/15 to-transparent',
    dot: 'bg-amber-400',
  },
  other: {
    label: 'Other',
    badge: 'bg-slate-500/15 text-slate-300 border border-slate-500/30',
    theme: 'from-slate-500/25 via-slate-500/10 to-transparent',
    dot: 'bg-slate-400',
  },
};

export const CATEGORIES = Object.keys(CATEGORY_META);
