'use client';

import React, { useState, useRef, useEffect } from 'react';
import type { Role } from '@/types/auth.types';
import { signOut, useSession } from '@/lib/auth-client';
import { useRouter } from 'next/navigation';

const PORTAL_REDIRECT: Record<string, string> = {
  INSIDER:  '/insider/login',
  OUTSIDER: '/partner/login',
};

const ROLE_LABELS: Record<Role, string> = {
  DEPARTMENT_HEAD:   'Department Head',
  STUDENT:           'Student',
  MENTOR:            'Academic Mentor',
  COMPANY_REP:       'Company Representative',
  SUPERVISOR:        'Workplace Supervisor',
  DEFENSE_COMMITTEE: 'Defense Committee',
};

interface HeaderProps {
  pageTitle: string;
  onMenuToggle: () => void;
}

export function Header({ pageTitle, onMenuToggle }: HeaderProps) {
  const { data: session } = useSession();
  const router = useRouter();
  const [profileOpen, setProfileOpen] = useState(false);
  const profileRef = useRef<HTMLDivElement>(null);

  const user = (session?.user ?? {
    name: 'Department Head',
    role: 'DEPARTMENT_HEAD' as Role,
    email: 'dh@dbu.edu.et',
    portalType: 'INSIDER',
  }) as { name: string; role: Role; email?: string; portalType?: string };

  useEffect(() => {
    function onOutsideClick(e: MouseEvent) {
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileOpen(false);
      }
    }
    document.addEventListener('mousedown', onOutsideClick);
    return () => document.removeEventListener('mousedown', onOutsideClick);
  }, []);

  async function handleLogout() {
    setProfileOpen(false);
    await signOut();
    router.push(PORTAL_REDIRECT[user.portalType ?? 'INSIDER'] ?? '/insider/login');
  }

  const initial = user.name?.charAt(0)?.toUpperCase() ?? 'U';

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

        {/* Page title — shown as white text on the blue bar, matches screenshot */}
        <span className="text-sm font-bold tracking-widest text-white uppercase">
          SEIMS PORTAL
        </span>
      </div>

      {/* ── Right: notifications + profile ── */}
      <div className="flex items-center gap-2">

        {/* Bell */}
        <button
          aria-label="Notifications"
          className="relative rounded-md p-1.5 text-white/60 transition hover:bg-white/10 hover:text-white"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/>
            <path d="M13.73 21a2 2 0 0 1-3.46 0"/>
          </svg>
          <span className="absolute right-1 top-1 h-2 w-2 rounded-full border-2 border-primary bg-secondary" aria-hidden="true" />
        </button>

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
                <button
                  onClick={() => setProfileOpen(false)}
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-muted-foreground transition hover:bg-accent hover:text-foreground"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M20 21a8 8 0 1 0-16 0"/></svg>
                  My Profile
                </button>

                <button
                  onClick={() => setProfileOpen(false)}
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-muted-foreground transition hover:bg-accent hover:text-foreground"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.38a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/></svg>
                  Settings
                </button>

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
