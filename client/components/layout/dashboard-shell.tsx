'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import type { Role } from '@/types/auth.types';
import { useSession } from '@/lib/auth-client';
import { DashboardLayout, DashboardLayoutSkeleton } from './dashboard-layout';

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

interface DashboardShellProps {
  children: React.ReactNode;
}

export function DashboardShell({ children }: DashboardShellProps) {
  const pathname = usePathname();
  const { data: session, isPending } = useSession();

  if (isPending) {
    return <DashboardLayoutSkeleton />;
  }

  // Fallback while auth module is not yet wired up — use a mock session for dev
  const sessionUser = session?.user as unknown as
    | { name?: string; role?: Role }
    | undefined;

  const user = {
    name: sessionUser?.name ?? 'Department Head (Dev)',
    role: sessionUser?.role ?? ('DEPARTMENT_HEAD' as Role),
  };

  const pageTitle = PAGE_TITLES[pathname] ?? 'Dashboard';

  return (
    <DashboardLayout role={user.role} userName={user.name} pageTitle={pageTitle}>
      {children}
    </DashboardLayout>
  );
}
