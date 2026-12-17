import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Plus, Search, Briefcase } from 'lucide-react';
import api, { extractErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { formatCgpa, formatDate, formatDateInput, formatPackage } from '../../utils/formatters';
import StatusBadge from '../../components/StatusBadge';
import ConfirmModal from '../../components/ConfirmModal';
import { DashboardSkeleton, ErrorRetryCard, EmptyState } from '../../components/LoadingSkeleton';

const COURSE_OPTIONS = ['MCA', 'B.Tech CSE', 'B.Tech IT', 'B.Tech', 'MBA', 'BCA'];

const EMPTY_DRIVE_FORM = {
  companyId: '',
  jobTitle: '',
  salaryPackage: '',
  jobDescription: '',
  requiredSkillsText: '',
  jobLocation: '',
  employmentType: 'Full-Time',
  eligibleCourses: ['MCA', 'B.Tech CSE'],
  minimumCGPA: '7.00',
  graduationYear: String(new Date().getFullYear() + 1),
  maximumBacklogs: '0',
  applicationDeadline: '',
  interviewDate: '',
  status: 'Active',
};

export default function ManageDrivesPage() {
  const toast = useToast();
  const formSectionRef = useRef(null);

  const [drives, setDrives] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_DRIVE_FORM);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [drivesRes, compRes] = await Promise.all([
        api.get('/drives', { params: { status: statusFilter } }),
        api.get('/companies'),
      ]);
      setDrives(drivesRes.data?.data?.drives || []);
      const comps = compRes.data?.data?.companies || [];
      setCompanies(comps);
      if (comps.length > 0 && !form.companyId) {
        setForm((prev) => ({ ...prev, companyId: comps[0]._id }));
      }
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load placement drives.'));
    } finally {
      setLoading(false);
    }
  }, [statusFilter]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    loadData();
  }, [loadData]);

  const toggleCourse = (course) => {
    setForm((prev) => {
      const exists = prev.eligibleCourses.includes(course);
      return {
        ...prev,
        eligibleCourses: exists
          ? prev.eligibleCourses.filter((c) => c !== course)
          : [...prev.eligibleCourses, course],
      };
    });
  };

  const resetForm = () => {
    setEditingId(null);
    setForm({
      ...EMPTY_DRIVE_FORM,
      companyId: companies[0]?._id || '',
    });
  };

  const handleEditClick = (drive) => {
    setEditingId(drive._id);
    setForm({
      companyId: drive.companyId?._id || '',
      jobTitle: drive.jobTitle || '',
      salaryPackage: String(drive.salaryPackage ?? ''),
      jobDescription: drive.jobDescription || '',
      requiredSkillsText: (drive.requiredSkills || []).join(', '),
      jobLocation: drive.jobLocation || '',
      employmentType: drive.employmentType || 'Full-Time',
      eligibleCourses: drive.eligibleCourses || ['MCA'],
      minimumCGPA: String(drive.minimumCGPA ?? '7.00'),
      graduationYear: String(drive.graduationYear ?? ''),
      maximumBacklogs: String(drive.maximumBacklogs ?? '0'),
      applicationDeadline: formatDateInput(drive.applicationDeadline),
      interviewDate: formatDateInput(drive.interviewDate),
      status: drive.status || 'Active',
    });
    formSectionRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.companyId) {
      toast.error('Please add and select a company first.');
      return;
    }
    if (form.eligibleCourses.length === 0) {
      toast.error('Select at least one eligible course.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        companyId: form.companyId,
        jobTitle: form.jobTitle.trim(),
        jobDescription: form.jobDescription.trim(),
        requiredSkills: form.requiredSkillsText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        salaryPackage: Number(form.salaryPackage),
        jobLocation: form.jobLocation.trim(),
        employmentType: form.employmentType,
        eligibleCourses: form.eligibleCourses,
        minimumCGPA: Number(form.minimumCGPA),
        maximumBacklogs: Number(form.maximumBacklogs),
        graduationYear: Number(form.graduationYear),
        applicationDeadline: form.applicationDeadline,
        interviewDate: form.interviewDate || undefined,
        status: form.status,
      };

      if (editingId) {
        await api.put(`/drives/${editingId}`, payload);
        toast.success('Placement drive updated successfully.');
      } else {
        await api.post('/drives', payload);
        toast.success('Placement drive published successfully.');
      }
      resetForm();
      await loadData();
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to save placement drive.'));
    } finally {
      setSaving(false);
    }
  };

  const handleCloseDrive = async (drive) => {
    try {
      await api.put(`/drives/${drive._id}`, {
        companyId: drive.companyId?._id,
        jobTitle: drive.jobTitle,
        jobDescription: drive.jobDescription,
        salaryPackage: drive.salaryPackage,
        jobLocation: drive.jobLocation,
        eligibleCourses: drive.eligibleCourses,
        minimumCGPA: drive.minimumCGPA,
        maximumBacklogs: drive.maximumBacklogs,
        graduationYear: drive.graduationYear,
        applicationDeadline: formatDateInput(drive.applicationDeadline),
        status: 'Closed',
      });
      toast.success('Placement drive closed.');
      await loadData();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const handleDeleteOrArchive = async () => {
    if (!deleteTarget) return;
    try {
      const res = await api.delete(`/drives/${deleteTarget._id}`);
      toast.success(res.data?.message || 'Placement drive removed.');
      setDeleteTarget(null);
      await loadData();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const filteredDrives = drives.filter((d) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      d.jobTitle.toLowerCase().includes(q) ||
      (d.companyId?.companyName || '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="flex flex-col gap-gutter-lg">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-headline text-headline-md text-navy dark:text-dark-on-surface">
            Manage Placement Drives
          </h2>
          <p className="font-body text-body-sm text-light-on-surface-variant">
            Publish placement drives, set academic eligibility criteria, and track applicants.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            resetForm();
            formSectionRef.current?.scrollIntoView({ behavior: 'smooth' });
          }}
          className="inline-flex items-center gap-gutter-sm px-gutter-md py-gutter-sm rounded bg-light-primary text-light-on-primary shadow-sm hover:bg-royal font-label text-label-lg"
        >
          <Plus className="w-4 h-4" />
          <span>Add New Drive</span>
        </button>
      </div>

      {/* Drives Table matching Stitch Screen 8 */}
      {loading ? (
        <DashboardSkeleton />
      ) : error ? (
        <ErrorRetryCard message={error} onRetry={loadData} />
      ) : (
        <section className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-md shadow-sm overflow-hidden flex flex-col">
          <div className="p-gutter-md border-b border-light-outline-variant flex flex-wrap items-center justify-between gap-gutter-md">
            <div className="relative flex items-center w-full md:w-80">
              <Search className="w-4 h-4 text-light-outline absolute left-3 pointer-events-none" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search drives by company or role..."
                className="w-full pl-10 pr-gutter-md py-gutter-xs rounded border border-light-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-low text-body-md"
              />
            </div>
            <select
              aria-label="Filter drive status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-gutter-md py-gutter-xs rounded border border-light-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-low text-body-md"
            >
              <option value="All">All Statuses</option>
              <option value="Active">Active</option>
              <option value="Pending">Pending</option>
              <option value="Closed">Closed</option>
              <option value="Archived">Archived</option>
            </select>
          </div>

          {filteredDrives.length === 0 ? (
            <EmptyState
              icon={Briefcase}
              title="No placement drives found"
              description="Use the form below to publish a placement drive."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead className="bg-light-surface-container-low dark:bg-dark-surface-container-high border-b border-light-outline-variant">
                  <tr>
                    <th className="px-gutter-md py-gutter-sm font-label text-label-md text-light-on-surface-variant">
                      Company Name
                    </th>
                    <th className="px-gutter-md py-gutter-sm font-label text-label-md text-light-on-surface-variant">
                      Job Role
                    </th>
                    <th className="px-gutter-md py-gutter-sm font-label text-label-md text-light-on-surface-variant">
                      Salary Package
                    </th>
                    <th className="px-gutter-md py-gutter-sm font-label text-label-md text-light-on-surface-variant">
                      Min CGPA
                    </th>
                    <th className="px-gutter-md py-gutter-sm font-label text-label-md text-light-on-surface-variant">
                      Applicants
                    </th>
                    <th className="px-gutter-md py-gutter-sm font-label text-label-md text-light-on-surface-variant">
                      Deadline
                    </th>
                    <th className="px-gutter-md py-gutter-sm font-label text-label-md text-light-on-surface-variant">
                      Status
                    </th>
                    <th className="px-gutter-md py-gutter-sm font-label text-label-md text-light-on-surface-variant text-right">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
                  {filteredDrives.map((d) => (
                    <tr key={d._id} className="hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high">
                      <td className="px-gutter-md py-gutter-sm font-title text-title-md text-navy dark:text-dark-on-surface">
                        {d.companyId?.companyName || 'Company'}
                      </td>
                      <td className="px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface-variant">
                        {d.jobTitle}
                      </td>
                      <td className="px-gutter-md py-gutter-sm font-body text-body-md tabular-nums">
                        {formatPackage(d.salaryPackage)}
                      </td>
                      <td className="px-gutter-md py-gutter-sm font-body text-body-md tabular-nums">
                        {formatCgpa(d.minimumCGPA)}
                      </td>
                      <td className="px-gutter-md py-gutter-sm font-body text-body-md tabular-nums">
                        {d.applicantCount || 0}
                      </td>
                      <td className="px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface-variant tabular-nums">
                        {formatDate(d.applicationDeadline)}
                      </td>
                      <td className="px-gutter-md py-gutter-sm">
                        <StatusBadge status={d.status} />
                      </td>
                      <td className="px-gutter-md py-gutter-sm text-right">
                        <div className="inline-flex items-center gap-gutter-xs">
                          <button
                            type="button"
                            onClick={() => handleEditClick(d)}
                            className="px-gutter-sm py-gutter-xs rounded border border-light-outline-variant font-label text-label-md hover:bg-light-surface-container-low"
                          >
                            Edit
                          </button>
                          {d.status === 'Active' && (
                            <button
                              type="button"
                              onClick={() => handleCloseDrive(d)}
                              className="px-gutter-sm py-gutter-xs rounded border border-light-outline-variant font-label text-label-md hover:bg-warning-container"
                            >
                              Close
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(d)}
                            className="px-gutter-sm py-gutter-xs rounded bg-danger-container text-on-danger-container font-label text-label-md hover:bg-danger hover:text-on-danger"
                          >
                            {(d.applicantCount || 0) > 0 ? 'Archive' : 'Delete'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* Create / Edit Placement Drive Form matching Stitch Screen 8 */}
      <section
        ref={formSectionRef}
        className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md"
      >
        <div className="flex items-center justify-between border-b border-light-outline-variant pb-gutter-sm">
          <h3 className="font-headline text-headline-sm text-navy dark:text-dark-on-surface">
            {editingId ? 'Edit Placement Drive' : 'Create Placement Drive'}
          </h3>
          <span className="font-body text-body-sm text-light-on-surface-variant">
            Define job details and student eligibility rules
          </span>
        </div>

        <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-3 gap-gutter-md">
          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md">Company *</span>
            <select
              required
              value={form.companyId}
              onChange={(e) => setForm({ ...form, companyId: e.target.value })}
              className="px-gutter-md py-gutter-sm rounded border border-light-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-low text-body-md"
            >
              <option value="">Select Company</option>
              {companies.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.companyName}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md">Job Title *</span>
            <input
              type="text"
              required
              value={form.jobTitle}
              onChange={(e) => setForm({ ...form, jobTitle: e.target.value })}
              placeholder="e.g., Software Development Engineer"
              className="px-gutter-md py-gutter-sm rounded border border-light-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-low text-body-md"
            />
          </label>

          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md">Salary Package (LPA) *</span>
            <input
              type="number"
              step="0.05"
              min={0}
              required
              value={form.salaryPackage}
              onChange={(e) => setForm({ ...form, salaryPackage: e.target.value })}
              placeholder="e.g., 8.5"
              className="px-gutter-md py-gutter-sm rounded border border-light-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-low text-body-md tabular-nums"
            />
          </label>

          <label className="flex flex-col gap-gutter-xs md:col-span-2">
            <span className="font-label text-label-md">Job Description *</span>
            <textarea
              rows={2}
              required
              value={form.jobDescription}
              onChange={(e) => setForm({ ...form, jobDescription: e.target.value })}
              placeholder="Outline core responsibilities, tech stack, and selection process..."
              className="px-gutter-md py-gutter-sm rounded border border-light-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-low text-body-md"
            />
          </label>

          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md">Job Location *</span>
            <input
              type="text"
              required
              value={form.jobLocation}
              onChange={(e) => setForm({ ...form, jobLocation: e.target.value })}
              placeholder="e.g., Noida / Bengaluru"
              className="px-gutter-md py-gutter-sm rounded border border-light-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-low text-body-md"
            />
          </label>

          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md">Employment Type</span>
            <select
              value={form.employmentType}
              onChange={(e) => setForm({ ...form, employmentType: e.target.value })}
              className="px-gutter-md py-gutter-sm rounded border border-light-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-low text-body-md"
            >
              <option value="Full-Time">Full-Time</option>
              <option value="Internship">Internship</option>
              <option value="PPO">PPO</option>
              <option value="Contract">Contract</option>
            </select>
          </label>

          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md">Required Skills (comma separated)</span>
            <input
              type="text"
              value={form.requiredSkillsText}
              onChange={(e) => setForm({ ...form, requiredSkillsText: e.target.value })}
              placeholder="React.js, Node.js, MongoDB"
              className="px-gutter-md py-gutter-sm rounded border border-light-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-low text-body-md"
            />
          </label>

          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md">Drive Status</span>
            <select
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
              className="px-gutter-md py-gutter-sm rounded border border-light-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-low text-body-md"
            >
              <option value="Active">Active (Published)</option>
              <option value="Pending">Pending</option>
              <option value="Closed">Closed</option>
            </select>
          </label>

          <div className="flex flex-col gap-gutter-xs md:col-span-3">
            <span className="font-label text-label-md">Eligible Courses *</span>
            <div className="flex flex-wrap gap-gutter-md pt-gutter-xs">
              {COURSE_OPTIONS.map((course) => (
                <label key={course} className="inline-flex items-center gap-gutter-xs text-body-md">
                  <input
                    type="checkbox"
                    checked={form.eligibleCourses.includes(course)}
                    onChange={() => toggleCourse(course)}
                    className="rounded border-light-outline-variant text-light-primary focus:ring-royal"
                  />
                  {course}
                </label>
              ))}
            </div>
          </div>

          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md">Minimum CGPA *</span>
            <input
              type="number"
              step="0.01"
              min={0}
              max={10}
              required
              value={form.minimumCGPA}
              onChange={(e) => setForm({ ...form, minimumCGPA: e.target.value })}
              className="px-gutter-md py-gutter-sm rounded border border-light-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-low text-body-md tabular-nums"
            />
          </label>

          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md">Graduation Year *</span>
            <input
              type="number"
              min={2020}
              max={2035}
              required
              value={form.graduationYear}
              onChange={(e) => setForm({ ...form, graduationYear: e.target.value })}
              className="px-gutter-md py-gutter-sm rounded border border-light-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-low text-body-md tabular-nums"
            />
          </label>

          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md">Max Allowed Active Backlogs *</span>
            <input
              type="number"
              min={0}
              max={50}
              required
              value={form.maximumBacklogs}
              onChange={(e) => setForm({ ...form, maximumBacklogs: e.target.value })}
              className="px-gutter-md py-gutter-sm rounded border border-light-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-low text-body-md tabular-nums"
            />
          </label>

          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md">Application Deadline *</span>
            <input
              type="date"
              required
              value={form.applicationDeadline}
              onChange={(e) => setForm({ ...form, applicationDeadline: e.target.value })}
              className="px-gutter-md py-gutter-sm rounded border border-light-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-low text-body-md tabular-nums"
            />
          </label>

          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md">Tentative Interview Date</span>
            <input
              type="date"
              value={form.interviewDate}
              onChange={(e) => setForm({ ...form, interviewDate: e.target.value })}
              className="px-gutter-md py-gutter-sm rounded border border-light-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-low text-body-md tabular-nums"
            />
          </label>

          <div className="md:col-span-3 flex items-center justify-end gap-gutter-sm pt-gutter-sm border-t border-light-outline-variant">
            <button
              type="button"
              onClick={resetForm}
              className="px-gutter-lg py-gutter-sm rounded border border-light-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low font-label text-label-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-gutter-lg py-gutter-sm rounded bg-light-primary text-light-on-primary shadow-sm hover:bg-royal font-label text-label-lg disabled:opacity-60"
            >
              {saving ? 'Saving...' : editingId ? 'Update Drive' : 'Publish Drive'}
            </button>
          </div>
        </form>
      </section>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title={
          (deleteTarget?.applicantCount || 0) > 0
            ? `Archive ${deleteTarget?.jobTitle}?`
            : `Delete ${deleteTarget?.jobTitle}?`
        }
        message={
          (deleteTarget?.applicantCount || 0) > 0
            ? 'This drive already has student applications and will be archived.'
            : 'This unused placement drive will be permanently deleted.'
        }
        confirmLabel={(deleteTarget?.applicantCount || 0) > 0 ? 'Archive Drive' : 'Delete Drive'}
        variant="danger"
        onConfirm={handleDeleteOrArchive}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
