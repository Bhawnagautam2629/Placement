import React, { useCallback, useEffect, useState } from 'react';
import { Calendar, Edit2, Trash2, X, ExternalLink } from 'lucide-react';
import api, { extractErrorMessage } from '../services/api';
import { useToast } from '../context/ToastContext';
import { formatDate, formatDateInput } from '../utils/formatters';
import StatusBadge from './StatusBadge';
import ConfirmModal from './ConfirmModal';
import { DashboardSkeleton, ErrorRetryCard, EmptyState } from './LoadingSkeleton';

export default function InterviewsManager({ isRecruiter = false }) {
  const toast = useToast();
  const [interviews, setInterviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [saving, setSaving] = useState(false);

  const loadInterviews = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/interviews');
      setInterviews(res.data?.data?.interviews || []);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load interviews.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadInterviews();
  }, [loadInterviews]);

  const handleUpdate = async (e) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      await api.put(`/interviews/${editing._id}`, {
        roundName: editing.roundName,
        interviewDate: editing.interviewDate,
        interviewTime: editing.interviewTime,
        interviewMode: editing.interviewMode,
        venue: editing.venue,
        meetingLink: editing.meetingLink,
        instructions: editing.instructions,
        status: editing.status,
        result: editing.result,
      });
      toast.success('Interview schedule updated and student notified.');
      setEditing(null);
      await loadInterviews();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.delete(`/interviews/${deleteTarget._id}`);
      toast.success('Interview removed.');
      setDeleteTarget(null);
      await loadInterviews();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  return (
    <div className="flex flex-col gap-gutter-lg">
      <div>
        <h2 className="font-headline text-headline-md text-navy dark:text-dark-on-surface">
          {isRecruiter ? 'Interview Schedule' : 'Interview Management'}
        </h2>
        <p className="font-body text-body-sm text-light-on-surface-variant">
          Manage scheduled rounds, update interview outcomes, or reschedule candidate slots. Schedule
          new interviews from the Applications page.
        </p>
      </div>

      {loading ? (
        <DashboardSkeleton />
      ) : error ? (
        <ErrorRetryCard message={error} onRetry={loadInterviews} />
      ) : interviews.length === 0 ? (
        <EmptyState
          icon={Calendar}
          title="No interviews scheduled yet"
          description="Schedule candidate interviews from the Applications view."
        />
      ) : (
        <section className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-md shadow-sm overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-light-surface-container-low dark:bg-dark-surface-container-high border-b border-light-outline-variant">
              <tr>
                <th className="px-gutter-md py-gutter-sm font-label text-label-md text-light-on-surface-variant">
                  Candidate
                </th>
                <th className="px-gutter-md py-gutter-sm font-label text-label-md text-light-on-surface-variant">
                  Company &amp; Round
                </th>
                <th className="px-gutter-md py-gutter-sm font-label text-label-md text-light-on-surface-variant">
                  Date &amp; Time
                </th>
                <th className="px-gutter-md py-gutter-sm font-label text-label-md text-light-on-surface-variant">
                  Mode / Link
                </th>
                <th className="px-gutter-md py-gutter-sm font-label text-label-md text-light-on-surface-variant">
                  Status / Result
                </th>
                <th className="px-gutter-md py-gutter-sm font-label text-label-md text-light-on-surface-variant text-right">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
              {interviews.map((iv) => (
                <tr key={iv._id} className="hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high">
                  <td className="px-gutter-md py-gutter-sm">
                    <div className="font-title text-title-md">
                      {iv.applicationId?.studentId?.userId?.fullName || 'Student'}
                    </div>
                    <div className="font-mono text-body-sm text-light-on-surface-variant">
                      {iv.applicationId?.studentId?.rollNumber}
                    </div>
                  </td>
                  <td className="px-gutter-md py-gutter-sm">
                    <div className="font-title text-title-md">
                      {iv.applicationId?.driveId?.companyId?.companyName || 'Company'}
                    </div>
                    <div className="font-body text-body-sm text-light-on-surface-variant">
                      {iv.roundName}
                    </div>
                  </td>
                  <td className="px-gutter-md py-gutter-sm font-body text-body-sm tabular-nums">
                    {formatDate(iv.interviewDate)} · {iv.interviewTime}
                  </td>
                  <td className="px-gutter-md py-gutter-sm font-body text-body-sm">
                    <div>{iv.interviewMode}</div>
                    {iv.meetingLink && (
                      <a
                        href={iv.meetingLink}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-light-primary hover:underline"
                      >
                        Link <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </td>
                  <td className="px-gutter-md py-gutter-sm">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <StatusBadge status={iv.status} />
                      {iv.result !== 'Pending' && <StatusBadge status={iv.result} />}
                    </div>
                  </td>
                  <td className="px-gutter-md py-gutter-sm text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          setEditing({
                            ...iv,
                            interviewDate: formatDateInput(iv.interviewDate),
                          })
                        }
                        className="p-1.5 rounded border border-light-outline-variant hover:bg-light-surface-container"
                        title="Edit Interview"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(iv)}
                        className="p-1.5 rounded bg-danger-container text-on-danger-container hover:bg-danger hover:text-on-danger"
                        title="Delete Interview"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/60 p-4" role="dialog" aria-modal="true">
          <form
            onSubmit={handleUpdate}
            className="bg-light-surface-container-lowest dark:bg-dark-surface-container rounded-md shadow-xl max-w-lg w-full p-gutter-lg flex flex-col gap-gutter-md"
          >
            <div className="flex items-center justify-between border-b border-light-outline-variant pb-2">
              <h3 className="font-headline text-headline-sm">Edit Interview Schedule</h3>
              <button type="button" onClick={() => setEditing(null)}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
              <label className="flex flex-col gap-1 sm:col-span-2">
                <span className="font-label text-label-md">Round Name</span>
                <input
                  type="text"
                  required
                  value={editing.roundName}
                  onChange={(e) => setEditing({ ...editing, roundName: e.target.value })}
                  className="px-3 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-low text-body-md"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md">Date</span>
                <input
                  type="date"
                  required
                  value={editing.interviewDate}
                  onChange={(e) => setEditing({ ...editing, interviewDate: e.target.value })}
                  className="px-3 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-low text-body-md"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md">Time</span>
                <input
                  type="text"
                  required
                  value={editing.interviewTime}
                  onChange={(e) => setEditing({ ...editing, interviewTime: e.target.value })}
                  className="px-3 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-low text-body-md"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md">Status</span>
                <select
                  value={editing.status}
                  onChange={(e) => setEditing({ ...editing, status: e.target.value })}
                  className="px-3 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-low text-body-md"
                >
                  <option value="Scheduled">Scheduled</option>
                  <option value="Rescheduled">Rescheduled</option>
                  <option value="Completed">Completed</option>
                  <option value="Cancelled">Cancelled</option>
                </select>
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md">Result</span>
                <select
                  value={editing.result}
                  onChange={(e) => setEditing({ ...editing, result: e.target.value })}
                  className="px-3 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-low text-body-md"
                >
                  <option value="Pending">Pending</option>
                  <option value="Passed">Passed</option>
                  <option value="Failed">Failed</option>
                </select>
              </label>
              <label className="flex flex-col gap-1 sm:col-span-2">
                <span className="font-label text-label-md">Meeting Link</span>
                <input
                  type="text"
                  value={editing.meetingLink || ''}
                  onChange={(e) => setEditing({ ...editing, meetingLink: e.target.value })}
                  className="px-3 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-low text-body-md"
                />
              </label>
              <label className="flex flex-col gap-1 sm:col-span-2">
                <span className="font-label text-label-md">Venue</span>
                <input
                  type="text"
                  value={editing.venue || ''}
                  onChange={(e) => setEditing({ ...editing, venue: e.target.value })}
                  className="px-3 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-low text-body-md"
                />
              </label>
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-light-outline-variant">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="px-4 py-2 rounded border border-light-outline-variant font-label text-label-md"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 rounded bg-light-primary text-light-on-primary font-label text-label-md"
              >
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Interview?"
        message="Are you sure you want to delete this scheduled interview record?"
        confirmLabel="Delete Interview"
        variant="danger"
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
