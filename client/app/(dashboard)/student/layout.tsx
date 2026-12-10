import React, { Suspense } from 'react';
import { PageLoader } from '@/components/feedback/loading-spinner';

export const instant = false;

export default function StudentLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={<PageLoader message="Loading student workspace..." />}>
      {children}
    </Suspense>
  );
}
