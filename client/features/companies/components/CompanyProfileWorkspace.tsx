'use client';

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { RoleGuard } from '@/components/auth/role-guard';
import { Alert } from '@/components/feedback/alert';
import { PageLoader } from '@/components/feedback/loading-spinner';
import { BackLink } from '@/components/ui/back-link';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useSession } from '@/lib/auth-client';
import { formatEnum } from '@/lib/utils';
import type { UserStatus } from '@/types/auth.types';
import { useCompanyProfile } from '../hooks/useCompanyProfile';
import { CompanyProfileCompletionForm } from './CompanyProfileCompletionForm';
import { CompanyProfileManagementView } from './CompanyProfileManagementView';
import { PartnershipStatusCard } from './PartnershipStatusCard';

function getPartnershipBadgeVariant(
  status: string
): 'success' | 'warning' | 'destructive' | 'outline' {
  if (status === 'ACTIVE') return 'success';
  if (status === 'PENDING') return 'warning';
  if (status === 'SUSPENDED' || status === 'EXPIRED') return 'destructive';
  return 'outline';
}

function getVerificationBadgeVariant(
  status: string
): 'success' | 'warning' | 'destructive' | 'outline' {
  if (status === 'VERIFIED') return 'success';
  if (status === 'PENDING_VERIFICATION') return 'warning';
  if (status === 'REJECTED') return 'destructive';
  return 'outline';
}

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
        <div className="rounded-xl border border-border bg-card p-6 text-sm text-destructive">
          Access restricted. Company Representative privileges are required.
        </div>
      }
    >
      {isSessionPending || isLoading ? (
        <PageLoader message="Loading company profile..." />
      ) : error ? (
        <div className="space-y-4">
          <BackLink href="/company-rep" label="dashboard" />
          <Alert variant="error" title="Could not load company profile">
            <p>{error}</p>
            <Button
              className="mt-3"
              size="sm"
              variant="outline"
              onClick={() => void refresh()}
            >
              Retry
            </Button>
          </Alert>
        </div>
      ) : profile ? (
        <div className="space-y-6">
          <div>
            <BackLink href="/company-rep" label="dashboard" />
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h1 className="text-2xl font-bold tracking-tight text-foreground">
                  {profile.name}
                </h1>
                <p className="mt-1 text-sm text-muted-foreground">
                  {profile.isProfileCompleted
                    ? 'Company profile, verification status, and partnership details.'
                    : 'Complete your required company details to submit your profile for verification.'}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Badge variant={getPartnershipBadgeVariant(profile.partnershipStatus)}>
                  Partnership: {formatEnum(profile.partnershipStatus)}
                </Badge>
                <Badge variant={getVerificationBadgeVariant(profile.verificationStatus)}>
                  {formatEnum(profile.verificationStatus)}
                </Badge>
              </div>
            </div>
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
