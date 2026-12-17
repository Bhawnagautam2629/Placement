import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

export default function NotFoundPage() {
  return (
    <div className="min-h-[70vh] flex flex-col items-center justify-center p-gutter-lg text-center gap-gutter-md">
      <span className="font-headline text-display-lg text-light-primary tabular-nums">404</span>
      <h1 className="font-headline text-headline-lg text-navy dark:text-dark-on-surface">
        Page Not Found
      </h1>
      <p className="font-body text-body-md text-light-on-surface-variant max-w-md">
        The PlaceTrack route you requested does not exist or you do not have access to view it.
      </p>
      <Link
        to="/"
        className="inline-flex items-center gap-2 px-gutter-lg py-gutter-sm rounded bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-royal"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Home
      </Link>
    </div>
  );
}
