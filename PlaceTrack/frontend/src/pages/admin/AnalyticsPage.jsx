import React, { useCallback, useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
} from 'recharts';
import api, { API_BASE_URL, extractErrorMessage } from '../../services/api';
import { formatPackage } from '../../utils/formatters';
import { DashboardSkeleton, ErrorRetryCard } from '../../components/LoadingSkeleton';

export default function AnalyticsPage() {
  const [data, setData] = useState(null);
  const [companies, setCompanies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [filters, setFilters] = useState({
    startDate: '',
    endDate: '',
    companyId: 'All',
    department: 'All',
  });

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = {};
      if (filters.startDate) params.startDate = filters.startDate;
      if (filters.endDate) params.endDate = filters.endDate;
      if (filters.companyId !== 'All') params.companyId = filters.companyId;
      if (filters.department !== 'All') params.department = filters.department;

      const [anRes, compRes] = await Promise.all([
        api.get('/admin/analytics', { params }),
        api.get('/companies'),
      ]);
      setData(anRes.data?.data || null);
      setCompanies(compRes.data?.data?.companies || []);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load placement analytics.'));
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  const exportUrl = (() => {
    const sp = new URLSearchParams();
    if (filters.companyId !== 'All') sp.set('companyId', filters.companyId);
    if (filters.department !== 'All') sp.set('department', filters.department);
    const qs = sp.toString();
    return `${API_BASE_URL}/admin/reports/export${qs ? `?${qs}` : ''}`;
  })();

  const m = data?.metrics || {};

  return (
    <div className="flex flex-col gap-gutter-lg">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-headline text-headline-md text-navy dark:text-dark-on-surface">
            Placement Analytics &amp; Reports
          </h2>
          <p className="font-body text-body-sm text-light-on-surface-variant">
            Course-wise placements, company selection statistics, salary brackets, and CSV export.
          </p>
        </div>
        <a
          href={exportUrl}
          className="inline-flex items-center gap-gutter-sm px-gutter-md py-gutter-sm rounded bg-light-primary text-light-on-primary shadow-sm hover:bg-royal font-label text-label-lg"
        >
          <Download className="w-4 h-4" />
          Export CSV Report
        </a>
      </div>

      {/* Filters */}
      <section className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-md shadow-sm grid grid-cols-1 md:grid-cols-4 gap-gutter-md">
        <label className="flex flex-col gap-1">
          <span className="font-label text-label-sm text-light-on-surface-variant">From Date</span>
          <input
            type="date"
            value={filters.startDate}
            onChange={(e) => setFilters({ ...filters, startDate: e.target.value })}
            className="px-3 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-low text-body-md"
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="font-label text-label-sm text-light-on-surface-variant">To Date</span>
          <input
            type="date"
            value={filters.endDate}
            onChange={(e) => setFilters({ ...filters, endDate: e.target.value })}
            className="px-3 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-low text-body-md"
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="font-label text-label-sm text-light-on-surface-variant">Company</span>
          <select
            value={filters.companyId}
            onChange={(e) => setFilters({ ...filters, companyId: e.target.value })}
            className="px-3 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-low text-body-md"
          >
            <option value="All">All Companies</option>
            {companies.map((c) => (
              <option key={c._id} value={c._id}>
                {c.companyName}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1">
          <span className="font-label text-label-sm text-light-on-surface-variant">
            Course / Department
          </span>
          <select
            value={filters.department}
            onChange={(e) => setFilters({ ...filters, department: e.target.value })}
            className="px-3 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-low text-body-md"
          >
            <option value="All">All Courses</option>
            <option value="MCA">MCA</option>
            <option value="B.Tech CSE">B.Tech CSE</option>
            <option value="B.Tech IT">B.Tech IT</option>
            <option value="MBA">MBA</option>
          </select>
        </label>
      </section>

      {loading ? (
        <DashboardSkeleton />
      ) : error ? (
        <ErrorRetryCard message={error} onRetry={loadAnalytics} />
      ) : (
        <>
          <section className="grid grid-cols-2 lg:grid-cols-5 gap-gutter-md">
            <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant rounded-md p-gutter-md shadow-sm">
              <span className="font-label text-label-sm text-light-on-surface-variant">
                Placement Rate
              </span>
              <p className="font-headline text-headline-md text-success tabular-nums">
                {m.placementPercentage || 0}%
              </p>
            </div>
            <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant rounded-md p-gutter-md shadow-sm">
              <span className="font-label text-label-sm text-light-on-surface-variant">
                Selected Offers
              </span>
              <p className="font-headline text-headline-md text-navy dark:text-dark-on-surface tabular-nums">
                {m.totalOffers || 0}
              </p>
            </div>
            <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant rounded-md p-gutter-md shadow-sm">
              <span className="font-label text-label-sm text-light-on-surface-variant">
                Rejected Apps
              </span>
              <p className="font-headline text-headline-md text-danger tabular-nums">
                {m.rejectedApplications || 0}
              </p>
            </div>
            <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant rounded-md p-gutter-md shadow-sm">
              <span className="font-label text-label-sm text-light-on-surface-variant">
                Average Package
              </span>
              <p className="font-headline text-headline-md text-navy dark:text-dark-on-surface tabular-nums">
                {formatPackage(m.averageSalaryPackage)}
              </p>
            </div>
            <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant rounded-md p-gutter-md shadow-sm">
              <span className="font-label text-label-sm text-light-on-surface-variant">
                Highest Package
              </span>
              <p className="font-headline text-headline-md text-light-primary tabular-nums">
                {formatPackage(m.highestSalaryPackage)}
              </p>
            </div>
          </section>

          <section className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-lg">
            <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
              <h3 className="font-headline text-headline-sm">Course-Wise Placement Statistics</h3>
              <div className="h-64 w-full">
                {(data?.departmentStats || []).length === 0 ? (
                  <div className="h-full flex items-center justify-center text-light-on-surface-variant">
                    No student course data available.
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.departmentStats}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                      <XAxis dataKey="course" />
                      <YAxis allowDecimals={false} />
                      <Tooltip />
                      <Bar dataKey="total" name="Total Students" fill="#94A3B8" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="placed" name="Placed Students" fill="#15803D" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>

            <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
              <h3 className="font-headline text-headline-sm">Salary Package Distribution</h3>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data?.salaryBrackets || []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="range" />
                    <YAxis allowDecimals={false} />
                    <Tooltip />
                    <Bar dataKey="count" name="Selected Offers" fill="#1D4ED8" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md lg:col-span-2">
              <h3 className="font-headline text-headline-sm">Monthly Placement Trend</h3>
              <div className="h-64 w-full">
                {(data?.monthlyPlacements || []).length === 0 ? (
                  <div className="h-full flex items-center justify-center text-light-on-surface-variant">
                    No monthly selection data for the selected filters.
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={data.monthlyPlacements}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                      <XAxis dataKey="month" />
                      <YAxis allowDecimals={false} />
                      <Tooltip />
                      <Line
                        type="monotone"
                        dataKey="offers"
                        name="Offers Released"
                        stroke="#1D4ED8"
                        strokeWidth={3}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>
          </section>

          {/* Company-wise table */}
          <section className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant rounded-md shadow-sm overflow-x-auto">
            <div className="px-gutter-lg py-gutter-md border-b border-light-outline-variant">
              <h3 className="font-headline text-headline-sm">Company-Wise Placement Breakdown</h3>
            </div>
            <table className="w-full text-left border-collapse">
              <thead className="bg-light-surface-container-low dark:bg-dark-surface-container-high border-b border-light-outline-variant">
                <tr>
                  <th className="px-gutter-md py-gutter-sm font-label text-label-md">Company</th>
                  <th className="px-gutter-md py-gutter-sm font-label text-label-md">Applications</th>
                  <th className="px-gutter-md py-gutter-sm font-label text-label-md">Shortlisted</th>
                  <th className="px-gutter-md py-gutter-sm font-label text-label-md">Selected</th>
                  <th className="px-gutter-md py-gutter-sm font-label text-label-md">Rejected</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant">
                {(data?.companyStats || []).length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-gutter-md py-6 text-center text-light-on-surface-variant">
                      No company application records for the selected filters.
                    </td>
                  </tr>
                ) : (
                  data.companyStats.map((c) => (
                    <tr key={c.companyId}>
                      <td className="px-gutter-md py-gutter-sm font-title text-title-md">
                        {c.companyName}
                      </td>
                      <td className="px-gutter-md py-gutter-sm tabular-nums">{c.applications}</td>
                      <td className="px-gutter-md py-gutter-sm tabular-nums text-warning">
                        {c.shortlisted}
                      </td>
                      <td className="px-gutter-md py-gutter-sm tabular-nums text-success">
                        {c.selected}
                      </td>
                      <td className="px-gutter-md py-gutter-sm tabular-nums text-danger">
                        {c.rejected}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </section>
        </>
      )}
    </div>
  );
}
