import React from 'react';
import { AlertTriangle, X } from 'lucide-react';

export default function ConfirmModal({
  open,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'primary',
  loading = false,
  onConfirm,
  onCancel,
}) {
  if (!open) return null;

  const confirmClasses =
    variant === 'danger'
      ? 'bg-danger text-on-danger hover:opacity-90'
      : 'bg-light-primary text-light-on-primary hover:bg-royal';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-navy/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
    >
      <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-md shadow-lg max-w-md w-full p-gutter-lg flex flex-col gap-gutter-md">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            {variant === 'danger' && (
              <span className="w-9 h-9 rounded-full bg-danger-container text-on-danger-container inline-flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </span>
            )}
            <h3
              id="confirm-modal-title"
              className="font-headline text-headline-sm text-navy dark:text-dark-on-surface"
            >
              {title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="text-light-outline hover:text-navy dark:hover:text-dark-on-surface"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
          {message}
        </p>

        <div className="flex items-center justify-end gap-gutter-sm pt-2 border-t border-light-outline-variant dark:border-dark-outline-variant">
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="px-gutter-md py-gutter-sm rounded border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-label text-label-md hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className={`px-gutter-md py-gutter-sm rounded font-label text-label-md transition-colors duration-state-change disabled:opacity-60 ${confirmClasses}`}
          >
            {loading ? 'Processing...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
