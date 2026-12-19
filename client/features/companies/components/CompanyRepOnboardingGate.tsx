'use client';

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { RoleGuard } from '@/components/auth/role-guard';
import { PageLoader } from '@/components/feedback/loading-spinner';
import { Card, CardContent } from '@/components/ui/card';
import { useSession } from '@/lib/auth-client';
import type { UserStatus } from '@/types/auth.types';
import { CompanyRepAnalyticsDashboard } from './CompanyRepAnalyticsDashboard';

export function CompanyRepOnboardingGate() {
  const router = useRouter();
  const { data: session, isPending: isSessionPending } = useSession();

  const sessionUser = session?.user as unknown as
    | { status?: UserStatus }
    | undefined;

  useEffect(() => {
    if (!isSessionPending && sessionUser?.status === 'PENDING_PASSWORD_CHANGE') {
      router.replace('/change-password');
    }
  }, [isSessionPending, sessionUser?.status, router]);

  return (
    <RoleGuard
      allowedRoles={['COMPANY_REP']}
      fallback={
        <Card>
          <CardContent className="p-6 text-sm text-destructive">
            Access restricted. Company Representative privileges are required.
          </CardContent>
        </Card>
      }
    >
      {isSessionPending ? (
        <PageLoader message="Loading dashboard..." />
      ) : (
        <CompanyRepAnalyticsDashboard />
      )}
    </RoleGuard>
  );
}
