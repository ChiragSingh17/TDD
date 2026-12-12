import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CalendarDays,
  Compass,
  ShieldCheck,
  Sparkles,
  Ticket,
  Users,
} from 'lucide-react';

import BookingModal from '../components/BookingModal.jsx';
import EmptyState from '../components/EmptyState.jsx';
import EventCard from '../components/EventCard.jsx';
import SearchFilters, { EMPTY_FILTERS } from '../components/SearchFilters.jsx';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { api } from '../lib/api';

const STATS = [
  { icon: CalendarDays, label: 'Curated events', value: 'Live now' },
  { icon: ShieldCheck, label: 'Secure checkout', value: 'JWT protected' },
  { icon: Users, label: 'Seat tracking', value: 'Real-time' },
];

function EventSkeletons() {
  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: 6 }).map((_, index) => (
        <div key={index} className="card overflow-hidden p-5">
          <div className="skeleton h-16 w-full" />
          <div className="mt-4 flex gap-3">
            <div className="skeleton h-20 w-16" />
            <div className="flex-1 space-y-2">
              <div className="skeleton h-3 w-2/3" />
              <div className="skeleton h-3 w-1/2" />
            </div>
          </div>
          <div className="mt-4 space-y-2">
            <div className="skeleton h-5 w-3/4" />
            <div className="skeleton h-3 w-1/2" />
          </div>
          <div className="skeleton mt-5 h-11 w-full" />
        </div>
      ))}
    </div>
  );
}

export default function HomePage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();

  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [debouncedFilters, setDebouncedFilters] = useState(EMPTY_FILTERS);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedFilters(filters), 350);
    return () => window.clearTimeout(timer);
  }, [filters]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .searchEvents(debouncedFilters)
      .then(({ data }) => {
        if (!active) return;
        setEvents(data);
        setError('');
      })
      .catch((requestError) => {
        if (active) setError(requestError.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [debouncedFilters, refreshKey]);

  const hasFilters = useMemo(
    () => Object.values(filters).some((value) => String(value).trim() !== ''),
    [filters]
  );

  const handleBook = (event) => {
    if (!user) {
      toast.info('Sign in to book your tickets.');
      navigate('/login', { state: { from: { pathname: '/' } } });
      return;
    }
    setSelectedEvent(event);
  };

  const handleBooked = () => {
    setRefreshKey((key) => key + 1);
  };

  return (
    <div>
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-grid opacity-70" />
        <div className="absolute -left-24 top-10 h-80 w-80 rounded-full bg-brand-600/20 blur-3xl animate-float" />
        <div className="absolute -right-16 top-32 h-80 w-80 rounded-full bg-accent-600/15 blur-3xl animate-pulse-slow" />

        <div className="container-page relative pb-16 pt-16 sm:pt-24">
          <div className="mx-auto max-w-3xl text-center">
            <span className="badge border border-white/10 bg-white/[0.05] text-slate-300">
              <Sparkles className="h-3.5 w-3.5 text-accent-300" />
              Live events, zero hassle
            </span>

            <h1 className="mt-6 font-display text-4xl font-bold leading-[1.05] tracking-tight text-white sm:text-6xl">
              Find your next{' '}
              <span className="text-gradient">unforgettable</span> night.
            </h1>

            <p className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-slate-400 sm:text-lg">
              From stadium anthems to sold-out keynotes — discover what&apos;s on and
              lock in your seats in seconds.
            </p>

            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <a href="#events" className="btn-primary w-full px-7 py-3.5 sm:w-auto">
                <Compass className="h-4 w-4" />
                Browse events
              </a>
              {user ? (
                <Link to="/bookings" className="btn-secondary w-full px-7 py-3.5 sm:w-auto">
                  <Ticket className="h-4 w-4" />
                  My bookings
                </Link>
              ) : (
                <Link to="/register" className="btn-secondary w-full px-7 py-3.5 sm:w-auto">
                  Create free account
                </Link>
              )}
            </div>

            <div className="mx-auto mt-12 grid max-w-2xl gap-3 sm:grid-cols-3">
              {STATS.map((stat) => (
                <div
                  key={stat.label}
                  className="glass flex items-center gap-3 rounded-2xl px-4 py-3 text-left"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-500/15">
                    <stat.icon className="h-4 w-4 text-brand-300" />
                  </span>
                  <div>
                    <p className="text-xs font-semibold text-white">{stat.value}</p>
                    <p className="text-[11px] text-slate-500">{stat.label}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section id="events" className="container-page scroll-mt-24 pb-10">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-brand-300">
              What&apos;s on
            </p>
            <h2 className="mt-1.5 font-display text-2xl font-bold text-white sm:text-3xl">
              Upcoming events
            </h2>
          </div>
          <p className="text-sm text-slate-500" aria-live="polite">
            {loading
              ? 'Finding events…'
              : `${events.length} event${events.length === 1 ? '' : 's'} found`}
          </p>
        </div>

        <div className="mt-6">
          <SearchFilters
            filters={filters}
            onChange={setFilters}
            onReset={() => setFilters(EMPTY_FILTERS)}
          />
        </div>

        {error && (
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
            <span>{error}</span>
            <button
              type="button"
              onClick={() => setRefreshKey((key) => key + 1)}
              className="font-semibold underline underline-offset-4"
            >
              Try again
            </button>
          </div>
        )}

        <div className="mt-6">
          {loading ? (
            <EventSkeletons />
          ) : events.length > 0 ? (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {events.map((event, index) => (
                <EventCard
                  key={event.id}
                  event={event}
                  index={index}
                  onBook={handleBook}
                />
              ))}
            </div>
          ) : (
            <EmptyState
              icon={CalendarDays}
              title={hasFilters ? 'No events match those filters' : 'No upcoming events yet'}
              description={
                hasFilters
                  ? 'Try a different category, widen the date range or clear your filters.'
                  : 'New events are added regularly. Check back soon for the next drop.'
              }
              action={
                hasFilters ? (
                  <button
                    type="button"
                    onClick={() => setFilters(EMPTY_FILTERS)}
                    className="btn-secondary mt-2"
                  >
                    Clear filters
                  </button>
                ) : (
                  <Link to="/register" className="btn-primary mt-2">
                    Get notified
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                )
              }
            />
          )}
        </div>
      </section>

      <section className="container-page py-12">
        <div className="relative overflow-hidden rounded-[2rem] border border-white/10 bg-gradient-to-r from-brand-600/25 via-ink-900 to-accent-600/20 p-8 sm:p-12">
          <div className="absolute -right-10 -top-10 h-48 w-48 rounded-full bg-accent-500/25 blur-3xl" />
          <div className="relative flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-accent-300">
                Never miss a drop
              </p>
              <h2 className="mt-2 max-w-lg font-display text-2xl font-bold text-white sm:text-3xl">
                Your next great story is one booking away.
              </h2>
              <p className="mt-2 max-w-lg text-sm text-slate-400">
                Create an account to book, manage and cancel tickets from anywhere.
              </p>
            </div>
            {user ? (
              <Link to="/bookings" className="btn-primary shrink-0 px-7 py-3.5">
                View my bookings
                <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <Link to="/register" className="btn-primary shrink-0 px-7 py-3.5">
                Create an account
                <ArrowRight className="h-4 w-4" />
              </Link>
            )}
          </div>
        </div>
      </section>

      <BookingModal
        event={selectedEvent}
        open={Boolean(selectedEvent)}
        onClose={() => setSelectedEvent(null)}
        onBooked={handleBooked}
      />
    </div>
  );
}
