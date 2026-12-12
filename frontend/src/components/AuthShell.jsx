import { Link } from 'react-router-dom';
import { CalendarDays, ShieldCheck, Sparkles, Ticket } from 'lucide-react';

const PERKS = [
  {
    icon: CalendarDays,
    title: 'Curated listings',
    text: 'Concerts, conferences, sport and theatre in one place.',
  },
  {
    icon: ShieldCheck,
    title: 'Secure booking',
    text: 'JWT-protected accounts and instant seat reservation.',
  },
  {
    icon: Ticket,
    title: 'Flexible plans',
    text: 'Cancel before the show starts and get your seats back.',
  },
];

export default function AuthShell({ title, subtitle, children, footer }) {
  return (
    <div className="container-page py-10 lg:py-16">
      <div className="grid items-stretch gap-8 lg:grid-cols-[1.05fr_1fr]">
        <aside className="relative hidden overflow-hidden rounded-[2rem] border border-white/10 bg-gradient-to-br from-brand-600/30 via-ink-900 to-accent-600/20 p-10 lg:flex lg:flex-col">
          <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-brand-500/30 blur-3xl" />
          <div className="absolute -bottom-24 -left-16 h-72 w-72 rounded-full bg-accent-500/20 blur-3xl" />
          <div className="relative flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-accent-500 shadow-glow-sm">
              <Ticket className="h-5 w-5 text-white" />
            </span>
            <span className="font-display text-xl font-bold text-white">Eventide</span>
          </div>

          <div className="relative mt-auto">
            <span className="badge border border-white/10 bg-white/[0.06] text-slate-300">
              <Sparkles className="h-3.5 w-3.5 text-accent-300" />
              Book the moment
            </span>
            <h2 className="mt-5 max-w-md font-display text-4xl font-bold leading-tight text-white">
              Every seat tells a <span className="text-gradient">story.</span>
            </h2>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-slate-300/80">
              One account for every encore, keynote, final whistle and standing ovation.
            </p>

            <ul className="mt-8 space-y-4">
              {PERKS.map((perk) => (
                <li key={perk.title} className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.06]">
                    <perk.icon className="h-4 w-4 text-brand-300" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-white">{perk.title}</p>
                    <p className="text-xs leading-relaxed text-slate-400">{perk.text}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </aside>

        <section className="flex items-center justify-center">
          <div className="w-full max-w-md">
            <div className="card p-6 sm:p-8">
              <h1 className="font-display text-2xl font-bold text-white sm:text-3xl">
                {title}
              </h1>
              <p className="mt-2 text-sm text-slate-400">{subtitle}</p>
              <div className="mt-7">{children}</div>
            </div>
            {footer && <div className="mt-5 text-center text-sm text-slate-400">{footer}</div>}
          </div>
        </section>
      </div>
    </div>
  );
}
