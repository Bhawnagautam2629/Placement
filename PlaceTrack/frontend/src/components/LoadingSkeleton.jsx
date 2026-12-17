import React from 'react';
import { AlertCircle, RefreshCw, Inbox } from 'lucide-react';

export function DashboardSkeleton() {
  return (
    <div className="flex flex-col gap-gutter-lg animate-pulse" aria-label="Loading content">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-gutter-lg">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="h-32 rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg"
          >
            <div className="h-4 w-28 bg-light-surface-container dark:bg-dark-surface-container-high rounded mb-4" />
            <div className="h-8 w-16 bg-light-surface-container dark:bg-dark-surface-container-high rounded mb-2" />
            <div className="h-3 w-36 bg-light-surface-container dark:bg-dark-surface-container-high rounded" />
          </div>
        ))}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg">
        <div className="lg:col-span-7 h-72 rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant" />
        <div className="lg:col-span-5 h-72 rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant" />
      </div>
    </div>
  );
}

export function ErrorRetryCard({ message, onRetry }) {
  return (
    <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-danger/30 rounded-md p-gutter-xl flex flex-col items-center text-center gap-gutter-md">
      <span className="w-12 h-12 rounded-full bg-danger-container text-on-danger-container inline-flex items-center justify-center">
        <AlertCircle className="w-6 h-6" />
      </span>
      <div className="flex flex-col gap-1 max-w-md">
        <h3 className="font-headline text-headline-sm text-navy dark:text-dark-on-surface">
          Unable to load data
        </h3>
        <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
          {message || 'An unexpected network or server error occurred.'}
        </p>
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-2 px-gutter-md py-gutter-sm rounded bg-light-primary text-light-on-primary font-label text-label-md hover:bg-royal"
        >
          <RefreshCw className="w-4 h-4" />
          Retry Request
        </button>
      )}
    </div>
  );
}

export function EmptyState({ icon: Icon = Inbox, title, description, action }) {
  return (
    <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-xl flex flex-col items-center text-center gap-gutter-sm">
      <span className="w-12 h-12 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high text-light-outline inline-flex items-center justify-center">
        <Icon className="w-6 h-6" />
      </span>
      <h3 className="font-title text-title-lg text-navy dark:text-dark-on-surface">{title}</h3>
      {description && (
        <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-md">
          {description}
        </p>
      )}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}
