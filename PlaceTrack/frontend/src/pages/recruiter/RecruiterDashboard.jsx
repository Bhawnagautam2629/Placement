import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Building2, Briefcase, Users, Sparkles, Calendar, BadgeCheck } from 'lucide-react';
import api, { extractErrorMessage } from '../../services/api';
import { formatDate, formatPackage } from '../../utils/formatters';
import StatusBadge from '../../components/StatusBadge';
import { DashboardSkeleton, ErrorRetryCard } from '../../components/LoadingSkeleton';

export default function RecruiterDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/recruiter/dashboard');
      setData(res.data?.data || null);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load recruiter dashboard.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  if (loading) return <DashboardSkeleton />;
  if (error) return <ErrorRetryCard message={error} onRetry={loadDashboard} />;

  const m = data?.metrics || {};
  const company = data?.companies?.[0];

  return (
    <div className="flex flex-col gap-gutter-lg">
      {/* Assigned Company Profile Card */}
      <section className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <span className="w-11 h-11 rounded bg-light-primary-container text-light-on-primary-container inline-flex items-center justify-center shrink-0">
            <Building2 className="w-5 h-5" />
          </span>
          <div>
            <h2 className="font-headline text-headline-md text-navy dark:text-dark-on-surface">
              {company ? company.companyName : 'Recruiter Workspace'}
            </h2>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              {company
                ? `${company.industry} · ${company.location} · ${company.contactEmail}`
                : 'No company assigned yet. Contact the Placement Cell Administrator.'}
            </p>
          </div>
        </div>
        <Link
          to="/recruiter/drives"
          className="px-gutter-md py-gutter-sm rounded bg-light-primary text-light-on-primary font-label text-label-md hover:bg-royal w-fit"
        >
          Manage My Drives
        </Link>
      </section>

      {/* KPI Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-gutter-md">
        <article className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant rounded-md p-gutter-lg shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="font-label text-label-md text-light-on-surface-variant">
              Active Openings
            </span>
            <Briefcase className="w-4 h-4 text-light-primary" />
          </div>
          <p className="font-headline text-headline-lg tabular-nums">{m.activeOpenings || 0}</p>
        </article>

        <article className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant rounded-md p-gutter-lg shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="font-label text-label-md text-light-on-surface-variant">
              Total Applicants
            </span>
            <Users className="w-4 h-4 text-light-primary" />
          </div>
          <p className="font-headline text-headline-lg tabular-nums">{m.totalApplicants || 0}</p>
        </article>

        <article className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant rounded-md p-gutter-lg shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="font-label text-label-md text-light-on-surface-variant">
              Shortlisted
            </span>
            <Sparkles className="w-4 h-4 text-warning" />
          </div>
          <p className="font-headline text-headline-lg text-warning tabular-nums">
            {m.shortlistedCandidates || 0}
          </p>
        </article>

        <article className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant rounded-md p-gutter-lg shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="font-label text-label-md text-light-on-surface-variant">
              Interviews
            </span>
            <Calendar className="w-4 h-4 text-royal" />
          </div>
          <p className="font-headline text-headline-lg tabular-nums">
            {m.scheduledInterviews || 0}
          </p>
        </article>

        <article className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant rounded-md p-gutter-lg shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="font-label text-label-md text-light-on-surface-variant">
              Selected
            </span>
            <BadgeCheck className="w-4 h-4 text-success" />
          </div>
          <p className="font-headline text-headline-lg text-success tabular-nums">
            {m.selectedCandidates || 0}
          </p>
        </article>
      </section>

      {/* Recent Applicants & Upcoming Interviews */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg">
        <div className="lg:col-span-7 bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant rounded-md shadow-sm overflow-hidden">
          <div className="px-gutter-lg py-gutter-md border-b border-light-outline-variant flex items-center justify-between">
            <h3 className="font-headline text-headline-sm">Recent Applicants</h3>
            <Link to="/recruiter/applications" className="font-label text-label-md text-light-primary hover:underline">
              Review All
            </Link>
          </div>
          {!data?.recentApplications?.length ? (
            <p className="p-gutter-lg text-center text-light-on-surface-variant">
              No applicants yet for your drives.
            </p>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead className="bg-light-surface-container-low dark:bg-dark-surface-container-high border-b border-light-outline-variant">
                <tr>
                  <th className="px-gutter-md py-gutter-sm font-label text-label-md">Student</th>
                  <th className="px-gutter-md py-gutter-sm font-label text-label-md">Drive</th>
                  <th className="px-gutter-md py-gutter-sm font-label text-label-md">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant">
                {data.recentApplications.map((app) => (
                  <tr key={app._id}>
                    <td className="px-gutter-md py-gutter-sm font-title text-title-md">
                      {app.studentId?.userId?.fullName} ({app.studentId?.course})
                    </td>
                    <td className="px-gutter-md py-gutter-sm text-body-sm text-light-on-surface-variant">
                      {app.driveId?.jobTitle} ({formatPackage(app.driveId?.salaryPackage)})
                    </td>
                    <td className="px-gutter-md py-gutter-sm">
                      <StatusBadge status={app.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <div className="lg:col-span-5 bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
          <div className="flex items-center justify-between">
            <h3 className="font-headline text-headline-sm">Upcoming Interviews</h3>
            <Link to="/recruiter/interviews" className="font-label text-label-md text-light-primary hover:underline">
              Manage
            </Link>
          </div>
          {!data?.upcomingInterviews?.length ? (
            <p className="text-center text-light-on-surface-variant py-6">
              No upcoming interviews scheduled.
            </p>
          ) : (
            <div className="flex flex-col gap-3">
              {data.upcomingInterviews.map((iv) => (
                <div key={iv._id} className="p-3 rounded bg-light-surface-container-low dark:bg-dark-surface-container-high flex items-center justify-between">
                  <div>
                    <p className="font-title text-title-md">
                      {iv.applicationId?.studentId?.userId?.fullName} — {iv.roundName}
                    </p>
                    <p className="font-body text-body-sm text-light-on-surface-variant">
                      {formatDate(iv.interviewDate)} · {iv.interviewTime}
                    </p>
                  </div>
                  <StatusBadge status={iv.status} />
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
