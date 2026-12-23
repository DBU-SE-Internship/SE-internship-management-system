'use client';

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { Role } from '@/types/auth.types';
import { signOut } from '@/lib/auth-client';
import { apiClient } from '@/lib/api-client';

// ─── Inline SVG icon helper ───────────────────────────────────────────────────

function SvgIcon({ children }: { children: React.ReactNode }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="17"
      height="17"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="shrink-0"
    >
      {children}
    </svg>
  );
}

const Icons = {
  home: (
    <SvgIcon>
      <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
      <polyline points="9 22 9 12 15 12 15 22" />
    </SvgIcon>
  ),
  plus: (
    <SvgIcon>
      <line x1="12" y1="5" x2="12" y2="19" />
      <line x1="5" y1="12" x2="19" y2="12" />
    </SvgIcon>
  ),
  users: (
    <SvgIcon>
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </SvgIcon>
  ),
  building: (
    <SvgIcon>
      <rect x="2" y="7" width="20" height="14" rx="2" />
      <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
    </SvgIcon>
  ),
  clipboard: (
    <SvgIcon>
      <path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2" />
      <rect x="9" y="3" width="6" height="4" rx="1" />
    </SvgIcon>
  ),
  shield: (
    <SvgIcon>
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
    </SvgIcon>
  ),
  calendar: (
    <SvgIcon>
      <rect x="3" y="4" width="18" height="18" rx="2" />
      <line x1="16" y1="2" x2="16" y2="6" />
      <line x1="8" y1="2" x2="8" y2="6" />
      <line x1="3" y1="10" x2="21" y2="10" />
    </SvgIcon>
  ),
  alert: (
    <SvgIcon>
      <circle cx="12" cy="12" r="10" />
      <line x1="12" y1="8" x2="12" y2="12" />
      <line x1="12" y1="16" x2="12.01" y2="16" />
    </SvgIcon>
  ),
  file: (
    <SvgIcon>
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <polyline points="14 2 14 8 20 8" />
    </SvgIcon>
  ),
  check: (
    <SvgIcon>
      <polyline points="20 6 9 17 4 12" />
    </SvgIcon>
  ),
  bell: (
    <SvgIcon>
      <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
      <path d="M13.73 21a2 2 0 0 1-3.46 0" />
    </SvgIcon>
  ),
  chart: (
    <SvgIcon>
      <line x1="18" y1="20" x2="18" y2="10" />
      <line x1="12" y1="20" x2="12" y2="4" />
      <line x1="6" y1="20" x2="6" y2="14" />
    </SvgIcon>
  ),
  message: (
    <SvgIcon>
      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
    </SvgIcon>
  ),
  map: (
    <SvgIcon>
      <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
      <circle cx="12" cy="10" r="3" />
    </SvgIcon>
  ),
  star: (
    <SvgIcon>
      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
    </SvgIcon>
  ),
  settings: (
    <SvgIcon>
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c0 .66.39 1.26 1 1.51H21a2 2 0 1 1 0 4h-.09c-.66 0-1.26.39-1.51 1z" />
    </SvgIcon>
  ),
  logout: (
    <SvgIcon>
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <polyline points="16 17 21 12 16 7" />
      <line x1="21" y1="12" x2="9" y2="12" />
    </SvgIcon>
  ),
};

// ─── Nav items per role ───────────────────────────────────────────────────────

interface NavItem {
  label: string;
  href: string;
  icon: React.ReactNode;
}

