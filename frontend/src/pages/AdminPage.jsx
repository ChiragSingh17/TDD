import { useMemo, useState } from 'react';
import { useEffect } from 'react';
import {
  BarChart3,
  CalendarDays,
  CalendarPlus,
  LayoutDashboard,
  Pencil,
  PlusCircle,
  RotateCcw,
  Search,
  Ticket,
  Trash2,
  Users,
} from 'lucide-react';

import AddSeatsModal from '../components/AddSeatsModal.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import EmptyState from '../components/EmptyState.jsx';
import EventFormModal from '../components/EventFormModal.jsx';
import PageLoader from '../components/PageLoader.jsx';
import { useToast } from '../context/ToastContext';
import { api } from '../lib/api';
import {
  CATEGORY_META,
  formatEventDate,
  formatPrice,
  isPast,
} from '../lib/format';

const actionButtonClass =
  'rounded-lg p-2 text-slate-400 transition hover:bg-white/[0.07] hover:text-white';

function StatCard({ icon: Icon, label, value, hint }) {
  return (
    <div className="card p-5">
      <div className="flex items-center justify-between">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-500/15">
          <Icon className="h-5 w-5 text-brand-300" />
        </span>
        {hint && <span className="text-[11px] text-slate-500">{hint}</span>}
      </div>
      <p className="mt-4 font-display text-2xl font-bold text-white">{value}</p>
      <p className="mt-0.5 text-xs text-slate-500">{label}</p>
    </div>
  );
}

