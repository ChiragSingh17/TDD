import { Link } from 'react-router-dom';
import { ArrowLeft, Compass } from 'lucide-react';

export default function NotFoundPage() {
  return (
    <div className="container-page flex min-h-[60vh] flex-col items-center justify-center py-20 text-center">
      <p className="font-display text-7xl font-bold text-gradient sm:text-9xl">404</p>
      <h1 className="mt-4 font-display text-2xl font-bold text-white sm:text-3xl">
        This page missed its cue
      </h1>
      <p className="mt-2 max-w-md text-sm text-slate-400">
        The page you are looking for does not exist or has been moved.
      </p>
      <Link to="/" className="btn-primary mt-8">
        <ArrowLeft className="h-4 w-4" />
        Back to events
      </Link>
      <p className="mt-4 flex items-center gap-1.5 text-xs text-slate-600">
        <Compass className="h-3.5 w-3.5" /> Eventide — book the moment
      </p>
    </div>
  );
}
