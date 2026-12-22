import type { Role } from '@/types/auth.types';

export interface NavItem {
  label: string;
  href: string;
}

export const ROLE_DASHBOARD_HOME: Record<Role, string> = {
  DEPARTMENT_HEAD: '/department-head',
  STUDENT: '/student',
  MENTOR: '/mentor',
  COMPANY_REP: '/company-rep',
  SUPERVISOR: '/supervisor',
  DEFENSE_COMMITTEE: '/defense-committee',
  SYSTEM_ADMIN: '/admin',
};

export const ROLE_NAV_ITEMS: Record<Role, NavItem[]> = {
  DEPARTMENT_HEAD: [
    { label: 'Overview', href: '/department-head' },
    { label: 'Notifications', href: '/department-head/notifications' },
    { label: 'Users & Stakeholders', href: '/department-head/users' },
    { label: 'Students', href: '/department-head/students' },
    { label: 'Companies & Partnerships', href: '/department-head/companies' },
    { label: 'Placements', href: '/department-head/placements' },
    { label: 'Application Cycle', href: '/department-head/application-cycle' },
    { label: 'Attendance', href: '/department-head/attendance' },
    { label: 'Defense & Rooms', href: '/department-head/defense' },
    { label: 'Appeals', href: '/department-head/appeals' },
  ],
  STUDENT: [
    { label: 'Dashboard', href: '/student' },
    { label: 'Companies', href: '/student/companies' },
    { label: 'My Placement', href: '/student/placement' },
    { label: 'Tasks', href: '/student/tasks' },
    { label: 'Reports', href: '/student/reports' },
    { label: 'Schedule', href: '/student/schedule' },
    { label: 'Grades', href: '/student/grades' },
    { label: 'Appeals', href: '/student/appeals' },
    { label: 'Notifications', href: '/student/notifications' },
  ],
  MENTOR: [
    { label: 'Overview', href: '/mentor' },
    { label: 'Assigned Students', href: '/mentor/students' },
    { label: 'Student Reports', href: '/mentor/reports' },
    { label: 'Review Tasks', href: '/mentor/tasks' },
    { label: 'Analytics', href: '/mentor/analytics' },
  ],
  COMPANY_REP: [
    { label: 'Overview', href: '/company-rep' },
    { label: 'Company Profile', href: '/company-rep/profile' },
    { label: 'Capacity & Criteria', href: '/company-rep/capacities' },
    { label: 'Supervisors', href: '/company-rep/supervisors' },
    { label: 'Assigned Students', href: '/company-rep/students' },
    { label: 'Assignments', href: '/company-rep/assignments' },
    { label: 'Reports', href: '/company-rep/reports' },
  ],
  SUPERVISOR: [
    { label: 'Overview', href: '/supervisor' },
    { label: 'Assigned Students', href: '/supervisor/students' },
    { label: 'Tasks', href: '/supervisor/tasks' },
    { label: 'Submissions', href: '/supervisor/submissions' },
    { label: 'Attendance', href: '/supervisor/attendance' },
    { label: 'Student Reports', href: '/supervisor/reports' },
    { label: 'Department Reports', href: '/supervisor/department-reports' },
  ],
  DEFENSE_COMMITTEE: [
    { label: 'Overview', href: '/defense-committee' },
    { label: 'Assigned Rooms', href: '/defense-committee/rooms' },
    { label: 'Schedules & Deliverables', href: '/defense-committee/schedules' },
    { label: 'Evaluations', href: '/defense-committee/evaluations' },
  ],
  SYSTEM_ADMIN: [
    { label: 'Overview', href: '/admin' },
    { label: 'Audit Logs', href: '/admin/audit-logs' },
    { label: 'Users & Access', href: '/admin/users' },
    { label: 'Active Sessions', href: '/admin/sessions' },
    { label: 'Cycle Rollover', href: '/admin/cycle-rollover' },
  ],
};
