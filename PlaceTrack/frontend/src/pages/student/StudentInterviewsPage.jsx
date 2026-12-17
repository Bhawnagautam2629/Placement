import React, { useCallback, useEffect, useState } from 'react';
import { Calendar, Clock, MapPin, Video, ExternalLink } from 'lucide-react';
import api, { extractErrorMessage } from '../../services/api';
import { formatDate } from '../../utils/formatters';
import StatusBadge from '../../components/StatusBadge';
import { DashboardSkeleton, ErrorRetryCard, EmptyState } from '../../components/LoadingSkeleton';

export default function StudentInterviewsPage() {
  const [interviews, setInterviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [view, setView] = useState('upcoming');

  const loadInterviews = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/interviews/my');
      setInterviews(res.data?.data?.interviews || []);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load interview schedule.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadInterviews();
  }, [loadInterviews]);

  if (loading) return <DashboardSkeleton />;
  if (error) return <ErrorRetryCard message={error} onRetry={loadInterviews} />;

  const upcoming = interviews.filter((i) => ['Scheduled', 'Rescheduled'].includes(i.status));
  const completed = interviews.filter((i) => ['Completed', 'Cancelled'].includes(i.status));
  const shown = view === 'upcoming' ? upcoming : completed;

  return (
    <div className="flex flex-col gap-gutter-lg">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-headline text-headline-md text-navy dark:text-dark-on-surface">
            Interview Schedule
          </h2>
          <p className="font-body text-body-md text-light-on-surface-variant">
            View upcoming interview rounds, meeting links, venues, and past results.
          </p>
        </div>

        <div className="flex items-center gap-gutter-xs p-1 rounded bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant">
          <button
            type="button"
            onClick={() => setView('upcoming')}
            className={`px-gutter-md py-gutter-xs rounded font-label text-label-md ${
              view === 'upcoming'
                ? 'bg-light-primary text-light-on-primary'
                : 'text-light-on-surface-variant'
            }`}
          >
            Upcoming ({upcoming.length})
          </button>
          <button
            type="button"
            onClick={() => setView('completed')}
            className={`px-gutter-md py-gutter-xs rounded font-label text-label-md ${
              view === 'completed'
                ? 'bg-light-primary text-light-on-primary'
                : 'text-light-on-surface-variant'
            }`}
          >
            Completed / Past ({completed.length})
          </button>
        </div>
      </div>

      {shown.length === 0 ? (
        <EmptyState
          icon={Calendar}
          title={view === 'upcoming' ? 'No upcoming interviews' : 'No completed interviews yet'}
          description="Scheduled interview rounds from recruiters and the Placement Cell will appear here."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg">
          {shown.map((iv) => (
            <article
              key={iv._id}
              className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col justify-between gap-gutter-md"
            >
              <div className="flex flex-col gap-gutter-sm">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-title text-title-lg text-navy dark:text-dark-on-surface">
                      {iv.applicationId?.driveId?.companyId?.companyName || 'Company'}
                    </h3>
                    <p className="font-body text-body-md text-light-on-surface-variant">
                      {iv.applicationId?.driveId?.jobTitle} · <strong>{iv.roundName}</strong>
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge status={iv.status} />
                    {iv.result && iv.result !== 'Pending' && <StatusBadge status={iv.result} />}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-gutter-sm text-body-sm pt-2">
                  <div className="flex items-center gap-1.5 text-light-on-surface-variant">
                    <Calendar className="w-4 h-4 text-light-primary" />
                    <span className="tabular-nums">{formatDate(iv.interviewDate)}</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-light-on-surface-variant">
                    <Clock className="w-4 h-4 text-light-primary" />
                    <span>{iv.interviewTime}</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-light-on-surface-variant col-span-2">
                    {iv.interviewMode === 'Online' ? (
                      <Video className="w-4 h-4 text-light-primary" />
                    ) : (
                      <MapPin className="w-4 h-4 text-light-primary" />
                    )}
                    <span>
                      Mode: <strong>{iv.interviewMode}</strong>
                      {iv.venue ? ` · Venue: ${iv.venue}` : ''}
                    </span>
                  </div>
                </div>

                {iv.instructions && (
                  <div className="p-gutter-sm rounded bg-light-surface-container-low dark:bg-dark-surface-container-high text-body-sm text-light-on-surface-variant">
                    <strong>Instructions:</strong> {iv.instructions}
                  </div>
                )}
              </div>

              {iv.meetingLink && iv.status !== 'Cancelled' && (
                <div className="pt-gutter-sm border-t border-light-outline-variant flex justify-end">
                  <a
                    href={iv.meetingLink}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-gutter-md py-gutter-xs rounded bg-light-primary text-light-on-primary font-label text-label-md hover:bg-royal"
                  >
                    <span>Join Meeting</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
