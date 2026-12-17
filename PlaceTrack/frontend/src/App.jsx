import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { ProtectedRoute, GuestRoute } from './routes/ProtectedRoute';

import PublicLayout from './layouts/PublicLayout';
import DashboardLayout from './layouts/DashboardLayout';

import HomePage from './pages/public/HomePage';
import AboutPage from './pages/public/AboutPage';
import PublicDrivesPage from './pages/public/PublicDrivesPage';
import NotFoundPage from './pages/public/NotFoundPage';

import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';

import StudentDashboard from './pages/student/StudentDashboard';
import StudentProfilePage from './pages/student/StudentProfilePage';
import StudentDrivesPage from './pages/student/StudentDrivesPage';
import StudentApplicationsPage from './pages/student/StudentApplicationsPage';
import StudentInterviewsPage from './pages/student/StudentInterviewsPage';
import NotificationsPage from './pages/student/NotificationsPage';

import AdminDashboard from './pages/admin/AdminDashboard';
import ManageStudentsPage from './pages/admin/ManageStudentsPage';
import ManageCompaniesPage from './pages/admin/ManageCompaniesPage';
import ManageDrivesPage from './pages/admin/ManageDrivesPage';
import AnalyticsPage from './pages/admin/AnalyticsPage';

import RecruiterDashboard from './pages/recruiter/RecruiterDashboard';
import RecruiterDrivesPage from './pages/recruiter/RecruiterDrivesPage';

import ApplicationsManager from './components/ApplicationsManager';
import InterviewsManager from './components/InterviewsManager';
import SettingsPage from './components/SettingsPage';

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <Routes>
            {/* Public Website Routes */}
            <Route element={<PublicLayout />}>
              <Route path="/" element={<HomePage />} />
              <Route path="/about" element={<AboutPage />} />
              <Route path="/drives" element={<PublicDrivesPage />} />
            </Route>

            {/* Authentication Routes */}
            <Route element={<GuestRoute />}>
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
            </Route>

            {/* Student Protected Routes */}
            <Route element={<ProtectedRoute allowedRoles={['student']} />}>
              <Route element={<DashboardLayout title="Student Portal" />}>
                <Route path="/student" element={<Navigate to="/student/dashboard" replace />} />
                <Route path="/student/dashboard" element={<StudentDashboard />} />
                <Route path="/student/drives" element={<StudentDrivesPage />} />
                <Route path="/student/applications" element={<StudentApplicationsPage />} />
                <Route path="/student/interviews" element={<StudentInterviewsPage />} />
                <Route path="/student/profile" element={<StudentProfilePage />} />
                <Route path="/student/notifications" element={<NotificationsPage />} />
                <Route path="/student/settings" element={<SettingsPage />} />
              </Route>
            </Route>

            {/* Admin Protected Routes */}
            <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
              <Route element={<DashboardLayout title="Admin Console" subtitle="Session: 2026–2027 · KIET Ghaziabad" />}>
                <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />
                <Route path="/admin/dashboard" element={<AdminDashboard />} />
                <Route path="/admin/students" element={<ManageStudentsPage />} />
                <Route path="/admin/companies" element={<ManageCompaniesPage />} />
                <Route path="/admin/drives" element={<ManageDrivesPage />} />
                <Route path="/admin/applications" element={<ApplicationsManager isRecruiter={false} />} />
                <Route path="/admin/interviews" element={<InterviewsManager isRecruiter={false} />} />
                <Route path="/admin/analytics" element={<AnalyticsPage />} />
                <Route path="/admin/settings" element={<SettingsPage />} />
              </Route>
            </Route>

            {/* Recruiter Protected Routes */}
            <Route element={<ProtectedRoute allowedRoles={['recruiter']} />}>
              <Route element={<DashboardLayout title="Recruiter Portal" />}>
                <Route path="/recruiter" element={<Navigate to="/recruiter/dashboard" replace />} />
                <Route path="/recruiter/dashboard" element={<RecruiterDashboard />} />
                <Route path="/recruiter/drives" element={<RecruiterDrivesPage />} />
                <Route path="/recruiter/applications" element={<ApplicationsManager isRecruiter={true} />} />
                <Route path="/recruiter/interviews" element={<InterviewsManager isRecruiter={true} />} />
                <Route path="/recruiter/settings" element={<SettingsPage />} />
              </Route>
            </Route>

            <Route path="*" element={<PublicLayout />}>
              <Route path="*" element={<NotFoundPage />} />
            </Route>
          </Routes>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
