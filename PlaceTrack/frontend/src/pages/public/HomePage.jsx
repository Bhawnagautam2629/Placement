import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BadgeCheck,
  ArrowRight,
  Briefcase,
  CheckSquare,
  GitBranch,
  BarChart3,
  UserPlus,
  Search,
  Send,
  Award,
  MapPin,
  Calendar,
} from 'lucide-react';
import heroIllustration from '../../assets/hero_recruitment.jpg';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { getDashboardPath } from '../../routes/ProtectedRoute';
import { formatDate, formatPackage } from '../../utils/formatters';

export default function HomePage() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [drives, setDrives] = useState([]);
  const [loadingStats, setLoadingStats] = useState(true);

  useEffect(() => {
    let active = true;
    async function loadPublicData() {
      try {
        const [statsRes, drivesRes] = await Promise.all([
          api.get('/public/stats'),
          api.get('/public/drives'),
        ]);
        if (active) {
          setStats(statsRes.data?.data?.stats || null);
          setDrives((drivesRes.data?.data?.drives || []).slice(0, 3));
        }
      } catch {
        // Keep null if backend unreachable so we never fabricate placement numbers
      } finally {
        if (active) setLoadingStats(false);
      }
    }
    loadPublicData();
    return () => {
      active = false;
    };
  }, []);

  return (
    <div>
      {/* Hero Section */}
      <section className="bg-light-surface-container-lowest dark:bg-dark-surface-container border-b border-light-outline-variant dark:border-dark-outline-variant">
        <div className="max-w-7xl mx-auto px-gutter-lg py-section grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-center">
          <div className="lg:col-span-6 flex flex-col gap-gutter-lg">
            <div className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full bg-light-primary-container text-light-on-primary-container w-fit">
              <BadgeCheck className="w-4 h-4" aria-hidden="true" />
              <span className="font-label text-label-md">
                Campus Recruitment Platform · MERN Stack
              </span>
            </div>

            <h1 className="font-headline text-display-lg-mobile md:text-display-lg text-navy dark:text-dark-on-surface text-balance">
              Your Placement Journey Starts Here
            </h1>

            <p className="font-body text-body-lg text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-prose">
              PlaceTrack connects graduating students, placement cells, and top corporate recruiters
              on one transparent portal. Check drive eligibility in real time, track every
              interview round, and get placed with confidence.
            </p>

            <div className="flex flex-wrap items-center gap-gutter-md">
              <Link
                to={user ? getDashboardPath(user.role) : '/register'}
                className="inline-flex items-center gap-gutter-sm px-gutter-lg py-gutter-sm rounded bg-light-primary text-light-on-primary shadow-sm hover:bg-royal transition-colors duration-state-change font-label text-label-lg"
              >
                <span>{user ? 'Open Dashboard' : 'Get Started'}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
              <Link
                to="/drives"
                className="inline-flex items-center gap-gutter-sm px-gutter-lg py-gutter-sm rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low transition-colors duration-state-change font-label text-label-lg"
              >
                <Briefcase className="w-4 h-4 text-light-primary dark:text-dark-primary" aria-hidden="true" />
                <span>Explore Placement Drives</span>
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-gutter-md shadow-sm">
              <img
                src={heroIllustration}
                alt="Campus recruitment and student placement illustration"
                className="w-full h-80 object-cover rounded-md"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Real Database-Driven Placement Statistics Strip */}
      <section aria-label="Live placement statistics" className="bg-navy text-on-navy">
        <div className="max-w-7xl mx-auto px-gutter-lg py-gutter-xl grid grid-cols-2 lg:grid-cols-4 gap-gutter-lg">
          <div className="flex flex-col gap-gutter-xs">
            <span className="font-headline text-headline-lg text-on-navy tabular-nums">
              {loadingStats ? '—' : stats ? `${stats.placementRate}%` : '0%'}
            </span>
            <span className="font-body text-body-md text-on-navy-muted">
              Verified Placement Rate
            </span>
          </div>
          <div className="flex flex-col gap-gutter-xs">
            <span className="font-headline text-headline-lg text-on-navy tabular-nums">
              {loadingStats ? '—' : stats ? stats.recruitingCompanies : 0}
            </span>
            <span className="font-body text-body-md text-on-navy-muted">
              Registered Companies
            </span>
          </div>
          <div className="flex flex-col gap-gutter-xs">
            <span className="font-headline text-headline-lg text-on-navy tabular-nums">
              {loadingStats ? '—' : stats ? `${stats.averagePackage} LPA` : '0 LPA'}
            </span>
            <span className="font-body text-body-md text-on-navy-muted">
              Average Salary Package
            </span>
          </div>
          <div className="flex flex-col gap-gutter-xs">
            <span className="font-headline text-headline-lg text-on-navy tabular-nums">
              {loadingStats ? '—' : stats ? stats.offersReleased : 0}
            </span>
            <span className="font-body text-body-md text-on-navy-muted">
              Student Offers Released
            </span>
          </div>
        </div>
      </section>

      {/* Key Features & Recruitment Workflow */}
      <section className="max-w-7xl mx-auto px-gutter-lg py-section flex flex-col gap-gutter-xl">
        <div className="flex flex-col gap-gutter-xs max-w-2xl">
          <h2 className="font-headline text-headline-lg text-navy dark:text-dark-on-surface">
            Built for Campus Placement Teams &amp; Students
          </h2>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Streamlined eligibility checks, structured interview tracking, and centralized analytics
            replace scattered spreadsheets.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg items-stretch">
          <article className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-sm h-full">
            <span className="w-10 h-10 rounded bg-light-primary-container text-light-on-primary-container inline-flex items-center justify-center">
              <CheckSquare className="w-5 h-5" aria-hidden="true" />
            </span>
            <h3 className="font-title text-title-lg text-navy dark:text-dark-on-surface">
              Automated Eligibility Check
            </h3>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Instant verification against CGPA, active backlogs, course, and graduation year before
              you apply to any drive.
            </p>
          </article>

          <article className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-sm h-full">
            <span className="w-10 h-10 rounded bg-light-primary-container text-light-on-primary-container inline-flex items-center justify-center">
              <GitBranch className="w-5 h-5" aria-hidden="true" />
            </span>
            <h3 className="font-title text-title-lg text-navy dark:text-dark-on-surface">
              Stage-by-Stage Tracking
            </h3>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Follow every application from submission to shortlisting, online assessment, technical
              interview, and final offer.
            </p>
          </article>

          <article className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-sm h-full">
            <span className="w-10 h-10 rounded bg-light-primary-container text-light-on-primary-container inline-flex items-center justify-center">
              <BarChart3 className="w-5 h-5" aria-hidden="true" />
            </span>
            <h3 className="font-title text-title-lg text-navy dark:text-dark-on-surface">
              Placement Cell Analytics
            </h3>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Real-time department-wise placement rates, salary package benchmarks, and one-click CSV
              report exports for coordinators.
            </p>
          </article>
        </div>

        {/* Recruitment Workflow */}
        <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-lg">
          <div className="flex items-center justify-between">
            <h3 className="font-headline text-headline-md text-navy dark:text-dark-on-surface">
              Recruitment Workflow
            </h3>
            <span className="font-label text-label-md text-light-primary dark:text-dark-primary">
              4 Simple Steps
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-gutter-lg">
            <div className="flex items-start gap-gutter-sm">
              <span className="w-8 h-8 rounded-full bg-light-primary text-light-on-primary inline-flex items-center justify-center shrink-0">
                <UserPlus className="w-4 h-4" aria-hidden="true" />
              </span>
              <div>
                <h4 className="font-title text-title-md text-navy dark:text-dark-on-surface">
                  1. Complete Profile
                </h4>
                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Add academic records, skills, and upload your PDF resume.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-gutter-sm">
              <span className="w-8 h-8 rounded-full bg-light-primary text-light-on-primary inline-flex items-center justify-center shrink-0">
                <Search className="w-4 h-4" aria-hidden="true" />
              </span>
              <div>
                <h4 className="font-title text-title-md text-navy dark:text-dark-on-surface">
                  2. Discover Drives
                </h4>
                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Browse open drives with instant eligibility status badges.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-gutter-sm">
              <span className="w-8 h-8 rounded-full bg-light-primary text-light-on-primary inline-flex items-center justify-center shrink-0">
                <Send className="w-4 h-4" aria-hidden="true" />
              </span>
              <div>
                <h4 className="font-title text-title-md text-navy dark:text-dark-on-surface">
                  3. Apply &amp; Assess
                </h4>
                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Submit applications in one click and attend assessments.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-gutter-sm">
              <span className="w-8 h-8 rounded-full bg-success text-on-success inline-flex items-center justify-center shrink-0">
                <Award className="w-4 h-4" aria-hidden="true" />
              </span>
              <div>
                <h4 className="font-title text-title-md text-navy dark:text-dark-on-surface">
                  4. Get Placed
                </h4>
                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Track interview schedules and receive final offer letters.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Live Published Drives Preview */}
        {drives.length > 0 && (
          <div className="flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between">
              <h3 className="font-headline text-headline-md text-navy dark:text-dark-on-surface">
                Active Placement Drives
              </h3>
              <Link
                to="/drives"
                className="font-label text-label-md text-light-primary dark:text-dark-primary hover:underline"
              >
                View All Drives →
              </Link>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg">
              {drives.map((drive) => (
                <article
                  key={drive._id}
                  className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col justify-between gap-gutter-md"
                >
                  <div>
                    <h4 className="font-title text-title-lg text-navy dark:text-dark-on-surface">
                      {drive.companyId?.companyName || 'Company'}
                    </h4>
                    <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {drive.jobTitle}
                    </p>
                    <div className="mt-3 flex flex-col gap-1 text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      <span className="inline-flex items-center gap-1.5">
                        <Briefcase className="w-3.5 h-3.5" />
                        <strong className="text-navy dark:text-dark-on-surface tabular-nums">
                          {formatPackage(drive.salaryPackage)}
                        </strong>
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5" />
                        {drive.jobLocation}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5" />
                        Deadline: {formatDate(drive.applicationDeadline)}
                      </span>
                    </div>
                  </div>
                  <Link
                    to={user?.role === 'student' ? '/student/drives' : '/login'}
                    className="w-full text-center px-gutter-md py-gutter-xs rounded bg-light-primary text-light-on-primary font-label text-label-md hover:bg-royal"
                  >
                    {user?.role === 'student' ? 'Check Eligibility' : 'Sign In to Apply'}
                  </Link>
                </article>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
