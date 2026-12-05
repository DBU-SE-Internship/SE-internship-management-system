'use client';

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { RoleGuard } from '@/components/auth/role-guard';
import { Alert } from '@/components/feedback/alert';
import { PageLoader } from '@/components/feedback/loading-spinner';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useSession } from '@/lib/auth-client';
import type { UserStatus } from '@/types/auth.types';
import { useCompanyProfile } from '../hooks/useCompanyProfile';
import { CompanyProfileCompletionForm } from './CompanyProfileCompletionForm';
import { CompanyProfileManagementView } from './CompanyProfileManagementView';
import { PartnershipStatusCard } from './PartnershipStatusCard';

export function CompanyProfileWorkspace() {
  const router = useRouter();
  const { data: session, isPending: isSessionPending } = useSession();
  const {
    profile,
    verificationStatus,
    isLoading,
    isSubmitting,
    error,
    refresh,
    completeProfile,
    updateProfile,
  } = useCompanyProfile();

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
      {isSessionPending || isLoading ? (
        <PageLoader message="Loading company profile..." />
      ) : error ? (
        <Alert variant="error" title="Unable to load company profile">
          <div className="flex flex-col gap-3">
            <p>{error}</p>
            <div>
              <Button variant="outline" size="sm" onClick={() => void refresh()}>
                Retry
              </Button>
            </div>
          </div>
        </Alert>
      ) : profile ? (
        <div className="space-y-6">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              Company Profile & Partnership
            </h1>
            <p className="text-sm text-muted-foreground">
              {profile.isProfileCompleted
                ? 'Manage your company information and monitor verification status.'
                : 'Complete your required company details to proceed to university verification.'}
            </p>
          </div>

          {!profile.isProfileCompleted ? (
            <CompanyProfileCompletionForm
              profile={profile}
              isSubmitting={isSubmitting}
              onSubmit={completeProfile}
            />
          ) : (
            <div className="space-y-6">
              {verificationStatus && (
                <PartnershipStatusCard status={verificationStatus} />
              )}
              <CompanyProfileManagementView
                profile={profile}
                isSubmitting={isSubmitting}
                onUpdate={updateProfile}
              />
            </div>
          )}
        </div>
      ) : null}
    </RoleGuard>
  );
}
