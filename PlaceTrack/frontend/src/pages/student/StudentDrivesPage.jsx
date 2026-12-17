import React, { useCallback, useEffect, useState } from 'react';
import { Search, Info, X, Briefcase, MapPin, Calendar, CheckCircle2 } from 'lucide-react';
import api, { extractErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { formatCgpa, formatDate, formatPackage } from '../../utils/formatters';
import StatusBadge from '../../components/StatusBadge';
import { DashboardSkeleton, ErrorRetryCard, EmptyState } from '../../components/LoadingSkeleton';

export default function StudentDrivesPage() {
  const { student } = useAuth();
  const toast = useToast();

  const [drives, setDrives] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [applyingId, setApplyingId] = useState(null);
  const [selectedDrive, setSelectedDrive] = useState(null);

  const [filters, setFilters] = useState({
    q: '',
    location: '',
    packageRange: 'all',
    eligibility: 'all',
    status: 'Active',
  });

  const loadDrives = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = {};
      if (filters.status && filters.status !== 'all') params.status = filters.status;
      const res = await api.get('/drives', { params });
      setDrives(res.data?.data?.drives || []);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load placement drives.'));
    } finally {
      setLoading(false);
    }
  }, [filters.status]);

  useEffect(() => {
    loadDrives();
  }, [loadDrives]);

  const handleApply = async (driveId) => {
    setApplyingId(driveId);
    try {
      await api.post('/applications', { driveId });
      toast.success('Application submitted successfully!');
      setSelectedDrive(null);
      await loadDrives();
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to submit application.'));
    } finally {
      setApplyingId(null);
    }
  };

  const filteredDrives = drives.filter((d) => {
    if (filters.q.trim()) {
      const needle = filters.q.toLowerCase();
      const match =
        d.jobTitle.toLowerCase().includes(needle) ||
        (d.companyId?.companyName || '').toLowerCase().includes(needle);
      if (!match) return false;
    }
    if (filters.location.trim()) {
      if (!(d.jobLocation || '').toLowerCase().includes(filters.location.toLowerCase())) {
        return false;
      }
    }
    if (filters.packageRange === '4-7') {
      if (d.salaryPackage < 4 || d.salaryPackage >= 7) return false;
    } else if (filters.packageRange === '7-10') {
      if (d.salaryPackage < 7 || d.salaryPackage >= 10) return false;
    } else if (filters.packageRange === '10+') {
      if (d.salaryPackage < 10) return false;
    }
    if (filters.eligibility === 'eligible' && !d.eligibility?.eligible) return false;
    if (filters.eligibility === 'not_eligible' && d.eligibility?.eligible) return false;
    return true;
  });

  return (
    <div className="flex flex-col gap-gutter-lg">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h2 className="font-headline text-headline-md text-navy dark:text-dark-on-surface">
            Placement Drives &amp; Eligibility
          </h2>
          <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Your Profile: {student?.course || 'Course Not Set'} · CGPA{' '}
            <strong className="text-navy dark:text-dark-on-surface tabular-nums">
              {formatCgpa(student?.cgpa)}
            </strong>{' '}
            ·{' '}
            <strong className="text-success tabular-nums">{student?.activeBacklogs ?? 0}</strong>{' '}
            Backlogs
          </p>
        </div>
      </div>

      {/* Search & Filter Bar */}
      <section
        aria-label="Search and filter placement drives"
        className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-md shadow-sm grid grid-cols-1 md:grid-cols-12 gap-gutter-md items-center"
      >
        <div className="md:col-span-4 relative flex items-center">
          <Search className="w-4 h-4 text-light-outline absolute left-3 pointer-events-none" />
          <input
            type="search"
            value={filters.q}
            onChange={(e) => setFilters({ ...filters, q: e.target.value })}
            placeholder="Search company or job role..."
            className="w-full pl-10 pr-gutter-md py-gutter-sm rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-low text-body-md"
          />
        </div>
        <div className="md:col-span-2">
          <input
            type="text"
            value={filters.location}
            onChange={(e) => setFilters({ ...filters, location: e.target.value })}
            placeholder="Filter location..."
            aria-label="Filter by location"
            className="w-full px-gutter-md py-gutter-sm rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-low text-body-md"
          />
        </div>
        <div className="md:col-span-2">
          <select
            aria-label="Filter by salary package"
            value={filters.packageRange}
            onChange={(e) => setFilters({ ...filters, packageRange: e.target.value })}
            className="w-full px-gutter-md py-gutter-sm rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-low text-body-md"
          >
            <option value="all">All Packages</option>
            <option value="4-7">4.0 – 6.9 LPA</option>
            <option value="7-10">7.0 – 9.9 LPA</option>
            <option value="10+">10.0+ LPA</option>
          </select>
        </div>
        <div className="md:col-span-2">
          <select
            aria-label="Filter by eligibility"
            value={filters.eligibility}
            onChange={(e) => setFilters({ ...filters, eligibility: e.target.value })}
            className="w-full px-gutter-md py-gutter-sm rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-low text-body-md"
          >
            <option value="all">All Eligibility</option>
            <option value="eligible">Eligible Only</option>
            <option value="not_eligible">Not Eligible</option>
          </select>
        </div>
        <div className="md:col-span-2">
          <select
            aria-label="Filter by drive status"
            value={filters.status}
            onChange={(e) => setFilters({ ...filters, status: e.target.value })}
            className="w-full px-gutter-md py-gutter-sm rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-low text-body-md"
          >
            <option value="Active">Active Drives</option>
            <option value="all">All Statuses</option>
            <option value="Closed">Closed</option>
          </select>
        </div>
      </section>

      {loading ? (
        <DashboardSkeleton />
      ) : error ? (
        <ErrorRetryCard message={error} onRetry={loadDrives} />
      ) : filteredDrives.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title="No placement drives match your filters"
          description="Try clearing your search filters or check back when the Placement Cell publishes new opportunities."
        />
      ) : (
        <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-lg items-stretch">
          {filteredDrives.map((drive) => {
            const isEligible = Boolean(drive.eligibility?.eligible);
            return (
              <article
                key={drive._id}
                className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col justify-between gap-gutter-md"
              >
                <div className="flex flex-col gap-gutter-md">
                  <header className="flex items-start justify-between gap-gutter-sm">
                    <div>
                      <h3 className="font-title text-title-lg text-navy dark:text-dark-on-surface">
                        {drive.companyId?.companyName || 'Company'}
                      </h3>
                      <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {drive.jobTitle}
                      </p>
                    </div>
                    <StatusBadge status={isEligible ? 'Eligible' : 'Not Eligible'} />
                  </header>

                  <div className="grid grid-cols-2 gap-gutter-sm text-body-sm">
                    <div>
                      <span className="text-light-on-surface-variant block">Salary Package</span>
                      <strong className="text-navy dark:text-dark-on-surface tabular-nums">
                        {formatPackage(drive.salaryPackage)}
                      </strong>
                    </div>
                    <div>
                      <span className="text-light-on-surface-variant block">Location</span>
                      <strong className="text-navy dark:text-dark-on-surface">
                        {drive.jobLocation}
                      </strong>
                    </div>
                    <div>
                      <span className="text-light-on-surface-variant block">Min CGPA</span>
                      <strong className="text-navy dark:text-dark-on-surface tabular-nums">
                        {formatCgpa(drive.minimumCGPA)} CGPA
                      </strong>
                    </div>
                    <div>
                      <span className="text-light-on-surface-variant block">Deadline</span>
                      <strong className="text-navy dark:text-dark-on-surface tabular-nums">
                        {formatDate(drive.applicationDeadline)}
                      </strong>
                    </div>
                  </div>

                  {!isEligible && drive.eligibility?.primaryReason && (
                    <div className="p-gutter-sm rounded bg-danger-container text-on-danger-container flex items-start gap-gutter-xs">
                      <Info className="w-4 h-4 shrink-0 mt-0.5" />
                      <span className="font-body text-body-sm">
                        Reason: {drive.eligibility.primaryReason}
                      </span>
                    </div>
                  )}
                </div>

                <footer className="flex items-center justify-end gap-gutter-sm pt-gutter-sm border-t border-light-outline-variant dark:border-dark-outline-variant">
                  <button
                    type="button"
                    onClick={() => setSelectedDrive(drive)}
                    className="px-gutter-md py-gutter-sm rounded border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low font-label text-label-md"
                  >
                    View Details
                  </button>
                  {drive.hasApplied ? (
                    <StatusBadge status={drive.applicationStatus || 'Applied'} />
                  ) : (
                    <button
                      type="button"
                      disabled={!isEligible || applyingId === drive._id}
                      onClick={() => handleApply(drive._id)}
                      className="px-gutter-md py-gutter-sm rounded bg-light-primary text-light-on-primary hover:bg-royal font-label text-label-md disabled:bg-light-surface-container disabled:text-light-outline disabled:cursor-not-allowed"
                    >
                      {applyingId === drive._id ? 'Applying...' : 'Apply Now'}
                    </button>
                  )}
                </footer>
              </article>
            );
          })}
        </section>
      )}

      {/* Drive Details Modal */}
      {selectedDrive && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-navy/60 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-md shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-gutter-lg flex flex-col gap-gutter-md">
            <div className="flex items-start justify-between gap-4 border-b border-light-outline-variant dark:border-dark-outline-variant pb-gutter-sm">
              <div>
                <h3 className="font-headline text-headline-sm text-navy dark:text-dark-on-surface">
                  {selectedDrive.companyId?.companyName} — {selectedDrive.jobTitle}
                </h3>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  {selectedDrive.employmentType} · {selectedDrive.jobLocation}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedDrive(null)}
                aria-label="Close drive details"
                className="text-light-outline hover:text-navy"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-gutter-md text-body-sm">
              <div className="p-3 rounded bg-light-surface-container-low dark:bg-dark-surface-container-high">
                <span className="text-light-on-surface-variant block">Package</span>
                <strong className="text-navy dark:text-dark-on-surface tabular-nums">
                  {formatPackage(selectedDrive.salaryPackage)}
                </strong>
              </div>
              <div className="p-3 rounded bg-light-surface-container-low dark:bg-dark-surface-container-high">
                <span className="text-light-on-surface-variant block">Minimum CGPA</span>
                <strong className="text-navy dark:text-dark-on-surface tabular-nums">
                  {formatCgpa(selectedDrive.minimumCGPA)}
                </strong>
              </div>
              <div className="p-3 rounded bg-light-surface-container-low dark:bg-dark-surface-container-high">
                <span className="text-light-on-surface-variant block">Max Backlogs</span>
                <strong className="text-navy dark:text-dark-on-surface tabular-nums">
                  {selectedDrive.maximumBacklogs}
                </strong>
              </div>
              <div className="p-3 rounded bg-light-surface-container-low dark:bg-dark-surface-container-high">
                <span className="text-light-on-surface-variant block">Batch Year</span>
                <strong className="text-navy dark:text-dark-on-surface tabular-nums">
                  {selectedDrive.graduationYear}
                </strong>
              </div>
              <div className="p-3 rounded bg-light-surface-container-low dark:bg-dark-surface-container-high">
                <span className="text-light-on-surface-variant block">Deadline</span>
                <strong className="text-navy dark:text-dark-on-surface inline-flex items-center gap-1 tabular-nums">
                  <Calendar className="w-3.5 h-3.5" />
                  {formatDate(selectedDrive.applicationDeadline)}
                </strong>
              </div>
              <div className="p-3 rounded bg-light-surface-container-low dark:bg-dark-surface-container-high">
                <span className="text-light-on-surface-variant block">Location</span>
                <strong className="text-navy dark:text-dark-on-surface inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5" />
                  {selectedDrive.jobLocation}
                </strong>
              </div>
            </div>

            <div>
              <h4 className="font-title text-title-md text-navy dark:text-dark-on-surface mb-1">
                Job Description
              </h4>
              <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant whitespace-pre-line">
                {selectedDrive.jobDescription}
              </p>
            </div>

            <div>
              <h4 className="font-title text-title-md text-navy dark:text-dark-on-surface mb-1">
                Eligible Courses
              </h4>
              <div className="flex flex-wrap gap-2">
                {(selectedDrive.eligibleCourses || []).map((c) => (
                  <span
                    key={c}
                    className="px-2.5 py-1 rounded-full bg-light-primary-container text-light-on-primary-container font-label text-label-md"
                  >
                    {c}
                  </span>
                ))}
              </div>
            </div>

            {selectedDrive.requiredSkills?.length > 0 && (
              <div>
                <h4 className="font-title text-title-md text-navy dark:text-dark-on-surface mb-1">
                  Required Skills
                </h4>
                <div className="flex flex-wrap gap-2">
                  {selectedDrive.requiredSkills.map((s) => (
                    <span
                      key={s}
                      className="px-2.5 py-1 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant font-label text-label-md"
                    >
                      {s}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {!selectedDrive.eligibility?.eligible && (
              <div className="p-gutter-sm rounded bg-danger-container text-on-danger-container flex flex-col gap-1">
                <strong className="font-title text-title-md">Eligibility Reasons:</strong>
                <ul className="list-disc pl-5 text-body-sm">
                  {(selectedDrive.eligibility?.reasons || []).map((r) => (
                    <li key={r}>{r}</li>
                  ))}
                </ul>
              </div>
            )}

            <div className="flex items-center justify-end gap-gutter-sm pt-gutter-sm border-t border-light-outline-variant dark:border-dark-outline-variant">
              <button
                type="button"
                onClick={() => setSelectedDrive(null)}
                className="px-gutter-md py-gutter-sm rounded border border-light-outline-variant font-label text-label-md"
              >
                Close
              </button>
              {selectedDrive.hasApplied ? (
                <span className="inline-flex items-center gap-1.5 text-success font-label text-label-md">
                  <CheckCircle2 className="w-4 h-4" /> Already Applied ({selectedDrive.applicationStatus})
                </span>
              ) : (
                <button
                  type="button"
                  disabled={!selectedDrive.eligibility?.eligible || applyingId === selectedDrive._id}
                  onClick={() => handleApply(selectedDrive._id)}
                  className="px-gutter-lg py-gutter-sm rounded bg-light-primary text-light-on-primary font-label text-label-md hover:bg-royal disabled:bg-light-surface-container disabled:text-light-outline disabled:cursor-not-allowed"
                >
                  {applyingId === selectedDrive._id ? 'Submitting...' : 'Apply Now'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
