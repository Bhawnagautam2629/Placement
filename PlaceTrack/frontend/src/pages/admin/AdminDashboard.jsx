import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  Building2,
  Briefcase,
  BadgeCheck,
  Download,
  ClipboardList,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import api, { API_BASE_URL, extractErrorMessage } from '../../services/api';
import { formatPackage } from '../../utils/formatters';
import StatusBadge from '../../components/StatusBadge';
import { DashboardSkeleton, ErrorRetryCard } from '../../components/LoadingSkeleton';

export default function AdminDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/admin/dashboard');
      setData(res.data?.data || null);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load admin dashboard.'));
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
  const monthly = data?.monthlyPlacements || [];
  const departments = data?.departmentStats || [];
  const companyStats = (data?.companyStats || []).slice(0, 6);
  const statusDist = (data?.statusDistribution || []).filter((s) => s.value > 0);

  const placedPct = m.placementPercentage || 0;
  const successChartData =
    m.totalStudents > 0
      ? [
          { name: 'Placed', value: placedPct, color: '#15803D' },
          { name: 'Unplaced', value: Math.max(0, 100 - placedPct), color: '#E2E8F0' },
        ]
      : [{ name: 'No Data', value: 100, color: '#E2E8F0' }];

  return (
    <div className="flex flex-col gap-gutter-lg">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-headline text-headline-md text-navy dark:text-dark-on-surface">
            Admin Dashboard &amp; Analytics
          </h2>
          <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Real-time placement metrics calculated from MongoDB records · KIET Group of Institutions
          </p>
        </div>
        <a
          href={`${API_BASE_URL}/admin/reports/export`}
          className="inline-flex items-center gap-gutter-sm px-gutter-md py-gutter-sm rounded bg-light-primary text-light-on-primary shadow-sm hover:bg-royal transition-colors font-label text-label-lg"
        >
          <Download className="w-4 h-4" />
          <span>Export Report</span>
        </a>
      </div>

      {/* Primary 4 KPI Cards */}
      <section aria-label="Placement cell metrics" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-gutter-lg">
        <article className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col justify-between gap-gutter-xs">
          <div className="flex items-center justify-between">
            <span className="font-label text-label-lg text-light-on-surface-variant">
              Total Students
            </span>
            <Users className="w-5 h-5 text-light-primary" />
          </div>
          <p className="font-headline text-headline-lg text-navy dark:text-dark-on-surface tabular-nums">
            {m.totalStudents || 0}
          </p>
          <span className="font-body text-body-sm text-light-on-surface-variant">
            Registered student accounts
          </span>
        </article>

        <article className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col justify-between gap-gutter-xs">
          <div className="flex items-center justify-between">
            <span className="font-label text-label-lg text-light-on-surface-variant">
              Registered Companies
            </span>
            <Building2 className="w-5 h-5 text-light-primary" />
          </div>
          <p className="font-headline text-headline-lg text-navy dark:text-dark-on-surface tabular-nums">
            {m.registeredCompanies || 0}
          </p>
          <span className="font-body text-body-sm text-light-on-surface-variant">
            Active recruiting partners
          </span>
        </article>

        <article className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col justify-between gap-gutter-xs">
          <div className="flex items-center justify-between">
            <span className="font-label text-label-lg text-light-on-surface-variant">
              Active Drives
            </span>
            <Briefcase className="w-5 h-5 text-warning" />
          </div>
          <p className="font-headline text-headline-lg text-navy dark:text-dark-on-surface tabular-nums">
            {m.activeDrives || 0}
          </p>
          <span className="font-body text-body-sm text-light-on-surface-variant">
            Currently open for applications
          </span>
        </article>

        <article className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col justify-between gap-gutter-xs">
          <div className="flex items-center justify-between">
            <span className="font-label text-label-lg text-light-on-surface-variant">
              Placed Students
            </span>
            <BadgeCheck className="w-5 h-5 text-success" />
          </div>
          <p className="font-headline text-headline-lg text-success tabular-nums">
            {m.placedStudents || 0}
          </p>
          <span className="font-body text-body-sm text-light-on-surface-variant">
            Avg: <strong className="text-navy dark:text-dark-on-surface">{formatPackage(m.averageSalaryPackage)}</strong> · Highest:{' '}
            <strong className="text-navy dark:text-dark-on-surface">{formatPackage(m.highestSalaryPackage)}</strong>
          </span>
        </article>
      </section>

      {/* Secondary 3 Metrics Strip */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg">
        <article className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-md shadow-sm flex items-center justify-between">
          <div>
            <span className="font-label text-label-md text-light-on-surface-variant">
              Total Applications
            </span>
            <p className="font-headline text-headline-md text-navy dark:text-dark-on-surface tabular-nums">
              {m.totalApplications || 0}
            </p>
          </div>
          <ClipboardList className="w-6 h-6 text-light-primary" />
        </article>
        <article className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-md shadow-sm flex items-center justify-between">
          <div>
            <span className="font-label text-label-md text-light-on-surface-variant">
              Shortlisted Students
            </span>
            <p className="font-headline text-headline-md text-warning tabular-nums">
              {m.shortlistedStudents || 0}
            </p>
          </div>
          <Sparkles className="w-6 h-6 text-warning" />
        </article>
        <article className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-md shadow-sm flex items-center justify-between">
          <div>
            <span className="font-label text-label-md text-light-on-surface-variant">
              Placement Percentage
            </span>
            <p className="font-headline text-headline-md text-success tabular-nums">
              {placedPct}%
            </p>
          </div>
          <TrendingUp className="w-6 h-6 text-success" />
        </article>
      </section>

      {/* Charts Row 1: Monthly Placement Statistics + Placement Success Rate & Department Stats */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-stretch">
        <div className="lg:col-span-7 bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-headline text-headline-sm text-navy dark:text-dark-on-surface">
                Monthly Placement Statistics
              </h3>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Offers released per month
              </p>
            </div>
            <span className="font-label text-label-md text-light-primary tabular-nums">
              {m.totalOffers || 0} Total Offers
            </span>
          </div>

          <div className="h-56 w-full">
            {monthly.length === 0 ? (
              <div className="h-full flex items-center justify-center font-body text-body-md text-light-on-surface-variant">
                No selections recorded yet. Monthly offers will chart automatically.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthly}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Bar dataKey="offers" name="Offers" fill="#1D4ED8" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="lg:col-span-5 bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col justify-between gap-gutter-md">
          <h3 className="font-headline text-headline-sm text-navy dark:text-dark-on-surface">
            Placement Success Rate
          </h3>

          <div className="flex flex-col sm:flex-row items-center gap-gutter-lg">
            <div className="relative w-36 h-36 shrink-0">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={successChartData}
                    dataKey="value"
                    cx="50%"
                    cy="50%"
                    innerRadius={42}
                    outerRadius={58}
                    startAngle={90}
                    endAngle={-270}
                  >
                    {successChartData.map((entry, idx) => (
                      <Cell key={idx} fill={entry.color} />
                    ))}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span className="font-headline text-headline-sm text-navy dark:text-dark-on-surface tabular-nums">
                  {placedPct}%
                </span>
                <span className="font-body text-body-sm text-light-on-surface-variant">Placed</span>
              </div>
            </div>

            <div className="flex-1 w-full flex flex-col gap-gutter-sm">
              {departments.length === 0 ? (
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  No student department records yet.
                </p>
              ) : (
                departments.slice(0, 4).map((dep, i) => (
                  <div key={dep.course}>
                    <div className="flex justify-between text-body-sm mb-1">
                      <span className="text-navy dark:text-dark-on-surface font-label">
                        {dep.course}
                      </span>
                      <span className="text-navy dark:text-dark-on-surface tabular-nums font-label">
                        {dep.percentage}% ({dep.placed}/{dep.total})
                      </span>
                    </div>
                    <div className="w-full h-2 bg-light-surface-container dark:bg-dark-surface-container-high rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          i % 3 === 1 ? 'bg-success' : i % 3 === 2 ? 'bg-warning' : 'bg-light-primary'
                        }`}
                        style={{ width: `${dep.percentage}%` }}
                      />
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Charts Row 2: Application Status Distribution + Company-wise Applications */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-stretch">
        <div className="lg:col-span-5 bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
          <h3 className="font-headline text-headline-sm text-navy dark:text-dark-on-surface">
            Application Status Distribution
          </h3>
          {statusDist.length === 0 ? (
            <p className="font-body text-body-md text-light-on-surface-variant py-8 text-center">
              No applications submitted yet.
            </p>
          ) : (
            <div className="h-52 flex items-center gap-4">
              <div className="w-44 h-44 shrink-0">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={statusDist} dataKey="value" nameKey="name" innerRadius={36} outerRadius={64}>
                      {statusDist.map((s, idx) => (
                        <Cell key={idx} fill={s.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="flex flex-col gap-2">
                {statusDist.map((s) => (
                  <div key={s.name} className="flex items-center gap-2 text-body-sm">
                    <span className="w-3 h-3 rounded-full" style={{ backgroundColor: s.color }} />
                    <span className="tabular-nums">
                      {s.name}: <strong>{s.value}</strong>
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="lg:col-span-7 bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
          <h3 className="font-headline text-headline-sm text-navy dark:text-dark-on-surface">
            Company-Wise Applications
          </h3>
          <div className="h-52 w-full">
            {companyStats.length === 0 ? (
              <div className="h-full flex items-center justify-center font-body text-body-md text-light-on-surface-variant">
                No company application data yet.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={companyStats}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="companyName" tick={{ fontSize: 12 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Bar dataKey="applications" name="Applications" fill="#0F172A" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="selected" name="Selected" fill="#15803D" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </section>

      {/* Bottom Row: Recent Student Applications + Upcoming Placement Drives */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-stretch">
        <div className="lg:col-span-7 bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-md shadow-sm overflow-hidden flex flex-col">
          <div className="px-gutter-lg py-gutter-md border-b border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between">
            <h3 className="font-headline text-headline-sm text-navy dark:text-dark-on-surface">
              Recent Student Applications
            </h3>
            <Link
              to="/admin/applications"
              className="font-label text-label-md text-light-primary dark:text-dark-primary hover:underline"
            >
              View All
            </Link>
          </div>
          {!data?.recentApplications?.length ? (
            <p className="p-gutter-lg font-body text-body-md text-light-on-surface-variant text-center">
              No student applications received yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead className="bg-light-surface-container-low dark:bg-dark-surface-container-high border-b border-light-outline-variant">
                  <tr>
                    <th className="px-gutter-md py-gutter-sm font-label text-label-md text-light-on-surface-variant">
                      Student
                    </th>
                    <th className="px-gutter-md py-gutter-sm font-label text-label-md text-light-on-surface-variant">
                      Company
                    </th>
                    <th className="px-gutter-md py-gutter-sm font-label text-label-md text-light-on-surface-variant">
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
                  {data.recentApplications.map((app) => (
                    <tr key={app._id}>
                      <td className="px-gutter-md py-gutter-sm font-title text-title-md text-navy dark:text-dark-on-surface">
                        {app.studentId?.userId?.fullName || 'Student'}{' '}
                        <span className="font-body text-body-sm text-light-on-surface-variant">
                          ({app.studentId?.course || '—'})
                        </span>
                      </td>
                      <td className="px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface-variant">
                        {app.driveId?.companyId?.companyName || 'Company'}
                      </td>
                      <td className="px-gutter-md py-gutter-sm">
                        <StatusBadge status={app.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="lg:col-span-5 bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
          <div className="flex items-center justify-between">
            <h3 className="font-headline text-headline-sm text-navy dark:text-dark-on-surface">
              Placement Drives Overview
            </h3>
            <Link
              to="/admin/drives"
              className="font-label text-label-md text-light-primary dark:text-dark-primary hover:underline"
            >
              Manage
            </Link>
          </div>
          {!data?.upcomingDrives?.length ? (
            <p className="font-body text-body-md text-light-on-surface-variant text-center py-6">
              No placement drives created yet.
            </p>
          ) : (
            <div className="flex flex-col divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
              {data.upcomingDrives.map((d) => (
                <div key={d._id} className="py-gutter-sm flex items-center justify-between gap-3">
                  <div>
                    <h4 className="font-title text-title-md text-navy dark:text-dark-on-surface">
                      {d.companyId?.companyName || 'Company'} — {d.jobTitle}
                    </h4>
                    <p className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
                      {formatPackage(d.salaryPackage)} · {d.applicantCount || 0} Applicants
                    </p>
                  </div>
                  <StatusBadge status={d.status} />
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
