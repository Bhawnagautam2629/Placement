import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, Briefcase, MapPin, Calendar } from 'lucide-react';
import api, { extractErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { formatDate, formatPackage, formatCgpa } from '../../utils/formatters';
import StatusBadge from '../../components/StatusBadge';
import { DashboardSkeleton, ErrorRetryCard, EmptyState } from '../../components/LoadingSkeleton';

export default function PublicDrivesPage() {
  const { user } = useAuth();
  const [drives, setDrives] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDrives = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/public/drives');
      setDrives(res.data?.data?.drives || []);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load placement drives.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDrives();
  }, [loadDrives]);

  const filtered = drives.filter((d) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      d.jobTitle.toLowerCase().includes(q) ||
      (d.companyId?.companyName || '').toLowerCase().includes(q) ||
      (d.jobLocation || '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="max-w-7xl mx-auto px-gutter-lg py-section flex flex-col gap-gutter-lg">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="font-headline text-headline-lg text-navy dark:text-dark-on-surface">
            Open Campus Placement Drives
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Live placement opportunities published by the Training &amp; Placement Cell. Sign in as a
            student to check your personalized eligibility and apply.
          </p>
        </div>

        <div className="relative flex items-center w-full md:w-80">
          <Search className="w-4 h-4 text-light-outline absolute left-3 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search company, role, location..."
            className="w-full pl-10 pr-gutter-md py-gutter-sm rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-body-md"
          />
        </div>
      </div>

      {loading ? (
        <DashboardSkeleton />
      ) : error ? (
        <ErrorRetryCard message={error} onRetry={loadDrives} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title="No active placement drives found"
          description="Placement drives published by the Training & Placement Cell will appear here."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-lg">
          {filtered.map((d) => (
            <article
              key={d._id}
              className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col justify-between gap-gutter-md"
            >
              <div className="flex flex-col gap-gutter-sm">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="font-title text-title-lg text-navy dark:text-dark-on-surface">
                      {d.companyId?.companyName || 'Company'}
                    </h2>
                    <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {d.jobTitle}
                    </p>
                  </div>
                  <StatusBadge status={d.status} />
                </div>

                <div className="grid grid-cols-2 gap-gutter-sm text-body-sm pt-2">
                  <div>
                    <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant block">
                      Package
                    </span>
                    <strong className="text-navy dark:text-dark-on-surface tabular-nums">
                      {formatPackage(d.salaryPackage)}
                    </strong>
                  </div>
                  <div>
                    <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant block">
                      Min CGPA
                    </span>
                    <strong className="text-navy dark:text-dark-on-surface tabular-nums">
                      {formatCgpa(d.minimumCGPA)}
                    </strong>
                  </div>
                  <div>
                    <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant block">
                      Location
                    </span>
                    <strong className="text-navy dark:text-dark-on-surface inline-flex items-center gap-1">
                      <MapPin className="w-3 h-3" /> {d.jobLocation}
                    </strong>
                  </div>
                  <div>
                    <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant block">
                      Deadline
                    </span>
                    <strong className="text-navy dark:text-dark-on-surface inline-flex items-center gap-1 tabular-nums">
                      <Calendar className="w-3 h-3" /> {formatDate(d.applicationDeadline)}
                    </strong>
                  </div>
                </div>
              </div>

              <div className="pt-gutter-sm border-t border-light-outline-variant dark:border-dark-outline-variant flex justify-end">
                <Link
                  to={user?.role === 'student' ? '/student/drives' : '/login'}
                  className="px-gutter-md py-gutter-xs rounded bg-light-primary text-light-on-primary font-label text-label-md hover:bg-royal"
                >
                  {user?.role === 'student' ? 'View & Apply' : 'Sign In to Apply'}
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
