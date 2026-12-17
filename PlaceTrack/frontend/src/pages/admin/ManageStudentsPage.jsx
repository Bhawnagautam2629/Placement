import React, { useCallback, useEffect, useState } from 'react';
import { Search, Users, Eye, EyeOff, FileText, X, UserCheck, UserX, Edit2, UserPlus } from 'lucide-react';
import api, { API_BASE_URL, extractErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { formatCgpa, formatDate, formatPackage } from '../../utils/formatters';
import StatusBadge from '../../components/StatusBadge';
import { DashboardSkeleton, ErrorRetryCard, EmptyState } from '../../components/LoadingSkeleton';

export default function ManageStudentsPage() {
  const toast = useToast();
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [filters, setFilters] = useState({
    q: '',
    course: 'All',
    minCgpa: '',
    placementStatus: 'all',
  });

  const [detailModal, setDetailModal] = useState(null); // { student, applications }
  const [editStudent, setEditStudent] = useState(null);
  const [addOpen, setAddOpen] = useState(false);
  const [showAddPwd, setShowAddPwd] = useState(false);
  const [newStudent, setNewStudent] = useState({
    fullName: '',
    rollNumber: '',
    email: '',
    password: '',
    course: 'MCA',
    department: 'Computer Applications',
    cgpa: '',
    graduationYear: String(new Date().getFullYear() + 1),
    activeBacklogs: '0',
    phone: '',
    skillsText: '',
    address: '',
  });
  const [saving, setSaving] = useState(false);

  const loadStudents = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = {};
      if (filters.q.trim()) params.q = filters.q.trim();
      if (filters.course !== 'All') params.course = filters.course;
      if (filters.minCgpa !== '') params.minCgpa = filters.minCgpa;
      if (filters.placementStatus !== 'all') params.placementStatus = filters.placementStatus;
      const res = await api.get('/admin/students', { params });
      setStudents(res.data?.data?.students || []);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load students.'));
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadStudents();
  }, [loadStudents]);

  const openDetail = async (studentId) => {
    try {
      const res = await api.get(`/admin/students/${studentId}`);
      setDetailModal(res.data.data);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const handleToggleActive = async (student) => {
    const nextState = !student.userId?.isActive;
    try {
      await api.put(`/admin/students/${student._id}`, { isActive: nextState });
      toast.success(`Student account ${nextState ? 'activated' : 'deactivated'}.`);
      await loadStudents();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put(`/admin/students/${editStudent._id}`, {
        fullName: editStudent.fullName,
        course: editStudent.course,
        department: editStudent.department,
        cgpa: editStudent.cgpa === '' ? null : Number(editStudent.cgpa),
        graduationYear: editStudent.graduationYear === '' ? null : Number(editStudent.graduationYear),
        activeBacklogs: Number(editStudent.activeBacklogs || 0),
        phone: editStudent.phone,
      });
      toast.success('Student record updated.');
      setEditStudent(null);
      await loadStudents();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleCreateStudent = async (e) => {
    e.preventDefault();
    if (!newStudent.fullName.trim() || !newStudent.rollNumber.trim() || !newStudent.email.trim()) {
      toast.error('Full name, roll number, and email are required.');
      return;
    }
    if (newStudent.password.length < 8) {
      toast.error('Initial password must be at least 8 characters.');
      return;
    }
    setSaving(true);
    try {
      await api.post('/admin/students', {
        fullName: newStudent.fullName.trim(),
        rollNumber: newStudent.rollNumber.trim(),
        email: newStudent.email.trim(),
        password: newStudent.password,
        course: newStudent.course.trim(),
        department: newStudent.department.trim(),
        cgpa: newStudent.cgpa === '' ? null : Number(newStudent.cgpa),
        graduationYear: newStudent.graduationYear === '' ? null : Number(newStudent.graduationYear),
        activeBacklogs: Number(newStudent.activeBacklogs || 0),
        phone: newStudent.phone.trim(),
        skills: newStudent.skillsText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        address: newStudent.address.trim(),
      });
      toast.success('Student added successfully.');
      setAddOpen(false);
      setNewStudent({
        fullName: '',
        rollNumber: '',
        email: '',
        password: '',
        course: 'MCA',
        department: 'Computer Applications',
        cgpa: '',
        graduationYear: String(new Date().getFullYear() + 1),
        activeBacklogs: '0',
        phone: '',
        skillsText: '',
        address: '',
      });
      await loadStudents();
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to add student.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col gap-gutter-lg">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-headline text-headline-md text-navy dark:text-dark-on-surface">
            Manage Students
          </h2>
          <p className="font-body text-body-sm text-light-on-surface-variant">
            Add students, inspect resumes and academic profiles, manage account status, and view
            application histories.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setAddOpen(true)}
          className="inline-flex items-center gap-gutter-sm px-gutter-md py-gutter-sm rounded bg-light-primary text-light-on-primary shadow-sm hover:bg-royal font-label text-label-lg"
        >
          <UserPlus className="w-4 h-4" />
          Add Student
        </button>
      </div>

      {/* Filters */}
      <section className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-md shadow-sm grid grid-cols-1 md:grid-cols-12 gap-gutter-md">
        <div className="md:col-span-5 relative flex items-center">
          <Search className="w-4 h-4 text-light-outline absolute left-3 pointer-events-none" />
          <input
            type="search"
            value={filters.q}
            onChange={(e) => setFilters({ ...filters, q: e.target.value })}
            placeholder="Search by student name or roll number..."
            className="w-full pl-10 pr-gutter-md py-gutter-sm rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-low text-body-md"
          />
        </div>
        <div className="md:col-span-2">
          <select
            aria-label="Filter by course"
            value={filters.course}
            onChange={(e) => setFilters({ ...filters, course: e.target.value })}
            className="w-full px-gutter-md py-gutter-sm rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-low text-body-md"
          >
            <option value="All">All Courses</option>
            <option value="MCA">MCA</option>
            <option value="B.Tech CSE">B.Tech CSE</option>
            <option value="B.Tech IT">B.Tech IT</option>
            <option value="MBA">MBA</option>
          </select>
        </div>
        <div className="md:col-span-2">
          <input
            type="number"
            step="0.1"
            min={0}
            max={10}
            value={filters.minCgpa}
            onChange={(e) => setFilters({ ...filters, minCgpa: e.target.value })}
            placeholder="Min CGPA"
            className="w-full px-gutter-md py-gutter-sm rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-low text-body-md tabular-nums"
          />
        </div>
        <div className="md:col-span-3">
          <select
            aria-label="Filter by placement status"
            value={filters.placementStatus}
            onChange={(e) => setFilters({ ...filters, placementStatus: e.target.value })}
            className="w-full px-gutter-md py-gutter-sm rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-low text-body-md"
          >
            <option value="all">All Placement Statuses</option>
            <option value="placed">Placed Only</option>
            <option value="unplaced">Unplaced Only</option>
          </select>
        </div>
      </section>

      {loading ? (
        <DashboardSkeleton />
      ) : error ? (
        <ErrorRetryCard message={error} onRetry={loadStudents} />
      ) : students.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No matching students found"
          description="Try adjusting your search or filter criteria, or add a new student."
          action={
            <button
              type="button"
              onClick={() => setAddOpen(true)}
              className="inline-flex items-center gap-1.5 px-gutter-md py-gutter-sm rounded bg-light-primary text-light-on-primary font-label text-label-md"
            >
              <UserPlus className="w-4 h-4" />
              Add Student
            </button>
          }
        />
      ) : (
        <section className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-md shadow-sm overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-light-surface-container-low dark:bg-dark-surface-container-high border-b border-light-outline-variant">
              <tr>
                <th className="px-gutter-md py-gutter-sm font-label text-label-md text-light-on-surface-variant">
                  Roll Number
                </th>
                <th className="px-gutter-md py-gutter-sm font-label text-label-md text-light-on-surface-variant">
                  Student
                </th>
                <th className="px-gutter-md py-gutter-sm font-label text-label-md text-light-on-surface-variant">
                  Course / Batch
                </th>
                <th className="px-gutter-md py-gutter-sm font-label text-label-md text-light-on-surface-variant">
                  CGPA / Backlogs
                </th>
                <th className="px-gutter-md py-gutter-sm font-label text-label-md text-light-on-surface-variant">
                  Placement
                </th>
                <th className="px-gutter-md py-gutter-sm font-label text-label-md text-light-on-surface-variant">
                  Account
                </th>
                <th className="px-gutter-md py-gutter-sm font-label text-label-md text-light-on-surface-variant text-right">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
              {students.map((st) => (
                <tr key={st._id} className="hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high">
                  <td className="px-gutter-md py-gutter-sm font-mono text-body-sm text-navy dark:text-dark-on-surface tabular-nums">
                    {st.rollNumber}
                  </td>
                  <td className="px-gutter-md py-gutter-sm">
                    <div className="font-title text-title-md text-navy dark:text-dark-on-surface">
                      {st.userId?.fullName}
                    </div>
                    <div className="font-body text-body-sm text-light-on-surface-variant">
                      {st.userId?.email}
                    </div>
                  </td>
                  <td className="px-gutter-md py-gutter-sm font-body text-body-md">
                    {st.course || '—'} · {st.graduationYear || '—'}
                  </td>
                  <td className="px-gutter-md py-gutter-sm font-body text-body-md tabular-nums">
                    {formatCgpa(st.cgpa)} · {st.activeBacklogs ?? 0} backlogs
                  </td>
                  <td className="px-gutter-md py-gutter-sm">
                    {st.isPlaced ? (
                      <StatusBadge status="Selected" />
                    ) : (
                      <span className="font-body text-body-sm text-light-on-surface-variant">
                        {st.applicationCount} applied
                      </span>
                    )}
                  </td>
                  <td className="px-gutter-md py-gutter-sm">
                    <StatusBadge status={st.userId?.isActive ? 'Active' : 'Closed'} />
                  </td>
                  <td className="px-gutter-md py-gutter-sm text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openDetail(st._id)}
                        title="View Profile & History"
                        className="p-1.5 rounded border border-light-outline-variant hover:bg-light-surface-container"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setEditStudent({
                            _id: st._id,
                            fullName: st.userId?.fullName || '',
                            course: st.course || '',
                            department: st.department || '',
                            cgpa: st.cgpa ?? '',
                            graduationYear: st.graduationYear ?? '',
                            activeBacklogs: st.activeBacklogs ?? 0,
                            phone: st.phone || '',
                          })
                        }
                        title="Edit Student"
                        className="p-1.5 rounded border border-light-outline-variant hover:bg-light-surface-container"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      {st.resumeFileId && (
                        <a
                          href={`${API_BASE_URL}/students/${st._id}/resume`}
                          target="_blank"
                          rel="noreferrer"
                          title="View Resume PDF"
                          className="p-1.5 rounded border border-light-outline-variant text-light-primary hover:bg-light-primary-container"
                        >
                          <FileText className="w-4 h-4" />
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => handleToggleActive(st)}
                        title={st.userId?.isActive ? 'Deactivate Account' : 'Activate Account'}
                        className={`p-1.5 rounded ${
                          st.userId?.isActive
                            ? 'bg-danger-container text-on-danger-container'
                            : 'bg-success-container text-on-success-container'
                        }`}
                      >
                        {st.userId?.isActive ? (
                          <UserX className="w-4 h-4" />
                        ) : (
                          <UserCheck className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      {/* Student Detail & Application History Modal */}
      {detailModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-navy/60 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container rounded-md shadow-xl max-w-2xl w-full p-gutter-lg max-h-[90vh] overflow-y-auto flex flex-col gap-gutter-md">
            <div className="flex items-start justify-between border-b border-light-outline-variant pb-gutter-sm">
              <div>
                <h3 className="font-headline text-headline-sm text-navy dark:text-dark-on-surface">
                  {detailModal.student?.userId?.fullName}
                </h3>
                <p className="font-mono text-body-sm text-light-on-surface-variant">
                  {detailModal.student?.rollNumber} · {detailModal.student?.userId?.email}
                </p>
              </div>
              <button type="button" onClick={() => setDetailModal(null)}>
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-body-sm">
              <div>
                <span className="text-light-on-surface-variant block">Course</span>
                <strong>{detailModal.student?.course || '—'}</strong>
              </div>
              <div>
                <span className="text-light-on-surface-variant block">CGPA</span>
                <strong className="tabular-nums">{formatCgpa(detailModal.student?.cgpa)}</strong>
              </div>
              <div>
                <span className="text-light-on-surface-variant block">Backlogs</span>
                <strong className="tabular-nums">{detailModal.student?.activeBacklogs ?? 0}</strong>
              </div>
              <div>
                <span className="text-light-on-surface-variant block">Batch</span>
                <strong className="tabular-nums">{detailModal.student?.graduationYear || '—'}</strong>
              </div>
            </div>

            {detailModal.student?.skills?.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {detailModal.student.skills.map((sk) => (
                  <span
                    key={sk}
                    className="px-2.5 py-0.5 rounded-full bg-light-primary-container text-light-on-primary-container font-label text-label-sm"
                  >
                    {sk}
                  </span>
                ))}
              </div>
            )}

            {detailModal.student?.resumeFileId && (
              <div className="flex items-center justify-between p-3 rounded bg-light-surface-container-low dark:bg-dark-surface-container-high">
                <span className="font-label text-label-md">
                  Resume: {detailModal.student.resumeFileName}
                </span>
                <a
                  href={`${API_BASE_URL}/students/${detailModal.student._id}/resume`}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3 py-1 rounded bg-light-primary text-light-on-primary font-label text-label-sm"
                >
                  Open PDF
                </a>
              </div>
            )}

            <div>
              <h4 className="font-title text-title-md mb-2">
                Application History ({detailModal.applications?.length || 0})
              </h4>
              {!detailModal.applications?.length ? (
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  This student has not applied to any placement drives yet.
                </p>
              ) : (
                <div className="divide-y divide-light-outline-variant border border-light-outline-variant rounded">
                  {detailModal.applications.map((a) => (
                    <div key={a._id} className="p-3 flex items-center justify-between gap-2">
                      <div>
                        <p className="font-title text-title-md">
                          {a.driveId?.companyId?.companyName} — {a.driveId?.jobTitle}
                        </p>
                        <p className="font-body text-body-sm text-light-on-surface-variant">
                          {formatPackage(a.driveId?.salaryPackage)} · Applied {formatDate(a.appliedAt)}
                        </p>
                      </div>
                      <StatusBadge status={a.status} />
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Edit Student Modal */}
      {editStudent && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-navy/60 p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleSaveEdit}
            className="bg-light-surface-container-lowest dark:bg-dark-surface-container rounded-md shadow-xl max-w-lg w-full p-gutter-lg flex flex-col gap-gutter-md"
          >
            <div className="flex items-center justify-between border-b border-light-outline-variant pb-2">
              <h3 className="font-headline text-headline-sm">Edit Student Information</h3>
              <button type="button" onClick={() => setEditStudent(null)}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
              <label className="flex flex-col gap-1 sm:col-span-2">
                <span className="font-label text-label-md">Full Name</span>
                <input
                  type="text"
                  required
                  value={editStudent.fullName}
                  onChange={(e) => setEditStudent({ ...editStudent, fullName: e.target.value })}
                  className="px-3 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-low text-body-md"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md">Course</span>
                <input
                  type="text"
                  value={editStudent.course}
                  onChange={(e) => setEditStudent({ ...editStudent, course: e.target.value })}
                  className="px-3 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-low text-body-md"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md">Department</span>
                <input
                  type="text"
                  value={editStudent.department}
                  onChange={(e) => setEditStudent({ ...editStudent, department: e.target.value })}
                  className="px-3 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-low text-body-md"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md">CGPA</span>
                <input
                  type="number"
                  step="0.01"
                  min={0}
                  max={10}
                  value={editStudent.cgpa}
                  onChange={(e) => setEditStudent({ ...editStudent, cgpa: e.target.value })}
                  className="px-3 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-low text-body-md"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md">Active Backlogs</span>
                <input
                  type="number"
                  min={0}
                  value={editStudent.activeBacklogs}
                  onChange={(e) =>
                    setEditStudent({ ...editStudent, activeBacklogs: e.target.value })
                  }
                  className="px-3 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-low text-body-md"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md">Graduation Year</span>
                <input
                  type="number"
                  value={editStudent.graduationYear}
                  onChange={(e) =>
                    setEditStudent({ ...editStudent, graduationYear: e.target.value })
                  }
                  className="px-3 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-low text-body-md"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md">Phone</span>
                <input
                  type="text"
                  value={editStudent.phone}
                  onChange={(e) => setEditStudent({ ...editStudent, phone: e.target.value })}
                  className="px-3 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-low text-body-md"
                />
              </label>
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-light-outline-variant">
              <button
                type="button"
                onClick={() => setEditStudent(null)}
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

      {/* Add Student Modal */}
      {addOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-navy/60 p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleCreateStudent}
            className="bg-light-surface-container-lowest dark:bg-dark-surface-container rounded-md shadow-xl max-w-2xl w-full p-gutter-lg max-h-[90vh] overflow-y-auto flex flex-col gap-gutter-md"
          >
            <div className="flex items-center justify-between border-b border-light-outline-variant pb-2">
              <h3 className="font-headline text-headline-sm">Add New Student</h3>
              <button type="button" onClick={() => setAddOpen(false)} aria-label="Close add student modal">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md">Full Name *</span>
                <input
                  type="text"
                  required
                  value={newStudent.fullName}
                  onChange={(e) => setNewStudent({ ...newStudent, fullName: e.target.value })}
                  placeholder="e.g., Priya Nair"
                  className="px-3 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-low text-body-md"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md">Roll Number *</span>
                <input
                  type="text"
                  required
                  value={newStudent.rollNumber}
                  onChange={(e) => setNewStudent({ ...newStudent, rollNumber: e.target.value })}
                  placeholder="e.g., 202510116100075"
                  className="px-3 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-low font-mono text-body-md"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md">Institutional Email *</span>
                <input
                  type="email"
                  required
                  value={newStudent.email}
                  onChange={(e) => setNewStudent({ ...newStudent, email: e.target.value })}
                  placeholder="priya.nair@kiet.edu"
                  className="px-3 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-low text-body-md"
                />
              </label>
              <div className="flex flex-col gap-1">
                <span className="font-label text-label-md">Initial Password *</span>
                <div className="relative flex items-center">
                  <input
                    type={showAddPwd ? 'text' : 'password'}
                    required
                    minLength={8}
                    value={newStudent.password}
                    onChange={(e) => setNewStudent({ ...newStudent, password: e.target.value })}
                    placeholder="Min. 8 characters"
                    className="w-full pl-3 pr-9 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-low text-body-md"
                  />
                  <button
                    type="button"
                    onClick={() => setShowAddPwd((v) => !v)}
                    aria-label="Toggle password visibility"
                    className="absolute right-2.5 text-light-outline hover:text-navy"
                  >
                    {showAddPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md">Course</span>
                <select
                  value={newStudent.course}
                  onChange={(e) => setNewStudent({ ...newStudent, course: e.target.value })}
                  className="px-3 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-low text-body-md"
                >
                  <option value="MCA">MCA</option>
                  <option value="B.Tech CSE">B.Tech CSE</option>
                  <option value="B.Tech IT">B.Tech IT</option>
                  <option value="B.Tech">B.Tech</option>
                  <option value="MBA">MBA</option>
                  <option value="BCA">BCA</option>
                </select>
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md">Department</span>
                <input
                  type="text"
                  value={newStudent.department}
                  onChange={(e) => setNewStudent({ ...newStudent, department: e.target.value })}
                  className="px-3 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-low text-body-md"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md">CGPA</span>
                <input
                  type="number"
                  step="0.01"
                  min={0}
                  max={10}
                  value={newStudent.cgpa}
                  onChange={(e) => setNewStudent({ ...newStudent, cgpa: e.target.value })}
                  placeholder="8.25"
                  className="px-3 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-low text-body-md tabular-nums"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md">Graduation Year</span>
                <input
                  type="number"
                  min={2020}
                  max={2035}
                  value={newStudent.graduationYear}
                  onChange={(e) => setNewStudent({ ...newStudent, graduationYear: e.target.value })}
                  className="px-3 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-low text-body-md tabular-nums"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md">Active Backlogs</span>
                <input
                  type="number"
                  min={0}
                  value={newStudent.activeBacklogs}
                  onChange={(e) => setNewStudent({ ...newStudent, activeBacklogs: e.target.value })}
                  className="px-3 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-low text-body-md tabular-nums"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md">Phone Number</span>
                <input
                  type="tel"
                  value={newStudent.phone}
                  onChange={(e) => setNewStudent({ ...newStudent, phone: e.target.value })}
                  placeholder="+91 98765 43210"
                  className="px-3 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-low text-body-md"
                />
              </label>
              <label className="flex flex-col gap-1 sm:col-span-2">
                <span className="font-label text-label-md">Technical Skills (comma separated)</span>
                <input
                  type="text"
                  value={newStudent.skillsText}
                  onChange={(e) => setNewStudent({ ...newStudent, skillsText: e.target.value })}
                  placeholder="React.js, Node.js, MongoDB, Java"
                  className="px-3 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-low text-body-md"
                />
              </label>
              <label className="flex flex-col gap-1 sm:col-span-2">
                <span className="font-label text-label-md">Address</span>
                <input
                  type="text"
                  value={newStudent.address}
                  onChange={(e) => setNewStudent({ ...newStudent, address: e.target.value })}
                  placeholder="City, State"
                  className="px-3 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-low text-body-md"
                />
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-light-outline-variant">
              <button
                type="button"
                onClick={() => setAddOpen(false)}
                className="px-4 py-2 rounded border border-light-outline-variant font-label text-label-md"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 rounded bg-light-primary text-light-on-primary font-label text-label-md hover:bg-royal disabled:opacity-60"
              >
                {saving ? 'Adding...' : 'Add Student'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