export default function AdminPage() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);

  const [formOpen, setFormOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState(null);
  const [seatsEvent, setSeatsEvent] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const toast = useToast();

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .searchEvents({ includePast: 'true' })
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
  }, [refreshKey]);

  const stats = useMemo(() => {
    const upcoming = events.filter((event) => !isPast(event.dateTime));
    const seats = events.reduce((total, event) => total + event.seatsAvailable, 0);
    const soldOut = events.filter((event) => event.seatsAvailable === 0).length;
    return [
      { icon: Ticket, label: 'Total events', value: events.length, hint: 'all time' },
      {
        icon: CalendarDays,
        label: 'Upcoming events',
        value: upcoming.length,
        hint: 'on sale',
      },
      { icon: Users, label: 'Seats available', value: seats, hint: 'across events' },
      { icon: BarChart3, label: 'Sold out', value: soldOut, hint: 'need seats' },
    ];
  }, [events]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return events;
    return events.filter((event) =>
      `${event.name} ${event.eventCode} ${event.venue} ${event.category}`
        .toLowerCase()
        .includes(term)
    );
  }, [events, search]);

  const refresh = () => setRefreshKey((key) => key + 1);

  const openCreate = () => {
    setEditingEvent(null);
    setFormOpen(true);
  };

  const openEdit = (event) => {
    setEditingEvent(event);
    setFormOpen(true);
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.deleteEvent(deleteTarget.id);
      toast.success(`“${deleteTarget.name}” deleted.`);
      setDeleteTarget(null);
      refresh();
    } catch (requestError) {
      toast.error(requestError.message);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="container-page py-10 sm:py-14">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.22em] text-brand-300">
            <LayoutDashboard className="h-3.5 w-3.5" /> Admin
          </p>
          <h1 className="mt-1.5 font-display text-3xl font-bold text-white sm:text-4xl">
            Event control room
          </h1>
          <p className="mt-2 max-w-xl text-sm text-slate-400">
            Create events, adjust capacity and keep the catalogue fresh.
          </p>
        </div>
        <button type="button" onClick={openCreate} className="btn-primary">
          <CalendarPlus className="h-4 w-4" />
          New event
        </button>
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <StatCard key={stat.label} {...stat} />
        ))}
      </div>

      {error && (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
          <span>{error}</span>
          <button
            type="button"
            onClick={refresh}
            className="inline-flex items-center gap-1.5 font-semibold underline underline-offset-4"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Retry
          </button>
        </div>
      )}

      <div className="card mt-6 overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-white/[0.08] p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-xs">
            <Search className="input-icon" />
            <input
              type="search"
              value={search}
              onChange={(inputEvent) => setSearch(inputEvent.target.value)}
              placeholder="Search name, code or venue…"
              className="input pl-11"
              aria-label="Search events"
            />
          </div>
          <p className="text-xs text-slate-500">
            {loading ? 'Loading events…' : `${filtered.length} of ${events.length} events`}
          </p>
        </div>

        {loading ? (
          <PageLoader label="Loading the catalogue" />
        ) : filtered.length === 0 ? (
          <div className="p-4">
            <EmptyState
              icon={Ticket}
              title={events.length === 0 ? 'No events in the catalogue' : 'No matches'}
              description={
                events.length === 0
                  ? 'Create your first event to start selling tickets.'
                  : 'Try a different search term.'
              }
              action={
                events.length === 0 ? (
                  <button type="button" onClick={openCreate} className="btn-primary mt-2">
                    <CalendarPlus className="h-4 w-4" /> Create event
                  </button>
                ) : null
              }
            />
          </div>
        ) : (
          <>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left text-sm">
                <thead className="bg-white/[0.03] text-[10px] uppercase tracking-[0.16em] text-slate-500">
                  <tr>
                    <th className="px-5 py-3 font-semibold">Event</th>
                    <th className="px-3 py-3 font-semibold">Date</th>
                    <th className="px-3 py-3 font-semibold">Category</th>
                    <th className="px-3 py-3 font-semibold">Price</th>
                    <th className="px-3 py-3 font-semibold">Seats</th>
                    <th className="px-5 py-3 text-right font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {filtered.map((event) => {
                    const date = formatEventDate(event.dateTime);
                    const meta = CATEGORY_META[event.category] || CATEGORY_META.other;
                    const ended = isPast(event.dateTime);
                    return (
                      <tr key={event.id} className="transition hover:bg-white/[0.02]">
                        <td className="max-w-[18rem] px-5 py-4">
                          <p className="truncate font-semibold text-white">{event.name}</p>
                          <p className="mt-0.5 truncate text-xs text-slate-500">
                            <span className="font-mono">{event.eventCode}</span> · {event.venue}
                          </p>
                        </td>
                        <td className="whitespace-nowrap px-3 py-4 text-slate-300">
                          <p>
                            {date.weekday}, {date.day} {date.month}
                          </p>
                          <p className="text-xs text-slate-500">
                            {date.time}
                            {ended && <span className="ml-1 text-rose-400">· ended</span>}
                          </p>
                        </td>
                        <td className="px-3 py-4">
                          <span className={`badge ${meta.badge}`}>{meta.label}</span>
                        </td>
                        <td className="whitespace-nowrap px-3 py-4 text-slate-300">
                          {formatPrice(event.ticketPrice)}
                        </td>
                        <td className="px-3 py-4">
                          <span
                            className={`font-display font-semibold ${
                              event.seatsAvailable === 0 ? 'text-rose-300' : 'text-emerald-300'
                            }`}
                          >
                            {event.seatsAvailable}
                          </span>
                        </td>
                        <td className="px-5 py-4">
                          <div className="flex justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => openEdit(event)}
                              className={actionButtonClass}
                              title="Edit event"
                              aria-label={`Edit ${event.name}`}
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setSeatsEvent(event)}
                              className={actionButtonClass}
                              title="Add seats"
                              aria-label={`Add seats to ${event.name}`}
                            >
                              <PlusCircle className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(event)}
                              className="rounded-lg p-2 text-slate-400 transition hover:bg-rose-500/10 hover:text-rose-300"
                              title="Delete event"
                              aria-label={`Delete ${event.name}`}
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <ul className="divide-y divide-white/[0.06] md:hidden">
              {filtered.map((event) => {
                const date = formatEventDate(event.dateTime);
                const meta = CATEGORY_META[event.category] || CATEGORY_META.other;
                return (
                  <li key={event.id} className="p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-white">{event.name}</p>
                        <p className="mt-0.5 truncate text-xs text-slate-500">
                          {event.eventCode} · {event.venue}
                        </p>
                      </div>
                      <span className={`badge shrink-0 ${meta.badge}`}>{meta.label}</span>
                    </div>
                    <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-400">
                      <span>
                        {date.weekday}, {date.day} {date.month} · {date.time}
                      </span>
                      <span>{formatPrice(event.ticketPrice)}</span>
                      <span className={event.seatsAvailable === 0 ? 'text-rose-300' : 'text-emerald-300'}>
                        {event.seatsAvailable} seats
                      </span>
                    </div>
                    <div className="mt-3 flex gap-2">
                      <button
                        type="button"
                        onClick={() => openEdit(event)}
                        className="btn-secondary flex-1 px-3 py-2 text-xs"
                      >
                        <Pencil className="h-3.5 w-3.5" /> Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setSeatsEvent(event)}
                        className="btn-secondary flex-1 px-3 py-2 text-xs"
                      >
                        <PlusCircle className="h-3.5 w-3.5" /> Seats
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(event)}
                        className="btn-secondary px-3 py-2 text-xs text-rose-300 hover:text-rose-200"
                        aria-label={`Delete ${event.name}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </div>

      <EventFormModal
        open={formOpen}
        event={editingEvent}
        onClose={() => {
          setFormOpen(false);
          setEditingEvent(null);
        }}
        onSaved={refresh}
      />

      <AddSeatsModal
        open={Boolean(seatsEvent)}
        event={seatsEvent}
        onClose={() => setSeatsEvent(null)}
        onSaved={refresh}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete this event?"
        description={
          deleteTarget
            ? `“${deleteTarget.name}” and all of its bookings will be permanently deleted. This cannot be undone.`
            : ''
        }
        confirmLabel="Delete event"
        cancelLabel="Keep event"
        loading={deleting}
        onConfirm={handleDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}
