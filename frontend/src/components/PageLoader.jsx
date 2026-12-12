import Spinner from './Spinner.jsx';

export default function PageLoader({ label = 'Loading' }) {
  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center gap-3 text-slate-400">
      <Spinner className="h-7 w-7" />
      <p className="text-sm font-medium">{label}…</p>
    </div>
  );
}
