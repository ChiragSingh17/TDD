import { Link } from 'react-router-dom';
import { Ticket } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="mt-20 border-t border-white/[0.06] bg-ink-950/60">
      <div className="container-page flex flex-col items-center justify-between gap-4 py-8 text-sm text-slate-500 sm:flex-row">
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-brand-500 to-accent-500">
            <Ticket className="h-4 w-4 text-white" />
          </span>
          <span className="font-display font-semibold text-slate-300">Eventide</span>
          <span className="hidden text-slate-600 sm:inline">· Book the moment</span>
        </div>
        <div className="flex items-center gap-5">
          <Link to="/" className="transition hover:text-slate-300">
            Events
          </Link>
          <Link to="/bookings" className="transition hover:text-slate-300">
            My bookings
          </Link>
          <span>© {new Date().getFullYear()} Eventide</span>
        </div>
      </div>
    </footer>
  );
}
