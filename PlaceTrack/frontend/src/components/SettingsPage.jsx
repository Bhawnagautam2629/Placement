import React, { useState } from 'react';
import { Lock, Moon, Sun, LogOut, Eye, EyeOff, User as UserIcon } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import api, { extractErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function SettingsPage() {
  const { user, student, toggleTheme, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [pwdForm, setPwdForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [showPwd, setShowPwd] = useState(false);
  const [savingPwd, setSavingPwd] = useState(false);
  const [savingTheme, setSavingTheme] = useState(false);

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    if (pwdForm.newPassword.length < 8) {
      toast.error('New password must be at least 8 characters long.');
      return;
    }
    if (pwdForm.newPassword !== pwdForm.confirmPassword) {
      toast.error('New password and confirmation do not match.');
      return;
    }
    setSavingPwd(true);
    try {
      await api.put('/auth/change-password', {
        currentPassword: pwdForm.currentPassword,
        newPassword: pwdForm.newPassword,
      });
      toast.success('Password updated successfully.');
      setPwdForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to change password.'));
    } finally {
      setSavingPwd(false);
    }
  };

  const handleThemeToggle = async () => {
    setSavingTheme(true);
    try {
      await toggleTheme();
      toast.success(`Switched to ${user?.theme === 'dark' ? 'Light' : 'Dark'} theme.`);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to save theme preference.'));
    } finally {
      setSavingTheme(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    toast.info('Signed out successfully.');
    navigate('/login');
  };

  return (
    <div className="flex flex-col gap-gutter-lg max-w-4xl">
      <div>
        <h2 className="font-headline text-headline-md text-navy dark:text-dark-on-surface">
          Account Settings
        </h2>
        <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
          Manage your password, interface appearance, and session preferences.
        </p>
      </div>

      {/* Account Overview */}
      <section className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="w-11 h-11 rounded-full bg-light-primary-container text-light-on-primary-container inline-flex items-center justify-center">
            <UserIcon className="w-5 h-5" />
          </span>
          <div>
            <h3 className="font-title text-title-lg text-navy dark:text-dark-on-surface">
              {user?.fullName}
            </h3>
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {user?.email} · Role: <strong className="capitalize">{user?.role}</strong>
              {student?.rollNumber ? ` · Roll No: ${student.rollNumber}` : ''}
            </p>
          </div>
        </div>
        {user?.role === 'student' && (
          <button
            type="button"
            onClick={() => navigate('/student/profile')}
            className="px-gutter-md py-gutter-sm rounded border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high"
          >
            Edit Academic Profile
          </button>
        )}
      </section>

      {/* Theme Appearance */}
      <section className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-lg shadow-sm flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="w-10 h-10 rounded bg-light-surface-container-low dark:bg-dark-surface-container-high text-navy dark:text-dark-primary inline-flex items-center justify-center">
            {user?.theme === 'dark' ? <Moon className="w-5 h-5" /> : <Sun className="w-5 h-5" />}
          </span>
          <div>
            <h3 className="font-title text-title-md text-navy dark:text-dark-on-surface">
              Interface Theme
            </h3>
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Current theme: <strong>{user?.theme === 'dark' ? 'Dark Mode' : 'Light Mode'}</strong> (persisted to your account)
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleThemeToggle}
          disabled={savingTheme}
          className="px-gutter-md py-gutter-sm rounded bg-light-primary text-light-on-primary font-label text-label-md hover:bg-royal disabled:opacity-60"
        >
          Switch to {user?.theme === 'dark' ? 'Light' : 'Dark'} Mode
        </button>
      </section>

      {/* Change Password */}
      <section className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Lock className="w-5 h-5 text-light-primary dark:text-dark-primary" />
            <h3 className="font-title text-title-lg text-navy dark:text-dark-on-surface">
              Change Password
            </h3>
          </div>
          <button
            type="button"
            onClick={() => setShowPwd((v) => !v)}
            className="inline-flex items-center gap-1.5 text-label-md font-label text-light-primary dark:text-dark-primary"
          >
            {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            {showPwd ? 'Hide' : 'Show'}
          </button>
        </div>

        <form onSubmit={handlePasswordChange} className="grid grid-cols-1 md:grid-cols-3 gap-gutter-md">
          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md">Current Password</span>
            <input
              type={showPwd ? 'text' : 'password'}
              required
              value={pwdForm.currentPassword}
              onChange={(e) => setPwdForm({ ...pwdForm, currentPassword: e.target.value })}
              className="px-gutter-md py-gutter-sm rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-low text-body-md"
            />
          </label>
          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md">New Password</span>
            <input
              type={showPwd ? 'text' : 'password'}
              required
              minLength={8}
              value={pwdForm.newPassword}
              onChange={(e) => setPwdForm({ ...pwdForm, newPassword: e.target.value })}
              className="px-gutter-md py-gutter-sm rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-low text-body-md"
            />
          </label>
          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md">Confirm New Password</span>
            <input
              type={showPwd ? 'text' : 'password'}
              required
              minLength={8}
              value={pwdForm.confirmPassword}
              onChange={(e) => setPwdForm({ ...pwdForm, confirmPassword: e.target.value })}
              className="px-gutter-md py-gutter-sm rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-low text-body-md"
            />
          </label>
          <div className="md:col-span-3 flex justify-end">
            <button
              type="submit"
              disabled={savingPwd}
              className="px-gutter-lg py-gutter-sm rounded bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-royal disabled:opacity-60"
            >
              {savingPwd ? 'Updating...' : 'Update Password'}
            </button>
          </div>
        </form>
      </section>

      {/* Sign Out */}
      <section className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-lg shadow-sm flex items-center justify-between gap-4">
        <div>
          <h3 className="font-title text-title-md text-navy dark:text-dark-on-surface">
            End Current Session
          </h3>
          <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Securely sign out and clear your authentication session cookie.
          </p>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex items-center gap-2 px-gutter-md py-gutter-sm rounded bg-danger-container text-on-danger-container font-label text-label-md hover:bg-danger hover:text-on-danger transition-colors"
        >
          <LogOut className="w-4 h-4" />
          Logout
        </button>
      </section>
    </div>
  );
}
