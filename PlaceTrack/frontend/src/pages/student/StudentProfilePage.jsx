import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Save,
  Upload,
  FileText,
  Download,
  Eye,
  Trash2,
  Plus,
  X,
  Camera,
} from 'lucide-react';
import api, { API_BASE_URL, extractErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { formatDate, formatFileSize, getInitials } from '../../utils/formatters';
import StatusBadge from '../../components/StatusBadge';
import ConfirmModal from '../../components/ConfirmModal';
import { DashboardSkeleton, ErrorRetryCard } from '../../components/LoadingSkeleton';

export default function StudentProfilePage() {
  const { user, setUser, setStudent } = useAuth();
  const toast = useToast();
  const fileInputRef = useRef(null);
  const avatarInputRef = useRef(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploadingResume, setUploadingResume] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [confirmDeleteResume, setConfirmDeleteResume] = useState(false);

  const [form, setForm] = useState({
    fullName: '',
    rollNumber: '',
    email: '',
    phone: '',
    course: '',
    department: '',
    institute: '',
    cgpa: '',
    graduationYear: '',
    activeBacklogs: 0,
    address: '',
    githubUrl: '',
    linkedinUrl: '',
    skills: [],
    profilePicture: '',
    resumeFileId: null,
    resumeFileName: '',
    resumeFileSize: 0,
    resumeUploadedAt: null,
    profileCompletion: 0,
  });
  const [newSkill, setNewSkill] = useState('');

  const loadProfile = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/students/profile');
      const { user: u, student: st } = res.data.data;
      setUser(u);
      setStudent(st);
      setForm({
        fullName: u.fullName || '',
        rollNumber: st.rollNumber || '',
        email: u.email || '',
        phone: st.phone || '',
        course: st.course || '',
        department: st.department || '',
        institute: st.institute || 'KIET Group of Institutions, Ghaziabad',
        cgpa: st.cgpa ?? '',
        graduationYear: st.graduationYear ?? '',
        activeBacklogs: st.activeBacklogs ?? 0,
        address: st.address || '',
        githubUrl: st.githubUrl || '',
        linkedinUrl: st.linkedinUrl || '',
        skills: st.skills || [],
        profilePicture: st.profilePicture || '',
        resumeFileId: st.resumeFileId || null,
        resumeFileName: st.resumeFileName || '',
        resumeFileSize: st.resumeFileSize || 0,
        resumeUploadedAt: st.resumeUploadedAt || null,
        profileCompletion: st.profileCompletion || 0,
      });
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load profile.'));
    } finally {
      setLoading(false);
    }
  }, [setStudent, setUser]);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  const handleSave = async (e) => {
    e?.preventDefault();
    if (!form.fullName.trim()) {
      toast.error('Full name is required.');
      return;
    }
    if (form.cgpa !== '' && (Number(form.cgpa) < 0 || Number(form.cgpa) > 10)) {
      toast.error('CGPA must be between 0.00 and 10.00.');
      return;
    }

    setSaving(true);
    try {
      const res = await api.put('/students/profile', {
        fullName: form.fullName,
        phone: form.phone,
        course: form.course,
        department: form.department,
        institute: form.institute,
        cgpa: form.cgpa === '' ? null : Number(form.cgpa),
        graduationYear: form.graduationYear === '' ? null : Number(form.graduationYear),
        activeBacklogs: Number(form.activeBacklogs || 0),
        skills: form.skills,
        address: form.address,
        githubUrl: form.githubUrl,
        linkedinUrl: form.linkedinUrl,
        profilePicture: form.profilePicture,
      });
      const { user: u, student: st } = res.data.data;
      setUser(u);
      setStudent(st);
      setForm((prev) => ({ ...prev, profileCompletion: st.profileCompletion }));
      toast.success('Profile updated successfully.');
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to save profile.'));
    } finally {
      setSaving(false);
    }
  };

  const handleAddSkill = () => {
    const trimmed = newSkill.trim();
    if (!trimmed) return;
    if (form.skills.includes(trimmed)) {
      setNewSkill('');
      return;
    }
    setForm((prev) => ({ ...prev, skills: [...prev.skills, trimmed] }));
    setNewSkill('');
  };

  const handleRemoveSkill = (skill) => {
    setForm((prev) => ({
      ...prev,
      skills: prev.skills.filter((s) => s !== skill),
    }));
  };

  const handleAvatarChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast.error('Please select a valid image file (PNG/JPG).');
      return;
    }
    if (file.size > 400 * 1024) {
      toast.error('Profile picture must be under 400 KB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setForm((prev) => ({ ...prev, profilePicture: String(reader.result) }));
      toast.info('Photo selected. Click "Save Changes" to update your profile.');
    };
    reader.readAsDataURL(file);
  };

  const uploadResumeFile = async (file) => {
    if (!file) return;
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      toast.error('Only PDF files (.pdf) are allowed.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Maximum resume file size is 5 MB.');
      return;
    }

    const fd = new FormData();
    fd.append('resume', file);
    setUploadingResume(true);
    try {
      const res = await api.post('/students/resume', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const st = res.data.data.student;
      setStudent(st);
      setForm((prev) => ({
        ...prev,
        resumeFileId: st.resumeFileId,
        resumeFileName: st.resumeFileName,
        resumeFileSize: st.resumeFileSize,
        resumeUploadedAt: st.resumeUploadedAt,
        profileCompletion: st.profileCompletion,
      }));
      toast.success('PDF resume uploaded successfully.');
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to upload resume.'));
    } finally {
      setUploadingResume(false);
    }
  };

  const handleDeleteResume = async () => {
    try {
      const res = await api.delete('/students/resume');
      const st = res.data.data.student;
      setStudent(st);
      setForm((prev) => ({
        ...prev,
        resumeFileId: null,
        resumeFileName: '',
        resumeFileSize: 0,
        resumeUploadedAt: null,
        profileCompletion: st.profileCompletion,
      }));
      setConfirmDeleteResume(false);
      toast.success('Resume deleted.');
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to delete resume.'));
    }
  };

  if (loading) return <DashboardSkeleton />;
  if (error) return <ErrorRetryCard message={error} onRetry={loadProfile} />;

  return (
    <div className="flex flex-col gap-gutter-lg">
      {/* Header Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-headline text-headline-md text-navy dark:text-dark-on-surface">
            My Profile &amp; Resume
          </h2>
          <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Keep your academic metrics and PDF resume up to date for automated drive eligibility checks.
          </p>
        </div>
        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="inline-flex items-center gap-gutter-sm px-gutter-md py-gutter-sm rounded bg-light-primary text-light-on-primary shadow-sm hover:bg-royal transition-colors duration-state-change font-label text-label-lg disabled:opacity-60"
        >
          <Save className="w-4 h-4" />
          <span>{saving ? 'Saving...' : 'Save Changes'}</span>
        </button>
      </div>

      {/* Profile Summary & Completion Bar */}
      <section className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-gutter-lg">
        <div className="flex items-center gap-gutter-md">
          <div className="relative">
            {form.profilePicture ? (
              <img
                src={form.profilePicture}
                alt={form.fullName}
                className="w-20 h-20 rounded-full object-cover border-2 border-light-primary-container"
              />
            ) : (
              <span className="w-20 h-20 rounded-full bg-light-primary-container text-light-on-primary-container inline-flex items-center justify-center font-headline text-headline-md border-2 border-light-primary/20">
                {getInitials(form.fullName)}
              </span>
            )}
            <button
              type="button"
              onClick={() => avatarInputRef.current?.click()}
              aria-label="Change profile photo"
              className="absolute bottom-0 right-0 w-7 h-7 rounded-full bg-navy text-on-navy inline-flex items-center justify-center border-2 border-white hover:bg-royal"
            >
              <Camera className="w-3.5 h-3.5" />
            </button>
            <input
              ref={avatarInputRef}
              type="file"
              accept="image/*"
              onChange={handleAvatarChange}
              className="hidden"
            />
          </div>

          <div className="flex flex-col gap-gutter-xs">
            <div className="flex flex-wrap items-center gap-gutter-sm">
              <h3 className="font-headline text-headline-sm text-navy dark:text-dark-on-surface">
                {form.fullName}
              </h3>
              <StatusBadge status="Verified Student" />
            </div>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Roll No:{' '}
              <span className="font-mono text-navy dark:text-dark-on-surface tabular-nums">
                {form.rollNumber}
              </span>{' '}
              · Course:{' '}
              <strong className="text-navy dark:text-dark-on-surface">
                {form.course || 'Not Set'}
              </strong>
            </p>
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {form.institute}
            </p>
          </div>
        </div>

        <div className="w-full md:w-72 flex flex-col gap-gutter-xs">
          <div className="flex items-center justify-between">
            <span className="font-label text-label-md text-navy dark:text-dark-on-surface">
              Profile Completion
            </span>
            <span className="font-label text-label-md text-light-primary dark:text-dark-primary tabular-nums">
              {form.profileCompletion}%
            </span>
          </div>
          <div className="w-full h-2.5 bg-light-surface-container dark:bg-dark-surface-container-high rounded-full overflow-hidden">
            <div
              className="h-full bg-light-primary rounded-full transition-all duration-300"
              style={{ width: `${form.profileCompletion}%` }}
            />
          </div>
          <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {form.profileCompletion === 100
              ? 'All required academic & resume fields complete'
              : 'Complete academic fields, skills, and PDF resume to reach 100%'}
          </span>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg">
        {/* Left Column: Personal & Academic Details */}
        <form onSubmit={handleSave} className="lg:col-span-7 flex flex-col gap-gutter-lg">
          <section className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
            <h3 className="font-title text-title-lg text-navy dark:text-dark-on-surface">
              Personal Information
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md">Full Name *</span>
                <input
                  type="text"
                  required
                  value={form.fullName}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                  className="px-gutter-md py-gutter-sm rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-low text-body-md"
                />
              </label>

              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md">Roll Number (Protected)</span>
                <input
                  type="text"
                  value={form.rollNumber}
                  readOnly
                  className="px-gutter-md py-gutter-sm rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-high font-mono text-body-md text-light-on-surface-variant tabular-nums cursor-not-allowed"
                />
              </label>

              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md">Email Address</span>
                <input
                  type="email"
                  value={form.email}
                  readOnly
                  className="px-gutter-md py-gutter-sm rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-high text-body-md text-light-on-surface-variant cursor-not-allowed"
                />
              </label>

              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md">Phone Number</span>
                <input
                  type="tel"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="+91 98765 43210"
                  className="px-gutter-md py-gutter-sm rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-low text-body-md tabular-nums"
                />
              </label>

              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md">Course *</span>
                <select
                  value={form.course}
                  onChange={(e) => setForm({ ...form, course: e.target.value })}
                  className="px-gutter-md py-gutter-sm rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-low text-body-md"
                >
                  <option value="">Select Course</option>
                  <option value="MCA">MCA</option>
                  <option value="B.Tech CSE">B.Tech CSE</option>
                  <option value="B.Tech IT">B.Tech IT</option>
                  <option value="B.Tech">B.Tech</option>
                  <option value="MBA">MBA</option>
                  <option value="BCA">BCA</option>
                </select>
              </label>

              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md">Department *</span>
                <input
                  type="text"
                  value={form.department}
                  onChange={(e) => setForm({ ...form, department: e.target.value })}
                  placeholder="e.g., Computer Applications"
                  className="px-gutter-md py-gutter-sm rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-low text-body-md"
                />
              </label>

              <label className="flex flex-col gap-gutter-xs md:col-span-2">
                <span className="font-label text-label-md">Institute</span>
                <input
                  type="text"
                  value={form.institute}
                  onChange={(e) => setForm({ ...form, institute: e.target.value })}
                  className="px-gutter-md py-gutter-sm rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-low text-body-md"
                />
              </label>

              <label className="flex flex-col gap-gutter-xs md:col-span-2">
                <span className="font-label text-label-md">Address</span>
                <input
                  type="text"
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  placeholder="City, State"
                  className="px-gutter-md py-gutter-sm rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-low text-body-md"
                />
              </label>

              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md">GitHub URL</span>
                <input
                  type="url"
                  value={form.githubUrl}
                  onChange={(e) => setForm({ ...form, githubUrl: e.target.value })}
                  placeholder="https://github.com/username"
                  className="px-gutter-md py-gutter-sm rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-low text-body-md"
                />
              </label>

              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md">LinkedIn URL</span>
                <input
                  type="url"
                  value={form.linkedinUrl}
                  onChange={(e) => setForm({ ...form, linkedinUrl: e.target.value })}
                  placeholder="https://linkedin.com/in/username"
                  className="px-gutter-md py-gutter-sm rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-low text-body-md"
                />
              </label>
            </div>
          </section>

          <section className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
            <h3 className="font-title text-title-lg text-navy dark:text-dark-on-surface">
              Academic Details
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-md">
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md">Current CGPA *</span>
                <input
                  type="number"
                  step="0.01"
                  min={0}
                  max={10}
                  value={form.cgpa}
                  onChange={(e) => setForm({ ...form, cgpa: e.target.value })}
                  placeholder="8.45"
                  className="px-gutter-md py-gutter-sm rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-low text-body-md tabular-nums"
                />
              </label>
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md">Graduation Year *</span>
                <input
                  type="number"
                  min={2020}
                  max={2035}
                  value={form.graduationYear}
                  onChange={(e) => setForm({ ...form, graduationYear: e.target.value })}
                  placeholder="2027"
                  className="px-gutter-md py-gutter-sm rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-low text-body-md tabular-nums"
                />
              </label>
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md">Active Backlogs *</span>
                <input
                  type="number"
                  min={0}
                  max={50}
                  value={form.activeBacklogs}
                  onChange={(e) => setForm({ ...form, activeBacklogs: e.target.value })}
                  className="px-gutter-md py-gutter-sm rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-low text-body-md tabular-nums"
                />
              </label>
            </div>
          </section>
        </form>

        {/* Right Column: Technical Skills & PDF Resume Upload */}
        <div className="lg:col-span-5 flex flex-col gap-gutter-lg">
          <section className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
            <h3 className="font-title text-title-lg text-navy dark:text-dark-on-surface">
              Technical Skills
            </h3>
            <div className="flex gap-2">
              <input
                type="text"
                value={newSkill}
                onChange={(e) => setNewSkill(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddSkill();
                  }
                }}
                placeholder="Add skill (e.g., React.js)"
                className="flex-1 px-gutter-md py-gutter-xs rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-low text-body-md"
              />
              <button
                type="button"
                onClick={handleAddSkill}
                className="inline-flex items-center gap-1 px-gutter-md py-gutter-xs rounded bg-light-primary text-light-on-primary font-label text-label-md hover:bg-royal"
              >
                <Plus className="w-4 h-4" />
                Add
              </button>
            </div>

            <div className="flex flex-wrap gap-gutter-sm">
              {form.skills.length === 0 ? (
                <span className="font-body text-body-sm text-light-on-surface-variant">
                  No skills added yet. Add skills and click Save Changes.
                </span>
              ) : (
                form.skills.map((skill) => (
                  <span
                    key={skill}
                    className="inline-flex items-center gap-1.5 px-gutter-sm py-gutter-xs rounded-full bg-light-primary-container text-light-on-primary-container font-label text-label-md"
                  >
                    <span>{skill}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveSkill(skill)}
                      aria-label={`Remove ${skill}`}
                      className="hover:opacity-75"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </span>
                ))
              )}
            </div>
          </section>

          <section className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
            <h3 className="font-title text-title-lg text-navy dark:text-dark-on-surface">
              Resume Upload (PDF)
            </h3>

            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragActive(false);
                const dropped = e.dataTransfer.files?.[0];
                uploadResumeFile(dropped);
              }}
              className={`border-2 border-dashed rounded-md p-gutter-lg flex flex-col items-center text-center gap-gutter-sm transition-colors ${
                dragActive
                  ? 'border-royal bg-light-primary-container/40'
                  : 'border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-high'
              }`}
            >
              <span className="w-11 h-11 rounded-full bg-light-primary-container text-light-on-primary-container inline-flex items-center justify-center">
                <Upload className="w-5 h-5" />
              </span>
              <p className="font-title text-title-md text-navy dark:text-dark-on-surface">
                {uploadingResume ? 'Uploading PDF to secure storage...' : 'Drag and drop your PDF resume here'}
              </p>
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Maximum file size: 5 MB · PDF format only
              </p>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/pdf,.pdf"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  e.target.value = '';
                  uploadResumeFile(f);
                }}
                className="hidden"
              />
              <button
                type="button"
                disabled={uploadingResume}
                onClick={() => fileInputRef.current?.click()}
                className="px-gutter-md py-gutter-xs rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-label text-label-md hover:bg-light-surface-container disabled:opacity-60"
              >
                {uploadingResume ? 'Uploading...' : 'Browse File'}
              </button>
            </div>

            {form.resumeFileId && (
              <div className="p-gutter-md rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-low flex flex-col gap-3">
                <div className="flex items-center gap-gutter-sm min-w-0">
                  <FileText className="w-6 h-6 text-danger shrink-0" />
                  <div className="min-w-0 flex-1">
                    <p className="font-title text-title-md text-navy dark:text-dark-on-surface truncate">
                      {form.resumeFileName}
                    </p>
                    <p className="font-body text-body-sm text-light-on-surface-variant">
                      {formatFileSize(form.resumeFileSize)} · Updated {formatDate(form.resumeUploadedAt)}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-end gap-gutter-xs">
                  <button
                    type="button"
                    onClick={() => setShowPreviewModal(true)}
                    className="inline-flex items-center gap-1 px-gutter-sm py-gutter-xs rounded border border-light-outline-variant text-label-md font-label hover:bg-light-surface-container-low"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    Preview
                  </button>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="px-gutter-sm py-gutter-xs rounded border border-light-outline-variant text-label-md font-label hover:bg-light-surface-container-low"
                  >
                    Replace
                  </button>
                  <a
                    href={`${API_BASE_URL}/students/resume?download=1`}
                    className="inline-flex items-center gap-1 px-gutter-sm py-gutter-xs rounded bg-light-primary text-light-on-primary text-label-md font-label hover:bg-royal"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Download
                  </a>
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteResume(true)}
                    className="inline-flex items-center gap-1 px-gutter-sm py-gutter-xs rounded bg-danger-container text-on-danger-container text-label-md font-label hover:bg-danger hover:text-on-danger"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Delete
                  </button>
                </div>
              </div>
            )}
          </section>
        </div>
      </div>

      {/* PDF Preview Modal */}
      {showPreviewModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-navy/60 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container rounded-md shadow-xl max-w-4xl w-full h-[85vh] flex flex-col overflow-hidden">
            <div className="px-gutter-lg py-gutter-md border-b border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between">
              <h3 className="font-headline text-headline-sm text-navy dark:text-dark-on-surface">
                Resume Preview — {form.resumeFileName}
              </h3>
              <button
                type="button"
                onClick={() => setShowPreviewModal(false)}
                aria-label="Close resume preview"
                className="text-light-outline hover:text-navy"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <iframe
              title="Student Resume PDF Preview"
              src={`${API_BASE_URL}/students/resume`}
              className="flex-1 w-full bg-white"
            />
          </div>
        </div>
      )}

      <ConfirmModal
        open={confirmDeleteResume}
        title="Delete Uploaded Resume?"
        message="Are you sure you want to permanently remove your PDF resume from PlaceTrack?"
        confirmLabel="Delete Resume"
        variant="danger"
        onConfirm={handleDeleteResume}
        onCancel={() => setConfirmDeleteResume(false)}
      />
    </div>
  );
}
