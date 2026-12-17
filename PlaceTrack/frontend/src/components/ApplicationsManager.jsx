import React, { useCallback, useEffect, useState } from 'react';
import { Search, FileText, Calendar, CheckSquare, ClipboardList, X } from 'lucide-react';
import api, { API_BASE_URL, extractErrorMessage } from '../services/api';
import { useToast } from '../context/ToastContext';
import { formatCgpa, formatDate, formatPackage } from '../utils/formatters';
import StatusBadge from './StatusBadge';
import { DashboardSkeleton, ErrorRetryCard, EmptyState } from './LoadingSkeleton';

const ALLOWED_NEXT = {
  Applied: ['Shortlisted', 'Assessment', 'Interview', 'Rejected'],
  Shortlisted: ['Assessment', 'Interview', 'Selected', 'Rejected'],
  Assessment: ['Interview', 'Selected', 'Rejected'],
  Interview: ['Selected', 'Rejected'],
  Selected: [],
  Rejected: [],
};

export default function ApplicationsManager({ isRecruiter = false }) {
  const toast = useToast();
  const [applications, setApplications] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [drives, setDrives] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [filters, setFilters] = useState({
    q: '',
    companyId: '',
    driveId: '',
    status: 'All',
  });

  const [stageModal, setStageModal] = useState(null); // { app, nextStatus, remarks }
  const [interviewModal, setInterviewModal] = useState(null);
  const [profileModal, setProfileModal] = useState(null);
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const appsEndpoint = isRecruiter ? '/recruiter/applications' : '/applications';
      const drivesEndpoint = isRecruiter ? '/recruiter/drives' : '/drives';

      const params = {};
      if (filters.driveId) params.driveId = filters.driveId;
      if (filters.status && filters.status !== 'All') params.status = filters.status;
      if (filters.companyId && !isRecruiter) params.companyId = filters.companyId;
      if (filters.q.trim()) params.q = filters.q.trim();

      const [appRes, driveRes, compRes] = await Promise.all([
        api.get(appsEndpoint, { params }),
        api.get(drivesEndpoint),
        api.get('/companies'),
      ]);

      setApplications(appRes.data?.data?.applications || []);
      setDrives(driveRes.data?.data?.drives || []);
      setCompanies(compRes.data?.data?.companies || []);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load applications.'));
    } finally {
      setLoading(false);
    }
  }, [filters, isRecruiter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleStatusUpdate = async (e) => {
    e.preventDefault();
    if (!stageModal) return;
    setSaving(true);
    try {
      await api.put(`/applications/${stageModal.app._id}/status`, {
        status: stageModal.nextStatus,
        remarks: stageModal.remarks,
      });
      toast.success(`Candidate updated to ${stageModal.nextStatus} and notified.`);
      setStageModal(null);
      await loadData();
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to update status.'));
    } finally {
      setSaving(false);
    }
  };

  const handleScheduleInterview = async (e) => {
    e.preventDefault();
    if (!interviewModal) return;
    setSaving(true);
    try {
      await api.post('/interviews', {
        applicationId: interviewModal.app._id,
        roundName: interviewModal.roundName,
        interviewDate: interviewModal.interviewDate,
        interviewTime: interviewModal.interviewTime,
        interviewMode: interviewModal.interviewMode,
        venue: interviewModal.venue,
        meetingLink: interviewModal.meetingLink,
        instructions: interviewModal.instructions,
      });
      toast.success('Interview scheduled and student notified.');
      setInterviewModal(null);
      await loadData();
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to schedule interview.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col gap-gutter-lg">
      <div>
        <h2 className="font-headline text-headline-md text-navy dark:text-dark-on-surface">
          {isRecruiter ? 'Drive Applicants' : 'Manage Applications'}
        </h2>
        <p className="font-body text-body-sm text-light-on-surface-variant">
          Review candidate academic profiles and resumes, shortlist applicants, schedule interviews,
          and publish final selection results.
        </p>
      </div>

      {/* Filters */}
      <section className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-md shadow-sm grid grid-cols-1 md:grid-cols-12 gap-gutter-md">
        <div className="md:col-span-4 relative flex items-center">
          <Search className="w-4 h-4 text-light-outline absolute left-3 pointer-events-none" />
          <input
            type="search"
            value={filters.q}
            onChange={(e) => setFilters({ ...filters, q: e.target.value })}
            placeholder="Search student, roll no, role..."
            className="w-full pl-10 pr-gutter-md py-gutter-sm rounded border border-light-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-low text-body-md"
          />
        </div>
        {!isRecruiter && (
          <div className="md:col-span-3">
            <select
              aria-label="Filter by company"
              value={filters.companyId}
              onChange={(e) => setFilters({ ...filters, companyId: e.target.value })}
              className="w-full px-gutter-md py-gutter-sm rounded border border-light-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-low text-body-md"
            >
              <option value="">All Companies</option>
              {companies.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.companyName}
                </option>
              ))}
            </select>
          </div>
        )}
        <div className={isRecruiter ? 'md:col-span-4' : 'md:col-span-3'}>
          <select
            aria-label="Filter by drive"
            value={filters.driveId}
            onChange={(e) => setFilters({ ...filters, driveId: e.target.value })}
            className="w-full px-gutter-md py-gutter-sm rounded border border-light-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-low text-body-md"
          >
            <option value="">All Placement Drives</option>
            {drives.map((d) => (
              <option key={d._id} value={d._id}>
                {d.companyId?.companyName} — {d.jobTitle}
              </option>
            ))}
          </select>
        </div>
        <div className={isRecruiter ? 'md:col-span-4' : 'md:col-span-2'}>
          <select
            aria-label="Filter by status"
            value={filters.status}
            onChange={(e) => setFilters({ ...filters, status: e.target.value })}
            className="w-full px-gutter-md py-gutter-sm rounded border border-light-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-low text-body-md"
          >
            <option value="All">All Statuses</option>
            <option value="Applied">Applied</option>
            <option value="Shortlisted">Shortlisted</option>
            <option value="Assessment">Assessment</option>
            <option value="Interview">Interview</option>
            <option value="Selected">Selected</option>
            <option value="Rejected">Rejected</option>
          </select>
        </div>
      </section>

      {loading ? (
        <DashboardSkeleton />
      ) : error ? (
        <ErrorRetryCard message={error} onRetry={loadData} />
      ) : applications.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title="No applications found"
          description="Student applications for matching placement drives will appear here."
        />
      ) : (
        <section className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-md shadow-sm overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-light-surface-container-low dark:bg-dark-surface-container-high border-b border-light-outline-variant">
              <tr>
                <th className="px-gutter-md py-gutter-sm font-label text-label-md text-light-on-surface-variant">
                  Candidate
                </th>
                <th className="px-gutter-md py-gutter-sm font-label text-label-md text-light-on-surface-variant">
                  Academic
                </th>
                <th className="px-gutter-md py-gutter-sm font-label text-label-md text-light-on-surface-variant">
                  Drive &amp; Package
                </th>
                <th className="px-gutter-md py-gutter-sm font-label text-label-md text-light-on-surface-variant">
                  Applied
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
              {applications.map((app) => {
                const nextOptions = ALLOWED_NEXT[app.status] || [];
                return (
                  <tr key={app._id} className="hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high">
                    <td className="px-gutter-md py-gutter-sm">
                      <div className="font-title text-title-md text-navy dark:text-dark-on-surface">
                        {app.studentId?.userId?.fullName || 'Student'}
                      </div>
                      <div className="font-mono text-body-sm text-light-on-surface-variant tabular-nums">
                        {app.studentId?.rollNumber}
                      </div>
                    </td>
                    <td className="px-gutter-md py-gutter-sm font-body text-body-sm tabular-nums">
                      {app.studentId?.course} · CGPA {formatCgpa(app.studentId?.cgpa)}
                    </td>
                    <td className="px-gutter-md py-gutter-sm">
                      <div className="font-title text-title-md">
                        {app.driveId?.companyId?.companyName}
                      </div>
                      <div className="font-body text-body-sm text-light-on-surface-variant">
                        {app.driveId?.jobTitle} ({formatPackage(app.driveId?.salaryPackage)})
                      </div>
                    </td>
                    <td className="px-gutter-md py-gutter-sm font-body text-body-sm tabular-nums">
                      {formatDate(app.appliedAt)}
                    </td>
                    <td className="px-gutter-md py-gutter-sm">
                      <StatusBadge status={app.status} />
                    </td>
                    <td className="px-gutter-md py-gutter-sm text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setProfileModal(app)}
                          className="px-2.5 py-1 rounded border border-light-outline-variant font-label text-label-sm hover:bg-light-surface-container-low"
                        >
                          Profile
                        </button>
                        {app.studentId?.resumeFileId && (
                          <a
                            href={`${API_BASE_URL}/students/${app.studentId._id}/resume`}
                            target="_blank"
                            rel="noreferrer"
                            title="View Resume PDF"
                            className="p-1.5 rounded border border-light-outline-variant text-light-primary hover:bg-light-primary-container"
                          >
                            <FileText className="w-4 h-4" />
                          </a>
                        )}
                        {app.status !== 'Rejected' && app.status !== 'Selected' && (
                          <button
                            type="button"
                            onClick={() =>
                              setInterviewModal({
                                app,
                                roundName: 'Technical Interview',
                                interviewDate: '',
                                interviewTime: '10:30 AM IST',
                                interviewMode: 'Online',
                                venue: '',
                                meetingLink: '',
                                instructions: '',
                              })
                            }
                            title="Schedule Interview"
                            className="p-1.5 rounded border border-light-outline-variant text-warning hover:bg-warning-container"
                          >
                            <Calendar className="w-4 h-4" />
                          </button>
                        )}
                        {nextOptions.length > 0 && (
                          <button
                            type="button"
                            onClick={() =>
                              setStageModal({
                                app,
                                nextStatus: nextOptions[0],
                                remarks: app.remarks || '',
                              })
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-light-primary text-light-on-primary font-label text-label-sm hover:bg-royal"
                          >
                            <CheckSquare className="w-3.5 h-3.5" />
                            Update Stage
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>
      )}

      {/* Update Stage Modal */}
      {stageModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/60 p-4" role="dialog" aria-modal="true">
          <form
            onSubmit={handleStatusUpdate}
            className="bg-light-surface-container-lowest dark:bg-dark-surface-container rounded-md shadow-xl max-w-md w-full p-gutter-lg flex flex-col gap-gutter-md"
          >
            <div className="flex items-center justify-between border-b border-light-outline-variant pb-2">
              <h3 className="font-headline text-headline-sm">Update Recruitment Stage</h3>
              <button type="button" onClick={() => setStageModal(null)}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Candidate: <strong>{stageModal.app.studentId?.userId?.fullName}</strong> (Current:{' '}
              {stageModal.app.status})
            </p>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md">Next Status</span>
              <select
                value={stageModal.nextStatus}
                onChange={(e) => setStageModal({ ...stageModal, nextStatus: e.target.value })}
                className="px-3 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-low text-body-md"
              >
                {(ALLOWED_NEXT[stageModal.app.status] || []).map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md">Remarks (visible to student)</span>
              <textarea
                rows={3}
                value={stageModal.remarks}
                onChange={(e) => setStageModal({ ...stageModal, remarks: e.target.value })}
                placeholder="Optional feedback or next steps..."
                className="px-3 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-low text-body-md"
              />
            </label>
            <div className="flex justify-end gap-2 pt-2 border-t border-light-outline-variant">
              <button
                type="button"
                onClick={() => setStageModal(null)}
                className="px-4 py-2 rounded border border-light-outline-variant font-label text-label-md"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 rounded bg-light-primary text-light-on-primary font-label text-label-md"
              >
                {saving ? 'Updating...' : 'Save & Notify'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Schedule Interview Modal */}
      {interviewModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/60 p-4" role="dialog" aria-modal="true">
          <form
            onSubmit={handleScheduleInterview}
            className="bg-light-surface-container-lowest dark:bg-dark-surface-container rounded-md shadow-xl max-w-lg w-full p-gutter-lg flex flex-col gap-gutter-md"
          >
            <div className="flex items-center justify-between border-b border-light-outline-variant pb-2">
              <h3 className="font-headline text-headline-sm">Schedule Interview</h3>
              <button type="button" onClick={() => setInterviewModal(null)}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
              <label className="flex flex-col gap-1 sm:col-span-2">
                <span className="font-label text-label-md">Round Name *</span>
                <input
                  type="text"
                  required
                  value={interviewModal.roundName}
                  onChange={(e) =>
                    setInterviewModal({ ...interviewModal, roundName: e.target.value })
                  }
                  className="px-3 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-low text-body-md"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md">Date *</span>
                <input
                  type="date"
                  required
                  value={interviewModal.interviewDate}
                  onChange={(e) =>
                    setInterviewModal({ ...interviewModal, interviewDate: e.target.value })
                  }
                  className="px-3 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-low text-body-md"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md">Time *</span>
                <input
                  type="text"
                  required
                  value={interviewModal.interviewTime}
                  onChange={(e) =>
                    setInterviewModal({ ...interviewModal, interviewTime: e.target.value })
                  }
                  placeholder="10:30 AM IST"
                  className="px-3 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-low text-body-md"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md">Mode</span>
                <select
                  value={interviewModal.interviewMode}
                  onChange={(e) =>
                    setInterviewModal({ ...interviewModal, interviewMode: e.target.value })
                  }
                  className="px-3 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-low text-body-md"
                >
                  <option value="Online">Online</option>
                  <option value="Offline">Offline</option>
                  <option value="Hybrid">Hybrid</option>
                </select>
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md">Venue (if Offline/Hybrid)</span>
                <input
                  type="text"
                  value={interviewModal.venue}
                  onChange={(e) => setInterviewModal({ ...interviewModal, venue: e.target.value })}
                  placeholder="Placement Seminar Hall"
                  className="px-3 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-low text-body-md"
                />
              </label>
              <label className="flex flex-col gap-1 sm:col-span-2">
                <span className="font-label text-label-md">Meeting Link (if Online)</span>
                <input
                  type="url"
                  value={interviewModal.meetingLink}
                  onChange={(e) =>
                    setInterviewModal({ ...interviewModal, meetingLink: e.target.value })
                  }
                  placeholder="https://meet.google.com/..."
                  className="px-3 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-low text-body-md"
                />
              </label>
              <label className="flex flex-col gap-1 sm:col-span-2">
                <span className="font-label text-label-md">Instructions</span>
                <textarea
                  rows={2}
                  value={interviewModal.instructions}
                  onChange={(e) =>
                    setInterviewModal({ ...interviewModal, instructions: e.target.value })
                  }
                  className="px-3 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-low text-body-md"
                />
              </label>
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-light-outline-variant">
              <button
                type="button"
                onClick={() => setInterviewModal(null)}
                className="px-4 py-2 rounded border border-light-outline-variant font-label text-label-md"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 rounded bg-light-primary text-light-on-primary font-label text-label-md"
              >
                {saving ? 'Scheduling...' : 'Schedule & Notify'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Candidate Profile Quick View Modal */}
      {profileModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/60 p-4" role="dialog" aria-modal="true">
          <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container rounded-md shadow-xl max-w-lg w-full p-gutter-lg flex flex-col gap-gutter-md">
            <div className="flex items-start justify-between border-b border-light-outline-variant pb-2">
              <div>
                <h3 className="font-headline text-headline-sm">
                  {profileModal.studentId?.userId?.fullName}
                </h3>
                <p className="font-mono text-body-sm text-light-on-surface-variant">
                  {profileModal.studentId?.rollNumber} · {profileModal.studentId?.userId?.email}
                </p>
              </div>
              <button type="button" onClick={() => setProfileModal(null)}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3 text-body-sm">
              <div>
                <span className="text-light-on-surface-variant block">Course</span>
                <strong>{profileModal.studentId?.course}</strong>
              </div>
              <div>
                <span className="text-light-on-surface-variant block">CGPA</span>
                <strong className="tabular-nums">{formatCgpa(profileModal.studentId?.cgpa)}</strong>
              </div>
              <div>
                <span className="text-light-on-surface-variant block">Active Backlogs</span>
                <strong className="tabular-nums">
                  {profileModal.studentId?.activeBacklogs ?? 0}
                </strong>
              </div>
              <div>
                <span className="text-light-on-surface-variant block">Graduation Year</span>
                <strong className="tabular-nums">
                  {profileModal.studentId?.graduationYear}
                </strong>
              </div>
            </div>
            {profileModal.studentId?.skills?.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {profileModal.studentId.skills.map((s) => (
                  <span
                    key={s}
                    className="px-2 py-0.5 rounded-full bg-light-primary-container text-light-on-primary-container font-label text-label-sm"
                  >
                    {s}
                  </span>
                ))}
              </div>
            )}
            {profileModal.studentId?.resumeFileId && (
              <a
                href={`${API_BASE_URL}/students/${profileModal.studentId._id}/resume`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded bg-light-primary text-light-on-primary font-label text-label-md"
              >
                <FileText className="w-4 h-4" /> View Resume PDF
              </a>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
