import React from 'react';
import { CheckCircle2, Clock, XCircle, Calendar, Sparkles } from 'lucide-react';

const STATUS_MAP = {
  Eligible: {
    classes: 'bg-success-container text-on-success-container',
    Icon: CheckCircle2,
  },
  Selected: {
    classes: 'bg-success-container text-on-success-container',
    Icon: CheckCircle2,
  },
  Active: {
    classes: 'bg-success-container text-on-success-container',
    Icon: CheckCircle2,
  },
  Confirmed: {
    classes: 'bg-success-container text-on-success-container',
    Icon: CheckCircle2,
  },
  Passed: {
    classes: 'bg-success-container text-on-success-container',
    Icon: CheckCircle2,
  },
  Completed: {
    classes: 'bg-success-container text-on-success-container',
    Icon: CheckCircle2,
  },
  Applied: {
    classes: 'bg-light-primary-container text-light-on-primary-container',
    Icon: Clock,
  },
  Pending: {
    classes: 'bg-warning-container text-on-warning-container',
    Icon: Clock,
  },
  Shortlisted: {
    classes: 'bg-warning-container text-on-warning-container',
    Icon: Sparkles,
  },
  Assessment: {
    classes: 'bg-light-primary-container text-light-on-primary-container',
    Icon: Clock,
  },
  Interview: {
    classes: 'bg-warning-container text-on-warning-container',
    Icon: Calendar,
  },
  Scheduled: {
    classes: 'bg-light-primary-container text-light-on-primary-container',
    Icon: Calendar,
  },
  Rescheduled: {
    classes: 'bg-warning-container text-on-warning-container',
    Icon: Calendar,
  },
  'Closing Soon': {
    classes: 'bg-warning-container text-on-warning-container',
    Icon: Clock,
  },
  'Not Eligible': {
    classes: 'bg-danger-container text-on-danger-container',
    Icon: XCircle,
  },
  Rejected: {
    classes: 'bg-danger-container text-on-danger-container',
    Icon: XCircle,
  },
  Closed: {
    classes: 'bg-danger-container text-on-danger-container',
    Icon: XCircle,
  },
  Cancelled: {
    classes: 'bg-danger-container text-on-danger-container',
    Icon: XCircle,
  },
  Failed: {
    classes: 'bg-danger-container text-on-danger-container',
    Icon: XCircle,
  },
  Archived: {
    classes: 'bg-light-secondary-container text-light-on-secondary-container',
    Icon: Clock,
  },
};

export default function StatusBadge({ status, showIcon = true, className = '' }) {
  const cfg = STATUS_MAP[status] || {
    classes: 'bg-light-secondary-container text-light-on-secondary-container',
    Icon: Clock,
  };
  const { Icon } = cfg;

  return (
    <span
      role="status"
      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-label text-label-md shrink-0 ${cfg.classes} ${className}`}
    >
      {showIcon && <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />}
      <span>{status}</span>
    </span>
  );
}
