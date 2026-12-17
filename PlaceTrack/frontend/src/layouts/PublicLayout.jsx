import React, { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { GraduationCap, Menu, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getDashboardPath } from '../routes/ProtectedRoute';

export default function PublicLayout() {
  const { user } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navLinkClass = ({ isActive }) =>
    `text-label-lg font-label transition-colors duration-state-change ${
      isActive
        ? 'text-light-primary dark:text-dark-primary'
        : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary'
    }`;

  return (
    <div className="bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface font-body min-h-screen flex flex-col">
      {/* Top Navigation Bar matching Stitch Home */}
      <header className="bg-light-surface-container-lowest dark:bg-dark-surface-container border-b border-light-outline-variant dark:border-dark-outline-variant sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-gutter-lg h-16 flex items-center justify-between gap-gutter-lg">
          <Link to="/" className="flex items-center gap-gutter-sm">
            <span className="w-9 h-9 rounded bg-navy text-on-navy inline-flex items-center justify-center shrink-0">
              <GraduationCap className="w-5 h-5" aria-hidden="true" />
            </span>
            <div className="flex flex-col">
              <span className="font-headline text-headline-sm text-navy dark:text-dark-on-surface leading-none">
                PlaceTrack
              </span>
              <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Connect. Apply. Get Placed.
              </span>
            </div>
          </Link>

          <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-gutter-xl">
            <NavLink to="/" end className={navLinkClass}>
              Home
            </NavLink>
            <NavLink to="/about" className={navLinkClass}>
              About
            </NavLink>
            <NavLink to="/drives" className={navLinkClass}>
              Placement Drives
            </NavLink>
            <a
              href="/#contact"
              className="text-label-lg font-label text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary transition-colors duration-state-change"
            >
              Contact
            </a>
          </nav>

          <div className="hidden md:flex items-center gap-gutter-sm">
            {user ? (
              <Link
                to={getDashboardPath(user.role)}
                className="px-gutter-md py-gutter-sm rounded bg-light-primary text-light-on-primary shadow-sm hover:bg-royal transition-colors duration-state-change font-label text-label-lg"
              >
                Go to Dashboard
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="px-gutter-md py-gutter-sm rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low font-label text-label-lg transition-colors duration-state-change"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="px-gutter-md py-gutter-sm rounded bg-light-primary text-light-on-primary shadow-sm hover:bg-royal font-label text-label-lg transition-colors duration-state-change"
                >
                  Sign Up
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle navigation menu"
            className="md:hidden inline-flex items-center justify-center w-9 h-9 rounded border border-light-outline-variant text-navy dark:text-dark-on-surface"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {/* Mobile Menu */}
        {mobileOpen && (
          <div className="md:hidden border-t border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container px-gutter-lg py-gutter-md flex flex-col gap-gutter-sm">
            <NavLink to="/" end onClick={() => setMobileOpen(false)} className={navLinkClass}>
              Home
            </NavLink>
            <NavLink to="/about" onClick={() => setMobileOpen(false)} className={navLinkClass}>
              About
            </NavLink>
            <NavLink to="/drives" onClick={() => setMobileOpen(false)} className={navLinkClass}>
              Placement Drives
            </NavLink>
            <a
              href="/#contact"
              onClick={() => setMobileOpen(false)}
              className="text-label-lg font-label text-light-on-surface-variant dark:text-dark-on-surface-variant"
            >
              Contact
            </a>
            <div className="pt-2 border-t border-light-outline-variant dark:border-dark-outline-variant flex items-center gap-gutter-sm">
              {user ? (
                <Link
                  to={getDashboardPath(user.role)}
                  onClick={() => setMobileOpen(false)}
                  className="w-full text-center px-gutter-md py-gutter-sm rounded bg-light-primary text-light-on-primary font-label text-label-lg"
                >
                  Go to Dashboard
                </Link>
              ) : (
                <>
                  <Link
                    to="/login"
                    onClick={() => setMobileOpen(false)}
                    className="flex-1 text-center px-gutter-md py-gutter-sm rounded border border-light-outline-variant font-label text-label-lg"
                  >
                    Sign In
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setMobileOpen(false)}
                    className="flex-1 text-center px-gutter-md py-gutter-sm rounded bg-light-primary text-light-on-primary font-label text-label-lg"
                  >
                    Sign Up
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      {/* Footer matching Stitch Home */}
      <footer id="contact" className="bg-navy text-on-navy border-t border-navy-muted">
        <div className="max-w-7xl mx-auto px-gutter-lg py-gutter-xl grid grid-cols-1 md:grid-cols-3 gap-gutter-lg">
          <div className="flex flex-col gap-gutter-sm">
            <div className="flex items-center gap-gutter-sm">
              <GraduationCap className="w-5 h-5 text-on-navy" aria-hidden="true" />
              <span className="font-headline text-headline-sm text-on-navy">PlaceTrack</span>
            </div>
            <p className="font-body text-body-sm text-on-navy-muted">
              Connect. Apply. Get Placed. Campus Placement Management System built with MongoDB,
              Express, React, and Node.js.
            </p>
          </div>
          <div className="flex flex-col gap-gutter-xs">
            <h4 className="font-title text-title-md text-on-navy mb-gutter-xs">Quick Links</h4>
            <Link to="/" className="text-body-sm text-on-navy-muted hover:text-on-navy">
              Home
            </Link>
            <Link to="/about" className="text-body-sm text-on-navy-muted hover:text-on-navy">
              About PlaceTrack
            </Link>
            <Link to="/drives" className="text-body-sm text-on-navy-muted hover:text-on-navy">
              Placement Drives
            </Link>
            <Link to="/login" className="text-body-sm text-on-navy-muted hover:text-on-navy">
              Portal Sign In
            </Link>
          </div>
          <div className="flex flex-col gap-gutter-xs">
            <h4 className="font-title text-title-md text-on-navy mb-gutter-xs">
              Training &amp; Placement Cell
            </h4>
            <span className="font-body text-body-sm text-on-navy-muted">
              KIET Group of Institutions, Ghaziabad
            </span>
            <span className="font-body text-body-sm text-on-navy-muted">
              placements@kiet.edu · +91 120 267 5314
            </span>
          </div>
        </div>
        <div className="border-t border-navy-muted">
          <div className="max-w-7xl mx-auto px-gutter-lg py-gutter-md flex flex-col sm:flex-row items-center justify-between gap-2 text-body-sm text-on-navy-muted">
            <span>© 2026 PlaceTrack — Placement Management System</span>
            <span>MCA Academic Project · Web Development-II (CA222B)</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
