import { useEffect, useState } from 'react';
import { PlusCircle, Users } from 'lucide-react';

import Modal from './Modal.jsx';
import Spinner from './Spinner.jsx';
import { useToast } from '../context/ToastContext';
import { api } from '../lib/api';

const QUICK_AMOUNTS = [10, 25, 50, 100];

export default function AddSeatsModal({ open, event, onClose, onSaved }) {
  const [seats, setSeats] = useState(25);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const toast = useToast();

  useEffect(() => {
    if (open) {
      setSeats(25);
      setError('');
      setSubmitting(false);
    }
  }, [open, event?.id]);

  if (!event) return null;

  const handleSubmit = async (submitEvent) => {
    submitEvent.preventDefault();
    const amount = Number(seats);
    if (!Number.isInteger(amount) || amount < 1) {
      setError('Enter a whole number of at least 1 seat.');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      await api.addSeats(event.id, amount);
      toast.success(`${amount} seats added to ${event.name}.`);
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
      title="Add seats"
      description={`Top up capacity for ${event.name}.`}
      size="sm"
    >
      <div className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 text-sm">
        <span className="flex items-center gap-2 text-slate-400">
          <Users className="h-4 w-4" /> Current availability
        </span>
        <span className="font-display text-lg font-bold text-white">
          {event.seatsAvailable}
        </span>
      </div>

      <form onSubmit={handleSubmit} className="mt-4">
        <label className="label" htmlFor="add-seats">
          Seats to add
        </label>
        <input
          id="add-seats"
          type="number"
          min="1"
          step="1"
          value={seats}
          onChange={(inputEvent) => {
            setSeats(inputEvent.target.value);
            setError('');
          }}
          className="input text-center font-display text-lg font-bold"
        />

        <div className="mt-3 flex flex-wrap gap-2">
          {QUICK_AMOUNTS.map((amount) => (
            <button
              key={amount}
              type="button"
              onClick={() => setSeats(amount)}
              className="rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-1.5 text-xs font-semibold text-slate-300 transition hover:border-brand-400/40 hover:text-white"
            >
              +{amount}
            </button>
          ))}
        </div>

        <p className="mt-3 text-xs text-slate-500">
          New availability will be{' '}
          <span className="font-semibold text-slate-300">
            {event.seatsAvailable + (Number(seats) || 0)} seats
          </span>
          .
        </p>

        {error && (
          <p className="mt-3 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
            {error}
          </p>
        )}

        <div className="mt-5 flex gap-3">
          <button type="button" onClick={onClose} className="btn-secondary flex-1">
            Cancel
          </button>
          <button type="submit" disabled={submitting} className="btn-primary flex-1">
            {submitting ? (
              <Spinner className="h-4 w-4" />
            ) : (
              <PlusCircle className="h-4 w-4" />
            )}
            {submitting ? 'Adding…' : 'Add seats'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
