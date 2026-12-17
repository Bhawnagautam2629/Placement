import React, { useEffect, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  GraduationCap,
  ShieldCheck,
  Briefcase,
  LayoutDashboard,
  Building2,
  ClipboardList,
  Calendar,
  User,
  Bell,
  Settings,
  Users,
  BarChart3,
  LogOut,
  Menu,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { getInitials } from '../utils/formatters';
import { useToast } from '../context/ToastContext';

const ROLE_CONFIG = {
  student: {
    portalLabel: 'Student Portal',
    BrandIcon: GraduationCap,
    nav: [
      { to: '/student/dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { to: '/student/drives', label: 'Placement Drives', icon: Briefcase },
      { to: '/student/applications', label: 'My Applications', icon: ClipboardList },
      { to: '/student/interviews', label: 'Interview Schedule', icon: Calendar },
      { to: '/student/profile', label: 'My Profile', icon: User },
      { to: '/student/notifications', label: 'Notifications', icon: Bell, showBadge: true },
      { to: '/student/settings', label: 'Settings', icon: Settings },
    ],
  },
  admin: {
    portalLabel: 'Admin Console',
    BrandIcon: ShieldCheck,
    nav: [
      { to: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { to: '/admin/students', label: 'Manage Students', icon: Users },
      { to: '/admin/companies', label: 'Manage Companies', icon: Building2 },
      { to: '/admin/drives', label: 'Manage Drives', icon: Briefcase },
      { to: '/admin/applications', label: 'Applications', icon: ClipboardList },
      { to: '/admin/interviews', label: 'Interview Schedule', icon: Calendar },
      { to: '/admin/analytics', label: 'Analytics', icon: BarChart3 },
      { to: '/admin/settings', label: 'Settings', icon: Settings },
    ],
  },
  recruiter: {
    portalLabel: 'Recruiter Portal',
    BrandIcon: Briefcase,
    nav: [
      { to: '/recruiter/dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { to: '/recruiter/drives', label: 'My Drives', icon: Briefcase },
      { to: '/recruiter/applications', label: 'Applicants', icon: ClipboardList },
      { to: '/recruiter/interviews', label: 'Interviews', icon: Calendar },
      { to: '/recruiter/settings', label: 'Settings', icon: Settings },
    ],
  },
};

export default function DashboardLayout({ title, subtitle, headerRight }) {
  const { user, student, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  const role = user?.role || 'student';
  const cfg = ROLE_CONFIG[role] || ROLE_CONFIG.student;
  const { BrandIcon } = cfg;

  useEffect(() => {
    let active = true;
    async function fetchUnread() {
      try {
        const res = await api.get('/notifications');
        if (active) {
          setUnreadCount(res.data?.data?.unreadCount || 0);
        }
      } catch {
        // Ignore transient notification badge error
      }
    }
    if (user) fetchUnread();
    const timer = setInterval(fetchUnread, 30000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [user]);

  const handleLogout = async () => {
    await logout();
    toast.info('Signed out successfully.');
    navigate('/login');
  };

  const sidebarContent = (
    <div className="flex flex-col justify-between h-full">
      <div className="p-gutter-lg flex flex-col gap-gutter-xl">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-gutter-sm">
            <span className="w-9 h-9 rounded bg-royal text-on-royal inline-flex items-center justify-center shrink-0">
              <BrandIcon className="w-5 h-5" aria-hidden="true" />
            </span>
            <div className="flex flex-col">
              <span className="font-headline text-headline-sm text-on-navy leading-none">
                PlaceTrack
              </span>
              <span className="font-label text-label-sm text-on-navy-muted">
                {cfg.portalLabel}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden text-on-navy-muted hover:text-on-navy"
            aria-label="Close sidebar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav aria-label={`${role} navigation`} className="flex flex-col gap-gutter-xs">
          {cfg.nav.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `flex items-center justify-between px-gutter-md py-gutter-sm rounded transition-colors duration-state-change ${
                    isActive
                      ? 'bg-royal text-on-royal'
                      : 'text-on-navy-muted hover:bg-navy-muted hover:text-on-navy'
                  }`
                }
              >
                <span className="flex items-center gap-gutter-sm">
                  <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span className="font-label text-label-lg">{item.label}</span>
                </span>
                {item.showBadge && unreadCount > 0 && (
                  <span className="inline-flex items-center justify-center min-w-5 h-5 px-1.5 rounded-full bg-royal text-on-royal tabular-nums font-label text-label-md border border-on-royal/20">
                    {unreadCount}
                  </span>
                )}
              </NavLink>
            );
          })}
        </nav>
      </div>

      <div className="p-gutter-lg border-t border-navy-muted flex items-center justify-between gap-2">
        <div className="flex items-center gap-gutter-sm min-w-0">
          {student?.profilePicture ? (
            <img
              src={student.profilePicture}
              alt={user?.fullName || 'User'}
              className="w-9 h-9 rounded-full object-cover shrink-0 border border-navy-muted"
            />
          ) : (
            <span className="w-9 h-9 rounded-full bg-royal text-on-royal inline-flex items-center justify-center font-label text-label-md shrink-0">
              {getInitials(user?.fullName)}
            </span>
          )}
          <div className="flex flex-col min-w-0">
            <span className="font-label text-label-lg text-on-navy truncate">
              {user?.fullName || 'User'}
            </span>
            <span className="font-mono text-body-sm text-on-navy-muted truncate tabular-nums">
              {role === 'student'
                ? student?.rollNumber || 'Student'
                : role === 'admin'
                ? 'Placement Officer'
                : 'Recruiter'}
            </span>
          </div>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          title="Logout"
          aria-label="Logout"
          className="p-2 rounded text-on-navy-muted hover:bg-navy-muted hover:text-on-navy transition-colors"
        >
          <LogOut className="w-4 h-4" />
        </button>
      </div>
    </div>
  );

  return (
    <div className="bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface font-body min-h-screen flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-64 shrink-0 bg-navy text-on-navy min-h-screen sticky top-0 h-screen flex-col border-r border-navy-muted">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-navy/60"
            onClick={() => setSidebarOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-50 w-64 max-w-[80vw] bg-navy text-on-navy min-h-screen flex flex-col border-r border-navy-muted">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Workspace */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="bg-light-surface-container-lowest dark:bg-dark-surface-container border-b border-light-outline-variant dark:border-dark-outline-variant px-gutter-md sm:px-gutter-lg h-16 flex items-center justify-between gap-gutter-md sticky top-0 z-20">
          <div className="flex items-center gap-gutter-sm min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation sidebar"
              className="lg:hidden inline-flex items-center justify-center w-9 h-9 rounded border border-light-outline-variant dark:border-dark-outline-variant text-navy dark:text-dark-on-surface"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="font-headline text-headline-sm sm:text-headline-md text-navy dark:text-dark-on-surface truncate">
                {title || 'PlaceTrack'}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-gutter-md shrink-0">
            {subtitle && (
              <span className="hidden md:inline font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {subtitle}
              </span>
            )}
            {headerRight}
            {role === 'student' && (
              <button
                type="button"
                onClick={() => navigate('/student/notifications')}
                aria-label="View notifications"
                className="relative inline-flex items-center justify-center w-9 h-9 rounded bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant border border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-container-low"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="w-2 h-2 rounded-full bg-royal absolute top-1.5 right-1.5" />
                )}
              </button>
            )}
            {student?.profilePicture ? (
              <img
                src={student.profilePicture}
                alt={user?.fullName || 'Profile'}
                className="w-9 h-9 rounded-full object-cover border border-light-outline-variant"
              />
            ) : (
              <span className="w-9 h-9 rounded-full bg-light-primary-container text-light-on-primary-container inline-flex items-center justify-center font-label text-label-md">
                {getInitials(user?.fullName)}
              </span>
            )}
          </div>
        </header>

        <main className="p-gutter-md sm:p-gutter-lg flex-1 flex flex-col gap-gutter-lg">
          <Outlet context={{ refreshUnread: async () => {
            try {
              const res = await api.get('/notifications');
              setUnreadCount(res.data?.data?.unreadCount || 0);
            } catch {}
          }}} />
        </main>
      </div>
    </div>
  );
}