const NAV_ITEMS: Record<Role, NavItem[]> = {
  DEPARTMENT_HEAD: [
    { label: 'Dashboard',            href: '/department-head',            icon: Icons.home },
    { label: 'Register Stakeholder', href: '/department-head/register',   icon: Icons.plus },
    { label: 'Students',             href: '/department-head/students',   icon: Icons.users },
    { label: 'Mentors',              href: '/department-head/mentors',    icon: Icons.users },
    { label: 'Companies',            href: '/department-head/companies',  icon: Icons.building },
    { label: 'Placements', href: '/department-head/placements', icon: Icons.clipboard },
    { label: 'Supervision Visits', href: '/department-head/visits', icon: Icons.map },
    { label: 'Application Cycle',    href: '/department-head/application-cycle', icon: Icons.chart },
    { label: 'Defense',              href: '/department-head/defense',    icon: Icons.shield },
    { label: 'Attendance',           href: '/department-head/attendance', icon: Icons.calendar },
    { label: 'Appeals',              href: '/department-head/appeals',    icon: Icons.alert },
    { label: 'Reports',              href: '/department-head/reports',    icon: Icons.chart },
    { label: 'Notifications',            href: '/department-head/notifications',            icon: Icons.bell },
  ],
 STUDENT: [
    { label: 'Dashboard',     href: '/student',               icon: Icons.home },
    { label: 'Companies',     href: '/student/companies',     icon: Icons.building },
    { label: 'My Placement',  href: '/student/placement',     icon: Icons.clipboard },
    { label: 'Tasks',         href: '/student/tasks',         icon: Icons.check },
    { label: 'Reports',       href: '/student/reports',       icon: Icons.file },
    { label: 'Schedule',      href: '/student/schedule',      icon: Icons.calendar },
    { label: 'Grades',        href: '/student/grades',        icon: Icons.star },
    { label: 'Appeals',       href: '/student/appeals',       icon: Icons.alert },
    { label: 'Messages',      href: '/student/messages',      icon: Icons.message },
    { label: 'Notifications', href: '/student/notifications', icon: Icons.bell },
  ],
  MENTOR: [
    { label: 'Dashboard',          href: '/mentor',               icon: Icons.home },
    { label: 'My Students',        href: '/mentor/students',      icon: Icons.users },
    { label: 'Reports',            href: '/mentor/reports',       icon: Icons.file },
    { label: 'Attendance',         href: '/mentor/attendance',    icon: Icons.calendar },
    { label: 'Supervision Visits', href: '/mentor/visits',        icon: Icons.map },
    { label: 'Evaluations',        href: '/mentor/evaluations',   icon: Icons.star },
    { label: 'Defense Schedule',   href: '/mentor/defense',       icon: Icons.calendar },
    { label: 'Messages',           href: '/mentor/messages',      icon: Icons.message },
    { label: 'Notifications',      href: '/mentor/notifications', icon: Icons.bell },
  ],
  COMPANY_REP: [
    { label: 'Dashboard',           href: '/company-rep',               icon: Icons.home },
    { label: 'Company Profile',     href: '/company-rep/profile',       icon: Icons.building },
    { label: 'Capacity & Criteria', href: '/company-rep/capacities',    icon: Icons.clipboard },
    { label: 'Supervisors',         href: '/company-rep/supervisors',   icon: Icons.users },
    { label: 'Students',            href: '/company-rep/students',      icon: Icons.users },
    { label: 'Assignments',         href: '/company-rep/assignments',   icon: Icons.check },
    { label: 'Reports',             href: '/company-rep/reports',       icon: Icons.chart },
    { label: 'Notifications',       href: '/company-rep/notifications', icon: Icons.bell },
  ],
  SUPERVISOR: [
    { label: 'Dashboard',     href: '/supervisor',               icon: Icons.home },
    { label: 'My Students',   href: '/supervisor/students',      icon: Icons.users },
    { label: 'Tasks',         href: '/supervisor/tasks',         icon: Icons.check },
    { label: 'Submissions',   href: '/supervisor/submissions',   icon: Icons.clipboard },
    { label: 'Attendance',    href: '/supervisor/attendance',    icon: Icons.calendar },
    { label: 'Evaluations (Grading)', href: '/supervisor/evaluations', icon: Icons.star },
    { label: 'Reports',       href: '/supervisor/reports',       icon: Icons.file },
    { label: 'Visits',        href: '/supervisor/visits',        icon: Icons.map },
    { label: 'Messages',      href: '/supervisor/messages',      icon: Icons.message },
    { label: 'Notifications', href: '/supervisor/notifications', icon: Icons.bell },
  ],
  DEFENSE_COMMITTEE: [
    { label: 'Dashboard',     href: '/defense-committee',               icon: Icons.home },
    { label: 'My Schedule',   href: '/defense-committee/schedule',      icon: Icons.calendar },
    { label: 'Candidates',    href: '/defense-committee/candidates',    icon: Icons.users },
    { label: 'Evaluations',   href: '/defense-committee/evaluations',   icon: Icons.star },
    { label: 'Notifications', href: '/defense-committee/notifications', icon: Icons.bell },
  ],
  SYSTEM_ADMIN: [
    { label: 'System Overview', href: '/admin',                icon: Icons.home },
    { label: 'Audit Logs',      href: '/admin/audit-logs',     icon: Icons.file },
    { label: 'Users & Access',  href: '/admin/users',          icon: Icons.users },
    { label: 'Active Sessions', href: '/admin/sessions',       icon: Icons.settings },
    { label: 'Cycle Rollover',  href: '/admin/cycle-rollover', icon: Icons.calendar },
  ],
};

