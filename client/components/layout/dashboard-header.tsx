'use client';

import React from 'react';
import type { Role } from '@/types/auth.types';
import { signOut } from '@/lib/auth-client';

const ROLE_LABELS: Record<Role, string> = {
  DEPARTMENT_HEAD:   'Department Head',
  STUDENT:           'Student',
  MENTOR:            'Academic Mentor',
  COMPANY_REP:       'Company Representative',
  SUPERVISOR:        'Workplace Supervisor',
  DEFENSE_COMMITTEE: 'Defense Committee',
  SYSTEM_ADMIN:      'System Admin',
};

function getInitials(name: string): string {
  return name
    .split(' ')
    .map((n) => n[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

interface DashboardHeaderProps {
  userName: string;
  role: Role;
  pageTitle?: string;
  onMenuClick?: () => void;
}

export function DashboardHeader({ userName, role, pageTitle, onMenuClick }: DashboardHeaderProps) {
  async function handleSignOut() {
    await signOut();
  }

  return (
    <header className="flex h-14 items-center justify-between border-b border-border bg-card px-4 md:px-6">
      {/* Left: Mobile menu toggle + page title */}
      <div className="flex items-center gap-3">
        {/* Mobile hamburger */}
        <button
          onClick={onMenuClick}
          className="flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground transition-colors md:hidden"
          aria-label="Open navigation menu"
        >
          <span className="text-lg">☰</span>
        </button>

        {pageTitle && (
          <h1 className="text-sm font-semibold text-foreground md:text-base">{pageTitle}</h1>
        )}
      </div>

      {/* Right: Role badge + avatar + sign out */}
      <div className="flex items-center gap-3">
        {/* Role pill */}
        <span className="hidden rounded-full bg-primary-light px-3 py-1 text-xs font-medium text-primary sm:block">
          {ROLE_LABELS[role]}
        </span>

        {/* Avatar */}
        <div
          className="flex h-8 w-8 items-center justify-center rounded-full bg-secondary text-secondary-foreground text-xs font-bold"
          aria-hidden="true"
        >
          {getInitials(userName)}
        </div>

        {/* Sign out */}
        <button
          onClick={handleSignOut}
          className="hidden text-sm text-muted-foreground hover:text-foreground transition-colors sm:block"
        >
          Sign out
        </button>
      </div>
    </header>
  );
}
