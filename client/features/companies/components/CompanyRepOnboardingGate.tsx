'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { RoleGuard } from '@/components/auth/role-guard';
import { Alert } from '@/components/feedback/alert';
import { PageLoader } from '@/components/feedback/loading-spinner';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { useSession } from '@/lib/auth-client';
import { formatDate, formatEnum } from '@/lib/utils';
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

function formatStatusLabel(value: string): string {
  return formatEnum(value);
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
        <div className="rounded-xl border border-border bg-card p-6 text-sm text-destructive">
          Access restricted. Company Representative privileges are required.
        </div>
      }
    >
      {isSessionPending || isLoading ? (
        <PageLoader message="Loading your company onboarding status..." />
      ) : error ? (
        <Alert variant="error" title="Could not load dashboard">
          <p>{error}</p>
          <Button className="mt-3" size="sm" variant="outline" onClick={() => void refresh()}>
            Retry
          </Button>
        </Alert>
      ) : status ? (
        <div className="space-y-6">
          {/* Page Header */}
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-foreground">
                Company Representative Dashboard
              </h1>
              <p className="mt-1 text-sm text-muted-foreground">
                {status.companyName} — Onboarding progress, verification status, and
                internship management access.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={getPartnershipBadgeVariant(status.partnershipStatus)}>
                Partnership: {formatStatusLabel(status.partnershipStatus)}
              </Badge>
              <Badge variant={getVerificationBadgeVariant(status.verificationStatus)}>
                Verification: {formatStatusLabel(status.verificationStatus)}
              </Badge>
              <Link
                href="/company-rep/profile"
                className={buttonVariants({ variant: 'outline', size: 'sm' })}
              >
                Company profile
              </Link>
            </div>
          </div>

          {/* Access Gate Banner */}
          {!status.canAccessInternshipFeatures ? (
            <Alert
              variant={
                status.nextRequiredStep === 'COMPLETE_PROFILE' ? 'warning' : 'info'
              }
              title={
                status.nextRequiredStep === 'COMPLETE_PROFILE'
                  ? 'Complete your company profile'
                  : 'Verification pending'
              }
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p>
                  {status.nextRequiredStep === 'COMPLETE_PROFILE'
                    ? 'Submit your company details so the Department Head can verify your profile and unlock internship tools.'
                    : 'Internship tools unlock once the Department Head verifies your profile and activates your partnership.'}
                </p>
                {status.nextRequiredStep === 'COMPLETE_PROFILE' && (
                  <Link
                    href="/company-rep/profile"
                    className={buttonVariants({ variant: 'primary', size: 'sm' })}
                  >
                    Complete profile
                  </Link>
                )}
              </div>
            </Alert>
          ) : (
            <Alert variant="success" title="Company verified & ready">
              Your account is activated, your company profile is completed and verified,
              and your university partnership is active. All internship management modules
              are unlocked.
            </Alert>
          )}

          {/* Onboarding Progress Steps */}
          <section aria-labelledby="onboarding-steps-heading" className="space-y-4">
            <div>
              <h2
                id="onboarding-steps-heading"
                className="text-lg font-semibold text-foreground"
              >
                Onboarding & verification progress
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Required milestones before your company can submit internship capacities
                and manage supervisors.
              </p>
            </div>

            <div className="grid gap-4 md:grid-cols-3">
              <article className="flex flex-col justify-between rounded-xl border border-border bg-card p-5 sm:p-6">
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="text-base font-semibold text-foreground">
                      1. Account activation
                    </h3>
                    <Badge variant={status.userStatus === 'ACTIVE' ? 'success' : 'warning'}>
                      {formatStatusLabel(status.userStatus)}
                    </Badge>
                  </div>
                  <p className="mt-1 text-sm text-muted-foreground">
                    First-time password setup and partner portal activation.
                  </p>
                </div>

                <dl className="mt-4 border-t border-border pt-4">
                  <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                    Status
                  </dt>
                  <dd className="mt-1 text-sm text-foreground">
                    {status.activatedAt
                      ? `Activated on ${formatDate(status.activatedAt)}`
                      : 'Pending first-time password change'}
                  </dd>
                </dl>
              </article>

              <article className="flex flex-col justify-between rounded-xl border border-border bg-card p-5 sm:p-6">
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="text-base font-semibold text-foreground">
                      2. Company profile
                    </h3>
                    <Badge variant={status.isProfileCompleted ? 'success' : 'warning'}>
                      {status.isProfileCompleted ? 'Completed' : 'Incomplete'}
                    </Badge>
                  </div>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Required legal, sector, address, and contact information.
                  </p>
                </div>

                <div className="mt-4 border-t border-border pt-4">
                  <dl>
                    <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                      Status
                    </dt>
                    <dd className="mt-1 text-sm text-foreground">
                      {status.profileCompletedAt
                        ? `Completed on ${formatDate(status.profileCompletedAt)}`
                        : 'Required before Department Head verification'}
                    </dd>
                  </dl>
                  {!status.isProfileCompleted && (
                    <div className="mt-3">
                      <Link
                        href="/company-rep/profile"
                        className={buttonVariants({ variant: 'outline', size: 'sm' })}
                      >
                        Go to company profile
                      </Link>
                    </div>
                  )}
                </div>
              </article>

              <article className="flex flex-col justify-between rounded-xl border border-border bg-card p-5 sm:p-6">
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="text-base font-semibold text-foreground">
                      3. University verification
                    </h3>
                    <Badge
                      variant={getVerificationBadgeVariant(status.verificationStatus)}
                    >
                      {formatStatusLabel(status.verificationStatus)}
                    </Badge>
                  </div>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Department Head review and active university partnership status.
                  </p>
                </div>

                <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-border pt-4">
                  <div>
                    <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                      Partnership
                    </dt>
                    <dd className="mt-1 text-sm text-foreground">
                      {formatStatusLabel(status.partnershipStatus)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                      Internship tools
                    </dt>
                    <dd className="mt-1 text-sm text-foreground">
                      {status.canAccessInternshipFeatures ? 'Unlocked' : 'Locked'}
                    </dd>
                  </div>
                </dl>
              </article>
            </div>
          </section>

          {/* Company Summary Overview */}
          <section
            aria-labelledby="company-workspace-heading"
            className="rounded-xl border border-border bg-card p-5 sm:p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2
                  id="company-workspace-heading"
                  className="text-lg font-semibold text-foreground"
                >
                  Partner workspace summary
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Overview of your organization&apos;s portal readiness and next steps.
                </p>
              </div>
              <Link
                href="/company-rep/profile"
                className={buttonVariants({ variant: 'primary', size: 'sm' })}
              >
                {status.isProfileCompleted ? 'View company profile' : 'Complete profile'}
              </Link>
            </div>

            <dl className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Partner company
                </dt>
                <dd className="mt-1 text-sm text-foreground">{status.companyName}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Invited on
                </dt>
                <dd className="mt-1 text-sm text-foreground">
                  {status.invitedAt ? formatDate(status.invitedAt) : 'Not provided'}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Next required step
                </dt>
                <dd className="mt-1 text-sm text-foreground">
                  {status.nextRequiredStep === 'READY'
                    ? 'Ready for internship operations'
                    : formatStatusLabel(status.nextRequiredStep)}
                </dd>
              </div>
            </dl>
          </section>
        </div>
      ) : null}
    </RoleGuard>
  );
}
