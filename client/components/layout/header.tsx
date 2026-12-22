'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { Role } from '@/types/auth.types';
import { signOut, useSession } from '@/lib/auth-client';
import {
  fetchMentorNotifications,
  markAllMentorNotificationsRead,
  markMentorNotificationRead,
} from '@/features/mentor/api/mentor.api';
import {
  fetchStudentNotifications,
  markAllStudentNotificationsRead,
  markStudentNotificationRead,
} from '@/features/student/api/student.api';
import { STUDENT_NOTIFICATIONS_UPDATED_EVENT } from '@/features/student/hooks/useStudentNotifications';
import {
  DEPARTMENT_HEAD_NOTIFICATIONS_UPDATED_EVENT,
  fetchDepartmentHeadNotifications,
  markAllDepartmentHeadNotificationsAsRead,
  markDepartmentHeadNotificationAsRead,
} from '@/features/department-head';
import {
  fetchSupervisorNotifications,
  getSupervisorNotificationsStreamUrl,
  markAllSupervisorNotificationsRead,
  markSupervisorNotificationRead,
} from '@/features/supervisor/api/supervisor.api';
import {
  listMyCompanyNotifications,
  markAllCompanyNotificationsRead,
  markCompanyNotificationRead,
} from '@/features/companies/api/placements.api';
import { COMPANY_NOTIFICATIONS_UPDATED_EVENT } from '@/features/companies/hooks/useCompanyPlacements';
import { getPlatformAnalytics } from '@/features/system-admin/api/system-admin.api';

interface HeaderBellItem {
  id: string;
  title: string;
  message: string;
  actionHref: string;
  isRead: boolean;
}

function getBellErrorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : 'Unable to update notifications.';
}

const ROLE_LABELS: Record<Role, string> = {
  DEPARTMENT_HEAD:   'Department Head',
  STUDENT:           'Student',
  MENTOR:            'Academic Mentor',
  COMPANY_REP:       'Company Representative',
  SUPERVISOR:        'Workplace Supervisor',
  DEFENSE_COMMITTEE: 'Defense Committee',
  SYSTEM_ADMIN:      'System Admin',
};

interface HeaderProps {
  pageTitle: string;
  onMenuToggle: () => void;
}

