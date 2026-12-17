import React, { useCallback, useEffect, useState } from 'react';
import {
  Search,
  Check,
  Users,
  Award,
  Video,
  ClipboardList,
  X,
  ExternalLink,
} from 'lucide-react';
import api, { extractErrorMessage } from '../../services/api';
import { formatDate, formatPackage } from '../../utils/formatters';
import StatusBadge from '../../components/StatusBadge';
import { DashboardSkeleton, ErrorRetryCard, EmptyState } from '../../components/LoadingSkeleton';

const STEPS = ['Applied', 'Shortlisted', 'Assessment', 'Interview', 'Final'];

function getStepIndex(status) {
  if (status === 'Applied') return 0;
  if (status === 'Shortlisted') return 1;
  if (status === 'Assessment') return 2;
  if (status === 'Interview') return 3;
  return 4; // Selected or Rejected
}

export default function StudentApplicationsPage() {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [activeApp, setActiveApp] = useState(null);
  const [detailModalApp, setDetailModalApp] = useState(null);

  const loadApplications = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/applications/my');
      const list = res.data?.data?.applications || [];
      setApplications(list);
      if (list.length > 0) {
        const preferred =
          list.find((a) => a.status === 'Interview') ||
          list.find((a) => ['Shortlisted', 'Assessment'].includes(a.status)) ||
          list[0];
        setActiveApp(preferred);
      } else {
        setActiveApp(null);
      }
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load applications.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadApplications();
  }, [loadApplications]);

  if (loading) return <DashboardSkeleton />;
  if (error) return <ErrorRetryCard message={error} onRetry={loadApplications} />;

  const counts = {
    All: applications.length,
    Shortlisted: applications.filter((a) =>
      ['Shortlisted', 'Assessment', 'Interview'].includes(a.status)
    ).length,
    Selected: applications.filter((a) => a.status === 'Selected').length,
    Rejected: applications.filter((a) => a.status === 'Rejected').length,
  };

  const filtered = applications.filter((a) => {
    if (statusFilter === 'Shortlisted') {
      if (!['Shortlisted', 'Assessment', 'Interview'].includes(a.status)) return false;
    } else if (statusFilter !== 'All' && a.status !== statusFilter) {
      return false;
    }
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        (a.driveId?.companyId?.companyName || '').toLowerCase().includes(q) ||
        (a.driveId?.jobTitle || '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  const activeIdx = activeApp ? getStepIndex(activeApp.status) : 0;
  const nextInterview = activeApp?.interviews?.find(
    (iv) => iv.status === 'Scheduled' || iv.status === 'Rescheduled'
  );

  return (
    <div className="flex flex-col gap-gutter-lg">
      {/* 4 Summary Cards */}
      <section aria-label="Application summary" className="grid grid-cols-2 lg:grid-cols-4 gap-gutter-lg">
        <article className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-xs">
          <span className="font-label text-label-lg text-light-on-surface-variant">
            Total Applications
          </span>
          <p className="font-headline text-headline-lg text-navy dark:text-dark-on-surface tabular-nums">
            {counts.All}
          </p>
        </article>
        <article className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-xs">
          <span className="font-label text-label-lg text-light-on-surface-variant">
            In Progress / Shortlisted
          </span>
          <p className="font-headline text-headline-lg text-warning tabular-nums">
            {counts.Shortlisted}
          </p>
        </article>
        <article className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-xs">
          <span className="font-label text-label-lg text-light-on-surface-variant">Selected</span>
          <p className="font-headline text-headline-lg text-success tabular-nums">
            {counts.Selected}
          </p>
        </article>
        <article className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-xs">
          <span className="font-label text-label-lg text-light-on-surface-variant">Rejected</span>
          <p className="font-headline text-headline-lg text-danger tabular-nums">
            {counts.Rejected}
          </p>
        </article>
      </section>

      {applications.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title="No applications submitted yet"
          description="Browse eligible placement drives and submit your first application to track its recruitment stages here."
        />
      ) : (
        <>
          {/* Visual Recruitment Progress Stepper + Upcoming Interview Card */}
          {activeApp && (
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-stretch">
              <div className="lg:col-span-8 bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col justify-between gap-gutter-md">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-title text-title-lg text-navy dark:text-dark-on-surface">
                      Recruitment Progress Tracker —{' '}
                      {activeApp.driveId?.companyId?.companyName || 'Company'} (
                      {activeApp.driveId?.jobTitle})
                    </h3>
                    <p className="font-body text-body-sm text-light-on-surface-variant">
                      Current Stage: {activeApp.status}
                      {activeApp.remarks ? ` · ${activeApp.remarks}` : ''}
                    </p>
                  </div>
                  <StatusBadge status={activeApp.status} />
                </div>

                <div className="grid grid-cols-5 gap-gutter-sm items-center pt-gutter-sm">
                  {STEPS.map((step, i) => {
                    const isFinal = i === 4;
                    const label = isFinal
                      ? activeApp.status === 'Selected'
                        ? 'Selected'
                        : activeApp.status === 'Rejected'
                        ? 'Rejected'
                        : 'Selected / Rejected'
                      : step;
                    const completed =
                      i < activeIdx || (isFinal && activeApp.status === 'Selected');
                    const isRejectedFinal = isFinal && activeApp.status === 'Rejected';
                    const isCurrent = i === activeIdx && !isFinal;

                    return (
                      <div key={step} className="flex flex-col items-center gap-gutter-xs text-center">
                        <span
                          className={`w-9 h-9 rounded-full inline-flex items-center justify-center ${
                            isRejectedFinal
                              ? 'bg-danger text-on-danger'
                              : completed
                              ? 'bg-success text-on-success'
                              : isCurrent
                              ? 'bg-royal text-on-royal ring-4 ring-light-primary-container'
                              : 'bg-light-surface-container dark:bg-dark-surface-container-high text-light-outline'
                          }`}
                        >
                          {completed ? (
                            <Check className="w-4 h-4" />
                          ) : isRejectedFinal ? (
                            <X className="w-4 h-4" />
                          ) : isCurrent ? (
                            <Users className="w-4 h-4" />
                          ) : (
                            <Award className="w-4 h-4" />
                          )}
                        </span>
                        <span
                          className={`font-label text-label-sm sm:text-label-md ${
                            isCurrent
                              ? 'text-light-primary dark:text-dark-primary'
                              : completed || isRejectedFinal
                              ? 'text-navy dark:text-dark-on-surface'
                              : 'text-light-on-surface-variant'
                          }`}
                        >
                          {label}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="lg:col-span-4 bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col justify-between gap-gutter-sm">
                <div className="flex items-center justify-between">
                  <h3 className="font-title text-title-lg text-navy dark:text-dark-on-surface">
                    Interview Details
                  </h3>
                  <Video className="w-5 h-5 text-light-primary" />
                </div>
                {nextInterview ? (
                  <>
                    <div className="flex flex-col gap-gutter-xs">
                      <p className="font-title text-title-md text-navy dark:text-dark-on-surface">
                        {activeApp.driveId?.companyId?.companyName} — {nextInterview.roundName}
                      </p>
                      <p className="font-body text-body-sm text-light-on-surface-variant">
                        {formatDate(nextInterview.interviewDate)} · {nextInterview.interviewTime}
                      </p>
                      <p className="font-body text-body-sm text-light-on-surface-variant">
                        Mode: {nextInterview.interviewMode}
                        {nextInterview.venue ? ` (${nextInterview.venue})` : ''}
                      </p>
                    </div>
                    {nextInterview.meetingLink ? (
                      <a
                        href={nextInterview.meetingLink}
                        target="_blank"
                        rel="noreferrer"
                        className="w-full py-gutter-xs px-gutter-md rounded bg-light-primary-container text-light-on-primary-container font-label text-label-md hover:bg-light-primary hover:text-light-on-primary transition-colors text-center inline-flex items-center justify-center gap-1.5"
                      >
                        <span>Join Interview Link</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    ) : (
                      <span className="font-body text-body-sm text-light-on-surface-variant">
                        Venue: {nextInterview.venue || 'Placement Cell'}
                      </span>
                    )}
                  </>
                ) : (
                  <p className="font-body text-body-sm text-light-on-surface-variant">
                    No active interview scheduled for this application yet.
                  </p>
                )}
              </div>
            </section>
          )}

          {/* Filter & Table */}
          <section className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-md shadow-sm overflow-hidden flex flex-col">
            <div className="p-gutter-md border-b border-light-outline-variant dark:border-dark-outline-variant flex flex-wrap items-center justify-between gap-gutter-md">
              <div className="relative flex items-center w-full md:w-80">
                <Search className="w-4 h-4 text-light-outline absolute left-3 pointer-events-none" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search company or role..."
                  className="w-full pl-10 pr-gutter-md py-gutter-xs rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-low text-body-md"
                />
              </div>
              <div className="flex flex-wrap items-center gap-gutter-xs">
                {['All', 'Shortlisted', 'Selected', 'Rejected'].map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setStatusFilter(tab)}
                    className={`px-gutter-md py-gutter-xs rounded font-label text-label-md ${
                      statusFilter === tab
                        ? 'bg-light-primary text-light-on-primary'
                        : 'bg-light-surface-container-low dark:bg-dark-surface-container-high text-light-on-surface-variant hover:bg-light-surface-container'
                    }`}
                  >
                    {tab} ({counts[tab]})
                  </button>
                ))}
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead className="bg-light-surface-container-low dark:bg-dark-surface-container-high border-b border-light-outline-variant dark:border-dark-outline-variant">
                  <tr>
                    <th className="px-gutter-md py-gutter-sm font-label text-label-md text-light-on-surface-variant">
                      Company
                    </th>
                    <th className="px-gutter-md py-gutter-sm font-label text-label-md text-light-on-surface-variant">
                      Job Role
                    </th>
                    <th className="px-gutter-md py-gutter-sm font-label text-label-md text-light-on-surface-variant">
                      Applied Date
                    </th>
                    <th className="px-gutter-md py-gutter-sm font-label text-label-md text-light-on-surface-variant">
                      Current Status
                    </th>
                    <th className="px-gutter-md py-gutter-sm font-label text-label-md text-light-on-surface-variant text-right">
                      Action
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
                  {filtered.map((app) => (
                    <tr
                      key={app._id}
                      onClick={() => setActiveApp(app)}
                      className={`cursor-pointer hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high ${
                        activeApp?._id === app._id
                          ? 'bg-light-tertiary-container/40 dark:bg-dark-primary-container/20'
                          : ''
                      }`}
                    >
                      <td className="px-gutter-md py-gutter-md font-title text-title-md text-navy dark:text-dark-on-surface">
                        {app.driveId?.companyId?.companyName || 'Company'}
                      </td>
                      <td className="px-gutter-md py-gutter-md font-body text-body-md text-light-on-surface-variant">
                        {app.driveId?.jobTitle} ({formatPackage(app.driveId?.salaryPackage)})
                      </td>
                      <td className="px-gutter-md py-gutter-md font-body text-body-md text-light-on-surface-variant tabular-nums">
                        {formatDate(app.appliedAt)}
                      </td>
                      <td className="px-gutter-md py-gutter-md">
                        <StatusBadge status={app.status} />
                      </td>
                      <td className="px-gutter-md py-gutter-md text-right">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setActiveApp(app);
                            setDetailModalApp(app);
                          }}
                          className="px-gutter-md py-gutter-xs rounded border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md hover:bg-light-surface-container-low"
                        >
                          View Application Details
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}

      {/* Application History & Remarks Modal */}
      {detailModalApp && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-navy/60 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant rounded-md shadow-xl max-w-lg w-full p-gutter-lg flex flex-col gap-gutter-md max-h-[85vh] overflow-y-auto">
            <div className="flex items-start justify-between border-b border-light-outline-variant pb-gutter-sm">
              <div>
                <h3 className="font-headline text-headline-sm text-navy dark:text-dark-on-surface">
                  {detailModalApp.driveId?.companyId?.companyName} —{' '}
                  {detailModalApp.driveId?.jobTitle}
                </h3>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  Applied on {formatDate(detailModalApp.appliedAt)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDetailModalApp(null)}
                aria-label="Close application details"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {detailModalApp.remarks && (
              <div className="p-3 rounded bg-light-surface-container-low dark:bg-dark-surface-container-high">
                <span className="font-label text-label-md block mb-1">
                  Recruiter / Admin Remarks
                </span>
                <p className="font-body text-body-md">{detailModalApp.remarks}</p>
              </div>
            )}

            <div>
              <h4 className="font-title text-title-md mb-2">Application Status Timeline</h4>
              <div className="flex flex-col gap-3 border-l-2 border-light-outline-variant pl-4">
                {(detailModalApp.statusHistory || []).map((entry, idx) => (
                  <div key={idx} className="flex flex-col gap-0.5">
                    <div className="flex items-center justify-between gap-2">
                      <StatusBadge status={entry.status} />
                      <span className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
                        {formatDate(entry.changedAt)}
                      </span>
                    </div>
                    {entry.remark && (
                      <p className="font-body text-body-sm text-light-on-surface-variant">
                        {entry.remark}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
