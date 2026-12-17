import React, { useCallback, useEffect, useState } from 'react';
import { Briefcase, Plus } from 'lucide-react';
import api, { extractErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { formatCgpa, formatDate, formatDateInput, formatPackage } from '../../utils/formatters';
import StatusBadge from '../../components/StatusBadge';
import { DashboardSkeleton, ErrorRetryCard, EmptyState } from '../../components/LoadingSkeleton';

const COURSES = ['MCA', 'B.Tech CSE', 'B.Tech IT', 'B.Tech', 'MBA'];

export default function RecruiterDrivesPage() {
  const toast = useToast();
  const [drives, setDrives] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const [form, setForm] = useState({
    companyId: '',
    jobTitle: '',
    salaryPackage: '',
    jobDescription: '',
    jobLocation: '',
    eligibleCourses: ['MCA', 'B.Tech CSE'],
    minimumCGPA: '7.00',
    maximumBacklogs: '0',
    graduationYear: String(new Date().getFullYear() + 1),
    applicationDeadline: '',
    status: 'Active',
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [drRes, compRes] = await Promise.all([
        api.get('/recruiter/drives'),
        api.get('/companies'),
      ]);
      setDrives(drRes.data?.data?.drives || []);
      const comps = compRes.data?.data?.companies || [];
      setCompanies(comps);
      if (comps.length > 0 && !form.companyId) {
        setForm((prev) => ({ ...prev, companyId: comps[0]._id }));
      }
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load recruiter drives.'));
    } finally {
      setLoading(false);
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.companyId) {
      toast.error('No company assigned to your recruiter account.');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        ...form,
        salaryPackage: Number(form.salaryPackage),
        minimumCGPA: Number(form.minimumCGPA),
        maximumBacklogs: Number(form.maximumBacklogs),
        graduationYear: Number(form.graduationYear),
      };
      if (editingId) {
        await api.put(`/drives/${editingId}`, payload);
        toast.success('Drive updated successfully.');
      } else {
        await api.post('/drives', payload);
        toast.success('Placement drive published!');
      }
      setEditingId(null);
      setForm((prev) => ({
        ...prev,
        jobTitle: '',
        salaryPackage: '',
        jobDescription: '',
        jobLocation: '',
        applicationDeadline: '',
      }));
      await loadData();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <DashboardSkeleton />;
  if (error) return <ErrorRetryCard message={error} onRetry={loadData} />;

  return (
    <div className="flex flex-col gap-gutter-lg">
      <div>
        <h2 className="font-headline text-headline-md text-navy dark:text-dark-on-surface">
          My Company Placement Drives
        </h2>
        <p className="font-body text-body-sm text-light-on-surface-variant">
          Publish and manage job opportunities strictly for your assigned company.
        </p>
      </div>

      {drives.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title="No placement drives created yet"
          description="Use the form below to publish a placement drive for your company."
        />
      ) : (
        <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant rounded-md shadow-sm overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-light-surface-container-low dark:bg-dark-surface-container-high border-b border-light-outline-variant">
              <tr>
                <th className="px-gutter-md py-gutter-sm font-label text-label-md">Role</th>
                <th className="px-gutter-md py-gutter-sm font-label text-label-md">Package</th>
                <th className="px-gutter-md py-gutter-sm font-label text-label-md">Min CGPA</th>
                <th className="px-gutter-md py-gutter-sm font-label text-label-md">Applicants</th>
                <th className="px-gutter-md py-gutter-sm font-label text-label-md">Deadline</th>
                <th className="px-gutter-md py-gutter-sm font-label text-label-md">Status</th>
                <th className="px-gutter-md py-gutter-sm font-label text-label-md text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-light-outline-variant">
              {drives.map((d) => (
                <tr key={d._id}>
                  <td className="px-gutter-md py-gutter-sm font-title text-title-md">{d.jobTitle}</td>
                  <td className="px-gutter-md py-gutter-sm tabular-nums">{formatPackage(d.salaryPackage)}</td>
                  <td className="px-gutter-md py-gutter-sm tabular-nums">{formatCgpa(d.minimumCGPA)}</td>
                  <td className="px-gutter-md py-gutter-sm tabular-nums">{d.applicantCount || 0}</td>
                  <td className="px-gutter-md py-gutter-sm tabular-nums">{formatDate(d.applicationDeadline)}</td>
                  <td className="px-gutter-md py-gutter-sm"><StatusBadge status={d.status} /></td>
                  <td className="px-gutter-md py-gutter-sm text-right">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(d._id);
                        setForm({
                          companyId: d.companyId?._id || companies[0]?._id || '',
                          jobTitle: d.jobTitle,
                          salaryPackage: String(d.salaryPackage),
                          jobDescription: d.jobDescription,
                          jobLocation: d.jobLocation,
                          eligibleCourses: d.eligibleCourses || ['MCA'],
                          minimumCGPA: String(d.minimumCGPA),
                          maximumBacklogs: String(d.maximumBacklogs),
                          graduationYear: String(d.graduationYear),
                          applicationDeadline: formatDateInput(d.applicationDeadline),
                          status: d.status,
                        });
                      }}
                      className="px-3 py-1 rounded border border-light-outline-variant font-label text-label-sm"
                    >
                      Edit
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Create / Edit Drive Form */}
      <section className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
        <div className="flex items-center gap-2 border-b border-light-outline-variant pb-2">
          <Plus className="w-5 h-5 text-light-primary" />
          <h3 className="font-headline text-headline-sm">
            {editingId ? 'Edit Placement Drive' : 'Create New Placement Drive'}
          </h3>
        </div>
        <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-3 gap-gutter-md">
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md">Company</span>
            <select
              required
              value={form.companyId}
              onChange={(e) => setForm({ ...form, companyId: e.target.value })}
              className="px-3 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-low text-body-md"
            >
              {companies.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.companyName}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md">Job Title *</span>
            <input
              type="text"
              required
              value={form.jobTitle}
              onChange={(e) => setForm({ ...form, jobTitle: e.target.value })}
              className="px-3 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-low text-body-md"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md">Salary Package (LPA) *</span>
            <input
              type="number"
              step="0.1"
              min={0}
              required
              value={form.salaryPackage}
              onChange={(e) => setForm({ ...form, salaryPackage: e.target.value })}
              className="px-3 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-low text-body-md"
            />
          </label>
          <label className="flex flex-col gap-1 md:col-span-2">
            <span className="font-label text-label-md">Job Description *</span>
            <textarea
              rows={2}
              required
              value={form.jobDescription}
              onChange={(e) => setForm({ ...form, jobDescription: e.target.value })}
              className="px-3 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-low text-body-md"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md">Location *</span>
            <input
              type="text"
              required
              value={form.jobLocation}
              onChange={(e) => setForm({ ...form, jobLocation: e.target.value })}
              className="px-3 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-low text-body-md"
            />
          </label>
          <div className="md:col-span-3 flex flex-wrap gap-4">
            {COURSES.map((c) => (
              <label key={c} className="inline-flex items-center gap-1.5 text-body-md">
                <input
                  type="checkbox"
                  checked={form.eligibleCourses.includes(c)}
                  onChange={() =>
                    setForm((prev) => ({
                      ...prev,
                      eligibleCourses: prev.eligibleCourses.includes(c)
                        ? prev.eligibleCourses.filter((x) => x !== c)
                        : [...prev.eligibleCourses, c],
                    }))
                  }
                  className="rounded border-light-outline-variant text-light-primary"
                />
                {c}
              </label>
            ))}
          </div>
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md">Minimum CGPA *</span>
            <input
              type="number"
              step="0.01"
              min={0}
              max={10}
              required
              value={form.minimumCGPA}
              onChange={(e) => setForm({ ...form, minimumCGPA: e.target.value })}
              className="px-3 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-low text-body-md"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md">Max Backlogs *</span>
            <input
              type="number"
              min={0}
              required
              value={form.maximumBacklogs}
              onChange={(e) => setForm({ ...form, maximumBacklogs: e.target.value })}
              className="px-3 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-low text-body-md"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md">Graduation Year *</span>
            <input
              type="number"
              required
              value={form.graduationYear}
              onChange={(e) => setForm({ ...form, graduationYear: e.target.value })}
              className="px-3 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-low text-body-md"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md">Application Deadline *</span>
            <input
              type="date"
              required
              value={form.applicationDeadline}
              onChange={(e) => setForm({ ...form, applicationDeadline: e.target.value })}
              className="px-3 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-low text-body-md"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md">Status</span>
            <select
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
              className="px-3 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-low text-body-md"
            >
              <option value="Active">Active</option>
              <option value="Closed">Closed</option>
            </select>
          </label>
          <div className="md:col-span-3 flex justify-end gap-2 pt-2 border-t border-light-outline-variant">
            {editingId && (
              <button
                type="button"
                onClick={() => setEditingId(null)}
                className="px-4 py-2 rounded border border-light-outline-variant font-label text-label-md"
              >
                Cancel Edit
              </button>
            )}
            <button
              type="submit"
              disabled={saving || companies.length === 0}
              className="px-5 py-2 rounded bg-light-primary text-light-on-primary font-label text-label-md disabled:opacity-60"
            >
              {saving ? 'Saving...' : editingId ? 'Update Drive' : 'Publish Drive'}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
