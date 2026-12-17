import React from 'react';
import { Link } from 'react-router-dom';
import { GraduationCap, ShieldCheck, Briefcase, CheckCircle2, ArrowRight } from 'lucide-react';

export default function AboutPage() {
  const stakeholders = [
    {
      title: 'For Graduating Students',
      icon: GraduationCap,
      benefits: [
        'Single academic profile with verified roll number, CGPA, skills, and secure PDF resume storage.',
        'Real-time automatic eligibility verification before applying, with exact reasons if criteria are not met.',
        'Transparent 5-stage recruitment progress stepper from Applied through Shortlisted, Assessment, Interview, and Final Result.',
        'Timely in-app notifications for new drives, interview slots, and offer declarations.',
      ],
    },
    {
      title: 'For Placement Officers (Admin)',
      icon: ShieldCheck,
      benefits: [
        'Centralized management of registered students, partner companies, and campus placement drives.',
        'One-click recruitment stage updates, interview scheduling, and automated student notifications.',
        'Accurate placement analytics counting each placed student once, with package benchmarks and department metrics.',
        'One-click CSV report export filtered by status, company, or academic department.',
      ],
    },
    {
      title: 'For Corporate Recruiters',
      icon: Briefcase,
      benefits: [
        'Dedicated scoped portal showing only assigned company profiles, placement drives, and eligible applicants.',
        'Secure access to applicant academic records and uploaded PDF resumes.',
        'Streamlined shortlisting, interview round scheduling, remarks, and result updates.',
        'Strict role isolation ensuring company and candidate data privacy.',
      ],
    },
  ];

  return (
    <div className="max-w-7xl mx-auto px-gutter-lg py-section flex flex-col gap-gutter-xl">
      <div className="max-w-3xl flex flex-col gap-gutter-md">
        <span className="inline-flex items-center px-gutter-sm py-gutter-xs rounded-full bg-light-primary-container text-light-on-primary-container font-label text-label-md w-fit">
          About PlaceTrack · MCA Web Development-II (CA222B)
        </span>
        <h1 className="font-headline text-headline-lg md:text-display-lg text-navy dark:text-dark-on-surface">
          Transforming Campus Recruitment Into a Transparent Digital Workflow
        </h1>
        <p className="font-body text-body-lg text-light-on-surface-variant dark:text-dark-on-surface-variant">
          PlaceTrack is a full-stack MERN Placement Management System built to eliminate manual
          spreadsheet tracking, missed eligibility checks, and delayed communication between students,
          Training &amp; Placement Cells, and corporate hiring teams.
        </p>
      </div>

      <section className="grid grid-cols-1 lg:grid-cols-3 gap-gutter-lg">
        {stakeholders.map((group) => {
          const Icon = group.icon;
          return (
            <article
              key={group.title}
              className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md"
            >
              <div className="flex items-center gap-gutter-sm">
                <span className="w-10 h-10 rounded bg-light-primary-container text-light-on-primary-container inline-flex items-center justify-center">
                  <Icon className="w-5 h-5" />
                </span>
                <h2 className="font-headline text-headline-sm text-navy dark:text-dark-on-surface">
                  {group.title}
                </h2>
              </div>
              <ul className="flex flex-col gap-gutter-sm">
                {group.benefits.map((b) => (
                  <li key={b} className="flex items-start gap-2 font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    <CheckCircle2 className="w-4 h-4 text-success shrink-0 mt-1" />
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
            </article>
          );
        })}
      </section>

      <section className="bg-navy text-on-navy rounded-md p-gutter-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-gutter-lg">
        <div className="max-w-xl flex flex-col gap-1">
          <h2 className="font-headline text-headline-md text-on-navy">
            Ready to manage your campus placement journey?
          </h2>
          <p className="font-body text-body-md text-on-navy-muted">
            Create your student account or sign in with your institutional credentials.
          </p>
        </div>
        <div className="flex flex-wrap gap-gutter-sm">
          <Link
            to="/register"
            className="inline-flex items-center gap-2 px-gutter-lg py-gutter-sm rounded bg-royal text-on-royal font-label text-label-lg hover:opacity-90"
          >
            Register as Student
            <ArrowRight className="w-4 h-4" />
          </Link>
          <Link
            to="/login"
            className="px-gutter-lg py-gutter-sm rounded border border-on-navy-muted/40 text-on-navy font-label text-label-lg hover:bg-navy-muted"
          >
            Portal Sign In
          </Link>
        </div>
      </section>
    </div>
  );
}
