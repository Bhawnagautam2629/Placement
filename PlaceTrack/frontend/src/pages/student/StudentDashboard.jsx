import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Briefcase,
  Send,
  Clock,
  CheckCircle2,
  Calendar,
  Bell,
} from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import api, { extractErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { formatDate, formatPackage, formatRelativeTime } from '../../utils/formatters';
import StatusBadge from '../../components/StatusBadge';
import { DashboardSkeleton, ErrorRetryCard } from '../../components/LoadingSkeleton';

export default function StudentDashboard() {
  const { user, student } = useAuth();
  const toast = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [applyingId, setApplyingId] = useState(null);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/students/dashboard');
      setData(res.data?.data || null);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load student dashboard.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleQuickApply = async (driveId) => {
    setApplyingId(driveId);
    try {
      await api.post('/applications', { driveId });
      toast.success('Application submitted successfully!');
      await loadDashboard();
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Unable to apply to this drive.'));
    } finally {
      setApplyingId(null);
    }
  };

  if (loading) return <DashboardSkeleton />;
  if (error) return <ErrorRetryCard message={error} onRetry={loadDashboard} />;

  const stats = data?.stats || {};
  const distribution = data?.statusDistribution || [];
  const hasChartData = distribution.some((d) => d.value > 0);
  const chartData = hasChartData
    ? distribution.filter((d) => d.value > 0)
    : [{ name: 'No Applications', value: 1, color: '#E2E8F0' }];

  return (
    <div className="flex flex-col gap-gutter-lg">
      {/* Welcome Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h2 className="font-headline text-headline-md text-navy dark:text-dark-on-surface">
            Welcome, {user?.fullName}
          </h2>
          <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {student?.course || 'Student'} · {student?.institute || 'PlaceTrack Campus'} · CGPA{' '}
            <strong className="text-navy dark:text-dark-on-surface tabular-nums">
              {student?.cgpa !== null && student?.cgpa !== undefined
                ? Number(student.cgpa).toFixed(2)
                : 'Not set'}
            </strong>
          </p>
        </div>
        {(data?.student?.profileCompletion || 0) < 100 && (
          <Link
            to="/student/profile"
            className="inline-flex items-center gap-2 px-gutter-md py-gutter-xs rounded bg-light-primary-container text-light-on-primary-container font-label text-label-md hover:bg-light-primary hover:text-light-on-primary transition-colors w-fit"
          >
            Profile {data?.student?.profileCompletion || 0}% Complete · Update Profile
          </Link>
        )}
      </div>

      {/* 4 Summary KPI Cards */}
      <section aria-label="Placement summary" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-gutter-lg items-stretch">
        <article className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col justify-between gap-gutter-sm">
          <header className="flex items-center justify-between">
            <span className="font-label text-label-lg text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Available Drives
            </span>
            <span className="w-9 h-9 rounded bg-light-primary-container text-light-on-primary-container inline-flex items-center justify-center">
              <Briefcase className="w-4 h-4" />
            </span>
          </header>
          <div>
            <p className="font-headline text-headline-lg text-navy dark:text-dark-on-surface tabular-nums">
              {stats.availableDrives || 0}
            </p>
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {stats.eligibleDrives || 0} eligible for your profile
            </p>
          </div>
        </article>

        <article className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col justify-between gap-gutter-sm">
          <header className="flex items-center justify-between">
            <span className="font-label text-label-lg text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Applied Drives
            </span>
            <span className="w-9 h-9 rounded bg-light-secondary-container text-light-on-secondary-container inline-flex items-center justify-center">
              <Send className="w-4 h-4" />
            </span>
          </header>
          <div>
            <p className="font-headline text-headline-lg text-navy dark:text-dark-on-surface tabular-nums">
              {stats.appliedDrives || 0}
            </p>
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {stats.pendingCount || 0} awaiting review
            </p>
          </div>
        </article>

        <article className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col justify-between gap-gutter-sm">
          <header className="flex items-center justify-between">
            <span className="font-label text-label-lg text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Shortlisted
            </span>
            <span className="w-9 h-9 rounded bg-warning-container text-on-warning-container inline-flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </span>
          </header>
          <div>
            <p className="font-headline text-headline-lg text-navy dark:text-dark-on-surface tabular-nums">
              {stats.shortlistedCount || 0}
            </p>
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {data?.upcomingInterviews?.length || 0} upcoming interviews
            </p>
          </div>
        </article>

        <article className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col justify-between gap-gutter-sm">
          <header className="flex items-center justify-between">
            <span className="font-label text-label-lg text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Selected
            </span>
            <span className="w-9 h-9 rounded bg-success-container text-on-success-container inline-flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" />
            </span>
          </header>
          <div>
            <p className="font-headline text-headline-lg text-success tabular-nums">
              {stats.selectedCount || 0}
            </p>
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {stats.highestSelectedOffer
                ? `${stats.highestSelectedOffer.companyName} · ${formatPackage(
                    stats.highestSelectedOffer.salaryPackage
                  )}`
                : 'No offers released yet'}
            </p>
          </div>
        </article>
      </section>

      {/* Middle Row: Upcoming Placement Drives + Application Status Doughnut Chart */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-stretch">
        <div className="lg:col-span-7 bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
          <div className="flex items-center justify-between">
            <h3 className="font-headline text-headline-sm text-navy dark:text-dark-on-surface">
              Upcoming Placement Drives
            </h3>
            <Link
              to="/student/drives"
              className="font-label text-label-md text-light-primary dark:text-dark-primary hover:underline"
            >
              View All Drives
            </Link>
          </div>

          {!data?.upcomingDrives?.length ? (
            <p className="font-body text-body-md text-light-on-surface-variant py-6 text-center">
              No active placement drives published yet.
            </p>
          ) : (
            <div className="flex flex-col divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
              {data.upcomingDrives.map((drive) => (
                <div
                  key={drive._id}
                  className="py-gutter-sm flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm"
                >
                  <div>
                    <h4 className="font-title text-title-md text-navy dark:text-dark-on-surface">
                      {drive.companyId?.companyName || 'Company'} — {drive.jobTitle}
                    </h4>
                    <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {drive.jobLocation} · {formatPackage(drive.salaryPackage)} · Deadline:{' '}
                      {formatDate(drive.applicationDeadline)}
                    </p>
                  </div>
                  <div className="flex items-center gap-gutter-sm shrink-0">
                    <StatusBadge
                      status={drive.eligibility?.eligible ? 'Eligible' : 'Not Eligible'}
                    />
                    {drive.hasApplied ? (
                      <StatusBadge status={drive.applicationStatus || 'Applied'} />
                    ) : (
                      <button
                        type="button"
                        disabled={!drive.eligibility?.eligible || applyingId === drive._id}
                        onClick={() => handleQuickApply(drive._id)}
                        className="px-gutter-md py-gutter-xs rounded bg-light-primary text-light-on-primary text-label-md font-label hover:bg-royal disabled:bg-light-surface-container disabled:text-light-outline disabled:cursor-not-allowed"
                      >
                        {applyingId === drive._id ? 'Applying...' : 'Apply'}
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col justify-between gap-gutter-md">
          <div className="flex items-center justify-between">
            <h3 className="font-headline text-headline-sm text-navy dark:text-dark-on-surface">
              Application Status Overview
            </h3>
            <span className="font-label text-label-md text-light-on-surface-variant tabular-nums">
              {stats.appliedDrives || 0} Total
            </span>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-gutter-lg py-gutter-sm">
            <div className="relative w-44 h-44 shrink-0">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={chartData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={48}
                    outerRadius={72}
                    paddingAngle={hasChartData ? 2 : 0}
                  >
                    {chartData.map((entry, idx) => (
                      <Cell key={`cell-${idx}`} fill={entry.color} />
                    ))}
                  </Pie>
                  {hasChartData && <Tooltip />}
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span className="font-headline text-headline-md text-navy dark:text-dark-on-surface tabular-nums">
                  {stats.appliedDrives || 0}
                </span>
                <span className="font-body text-body-sm text-light-on-surface-variant">
                  Applied
                </span>
              </div>
            </div>

            <div className="flex flex-col gap-gutter-sm">
              {distribution.map((item) => (
                <div key={item.name} className="flex items-center gap-gutter-sm">
                  <span
                    className="w-3 h-3 rounded-full shrink-0"
                    style={{ backgroundColor: item.color }}
                  />
                  <span className="font-body text-body-sm text-light-on-surface dark:text-dark-on-surface tabular-nums">
                    {item.name} ({item.value})
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Bottom Row: Upcoming Interview Schedules + Recent Notifications */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-stretch">
        <div className="lg:col-span-6 bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
          <div className="flex items-center justify-between">
            <h3 className="font-headline text-headline-sm text-navy dark:text-dark-on-surface">
              Upcoming Interview Schedules
            </h3>
            <Link
              to="/student/interviews"
              className="inline-flex items-center gap-1 font-label text-label-md text-light-primary dark:text-dark-primary hover:underline"
            >
              <Calendar className="w-4 h-4" />
              All Interviews
            </Link>
          </div>

          {!data?.upcomingInterviews?.length ? (
            <p className="font-body text-body-md text-light-on-surface-variant py-4 text-center">
              No upcoming interviews scheduled.
            </p>
          ) : (
            <div className="flex flex-col gap-gutter-sm">
              {data.upcomingInterviews.map((iv) => (
                <div
                  key={iv._id}
                  className="p-gutter-md rounded bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between gap-gutter-md"
                >
                  <div>
                    <h4 className="font-title text-title-md text-navy dark:text-dark-on-surface">
                      {iv.applicationId?.driveId?.companyId?.companyName || 'Company'} —{' '}
                      {iv.roundName}
                    </h4>
                    <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {formatDate(iv.interviewDate)} · {iv.interviewTime} · {iv.interviewMode}
                      {iv.venue ? ` (${iv.venue})` : ''}
                    </p>
                  </div>
                  <StatusBadge status={iv.status} />
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-6 bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
          <div className="flex items-center justify-between">
            <h3 className="font-headline text-headline-sm text-navy dark:text-dark-on-surface">
              Recent Notifications
            </h3>
            <Link
              to="/student/notifications"
              className="inline-flex items-center gap-1 font-label text-label-md text-light-primary dark:text-dark-primary hover:underline"
            >
              <Bell className="w-4 h-4" />
              {data?.unreadNotificationsCount || 0} Unread
            </Link>
          </div>

          {!data?.recentNotifications?.length ? (
            <p className="font-body text-body-md text-light-on-surface-variant py-4 text-center">
              No notifications yet.
            </p>
          ) : (
            <div className="flex flex-col divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
              {data.recentNotifications.map((n) => (
                <div key={n._id} className="py-gutter-sm flex items-start gap-gutter-sm">
                  <span
                    className={`w-2 h-2 rounded-full mt-2 shrink-0 ${
                      n.type === 'result'
                        ? 'bg-success'
                        : n.type === 'interview'
                        ? 'bg-warning'
                        : 'bg-royal'
                    }`}
                  />
                  <div>
                    <p className="font-body text-body-md text-navy dark:text-dark-on-surface">
                      {n.message}
                    </p>
                    <span className="font-body text-body-sm text-light-on-surface-variant">
                      {formatRelativeTime(n.createdAt)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
