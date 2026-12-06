import React, { Suspense } from 'react';
import { DashboardShell } from '@/components/layout/dashboard-shell';
import { DashboardLayoutSkeleton } from '@/components/layout/dashboard-layout';

export default function DashboardGroupLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={<DashboardLayoutSkeleton />}>
      <DashboardShell>{children}</DashboardShell>
    </Suspense>
  );
}
