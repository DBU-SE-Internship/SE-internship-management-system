'use client';

import React, { useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import type { PortalType, Role, UserStatus } from '@/types/auth.types';
import { fetchDefenseAccess } from '@/features/defense-committee/api/defense-committee.api';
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
  '/department-head/visits':     'Supervision Visits',
  '/department-head/application-cycle': 'Application Cycle',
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
  '/student/messages':           'Messages',
  '/student/notifications':      'Notifications',
  // Mentor
  '/mentor':                     'Overview',
  '/mentor/students':            'My Students',
  '/mentor/reports':             'Reports',
  '/mentor/attendance':          'Attendance',
  '/mentor/visits':              'Supervision Visits',
  '/mentor/evaluations':         'Mentor Evaluations',
  '/mentor/defense':             'Defense Schedule',
  '/mentor/messages':            'Messages',
  '/mentor/notifications':       'Notifications',
  // Company Rep
  '/company-rep':                'Overview',
  '/company-rep/profile':        'Company Profile',
  '/company-rep/capacities':     'Capacity & Criteria',
  '/company-rep/capacities/new': 'Create Internship Opportunity',
  '/company-rep/register':       'Register Supervisor',
  '/company-rep/supervisors':    'Supervisors',
  '/company-rep/students':       'Assigned Students',
  '/company-rep/students/recommendation-template': 'Recommendation Template',
  '/company-rep/assignments':    'Student–Supervisor Assignments',
  '/company-rep/reports':        'Reports',
  '/company-rep/notifications':  'Notifications',
  // Supervisor
  '/supervisor':                 'Overview',
  '/supervisor/students':        'My Students',
  '/supervisor/tasks':           'Assign Tasks',
  '/supervisor/submissions':     'Task Submissions',
  '/supervisor/attendance':      'Attendance',
  '/supervisor/evaluations':     'Evaluations',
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
  // System Admin
  '/admin':                          'System Overview',
  '/admin/audit-logs':               'Audit & Security Logs',
  '/admin/users':                    'Users & Access',
  '/admin/sessions':                 'Active Sessions',
  '/admin/cycle-rollover':           'Academic Cycle Rollover',
  // Shared
  '/settings':                       'Account Settings',
};

interface SessionUserShape {
  id: string;
  name: string;
  email: string;
  role: Role;
  portalType?: PortalType;
  status?: UserStatus;
}

function isPathAllowedForRole(
  pathname: string,
  role: Role,
  hasDefenseAccess = false
): boolean {
  if (pathname === '/settings' || pathname.startsWith('/settings/')) {
    return true;
  }
  if (
    role === 'MENTOR' &&
    hasDefenseAccess &&
    (pathname === '/defense-committee' ||
      pathname.startsWith('/defense-committee/'))
  ) {
    return true;
  }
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
  const [hasDefenseAccess, setHasDefenseAccess] = useState(false);
  const [defenseAccessLoaded, setDefenseAccessLoaded] = useState(false);

  const sessionUser = session?.user as unknown as SessionUserShape | undefined;

  useEffect(() => {
    if (!sessionUser || sessionUser.role !== 'MENTOR') return;
    let active = true;
    fetchDefenseAccess()
      .then((res) => {
        if (active) setHasDefenseAccess(res.hasAccess);
      })
      .catch(() => {
        if (active) setHasDefenseAccess(false);
      })
      .finally(() => {
        if (active) setDefenseAccessLoaded(true);
      });
    return () => {
      active = false;
    };
  }, [sessionUser]);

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
        window.location.assign('/login');
      });
      return;
    }

    if (
      sessionUser.role === 'MENTOR' &&
      !defenseAccessLoaded &&
      (pathname === '/defense-committee' ||
        pathname.startsWith('/defense-committee/'))
    ) {
      return;
    }

    if (
      sessionUser.role &&
      !isPathAllowedForRole(pathname, sessionUser.role, hasDefenseAccess)
    ) {
      router.replace(ROLE_DASHBOARD_HOME[sessionUser.role]);
    }
  }, [
    isPending,
    isRefetching,
    sessionUser,
    hasCheckedServerSession,
    hasDefenseAccess,
    defenseAccessLoaded,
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
    (sessionUser.role === 'MENTOR' &&
      !defenseAccessLoaded &&
      (pathname === '/defense-committee' ||
        pathname.startsWith('/defense-committee/'))) ||
    !isPathAllowedForRole(pathname, sessionUser.role, hasDefenseAccess)
  ) {
    return <DashboardLayoutSkeleton />;
  }

  const pageTitle = pathname.startsWith('/department-head/students/')
    ? 'Student Details'
    : pathname.startsWith('/defense-committee/evaluations/')
      ? 'Candidate Evaluation'
      : pathname.startsWith('/company-rep/capacities/') &&
          pathname !== '/company-rep/capacities/new'
        ? 'Capacity & Selection Criteria'
        : pathname === '/company-rep/students/recommendation-template'
          ? 'Recommendation Template'
          : pathname.startsWith('/company-rep/students/') &&
              pathname.endsWith('/recommendation')
            ? 'Recommendation Letter'
            : pathname.startsWith('/company-rep/students/')
              ? 'Placement Details'
              : pathname.startsWith('/company-rep/supervisors/')
                ? 'Supervisor Details'
                : PAGE_TITLES[pathname] ?? 'Dashboard';

  return (
    <DashboardLayout
      role={sessionUser.role}
      userName={sessionUser.name}
      userEmail={sessionUser.email}
      portalType={sessionUser.portalType}
      hasDefenseAccess={hasDefenseAccess}
      pageTitle={pageTitle}
    >
      {children}
    </DashboardLayout>
  );
}
