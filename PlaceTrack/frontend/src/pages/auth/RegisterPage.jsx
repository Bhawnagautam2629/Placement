import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  GraduationCap,
  User,
  Mail,
  Lock,
  Eye,
  EyeOff,
  Hash,
  UserPlus,
  AlertCircle,
} from 'lucide-react';
import loginIllustration from '../../assets/login_illustration.jpg';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { extractErrorMessage } from '../../services/api';

export default function RegisterPage() {
  const { register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    fullName: '',
    rollNumber: '',
    email: '',
    course: 'MCA',
    department: 'Computer Applications',
    graduationYear: String(new Date().getFullYear() + 1),
    password: '',
    confirmPassword: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!form.fullName.trim() || !form.rollNumber.trim() || !form.email.trim() || !form.password) {
      setError('Please fill in all required registration fields.');
      return;
    }
    if (form.password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      await register({
        fullName: form.fullName.trim(),
        rollNumber: form.rollNumber.trim(),
        email: form.email.trim(),
        course: form.course.trim(),
        department: form.department.trim(),
        graduationYear: Number(form.graduationYear),
        password: form.password,
      });
      toast.success('Student account created! Welcome to PlaceTrack.');
      navigate('/student/dashboard', { replace: true });
    } catch (err) {
      setError(extractErrorMessage(err, 'Registration failed. Please check your details.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-light-surface dark:bg-dark-surface">
      {/* Left Branding Panel */}
      <section className="lg:col-span-5 bg-navy text-on-navy p-gutter-xl flex flex-col justify-between">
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

        <div className="my-gutter-lg flex flex-col gap-gutter-lg max-w-md mx-auto w-full">
          <div className="bg-navy-muted border border-light-secondary rounded-lg p-gutter-md shadow-sm">
            <img
              src={loginIllustration}
              alt="Student registering on PlaceTrack"
              className="w-full h-60 object-cover rounded-md"
            />
          </div>
          <div className="flex flex-col gap-gutter-xs">
            <h1 className="font-headline text-headline-lg text-on-navy">
              Student Registration
            </h1>
            <p className="font-body text-body-md text-on-navy-muted">
              Public registration is available exclusively for students. Admin and Recruiter
              accounts are provisioned by the Placement Cell.
            </p>
          </div>
        </div>

        <div className="flex items-center justify-between text-body-sm text-on-navy-muted">
          <span>KIET Group of Institutions, Ghaziabad</span>
          <span>MERN Campus Portal</span>
        </div>
      </section>

      {/* Right Registration Form */}
      <main className="lg:col-span-7 bg-light-surface-container-lowest dark:bg-dark-surface-container flex items-center justify-center p-gutter-lg sm:p-gutter-xl">
        <div className="w-full max-w-xl flex flex-col gap-gutter-md">
          <div>
            <h2 className="font-headline text-headline-lg text-navy dark:text-dark-on-surface">
              Create Student Account
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Enter your official university details to join campus placement drives.
            </p>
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

          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md" noValidate>
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md">Full Name *</span>
              <div className="relative flex items-center">
                <User className="w-4 h-4 text-light-outline absolute left-3 pointer-events-none" />
                <input
                  type="text"
                  required
                  value={form.fullName}
                  onChange={handleChange('fullName')}
                  placeholder="e.g., Bhawna Gautam"
                  className="w-full pl-10 pr-gutter-md py-gutter-sm bg-light-surface-container-lowest dark:bg-dark-surface-low border border-light-outline-variant dark:border-dark-outline-variant rounded text-body-md"
                />
              </div>
            </label>

            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md">University Roll Number *</span>
              <div className="relative flex items-center">
                <Hash className="w-4 h-4 text-light-outline absolute left-3 pointer-events-none" />
                <input
                  type="text"
                  required
                  value={form.rollNumber}
                  onChange={handleChange('rollNumber')}
                  placeholder="e.g., 202510116100070"
                  className="w-full pl-10 pr-gutter-md py-gutter-sm bg-light-surface-container-lowest dark:bg-dark-surface-low border border-light-outline-variant dark:border-dark-outline-variant rounded font-mono text-body-md"
                />
              </div>
            </label>

            <label className="flex flex-col gap-gutter-xs md:col-span-2">
              <span className="font-label text-label-md">Institutional Email *</span>
              <div className="relative flex items-center">
                <Mail className="w-4 h-4 text-light-outline absolute left-3 pointer-events-none" />
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={handleChange('email')}
                  placeholder="you@kiet.edu"
                  className="w-full pl-10 pr-gutter-md py-gutter-sm bg-light-surface-container-lowest dark:bg-dark-surface-low border border-light-outline-variant dark:border-dark-outline-variant rounded text-body-md"
                />
              </div>
            </label>

            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md">Course</span>
              <select
                value={form.course}
                onChange={handleChange('course')}
                className="px-gutter-md py-gutter-sm bg-light-surface-container-lowest dark:bg-dark-surface-low border border-light-outline-variant dark:border-dark-outline-variant rounded text-body-md"
              >
                <option value="MCA">MCA</option>
                <option value="B.Tech CSE">B.Tech CSE</option>
                <option value="B.Tech IT">B.Tech IT</option>
                <option value="B.Tech">B.Tech</option>
                <option value="MBA">MBA</option>
                <option value="BCA">BCA</option>
              </select>
            </label>

            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md">Graduation Year</span>
              <input
                type="number"
                min={2020}
                max={2035}
                value={form.graduationYear}
                onChange={handleChange('graduationYear')}
                className="px-gutter-md py-gutter-sm bg-light-surface-container-lowest dark:bg-dark-surface-low border border-light-outline-variant dark:border-dark-outline-variant rounded text-body-md tabular-nums"
              />
            </label>

            <label className="flex flex-col gap-gutter-xs md:col-span-2">
              <span className="font-label text-label-md">Department</span>
              <input
                type="text"
                value={form.department}
                onChange={handleChange('department')}
                placeholder="e.g., Computer Applications"
                className="px-gutter-md py-gutter-sm bg-light-surface-container-lowest dark:bg-dark-surface-low border border-light-outline-variant dark:border-dark-outline-variant rounded text-body-md"
              />
            </label>

            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md">Password *</span>
              <div className="relative flex items-center">
                <Lock className="w-4 h-4 text-light-outline absolute left-3 pointer-events-none" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={8}
                  value={form.password}
                  onChange={handleChange('password')}
                  placeholder="Min. 8 characters"
                  className="w-full pl-10 pr-10 py-gutter-sm bg-light-surface-container-lowest dark:bg-dark-surface-low border border-light-outline-variant dark:border-dark-outline-variant rounded text-body-md"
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
            </label>

            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md">Confirm Password *</span>
              <div className="relative flex items-center">
                <Lock className="w-4 h-4 text-light-outline absolute left-3 pointer-events-none" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={8}
                  value={form.confirmPassword}
                  onChange={handleChange('confirmPassword')}
                  placeholder="Re-enter password"
                  className="w-full pl-10 pr-gutter-md py-gutter-sm bg-light-surface-container-lowest dark:bg-dark-surface-low border border-light-outline-variant dark:border-dark-outline-variant rounded text-body-md"
                />
              </div>
            </label>

            <div className="md:col-span-2 pt-2">
              <button
                type="submit"
                disabled={submitting}
                className="w-full py-gutter-sm px-gutter-md rounded bg-light-primary text-light-on-primary shadow-sm hover:bg-royal transition-colors duration-state-change flex items-center justify-center gap-gutter-sm font-label text-label-lg disabled:opacity-60"
              >
                <UserPlus className="w-4 h-4" />
                <span>{submitting ? 'Creating Account...' : 'Create Student Account'}</span>
              </button>
            </div>
          </form>

          <p className="font-body text-body-md text-center text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Already registered?{' '}
            <Link
              to="/login"
              className="font-label text-light-primary dark:text-dark-primary hover:underline"
            >
              Sign In
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
