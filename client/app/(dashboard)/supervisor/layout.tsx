import React, { Suspense } from 'react';
import { PageLoader } from '@/components/feedback/loading-spinner';

export const instant = false;

export default function SupervisorLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={<PageLoader message="Loading supervisor workspace..." />}>
      {children}
    </Suspense>
  );
}