const ROLE_LABELS: Record<Role, string> = {
  DEPARTMENT_HEAD:   'Department Head',
  STUDENT:           'Student',
  MENTOR:            'Academic Mentor',
  COMPANY_REP:       'Company Rep',
  SUPERVISOR:        'Supervisor',
  DEFENSE_COMMITTEE: 'Defense Committee',
  SYSTEM_ADMIN:      'System Admin',
};

// ─── Component ────────────────────────────────────────────────────────────────

interface SidebarProps {
  role: Role;
  userName: string;
  userEmail?: string;
  portalType?: string;
  hasDefenseAccess?: boolean;
  collapsed: boolean;
  setCollapsed: (v: boolean) => void;
  mobileOpen: boolean;
  setMobileOpen: (v: boolean) => void;
}

export function Sidebar({
  role,
  userName,
  userEmail,
  portalType,
  hasDefenseAccess = false,
  collapsed,
  setCollapsed,
  mobileOpen,
  setMobileOpen,
}: SidebarProps) {
  const pathname = usePathname();
  const baseItems = NAV_ITEMS[role] ?? [];
  const [studentOpportunityAccess, setStudentOpportunityAccess] = useState<{
    role: Role;
    allowed: boolean;
  } | null>(null);

  useEffect(() => {
    let active = true;
    if (role !== 'STUDENT') return;

    void apiClient<{
      applicationCycle: { canAccessOpportunities: boolean };
    }>('/student/eligibility')
      .then((response) => {
        if (active) {
          setStudentOpportunityAccess({
            role,
            allowed: response.data.applicationCycle.canAccessOpportunities,
          });
        }
      })
      .catch(() => {
        if (active) setStudentOpportunityAccess({ role, allowed: false });
      });

    return () => {
      active = false;
    };
  }, [role]);
  const canBrowseInternshipOpportunities =
    studentOpportunityAccess?.role === role &&
    studentOpportunityAccess.allowed;

  const roleItems =
    role === 'MENTOR' && hasDefenseAccess
      ? [
          ...baseItems,
          {
            label: 'Defense Committee',
            href: '/defense-committee',
            icon: Icons.shield,
          },
        ]
      : baseItems;
  const items =
    role === 'STUDENT' && !canBrowseInternshipOpportunities
      ? roleItems.filter((item) => item.href !== '/student/companies')
      : roleItems;
  const roleBase =
    role === 'SYSTEM_ADMIN'
      ? '/admin'
      : `/${role.toLowerCase().replace(/_/g, '-')}`;

  async function handleLogout() {
    await signOut();
    window.location.assign('/login');
  }

  return (
    <>
      {/* Mobile overlay */}
      {mobileOpen && (
        <div
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-40 bg-black/40 lg:hidden"
          aria-hidden="true"
        />
      )}

      <aside
        className={[
          'fixed inset-y-0 left-0 z-50 flex flex-col bg-primary transition-all duration-300',
          collapsed ? 'w-[68px]' : 'w-[240px]',
          mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0',
        ].join(' ')}
      >
        {/* ── Brand — matches landing page header exactly ── */}
        <div className="flex h-[56px] shrink-0 items-center justify-between border-b border-white/10 px-3">
          <div className="flex min-w-0 items-center gap-2.5 overflow-hidden">
            {/* Official DBU crest */}
            <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-md bg-white p-0.5">
              <Image
                src="/images/dbu-logo.png"
                alt="Debre Birhan University logo"
                width={32}
                height={32}
                className="h-full w-full object-contain"
              />
            </div>
            {!collapsed && (
              <div className="min-w-0">
                <p className="truncate text-[13px] font-bold text-white leading-tight">
                  Debre Birhan University
                </p>
                <p className="truncate text-[10px] text-white/60 leading-tight">
                  Dept. of Software Engineering
                </p>
              </div>
            )}
          </div>

          {/* Collapse toggle — desktop */}
          <button
            onClick={() => setCollapsed(!collapsed)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="hidden shrink-0 rounded-md p-1 text-white/50 transition hover:bg-white/10 hover:text-white lg:flex"
          >
            {collapsed ? (
              <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>
            ) : (
              <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>
            )}
          </button>

          {/* Mobile close */}
          <button
            onClick={() => setMobileOpen(false)}
            aria-label="Close menu"
            className="shrink-0 rounded-md p-1 text-white/50 transition hover:bg-white/10 hover:text-white lg:hidden"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
          </button>
        </div>

        {/* ── Nav items ── */}
        <nav className="flex-1 overflow-y-auto px-2 py-3" aria-label="Main navigation">
          <ul className="flex flex-col gap-0.5">
            {items.map((item) => {
              const isOverview = item.href === roleBase;
              const isActive = isOverview
                ? pathname === item.href
                : pathname === item.href ||
                  pathname.startsWith(item.href + '/') ||
                  (item.href === '/company-rep/supervisors' &&
                    pathname.startsWith('/company-rep/register'));

              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    title={collapsed ? item.label : undefined}
                    aria-current={isActive ? 'page' : undefined}
                    className={[
                      'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                      collapsed ? 'justify-center' : '',
                      isActive
                        ? 'bg-secondary text-secondary-foreground'
                        : 'text-white/70 hover:bg-white/10 hover:text-white',
                    ].join(' ')}
                  >
                    <span className={isActive ? 'text-secondary-foreground' : ''}>
                      {item.icon}
                    </span>
                    {!collapsed && <span className="truncate">{item.label}</span>}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        {/* ── User strip ── */}
        <div className="shrink-0 border-t border-white/10 p-2">
          <div
            className={[
              'flex items-center gap-3 rounded-lg px-3 py-2.5 transition hover:bg-white/10',
              collapsed ? 'justify-center' : '',
            ].join(' ')}
          >
            {/* Avatar */}
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-secondary text-secondary-foreground text-xs font-bold">
              {userName?.charAt(0)?.toUpperCase() ?? 'U'}
            </div>
            {!collapsed && (
              <>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-white">{userName}</p>
                  <p className="truncate text-[11px] text-white/50">
                    {userEmail ?? ROLE_LABELS[role]}
                  </p>
                </div>
                <button
                  onClick={handleLogout}
                  title="Sign out"
                  aria-label="Sign out"
                  className="shrink-0 rounded-md p-1.5 text-white/50 transition hover:bg-white/10 hover:text-white"
                >
                  {Icons.logout}
                </button>
              </>
            )}
          </div>
        </div>
      </aside>
    </>
  );
}
