import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { PageLoader } from '@/components/feedback/loading-spinner';
import { SettingsWorkspace } from '@/features/auth/components/SettingsWorkspace';

export const metadata: Metadata = {
  title: 'Account Settings | SEIMS',
};

export default function SettingsPage() {
  return (
    <Suspense fallback={<PageLoader message="Loading account settings..." />}>
      <SettingsWorkspace />
    </Suspense>
  );
}
