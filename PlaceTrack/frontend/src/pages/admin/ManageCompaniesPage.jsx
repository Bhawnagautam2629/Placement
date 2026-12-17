import React, { useCallback, useEffect, useState } from 'react';
import { Building2, Plus, Search, Edit2, Archive, Trash2, Globe, X } from 'lucide-react';
import api, { extractErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import StatusBadge from '../../components/StatusBadge';
import ConfirmModal from '../../components/ConfirmModal';
import { DashboardSkeleton, ErrorRetryCard, EmptyState } from '../../components/LoadingSkeleton';

const EMPTY_FORM = {
  companyName: '',
  logo: '',
  industry: '',
  website: '',
  location: '',
  description: '',
  recruiterName: '',
  contactEmail: '',
  contactNumber: '',
  createRecruiterAccount: false,
  recruiterPassword: '',
};

export default function ManageCompaniesPage() {
  const toast = useToast();
  const [companies, setCompanies] = useState([]);
  const [recruiters, setRecruiters] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [showArchived, setShowArchived] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [selectedRecruiterIds, setSelectedRecruiterIds] = useState([]);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const loadCompanies = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [compRes, recRes] = await Promise.all([
        api.get('/companies', { params: { includeArchived: showArchived ? 'true' : 'false' } }),
        api.get('/admin/recruiters'),
      ]);
      setCompanies(compRes.data?.data?.companies || []);
      setRecruiters(recRes.data?.data?.recruiters || []);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load companies.'));
    } finally {
      setLoading(false);
    }
  }, [showArchived]);

  useEffect(() => {
    loadCompanies();
  }, [loadCompanies]);

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setSelectedRecruiterIds([]);
    setModalOpen(true);
  };

  const openEdit = (company) => {
    setEditingId(company._id);
    setForm({
      companyName: company.companyName || '',
      logo: company.logo || '',
      industry: company.industry || '',
      website: company.website || '',
      location: company.location || '',
      description: company.description || '',
      recruiterName: company.recruiterName || '',
      contactEmail: company.contactEmail || '',
      contactNumber: company.contactNumber || '',
      createRecruiterAccount: false,
      recruiterPassword: '',
    });
    setSelectedRecruiterIds((company.recruiterIds || []).map((r) => r._id || r));
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        recruiterIds: selectedRecruiterIds,
      };
      if (editingId) {
        await api.put(`/companies/${editingId}`, payload);
        toast.success('Company updated successfully.');
      } else {
        await api.post('/companies', payload);
        toast.success('Company added successfully.');
      }
      setModalOpen(false);
      await loadCompanies();
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to save company.'));
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteOrArchive = async () => {
    if (!deleteTarget) return;
    try {
      const res = await api.delete(`/companies/${deleteTarget._id}`);
      toast.success(res.data?.message || 'Company processed.');
      setDeleteTarget(null);
      await loadCompanies();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const toggleRecruiter = (id) => {
    setSelectedRecruiterIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const filtered = companies.filter((c) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      c.companyName.toLowerCase().includes(q) ||
      (c.industry || '').toLowerCase().includes(q) ||
      (c.location || '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="flex flex-col gap-gutter-lg">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-headline text-headline-md text-navy dark:text-dark-on-surface">
            Manage Companies
          </h2>
          <p className="font-body text-body-sm text-light-on-surface-variant">
            Add recruiting partners, assign authorized recruiter logins, or archive historical partners.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-gutter-sm px-gutter-md py-gutter-sm rounded bg-light-primary text-light-on-primary shadow-sm hover:bg-royal font-label text-label-lg"
        >
          <Plus className="w-4 h-4" />
          Add Company
        </button>
      </div>

      {/* Search & Archived Toggle */}
      <section className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-md shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div className="relative flex items-center w-full sm:w-80">
          <Search className="w-4 h-4 text-light-outline absolute left-3 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search company, industry, location..."
            className="w-full pl-10 pr-gutter-md py-gutter-xs rounded border border-light-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-low text-body-md"
          />
        </div>
        <label className="inline-flex items-center gap-2 cursor-pointer font-label text-label-md">
          <input
            type="checkbox"
            checked={showArchived}
            onChange={(e) => setShowArchived(e.target.checked)}
            className="rounded border-light-outline-variant text-light-primary"
          />
          Show Archived Companies
        </label>
      </section>

      {loading ? (
        <DashboardSkeleton />
      ) : error ? (
        <ErrorRetryCard message={error} onRetry={loadCompanies} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Building2}
          title="No companies registered"
          description="Add your first corporate recruiting partner to start publishing placement drives."
          action={
            <button
              type="button"
              onClick={openCreate}
              className="px-gutter-md py-gutter-sm rounded bg-light-primary text-light-on-primary font-label text-label-md"
            >
              Add Company
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-lg">
          {filtered.map((c) => (
            <article
              key={c._id}
              className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col justify-between gap-gutter-md"
            >
              <div className="flex flex-col gap-gutter-sm">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-title text-title-lg text-navy dark:text-dark-on-surface">
                      {c.companyName}
                    </h3>
                    <p className="font-body text-body-sm text-light-on-surface-variant">
                      {c.industry} · {c.location}
                    </p>
                  </div>
                  <StatusBadge status={c.isArchived ? 'Archived' : 'Active'} />
                </div>

                {c.description && (
                  <p className="font-body text-body-sm text-light-on-surface-variant line-clamp-2">
                    {c.description}
                  </p>
                )}

                <div className="text-body-sm text-light-on-surface-variant flex flex-col gap-1 pt-1">
                  <span>
                    Recruiter: <strong className="text-navy dark:text-dark-on-surface">{c.recruiterName || '—'}</strong>
                  </span>
                  <span>Email: {c.contactEmail}</span>
                  <span>
                    Drives: <strong className="tabular-nums">{c.drivesCount || 0}</strong> · Assigned Recruiters:{' '}
                    <strong className="tabular-nums">{c.recruiterIds?.length || 0}</strong>
                  </span>
                  {c.website && (
                    <a
                      href={c.website.startsWith('http') ? c.website : `https://${c.website}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-light-primary hover:underline w-fit"
                    >
                      <Globe className="w-3.5 h-3.5" /> Website
                    </a>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-gutter-sm border-t border-light-outline-variant">
                <button
                  type="button"
                  onClick={() => openEdit(c)}
                  className="inline-flex items-center gap-1 px-gutter-sm py-gutter-xs rounded border border-light-outline-variant font-label text-label-md hover:bg-light-surface-container-low"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                  Edit
                </button>
                {!c.isArchived && (
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(c)}
                    className="inline-flex items-center gap-1 px-gutter-sm py-gutter-xs rounded bg-danger-container text-on-danger-container font-label text-label-md hover:bg-danger hover:text-on-danger"
                  >
                    {(c.drivesCount || 0) > 0 ? (
                      <>
                        <Archive className="w-3.5 h-3.5" /> Archive
                      </>
                    ) : (
                      <>
                        <Trash2 className="w-3.5 h-3.5" /> Delete
                      </>
                    )}
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Create / Edit Company Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-navy/60 p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleSubmit}
            className="bg-light-surface-container-lowest dark:bg-dark-surface-container rounded-md shadow-xl max-w-2xl w-full p-gutter-lg max-h-[90vh] overflow-y-auto flex flex-col gap-gutter-md"
          >
            <div className="flex items-center justify-between border-b border-light-outline-variant pb-2">
              <h3 className="font-headline text-headline-sm">
                {editingId ? 'Edit Company Details' : 'Add Recruiting Company'}
              </h3>
              <button type="button" onClick={() => setModalOpen(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md">Company Name *</span>
                <input
                  type="text"
                  required
                  value={form.companyName}
                  onChange={(e) => setForm({ ...form, companyName: e.target.value })}
                  className="px-3 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-low text-body-md"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md">Industry *</span>
                <input
                  type="text"
                  required
                  value={form.industry}
                  onChange={(e) => setForm({ ...form, industry: e.target.value })}
                  placeholder="e.g., IT Services & Consulting"
                  className="px-3 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-low text-body-md"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md">Location *</span>
                <input
                  type="text"
                  required
                  value={form.location}
                  onChange={(e) => setForm({ ...form, location: e.target.value })}
                  placeholder="e.g., Noida / Bengaluru"
                  className="px-3 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-low text-body-md"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md">Website</span>
                <input
                  type="text"
                  value={form.website}
                  onChange={(e) => setForm({ ...form, website: e.target.value })}
                  placeholder="https://www.company.com"
                  className="px-3 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-low text-body-md"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md">Recruiter Contact Name</span>
                <input
                  type="text"
                  value={form.recruiterName}
                  onChange={(e) => setForm({ ...form, recruiterName: e.target.value })}
                  className="px-3 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-low text-body-md"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md">Contact Email *</span>
                <input
                  type="email"
                  required
                  value={form.contactEmail}
                  onChange={(e) => setForm({ ...form, contactEmail: e.target.value })}
                  className="px-3 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-low text-body-md"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md">Contact Number</span>
                <input
                  type="tel"
                  value={form.contactNumber}
                  onChange={(e) => setForm({ ...form, contactNumber: e.target.value })}
                  className="px-3 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-low text-body-md"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md">Logo URL (optional)</span>
                <input
                  type="text"
                  value={form.logo}
                  onChange={(e) => setForm({ ...form, logo: e.target.value })}
                  className="px-3 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-low text-body-md"
                />
              </label>
              <label className="flex flex-col gap-1 md:col-span-2">
                <span className="font-label text-label-md">Company Description</span>
                <textarea
                  rows={2}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="px-3 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-low text-body-md"
                />
              </label>

              {!editingId && (
                <div className="md:col-span-2 p-3 rounded bg-light-surface-container-low dark:bg-dark-surface-container-high flex flex-col gap-2">
                  <label className="inline-flex items-center gap-2 cursor-pointer font-label text-label-md">
                    <input
                      type="checkbox"
                      checked={form.createRecruiterAccount}
                      onChange={(e) =>
                        setForm({ ...form, createRecruiterAccount: e.target.checked })
                      }
                      className="rounded border-light-outline-variant text-light-primary"
                    />
                    Create Recruiter Portal Login for {form.contactEmail || 'this contact email'}
                  </label>
                  {form.createRecruiterAccount && (
                    <input
                      type="password"
                      required
                      minLength={8}
                      value={form.recruiterPassword}
                      onChange={(e) => setForm({ ...form, recruiterPassword: e.target.value })}
                      placeholder="Set recruiter password (min 8 chars)"
                      className="px-3 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-low text-body-md"
                    />
                  )}
                </div>
              )}

              {recruiters.length > 0 && (
                <div className="md:col-span-2 flex flex-col gap-1">
                  <span className="font-label text-label-md">Assign Existing Recruiter Accounts</span>
                  <div className="flex flex-wrap gap-3">
                    {recruiters.map((r) => (
                      <label key={r._id} className="inline-flex items-center gap-1.5 text-body-sm">
                        <input
                          type="checkbox"
                          checked={selectedRecruiterIds.includes(r._id)}
                          onChange={() => toggleRecruiter(r._id)}
                          className="rounded border-light-outline-variant text-light-primary"
                        />
                        <span>
                          {r.fullName} ({r.email})
                        </span>
                      </label>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-light-outline-variant">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 rounded border border-light-outline-variant font-label text-label-md"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 rounded bg-light-primary text-light-on-primary font-label text-label-md"
              >
                {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Add Company'}
              </button>
            </div>
          </form>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title={
          (deleteTarget?.drivesCount || 0) > 0
            ? `Archive ${deleteTarget?.companyName}?`
            : `Delete ${deleteTarget?.companyName}?`
        }
        message={
          (deleteTarget?.drivesCount || 0) > 0
            ? 'This company has existing placement drives and will be archived to preserve recruitment history.'
            : 'This company has no placement drives and will be permanently deleted.'
        }
        confirmLabel={(deleteTarget?.drivesCount || 0) > 0 ? 'Archive Company' : 'Delete Company'}
        variant="danger"
        onConfirm={handleDeleteOrArchive}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
