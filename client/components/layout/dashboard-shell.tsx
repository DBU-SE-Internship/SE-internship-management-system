'use client';

import React, { useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import type { PortalType, Role, UserStatus } from '@/types/auth.types';
import { signOut, useSession } from '@/lib/auth-client';
import { DashboardLayout, DashboardLayoutSkeleton } from './dashboard-layout';
import { ROLE_DASHBOARD_HOME } from './nav-config';

const PAGE_TITLES: Record<string, string> = {
  // Department Head
  '/department-head':            'Overview',
  '/department-head/register':   'Register Stakeholder',
  '/department-head/students':   'Students',
  '/department-head/mentors':    'Mentors',
  '/department-head/companies':  'Companies',
  '/department-head/placements': 'Placements',
  '/department-head/defense':    'Defense Management',
  '/department-head/attendance': 'Attendance',
  '/department-head/appeals':    'Appeals',
  '/department-head/reports':    'Reports',
  // Student
  '/student':                    'Overview',
  '/student/companies':          'Browse Companies',
  '/student/placement':          'My Placement',
  '/student/tasks':              'My Tasks',
  '/student/reports':            'My Reports',
  '/student/schedule':           'My Schedule',
  '/student/grades':             'My Grades',
  '/student/appeals':            'My Appeals',
  '/student/notifications':      'Notifications',
  // Mentor
  '/mentor':                     'Overview',
  '/mentor/students':            'My Students',
  '/mentor/reports':             'Reports',
  '/mentor/attendance':          'Attendance',
  '/mentor/visits':              'Supervision Visits',
  '/mentor/messages':            'Messages',
  '/mentor/notifications':       'Notifications',
  // Company Rep
  '/company-rep':                'Overview',
  '/company-rep/profile':        'Company Profile',
  '/company-rep/register':       'Register Supervisor',
  '/company-rep/supervisors':    'Supervisors',
  '/company-rep/students':       'Assigned Students',
  '/company-rep/notifications':  'Notifications',
  // Supervisor
  '/supervisor':                 'Overview',
  '/supervisor/students':        'My Students',
  '/supervisor/tasks':           'Task Management',
  '/supervisor/attendance':      'Attendance',
  '/supervisor/reports':         'Reports',
  '/supervisor/visits':          'Supervision Visits',
  '/supervisor/messages':        'Messages',
  '/supervisor/notifications':   'Notifications',
  // Defense Committee
  '/defense-committee':              'Overview',
  '/defense-committee/schedule':     'My Schedule',
  '/defense-committee/candidates':   'Candidates',
  '/defense-committee/evaluations':  'Evaluations',
  '/defense-committee/notifications':'Notifications',
};

interface SessionUserShape {
  id: string;
  name: string;
  email: string;
  role: Role;
  portalType?: PortalType;
  status?: UserStatus;
}

function isPathAllowedForRole(pathname: string, role: Role): boolean {
  const expectedPrefix = ROLE_DASHBOARD_HOME[role];
  if (!expectedPrefix) return false;
  return pathname === expectedPrefix || pathname.startsWith(`${expectedPrefix}/`);
}

interface DashboardShellProps {
  children: React.ReactNode;
}

export function DashboardShell({ children }: DashboardShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { data: session, isPending, isRefetching, refetch } = useSession();
  const [hasCheckedServerSession, setHasCheckedServerSession] = useState(false);

  const sessionUser = session?.user as unknown as SessionUserShape | undefined;

  useEffect(() => {
    if (isPending || isRefetching) return;

    if (!sessionUser) {
      if (!hasCheckedServerSession) {
        let active = true;
        void refetch({ query: { disableCookieCache: true } }).finally(() => {
          if (active) {
            setHasCheckedServerSession(true);
          }
        });
        return () => {
          active = false;
        };
      }
      router.replace('/login');
      return;
    }

    if (sessionUser.status === 'PENDING_PASSWORD_CHANGE') {
      if (!hasCheckedServerSession) {
        let active = true;
        void refetch({ query: { disableCookieCache: true } }).finally(() => {
          if (active) {
            setHasCheckedServerSession(true);
          }
        });
        return () => {
          active = false;
        };
      }
      router.replace('/change-password');
      return;
    }

    if (sessionUser.status === 'INACTIVE') {
      void signOut().finally(() => {
        const target =
          sessionUser.portalType === 'OUTSIDER' ? '/partner/login' : '/insider/login';
        window.location.assign(target);
      });
      return;
    }

    if (sessionUser.role && !isPathAllowedForRole(pathname, sessionUser.role)) {
      router.replace(ROLE_DASHBOARD_HOME[sessionUser.role]);
    }
  }, [
    isPending,
    isRefetching,
    sessionUser,
    hasCheckedServerSession,
    refetch,
    pathname,
    router,
  ]);

  if (
    isPending ||
    isRefetching ||
    !sessionUser ||
    sessionUser.status === 'PENDING_PASSWORD_CHANGE' ||
    sessionUser.status === 'INACTIVE' ||
    !isPathAllowedForRole(pathname, sessionUser.role)
  ) {
    return <DashboardLayoutSkeleton />;
  }

  const pageTitle = PAGE_TITLES[pathname] ?? 'Dashboard';

  return (
    <DashboardLayout
      role={sessionUser.role}
      userName={sessionUser.name}
      userEmail={sessionUser.email}
      portalType={sessionUser.portalType}
      pageTitle={pageTitle}
    >
      {children}
    </DashboardLayout>
  );
}
