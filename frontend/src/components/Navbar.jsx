import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import {
  CalendarDays,
  LayoutDashboard,
  LogOut,
  Menu,
  Ticket,
  X,
} from 'lucide-react';

import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const navLinkClass = ({ isActive }) =>
  `rounded-lg px-3 py-2 text-sm font-medium transition ${
    isActive
      ? 'bg-white/[0.07] text-white'
      : 'text-slate-400 hover:bg-white/[0.04] hover:text-white'
  }`;

export default function Navbar() {
  const { user, isAdmin, logout } = useAuth();
  const { info } = useToast();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  const handleLogout = () => {
    logout();
    setOpen(false);
    info('You have been signed out.');
    navigate('/');
  };

  const close = () => setOpen(false);

  return (
    <header className="sticky top-0 z-50 border-b border-white/[0.06] bg-ink-950/80 backdrop-blur-xl">
      <div className="container-page flex h-16 items-center justify-between gap-4">
        <Link to="/" className="flex items-center gap-2.5" onClick={close}>
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-accent-500 shadow-glow-sm">
            <Ticket className="h-5 w-5 text-white" />
          </span>
          <span className="font-display text-lg font-bold tracking-tight text-white">
            Eventide
          </span>
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          <NavLink to="/" end className={navLinkClass}>
            Events
          </NavLink>
          {user && (
            <NavLink to="/bookings" className={navLinkClass}>
              My bookings
            </NavLink>
          )}
          {isAdmin && (
            <NavLink to="/admin" className={navLinkClass}>
              Admin
            </NavLink>
          )}
        </nav>

        <div className="hidden items-center gap-2 md:flex">
          {user ? (
            <>
              <div className="flex items-center gap-2.5 rounded-full border border-white/10 bg-white/[0.04] py-1 pl-1 pr-3.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-brand-500 to-accent-500 text-sm font-bold uppercase text-white">
                  {user.name?.charAt(0) || 'U'}
                </span>
                <span className="max-w-[9rem] truncate text-sm font-medium text-slate-200">
                  {user.name}
                </span>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="btn-ghost px-3"
                title="Sign out"
              >
                <LogOut className="h-4 w-4" />
                <span className="sr-only">Sign out</span>
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn-ghost">
                Sign in
              </Link>
              <Link to="/register" className="btn-primary py-2.5">
                Get started
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          className="btn-ghost px-3 md:hidden"
          onClick={() => setOpen((value) => !value)}
          aria-label="Toggle navigation"
          aria-expanded={open}
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {open && (
        <div className="border-t border-white/[0.06] bg-ink-950/95 px-4 pb-5 pt-3 md:hidden">
          <nav className="flex flex-col gap-1">
            <NavLink to="/" end className={navLinkClass} onClick={close}>
              Events
            </NavLink>
            {user && (
              <NavLink to="/bookings" className={navLinkClass} onClick={close}>
                <span className="flex items-center gap-2">
                  <CalendarDays className="h-4 w-4" /> My bookings
                </span>
              </NavLink>
            )}
            {isAdmin && (
              <NavLink to="/admin" className={navLinkClass} onClick={close}>
                <span className="flex items-center gap-2">
                  <LayoutDashboard className="h-4 w-4" /> Admin
                </span>
              </NavLink>
            )}
          </nav>

          <div className="mt-4 border-t border-white/[0.06] pt-4">
            {user ? (
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-brand-500 to-accent-500 text-sm font-bold uppercase text-white">
                    {user.name?.charAt(0) || 'U'}
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-white">{user.name}</p>
                    <p className="text-xs text-slate-500">{user.email}</p>
                  </div>
                </div>
                <button type="button" onClick={handleLogout} className="btn-ghost px-3">
                  <LogOut className="h-4 w-4" />
                  <span className="sr-only">Sign out</span>
                </button>
              </div>
            ) : (
              <div className="flex gap-2">
                <Link to="/login" className="btn-secondary flex-1" onClick={close}>
                  Sign in
                </Link>
                <Link to="/register" className="btn-primary flex-1" onClick={close}>
                  Get started
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
