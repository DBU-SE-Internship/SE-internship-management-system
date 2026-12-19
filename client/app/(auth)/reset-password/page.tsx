import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { PageLoader } from '@/components/feedback/loading-spinner';
import { ResetPasswordForm } from '@/features/auth/components/ResetPasswordForm';

export const metadata: Metadata = {
  title: 'Reset Password | SEIMS',
};

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<PageLoader message="Loading reset form..." />}>
      <ResetPasswordForm />
    </Suspense>
  );
}
