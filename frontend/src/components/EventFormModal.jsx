import { useEffect, useState } from 'react';
import { CalendarPlus, Save } from 'lucide-react';

import Modal from './Modal.jsx';
import Spinner from './Spinner.jsx';
import { useToast } from '../context/ToastContext';
import { api } from '../lib/api';
import { CATEGORIES, CATEGORY_META, defaultEventDateTime, toDateTimeLocal } from '../lib/format';

const EMPTY_FORM = {
  eventCode: '',
  name: '',
  venue: '',
  category: 'concert',
  dateTime: '',
  ticketPrice: '',
  seatsAvailable: '',
};

export default function EventFormModal({ open, event, onClose, onSaved }) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const toast = useToast();
  const editing = Boolean(event);

  useEffect(() => {
    if (!open) return;
    setError('');
    setSubmitting(false);
    if (event) {
      setForm({
        eventCode: event.eventCode,
        name: event.name,
        venue: event.venue,
        category: event.category,
        dateTime: toDateTimeLocal(event.dateTime),
        ticketPrice: String(event.ticketPrice),
        seatsAvailable: String(event.seatsAvailable),
      });
    } else {
      setForm({ ...EMPTY_FORM, dateTime: defaultEventDateTime() });
    }
  }, [open, event]);

  const set = (field) => (inputEvent) => {
    setForm((current) => ({ ...current, [field]: inputEvent.target.value }));
    setError('');
  };

  const handleSubmit = async (submitEvent) => {
    submitEvent.preventDefault();
    const date = new Date(form.dateTime);
    if (Number.isNaN(date.getTime())) {
      setError('Choose a valid event date and time.');
      return;
    }
    if (Number(form.seatsAvailable) < 0 || !Number.isInteger(Number(form.seatsAvailable))) {
      setError('Seats must be a whole number of 0 or more.');
      return;
    }

    const payload = {
      eventCode: form.eventCode,
      name: form.name,
      venue: form.venue,
      category: form.category,
      dateTime: date.toISOString(),
      ticketPrice: Number(form.ticketPrice),
      seatsAvailable: Number(form.seatsAvailable),
    };

    setSubmitting(true);
    setError('');
    try {
      if (editing) {
        await api.updateEvent(event.id, payload);
        toast.success('Event updated successfully.');
      } else {
        await api.createEvent(payload);
        toast.success('Event created and published.');
      }
      onSaved?.();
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
      title={editing ? 'Edit event' : 'Create a new event'}
      description={
        editing
          ? 'Changes are live for everyone as soon as you save.'
          : 'Publish a new event to the Eventide catalogue.'
      }
      size="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="event-code">
              Event code
            </label>
            <input
              id="event-code"
              value={form.eventCode}
              onChange={set('eventCode')}
              placeholder="ROCK-2026"
              required
              className="input font-mono uppercase"
            />
            <p className="mt-1.5 text-[11px] text-slate-500">
              Must be unique across all events.
            </p>
          </div>
          <div>
            <label className="label" htmlFor="event-category">
              Category
            </label>
            <select
              id="event-category"
              value={form.category}
              onChange={set('category')}
              className="input"
            >
              {CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {CATEGORY_META[category].label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="label" htmlFor="event-name">
            Event name
          </label>
          <input
            id="event-name"
            value={form.name}
            onChange={set('name')}
            placeholder="Moonlight Music Festival"
            required
            className="input"
          />
        </div>

        <div>
          <label className="label" htmlFor="event-venue">
            Venue
          </label>
          <input
            id="event-venue"
            value={form.venue}
            onChange={set('venue')}
            placeholder="Phoenix Arena, Mumbai"
            required
            className="input"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div className="sm:col-span-3">
            <label className="label" htmlFor="event-datetime">
              Date and time
            </label>
            <input
              id="event-datetime"
              type="datetime-local"
              value={form.dateTime}
              onChange={set('dateTime')}
              required
              className="input [color-scheme:dark]"
            />
          </div>
          <div className="sm:col-span-1">
            <label className="label" htmlFor="event-price">
              Ticket price (₹)
            </label>
            <input
              id="event-price"
              type="number"
              min="0"
              step="0.01"
              value={form.ticketPrice}
              onChange={set('ticketPrice')}
              placeholder="750"
              required
              className="input"
            />
          </div>
          <div className="sm:col-span-1">
            <label className="label" htmlFor="event-seats">
              Seats available
            </label>
            <input
              id="event-seats"
              type="number"
              min="0"
              step="1"
              value={form.seatsAvailable}
              onChange={set('seatsAvailable')}
              placeholder="100"
              required
              className="input"
            />
          </div>
          <div className="flex items-end pb-1 text-[11px] leading-relaxed text-slate-500">
            Use “Add seats” later to top up capacity without editing the event.
          </div>
        </div>

        {error && (
          <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
            {error}
          </p>
        )}

        <div className="flex gap-3 pt-1">
          <button type="button" onClick={onClose} className="btn-secondary flex-1">
            Cancel
          </button>
          <button type="submit" disabled={submitting} className="btn-primary flex-1">
            {submitting ? (
              <Spinner className="h-4 w-4" />
            ) : editing ? (
              <Save className="h-4 w-4" />
            ) : (
              <CalendarPlus className="h-4 w-4" />
            )}
            {submitting ? 'Saving…' : editing ? 'Save changes' : 'Create event'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
