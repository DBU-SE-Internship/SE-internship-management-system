'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { RoleGuard } from '@/components/auth/role-guard';
import { CreateInternshipOpportunityForm } from '@/components/createopportinuty';
import { Alert } from '@/components/feedback/alert';
import { PageLoader } from '@/components/feedback/loading-spinner';
import { BackLink } from '@/components/ui/back-link';
import { Button, buttonVariants } from '@/components/ui/button';
import { useSession } from '@/lib/auth-client';
import { createCompanyOpportunity } from '@/lib/company-opportunity.api';
import type { UserStatus } from '@/types/auth.types';
import { useCompanyProfile } from '../hooks/useCompanyProfile';

export function CreateCompanyOpportunityWorkspace() {
  const router = useRouter();
  const { data: session, isPending: isSessionPending } = useSession();
  const { profile, isLoading, error, refresh } = useCompanyProfile();

  const sessionUser = session?.user as unknown as
    | { status?: UserStatus }
    | undefined;

  useEffect(() => {
    if (!isSessionPending && sessionUser?.status === 'PENDING_PASSWORD_CHANGE') {
      router.replace('/change-password');
    }
  }, [isSessionPending, sessionUser?.status, router]);

  const canCreateOpportunity = Boolean(
    profile &&
      profile.isProfileCompleted &&
      profile.partnershipStatus === 'ACTIVE'
  );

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
        <PageLoader message="Loading company details..." />
      ) : error ? (
        <div className="space-y-4">
          <BackLink href="/company-rep/capacities" label="capacities" />
          <Alert variant="error" title="Could not load company details">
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
            <BackLink href="/company-rep/capacities" label="capacities" />
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              Create internship opportunity
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Create an internship opportunity under {profile.name}. Save as a draft
              or publish it immediately under your pre-approved university partnership.
            </p>
          </div>

          {!canCreateOpportunity ? (
            <Alert
              variant="warning"
              title="Complete your company profile and ensure an active partnership"
            >
              <p>
                {!profile.isProfileCompleted
                  ? 'Please complete and submit your company profile before creating internship opportunities.'
                  : `Your company partnership status is currently ${profile.partnershipStatus}. An active partnership is required to submit opportunities.`}
              </p>
              <Link
                href="/company-rep/profile"
                className={buttonVariants({
                  variant: 'outline',
                  size: 'sm',
                  className: 'mt-3',
                })}
              >
                Go to company profile
              </Link>
            </Alert>
          ) : (
            <CreateInternshipOpportunityForm
              companyName={profile.name}
              companyCity={profile.city ?? ''}
              cancelHref="/company-rep/capacities"
              onSubmit={(payload, action) =>
                createCompanyOpportunity(profile.id, payload, action)
              }
            />
          )}
        </div>
      ) : null}
    </RoleGuard>
  );
}
