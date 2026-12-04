'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { RoleGuard } from '@/components/auth/role-guard';
import { Alert } from '@/components/feedback/alert';
import { PageLoader } from '@/components/feedback/loading-spinner';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { useSession } from '@/lib/auth-client';
import { cn, formatDate, formatEnum } from '@/lib/utils';
import type { UserStatus } from '@/types/auth.types';
import { useCompanyOnboardingStatus } from '../hooks/useCompanyOnboardingStatus';

function getPartnershipBadgeVariant(
  partnershipStatus: string
): 'success' | 'warning' | 'destructive' | 'outline' {
  if (partnershipStatus === 'ACTIVE') return 'success';
  if (partnershipStatus === 'PENDING') return 'warning';
  if (partnershipStatus === 'SUSPENDED' || partnershipStatus === 'EXPIRED') {
    return 'destructive';
  }
  return 'outline';
}

function getVerificationBadgeVariant(
  verificationStatus: string
): 'success' | 'warning' | 'destructive' | 'outline' {
  if (verificationStatus === 'VERIFIED') return 'success';
  if (verificationStatus === 'PENDING_VERIFICATION') return 'warning';
  if (verificationStatus === 'REJECTED') return 'destructive';
  return 'outline';
}

export function CompanyRepOnboardingGate() {
  const router = useRouter();
  const { data: session, isPending: isSessionPending } = useSession();
  const { status, isLoading, error, refresh } = useCompanyOnboardingStatus();

  const sessionUser = session?.user as unknown as
    | { status?: UserStatus; name?: string }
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
        <PageLoader message="Loading your company onboarding status..." />
      ) : error ? (
        <Alert variant="error" title="Unable to load dashboard">
          <div className="flex flex-col gap-3">
            <p>{error}</p>
            <div>
              <Button variant="outline" size="sm" onClick={() => void refresh()}>
                Retry
              </Button>
            </div>
          </div>
        </Alert>
      ) : status ? (
        <div className="space-y-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-foreground">
                Company Representative Dashboard
              </h1>
              <p className="text-sm text-muted-foreground">
                {status.companyName} — Onboarding, verification status, and internship
                management access.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={getPartnershipBadgeVariant(status.partnershipStatus)}>
                Partnership: {formatEnum(status.partnershipStatus)}
              </Badge>
              <Badge variant={getVerificationBadgeVariant(status.verificationStatus)}>
                Profile Verification: {formatEnum(status.verificationStatus)}
              </Badge>
            </div>
          </div>

          {!status.canAccessInternshipFeatures ? (
            <Alert
              variant={
                status.nextRequiredStep === 'COMPLETE_PROFILE' ? 'warning' : 'info'
              }
              title={
                status.nextRequiredStep === 'COMPLETE_PROFILE'
                  ? 'Action Required: Complete Your Company Profile'
                  : 'Internship Management Locked Pending Verification'
              }
            >
              <div className="space-y-2">
                <p>
                  Company-side internship features (capacity announcements, supervisor
                  provisioning, and intern management) remain restricted until all
                  onboarding and verification checks pass:
                </p>
                <ul className="list-disc pl-5 text-xs space-y-1">
                  {status.blockingReasons.map((reason) => (
                    <li key={reason}>{reason}</li>
                  ))}
                </ul>
                {status.nextRequiredStep === 'COMPLETE_PROFILE' && (
                  <div className="pt-2">
                    <Link
                      href="/company-rep/profile"
                      className={buttonVariants({ variant: 'primary', size: 'sm' })}
                    >
                      Complete Company Profile
                    </Link>
                  </div>
                )}
              </div>
            </Alert>
          ) : (
            <Alert variant="success" title="Company Verified & Ready">
              Your account is activated, your company profile is completed and verified,
              and your university partnership is active. All internship management
              modules are unlocked.
            </Alert>
          )}

          {/* 3-Step Onboarding & Verification Progress */}
          <div className="grid gap-4 md:grid-cols-3">
            <Card className="border-t-4 border-t-primary">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base">1. Account Activation</CardTitle>
                  <Badge variant={status.userStatus === 'ACTIVE' ? 'success' : 'warning'}>
                    {formatEnum(status.userStatus)}
                  </Badge>
                </div>
                <CardDescription>
                  First-time password setup and portal activation.
                </CardDescription>
              </CardHeader>
              <CardContent className="text-xs text-muted-foreground space-y-1">
                {status.activatedAt ? (
                  <p>Activated on {formatDate(status.activatedAt)}</p>
                ) : (
                  <p>Pending first-time password change.</p>
                )}
              </CardContent>
            </Card>

            <Card
              className={cn(
                'border-t-4',
                status.isProfileCompleted ? 'border-t-primary' : 'border-t-secondary'
              )}
            >
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base">2. Company Profile</CardTitle>
                  <Badge variant={status.isProfileCompleted ? 'success' : 'warning'}>
                    {status.isProfileCompleted ? 'Completed' : 'Incomplete'}
                  </Badge>
                </div>
                <CardDescription>
                  Required legal, sector, address, and contact details.
                </CardDescription>
              </CardHeader>
              <CardContent className="text-xs text-muted-foreground space-y-2">
                {status.profileCompletedAt ? (
                  <p>Completed on {formatDate(status.profileCompletedAt)}</p>
                ) : (
                  <>
                    <p>Complete your company profile to proceed to verification.</p>
                    <Link
                      href="/company-rep/profile"
                      className={buttonVariants({ variant: 'secondary', size: 'sm' })}
                    >
                      Go to Company Profile
                    </Link>
                  </>
                )}
              </CardContent>
            </Card>

            <Card className="border-t-4 border-t-primary">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base">3. University Verification</CardTitle>
                  <Badge
                    variant={getVerificationBadgeVariant(status.verificationStatus)}
                  >
                    {formatEnum(status.verificationStatus)}
                  </Badge>
                </div>
                <CardDescription>
                  Department Head verification & active partnership status.
                </CardDescription>
              </CardHeader>
              <CardContent className="text-xs text-muted-foreground space-y-1">
                <p>Partnership: {formatEnum(status.partnershipStatus)}</p>
                <p>
                  {status.canAccessInternshipFeatures
                    ? 'Internship features unlocked.'
                    : 'Awaiting verification approval.'}
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      ) : null}
    </RoleGuard>
  );
}
