import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { GraduationCap, Mail, Lock, Eye, EyeOff, LogIn, AlertCircle } from 'lucide-react';
import loginIllustration from '../../assets/login_illustration.jpg';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { extractErrorMessage } from '../../services/api';
import { getDashboardPath } from '../../routes/ProtectedRoute';

export default function LoginPage() {
  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [role, setRole] = useState('student');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!email.trim() || !password) {
      setError('Please enter both your email address and password.');
      return;
    }

    setSubmitting(true);
    try {
      const user = await login({ email: email.trim(), password, role });
      toast.success(`Welcome back, ${user.fullName}!`);
      navigate(getDashboardPath(user.role), { replace: true });
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to sign in. Please verify your credentials.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-light-surface dark:bg-dark-surface">
      {/* Left Branding & Illustration Panel matching Stitch Login */}
      <section className="lg:col-span-6 bg-navy text-on-navy p-gutter-xl flex flex-col justify-between">
        <Link to="/" className="flex items-center gap-gutter-sm w-fit">
          <span className="w-10 h-10 rounded bg-royal text-on-royal inline-flex items-center justify-center">
            <GraduationCap className="w-5 h-5" aria-hidden="true" />
          </span>
          <div className="flex flex-col">
            <span className="font-headline text-headline-sm text-on-navy leading-none">
              PlaceTrack
            </span>
            <span className="font-label text-label-sm text-on-navy-muted">
              Connect. Apply. Get Placed.
            </span>
          </div>
        </Link>

        <div className="my-gutter-xl flex flex-col gap-gutter-lg max-w-lg mx-auto w-full">
          <div className="bg-navy-muted border border-light-secondary rounded-lg p-gutter-md shadow-sm">
            <img
              src={loginIllustration}
              alt="Student checking campus placement drives on PlaceTrack"
              className="w-full h-72 object-cover rounded-md"
            />
          </div>
          <div className="flex flex-col gap-gutter-xs">
            <h1 className="font-headline text-headline-lg text-on-navy">
              Campus Placements, Simplified
            </h1>
            <p className="font-body text-body-md text-on-navy-muted">
              Access verified placement drives, automated CGPA eligibility checks, and real-time
              interview schedules in one unified portal.
            </p>
          </div>
        </div>

        <div className="flex items-center justify-between text-body-sm text-on-navy-muted">
          <span>KIET Group of Institutions, Ghaziabad</span>
          <span>MERN Campus Portal</span>
        </div>
      </section>

      {/* Right Authentication Form Panel */}
      <main className="lg:col-span-6 bg-light-surface-container-lowest dark:bg-dark-surface-container flex items-center justify-center p-gutter-lg sm:p-gutter-xl">
        <div className="w-full max-w-md flex flex-col gap-gutter-lg">
          <div className="flex flex-col gap-gutter-xs">
            <h2 className="font-headline text-headline-lg text-navy dark:text-dark-on-surface">
              Welcome Back
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Select your role and sign in to your PlaceTrack account.
            </p>
          </div>

          {/* Role Selection Tabs */}
          <div
            role="tablist"
            aria-label="Select account role"
            className="grid grid-cols-3 gap-gutter-xs p-gutter-xs bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant rounded"
          >
            {[
              { id: 'student', label: 'Student' },
              { id: 'admin', label: 'Admin' },
              { id: 'recruiter', label: 'Recruiter' },
            ].map((tab) => {
              const active = role === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setRole(tab.id);
                    setError('');
                  }}
                  className={`py-gutter-sm px-gutter-sm rounded font-label text-label-lg transition-colors duration-state-change ${
                    active
                      ? 'bg-light-primary text-light-on-primary shadow-sm'
                      : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {error && (
            <div
              role="alert"
              className="p-gutter-sm rounded bg-danger-container text-on-danger-container flex items-start gap-2 text-body-sm"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-md" noValidate>
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                Institutional Email
              </span>
              <div className="relative flex items-center">
                <Mail
                  className="w-4 h-4 text-light-outline absolute left-3 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@kiet.edu"
                  inputMode="email"
                  autoComplete="email"
                  className="w-full pl-10 pr-gutter-md py-gutter-sm bg-light-surface-container-lowest dark:bg-dark-surface-low border border-light-outline-variant dark:border-dark-outline-variant rounded text-body-md text-light-on-surface dark:text-dark-on-surface placeholder:text-light-outline focus:border-royal focus:ring-2 focus:ring-light-primary-container focus:outline-none"
                />
              </div>
            </label>

            <div className="flex flex-col gap-gutter-xs">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="login-password"
                  className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface"
                >
                  Password
                </label>
                <span className="font-body text-body-sm text-light-on-surface-variant">
                  {role === 'admin'
                    ? 'Admin credentials'
                    : role === 'recruiter'
                    ? 'Authorized by Placement Cell'
                    : 'Student portal'}
                </span>
              </div>
              <div className="relative flex items-center">
                <Lock
                  className="w-4 h-4 text-light-outline absolute left-3 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  className="w-full pl-10 pr-10 py-gutter-sm bg-light-surface-container-lowest dark:bg-dark-surface-low border border-light-outline-variant dark:border-dark-outline-variant rounded text-body-md text-light-on-surface dark:text-dark-on-surface placeholder:text-light-outline focus:border-royal focus:ring-2 focus:ring-light-primary-container focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label="Toggle password visibility"
                  className="absolute right-3 text-light-outline hover:text-light-on-surface"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <label className="inline-flex items-center gap-gutter-sm cursor-pointer">
              <input
                type="checkbox"
                checked={remember}
                onChange={(e) => setRemember(e.target.checked)}
                className="rounded border-light-outline-variant text-light-primary focus:ring-royal"
              />
              <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Keep me signed in on this device
              </span>
            </label>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-gutter-sm px-gutter-md rounded bg-light-primary text-light-on-primary shadow-sm hover:bg-royal transition-colors duration-state-change flex items-center justify-center gap-gutter-sm font-label text-label-lg disabled:opacity-60"
            >
              <span>{submitting ? 'Signing In...' : 'Sign In'}</span>
              <LogIn className="w-4 h-4" aria-hidden="true" />
            </button>
          </form>

          <p className="font-body text-body-md text-center text-light-on-surface-variant dark:text-dark-on-surface-variant">
            New student to PlaceTrack?{' '}
            <Link
              to="/register"
              className="font-label text-light-primary dark:text-dark-primary hover:underline"
            >
              Create a Student Account
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