export function Header({ pageTitle, onMenuToggle }: HeaderProps) {
  const pathname = usePathname();
  const { data: session } = useSession();
  const [profileOpen, setProfileOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [bellNotifications, setBellNotifications] = useState<HeaderBellItem[]>(
    []
  );
  const [unreadCount, setUnreadCount] = useState(0);
  const [bellRefreshNonce, setBellRefreshNonce] = useState(0);
  const [bellLoading, setBellLoading] = useState(true);
  const [bellError, setBellError] = useState<string | null>(null);
  const profileRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);

  const user = session?.user as unknown as
    | { name: string; role: Role; email?: string; portalType?: string }
    | undefined;

  const activeRole = user?.role;
  const hasBellDrawer =
    activeRole === 'DEPARTMENT_HEAD' ||
    activeRole === 'MENTOR' ||
    activeRole === 'STUDENT' ||
    activeRole === 'SUPERVISOR' ||
    activeRole === 'COMPANY_REP' ||
    activeRole === 'SYSTEM_ADMIN';

  useEffect(() => {
    let active = true;

    async function fetchBellData() {
      if (!activeRole) return;
      setBellLoading(true);
      setBellError(null);
      try {
        if (activeRole === 'DEPARTMENT_HEAD') {
          const data = await fetchDepartmentHeadNotifications();
          if (!active) return;
          setBellNotifications(
            data.items.slice(0, 5).map((item) => ({
              id: item.id,
              title: item.title,
              message: item.message,
              actionHref: item.actionUrl,
              isRead: item.isRead,
            }))
          );
          setUnreadCount(data.unreadCount);
        } else if (activeRole === 'MENTOR') {
          const data = await fetchMentorNotifications();
          if (!active) return;
          setBellNotifications(data.items.slice(0, 5));
          setUnreadCount(data.unreadCount);
        } else if (activeRole === 'STUDENT') {
          const data = await fetchStudentNotifications({ limit: 5 });
          if (!active) return;
          setBellNotifications(data.items.slice(0, 5));
          setUnreadCount(data.unreadCount);
        } else if (activeRole === 'SUPERVISOR') {
          const data = await fetchSupervisorNotifications({
            unreadOnly: false,
          });
          if (!active) return;
          setBellNotifications(
            data.items.slice(0, 7).map((item) => ({
              id: item.id,
              title: item.title,
              message: item.message,
              actionHref: item.actionUrl,
              isRead: item.isRead,
            }))
          );
          setUnreadCount(data.unreadCount);
        } else if (activeRole === 'COMPANY_REP') {
          const data = await listMyCompanyNotifications({ limit: 5 });
          if (!active) return;
          setBellNotifications(
            data.items.map((item) => ({
              id: item.id,
              title: item.title,
              message: item.message,
              actionHref: `/company-rep/students/${encodeURIComponent(item.placementId)}`,
              isRead: item.isRead,
            }))
          );
          setUnreadCount(data.unreadCount);
        } else if (activeRole === 'SYSTEM_ADMIN') {
          const res = await getPlatformAnalytics();
          if (!active) return;
          setBellNotifications(
            res.data.securityAlerts.map((alert) => ({
              id: alert.id,
              title: `[${alert.severity}] ${alert.title}`,
              message: alert.description,
              actionHref: '/admin/audit-logs',
              isRead: false,
            }))
          );
          setUnreadCount(res.data.securityAlerts.length);
        }
      } catch (error) {
        if (active) setBellError(getBellErrorMessage(error));
      } finally {
        if (active) setBellLoading(false);
      }
    }

    void fetchBellData();
    return () => {
      active = false;
    };
  }, [activeRole, bellRefreshNonce, pathname]);

  useEffect(() => {
    const handleSync = () => {
      setBellRefreshNonce((prev) => prev + 1);
    };

    window.addEventListener(STUDENT_NOTIFICATIONS_UPDATED_EVENT, handleSync);
    window.addEventListener(
      DEPARTMENT_HEAD_NOTIFICATIONS_UPDATED_EVENT,
      handleSync
    );
    window.addEventListener('supervisor:notifications-updated', handleSync);
    window.addEventListener(COMPANY_NOTIFICATIONS_UPDATED_EVENT, handleSync);
    window.addEventListener('focus', handleSync);

    let source: EventSource | null = null;
    let pollInterval: ReturnType<typeof setInterval> | null = null;

    if (activeRole === 'SUPERVISOR') {
      source = new EventSource(getSupervisorNotificationsStreamUrl(), {
        withCredentials: true,
      });
      source.addEventListener('notification:new', handleSync as EventListener);
      pollInterval = setInterval(handleSync, 20_000);
    }

    return () => {
      window.removeEventListener(
        STUDENT_NOTIFICATIONS_UPDATED_EVENT,
        handleSync
      );
      window.removeEventListener(
        DEPARTMENT_HEAD_NOTIFICATIONS_UPDATED_EVENT,
        handleSync
      );
      window.removeEventListener(
        'supervisor:notifications-updated',
        handleSync
      );
      window.removeEventListener(
        COMPANY_NOTIFICATIONS_UPDATED_EVENT,
        handleSync
      );
      window.removeEventListener('focus', handleSync);
      source?.close();
      if (pollInterval) {
        clearInterval(pollInterval);
      }
    };
  }, [activeRole]);

  useEffect(() => {
    function onOutsideClick(e: MouseEvent) {
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotificationsOpen(false);
      }
    }
    document.addEventListener('mousedown', onOutsideClick);
    return () => document.removeEventListener('mousedown', onOutsideClick);
  }, []);

  if (!user) {
    return null;
  }

  const role = user.role;

  async function handleLogout() {
    setProfileOpen(false);
    await signOut();
    window.location.assign('/login');
  }

  async function handleMarkAllNotificationsRead() {
    try {
      if (role === 'DEPARTMENT_HEAD') {
        await markAllDepartmentHeadNotificationsAsRead();
        window.dispatchEvent(
          new CustomEvent(DEPARTMENT_HEAD_NOTIFICATIONS_UPDATED_EVENT)
        );
      } else if (role === 'MENTOR') {
        await markAllMentorNotificationsRead();
      } else if (role === 'STUDENT') {
        await markAllStudentNotificationsRead();
        window.dispatchEvent(
          new CustomEvent(STUDENT_NOTIFICATIONS_UPDATED_EVENT)
        );
      } else if (role === 'SUPERVISOR') {
        await markAllSupervisorNotificationsRead();
      } else if (role === 'COMPANY_REP') {
        await markAllCompanyNotificationsRead();
        window.dispatchEvent(new Event(COMPANY_NOTIFICATIONS_UPDATED_EVENT));
      }

      setBellError(null);
      setUnreadCount(0);
      setBellNotifications((prev) =>
        prev.map((item) => ({ ...item, isRead: true }))
      );
    } catch (error) {
      setBellError(getBellErrorMessage(error));
      setBellRefreshNonce((prev) => prev + 1);
    }
  }

  function handleBellItemClick(item: HeaderBellItem) {
    setNotificationsOpen(false);
    if (item.isRead) return;

    setUnreadCount((count) => Math.max(0, count - 1));
    setBellNotifications((prev) =>
      prev.map((notification) =>
        notification.id === item.id
          ? { ...notification, isRead: true }
          : notification
      )
    );

    void (async () => {
      try {
        if (role === 'DEPARTMENT_HEAD') {
          await markDepartmentHeadNotificationAsRead(item.id);
          window.dispatchEvent(
            new CustomEvent(DEPARTMENT_HEAD_NOTIFICATIONS_UPDATED_EVENT)
          );
        } else if (role === 'MENTOR') {
          await markMentorNotificationRead(item.id);
        } else if (role === 'STUDENT') {
          await markStudentNotificationRead(item.id);
          window.dispatchEvent(
            new CustomEvent(STUDENT_NOTIFICATIONS_UPDATED_EVENT)
          );
        } else if (role === 'SUPERVISOR') {
          await markSupervisorNotificationRead(item.id);
        } else if (role === 'COMPANY_REP') {
          await markCompanyNotificationRead(item.id);
          window.dispatchEvent(new Event(COMPANY_NOTIFICATIONS_UPDATED_EVENT));
        }
        setBellError(null);
      } catch (error) {
        setBellError(getBellErrorMessage(error));
        setBellRefreshNonce((prev) => prev + 1);
      }
    })();
  }

  const initial = user.name?.charAt(0)?.toUpperCase() ?? 'U';
  const notificationsPageHref =
    activeRole === 'DEPARTMENT_HEAD'
      ? '/department-head/notifications'
      : activeRole === 'STUDENT'
        ? '/student/notifications'
        : activeRole === 'SUPERVISOR'
          ? '/supervisor/notifications'
          : activeRole === 'COMPANY_REP'
            ? '/company-rep/notifications'
            : activeRole === 'SYSTEM_ADMIN'
              ? '/admin/audit-logs'
              : '/mentor/notifications';

  return (
    /* Same bg-primary as the sidebar and landing page header */
    <header className="sticky top-0 z-30 flex h-[56px] items-center justify-between bg-primary px-4 sm:px-6">

      {/* ── Left: hamburger (mobile) + "SEIMS PORTAL" label ── */}
      <div className="flex items-center gap-3">
        <button
          onClick={onMenuToggle}
          aria-label="Open sidebar"
          className="rounded-md p-1.5 text-white/60 transition hover:bg-white/10 hover:text-white lg:hidden"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <line x1="4" y1="6" x2="20" y2="6"/>
            <line x1="4" y1="12" x2="20" y2="12"/>
            <line x1="4" y1="18" x2="20" y2="18"/>
          </svg>
        </button>

        {/* Page title — shown as white text on the blue bar */}
        <span className="text-sm font-bold tracking-widest text-white uppercase">
          SEIMS PORTAL · {pageTitle}
        </span>
      </div>

      {/* ── Right: notifications + profile ── */}
      <div className="flex items-center gap-2">

        {/* Bell */}
        <div className="relative" ref={notifRef}>
          <button
            type="button"
            aria-label="Notifications"
            aria-expanded={notificationsOpen}
            onClick={() => {
              const next = !notificationsOpen;
              setNotificationsOpen(next);
              if (next) setBellRefreshNonce((prev) => prev + 1);
            }}
            className="relative rounded-md p-1.5 text-white/75 transition hover:bg-white/10 hover:text-white"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/>
              <path d="M13.73 21a2 2 0 0 1-3.46 0"/>
            </svg>
            {hasBellDrawer ? (
              unreadCount > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-secondary px-1 text-[10px] font-bold text-secondary-foreground">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )
            ) : (
              <span className="absolute right-1 top-1 h-2 w-2 rounded-full border-2 border-primary bg-secondary" aria-hidden="true" />
            )}
          </button>

          {notificationsOpen && hasBellDrawer && (
            <div className="absolute right-0 mt-2 w-80 overflow-hidden rounded-xl border border-border bg-card text-foreground shadow-lg">
              <div className="flex items-center justify-between border-b border-border px-4 py-2.5">
                <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Notifications ({unreadCount} unread)
                </span>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={() => void handleMarkAllNotificationsRead()}
                    className="text-xs font-medium text-primary hover:underline"
                  >
                    Mark all read
                  </button>
                )}
              </div>

              {bellError && (
                <div className="flex items-center justify-between gap-3 border-b border-border bg-destructive/5 px-4 py-2">
                  <p className="text-xs text-destructive" role="alert">
                    {bellError}
                  </p>
                  <button
                    type="button"
                    className="shrink-0 text-xs font-medium text-primary hover:underline"
                    onClick={() => setBellRefreshNonce((prev) => prev + 1)}
                  >
                    Retry
                  </button>
                </div>
              )}

              <div className="max-h-80 divide-y divide-border/60 overflow-y-auto">
                {bellLoading ? (
                  <p className="p-4 text-center text-xs text-muted-foreground">
                    Loading recent notifications...
                  </p>
                ) : bellNotifications.length === 0 ? (
                  <p className="p-4 text-center text-xs text-muted-foreground">
                    No notifications yet.
                  </p>
                ) : (
                  bellNotifications.map((item) => (
                    <Link
                      key={item.id}
                      href={item.actionHref}
                      onClick={() => handleBellItemClick(item)}
                      className={`block px-4 py-3 transition hover:bg-muted/50 ${
                        item.isRead ? 'opacity-75' : 'bg-primary/[0.03]'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        {!item.isRead && (
                          <span className="h-2 w-2 shrink-0 rounded-full bg-primary" />
                        )}
                        <p className="truncate text-xs font-semibold text-foreground">
                          {item.title}
                        </p>
                      </div>
                      <p className="mt-0.5 line-clamp-2 text-[11px] text-muted-foreground">
                        {item.message}
                      </p>
                    </Link>
                  ))
                )}
              </div>

              <Link
                href={notificationsPageHref}
                onClick={() => setNotificationsOpen(false)}
                className="block border-t border-border bg-muted/30 px-4 py-2 text-center text-xs font-semibold text-primary hover:bg-muted/60"
              >
                View all notifications
              </Link>
            </div>
          )}
        </div>

        {/* Divider */}
        <div className="h-4 w-px bg-white/20 mx-1" aria-hidden="true" />

        {/* Profile */}
        <div className="relative" ref={profileRef}>
          <button
            onClick={() => setProfileOpen(!profileOpen)}
            aria-label="Profile menu"
            aria-expanded={profileOpen}
            className="flex items-center gap-2 rounded-md px-2 py-1 transition hover:bg-white/10"
          >
            <div className="flex h-7 w-7 items-center justify-center rounded-full bg-secondary text-secondary-foreground text-xs font-bold">
              {initial}
            </div>
            <span className="hidden text-sm font-medium text-white sm:block">
              {user.name}
            </span>
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="12"
              height="12"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
              className={[
                'hidden text-white/60 transition-transform sm:block',
                profileOpen ? 'rotate-180' : '',
              ].join(' ')}
            >
              <path d="m6 9 6 6 6-6"/>
            </svg>
          </button>

          {/* Dropdown — white card below the blue header */}
          {profileOpen && (
            <div className="absolute right-0 top-full z-50 mt-2 w-52 rounded-xl border border-border bg-white p-2 shadow-lg">
              {/* Identity */}
              <div className="border-b border-border px-3 py-2 mb-1">
                <p className="text-sm font-semibold text-foreground">{user.name}</p>
                <p className="text-xs text-muted-foreground">
                  {user.email ?? ROLE_LABELS[user.role]}
                </p>
                <span className="mt-1 inline-flex items-center rounded-full bg-primary-light px-2 py-0.5 text-[10px] font-medium text-primary">
                  {ROLE_LABELS[user.role]}
                </span>
              </div>

              <div className="space-y-0.5">
                {user.role !== 'COMPANY_REP' && (
                  <Link
                    href="/settings?tab=profile"
                    onClick={() => setProfileOpen(false)}
                    className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-muted-foreground transition hover:bg-accent hover:text-foreground"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M20 21a8 8 0 1 0-16 0"/></svg>
                    My Profile
                  </Link>
                )}

                {user.role === 'COMPANY_REP' && (
                  <Link
                    href="/company-rep/profile"
                    onClick={() => setProfileOpen(false)}
                    className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-muted-foreground transition hover:bg-accent hover:text-foreground"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 21h18"/><path d="M5 21V7l8-4v18"/><path d="M19 21V11l-6-4"/><path d="M9 9v.01"/><path d="M9 12v.01"/><path d="M9 15v.01"/><path d="M9 18v.01"/></svg>
                    Company Profile
                  </Link>
                )}

                <Link
                  href="/settings?tab=security"
                  onClick={() => setProfileOpen(false)}
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-muted-foreground transition hover:bg-accent hover:text-foreground"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.38a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/></svg>
                  Settings
                </Link>

                <div className="border-t border-border pt-1 mt-1">
                  <button
                    onClick={handleLogout}
                    className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-muted-foreground transition hover:bg-accent hover:text-foreground"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
                    Sign out
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
