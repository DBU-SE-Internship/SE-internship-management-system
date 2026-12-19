'use client';

import React, { useState } from 'react';
import type { Role } from '@/types/auth.types';
import { Sidebar } from './sidebar';
import { Header } from './header';

interface DashboardLayoutProps {
  role: Role;
  userName: string;
  userEmail?: string;
  portalType?: string;
  hasDefenseAccess?: boolean;
  pageTitle: string;
  children: React.ReactNode;
}

export function DashboardLayout({
  role,
  userName,
  userEmail,
  portalType,
  hasDefenseAccess,
  pageTitle,
  children,
}: DashboardLayoutProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-screen bg-background">
      <Sidebar
        role={role}
        userName={userName}
        userEmail={userEmail}
        portalType={portalType}
        hasDefenseAccess={hasDefenseAccess}
        collapsed={collapsed}
        setCollapsed={setCollapsed}
        mobileOpen={mobileOpen}
        setMobileOpen={setMobileOpen}
      />

      {/* Main area shifts right based on sidebar width */}
      <div
        className={[
          'min-h-screen transition-all duration-300',
          collapsed ? 'lg:ml-[68px]' : 'lg:ml-[240px]',
        ].join(' ')}
      >
        <Header
          pageTitle={pageTitle}
          onMenuToggle={() => setMobileOpen(true)}
        />
        <main className="p-4 sm:p-6">
          {children}
        </main>
      </div>
    </div>
  );
}

export function DashboardLayoutSkeleton() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background">
      <div className="h-10 w-10 animate-spin rounded-full border-[3px] border-primary border-t-transparent" />
    </div>
  );
}
