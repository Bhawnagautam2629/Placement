import React, { useCallback, useEffect, useState } from 'react';
import { Bell, CheckCheck, Check } from 'lucide-react';
import { useOutletContext } from 'react-router-dom';
import api, { extractErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { formatRelativeTime } from '../../utils/formatters';
import { DashboardSkeleton, ErrorRetryCard, EmptyState } from '../../components/LoadingSkeleton';

export default function NotificationsPage() {
  const toast = useToast();
  const outletCtx = useOutletContext() || {};
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/notifications');
      setNotifications(res.data?.data?.notifications || []);
      setUnreadCount(res.data?.data?.unreadCount || 0);
      if (outletCtx.refreshUnread) outletCtx.refreshUnread();
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load notifications.'));
    } finally {
      setLoading(false);
    }
  }, [outletCtx]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const handleMarkRead = async (id) => {
    try {
      const res = await api.put(`/notifications/${id}/read`);
      setNotifications((prev) =>
        prev.map((n) => (n._id === id ? { ...n, isRead: true } : n))
      );
      setUnreadCount(res.data?.data?.unreadCount ?? 0);
      if (outletCtx.refreshUnread) outletCtx.refreshUnread();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await api.put('/notifications/read-all');
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
      if (outletCtx.refreshUnread) outletCtx.refreshUnread();
      toast.success('All notifications marked as read.');
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  if (loading) return <DashboardSkeleton />;
  if (error) return <ErrorRetryCard message={error} onRetry={loadNotifications} />;

  const dotColors = {
    result: 'bg-success',
    drive: 'bg-royal',
    interview: 'bg-warning',
    shortlist: 'bg-royal',
    application: 'bg-light-primary',
    deadline: 'bg-danger',
    system: 'bg-light-outline',
  };

  return (
    <div className="flex flex-col gap-gutter-lg max-w-4xl">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-headline text-headline-md text-navy dark:text-dark-on-surface">
            Notifications
          </h2>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {unreadCount} unread notification{unreadCount === 1 ? '' : 's'}
          </p>
        </div>
        {unreadCount > 0 && (
          <button
            type="button"
            onClick={handleMarkAllRead}
            className="inline-flex items-center gap-2 px-gutter-md py-gutter-sm rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container font-label text-label-md hover:bg-light-surface-container-low"
          >
            <CheckCheck className="w-4 h-4 text-light-primary" />
            Mark All as Read
          </button>
        )}
      </div>

      {notifications.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="No notifications yet"
          description="You will receive updates here when new placement drives are published, applications progress, or interviews are scheduled."
        />
      ) : (
        <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-md shadow-sm divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
          {notifications.map((n) => (
            <div
              key={n._id}
              className={`p-gutter-md sm:p-gutter-lg flex items-start justify-between gap-4 ${
                !n.isRead ? 'bg-light-tertiary-container/40 dark:bg-dark-primary-container/20' : ''
              }`}
            >
              <div className="flex items-start gap-3">
                <span
                  className={`w-2.5 h-2.5 rounded-full mt-2 shrink-0 ${
                    dotColors[n.type] || 'bg-royal'
                  }`}
                />
                <div className="flex flex-col gap-1">
                  <div className="flex items-center gap-2">
                    <h3 className="font-title text-title-md text-navy dark:text-dark-on-surface">
                      {n.title}
                    </h3>
                    {!n.isRead && (
                      <span className="px-2 py-0.5 rounded-full bg-light-primary-container text-light-on-primary-container font-label text-label-sm">
                        New
                      </span>
                    )}
                  </div>
                  <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {n.message}
                  </p>
                  <span className="font-body text-body-sm text-light-outline">
                    {formatRelativeTime(n.createdAt)}
                  </span>
                </div>
              </div>
              {!n.isRead && (
                <button
                  type="button"
                  onClick={() => handleMarkRead(n._id)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-sm hover:bg-light-surface-container-low shrink-0"
                >
                  <Check className="w-3.5 h-3.5" />
                  Mark Read
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
