import { CalendarRange, RotateCcw, Search, SlidersHorizontal } from 'lucide-react';

import { CATEGORIES, CATEGORY_META } from '../lib/format';

const EMPTY_FILTERS = {
  name: '',
  venue: '',
  category: '',
  dateFrom: '',
  dateTo: '',
  minPrice: '',
  maxPrice: '',
};

export { EMPTY_FILTERS };

export default function SearchFilters({ filters, onChange, onReset }) {
  const set = (key) => (event) => onChange({ ...filters, [key]: event.target.value });

  return (
    <div className="card p-4 sm:p-5">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center">
        <div className="relative flex-1">
          <Search className="input-icon" />
          <input
            type="search"
            value={filters.name}
            onChange={set('name')}
            placeholder="Search by event name…"
            className="input pl-11"
            aria-label="Search events by name"
          />
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar lg:pb-0">
          <button
            type="button"
            onClick={() => onChange({ ...filters, category: '' })}
            className={`whitespace-nowrap rounded-full px-4 py-2 text-xs font-semibold transition ${
              filters.category === ''
                ? 'bg-gradient-to-r from-brand-500 to-accent-500 text-white shadow-glow-sm'
                : 'border border-white/10 bg-white/[0.04] text-slate-400 hover:text-white'
            }`}
          >
            All
          </button>
          {CATEGORIES.map((category) => (
            <button
              key={category}
              type="button"
              onClick={() => onChange({ ...filters, category })}
              className={`whitespace-nowrap rounded-full px-4 py-2 text-xs font-semibold transition ${
                filters.category === category
                  ? 'bg-gradient-to-r from-brand-500 to-accent-500 text-white shadow-glow-sm'
                  : 'border border-white/10 bg-white/[0.04] text-slate-400 hover:text-white'
              }`}
            >
              {CATEGORY_META[category].label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <div>
          <label className="label" htmlFor="filter-venue">
            Venue
          </label>
          <input
            id="filter-venue"
            value={filters.venue}
            onChange={set('venue')}
            placeholder="Any venue"
            className="input"
          />
        </div>
        <div>
          <label className="label" htmlFor="filter-from">
            From date
          </label>
          <input
            id="filter-from"
            type="date"
            value={filters.dateFrom}
            onChange={set('dateFrom')}
            className="input [color-scheme:dark]"
          />
        </div>
        <div>
          <label className="label" htmlFor="filter-to">
            To date
          </label>
          <input
            id="filter-to"
            type="date"
            value={filters.dateTo}
            onChange={set('dateTo')}
            className="input [color-scheme:dark]"
          />
        </div>
        <div>
          <label className="label" htmlFor="filter-min">
            Min price
          </label>
          <input
            id="filter-min"
            type="number"
            min="0"
            value={filters.minPrice}
            onChange={set('minPrice')}
            placeholder="₹ 0"
            className="input"
          />
        </div>
        <div>
          <label className="label" htmlFor="filter-max">
            Max price
          </label>
          <input
            id="filter-max"
            type="number"
            min="0"
            value={filters.maxPrice}
            onChange={set('maxPrice')}
            placeholder="₹ 10,000"
            className="input"
          />
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <p className="flex items-center gap-1.5 text-xs text-slate-500">
          <SlidersHorizontal className="h-3.5 w-3.5" />
          Filters combine to narrow the list.
        </p>
        <div className="flex items-center gap-3">
          <span className="hidden items-center gap-1.5 text-xs text-slate-600 sm:flex">
            <CalendarRange className="h-3.5 w-3.5" /> Upcoming events only
          </span>
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400 transition hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset
          </button>
        </div>
      </div>
    </div>
  );
}
