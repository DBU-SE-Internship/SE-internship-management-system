'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { RoleGuard } from '@/components/auth/role-guard';
import { PageLoader } from '@/components/feedback/loading-spinner';
import { buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useSession } from '@/lib/auth-client';
import type { UserStatus } from '@/types/auth.types';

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
        <div className="space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-foreground">
                Company Representative Dashboard
              </h1>
              <p className="mt-1 text-sm text-muted-foreground">
                Manage your company profile, internship capacities, supervisors, and
                assigned students.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Link
                href="/company-rep/capacities/new"
                className={buttonVariants({ variant: 'primary', size: 'sm' })}
              >
                Create opportunity
              </Link>
              <Link
                href="/company-rep/capacities"
                className={buttonVariants({ variant: 'outline', size: 'sm' })}
              >
                Capacity &amp; criteria
              </Link>
              <Link
                href="/company-rep/students"
                className={buttonVariants({ variant: 'outline', size: 'sm' })}
              >
                Assigned students
              </Link>
              <Link
                href="/company-rep/supervisors"
                className={buttonVariants({ variant: 'outline', size: 'sm' })}
              >
                Supervisors
              </Link>
              <Link
                href="/company-rep/profile"
                className={buttonVariants({ variant: 'outline', size: 'sm' })}
              >
                Company profile
              </Link>
            </div>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Workspace Ready</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                Company Representative modules will appear here as they are implemented.
              </p>
            </CardContent>
          </Card>
        </div>
      )}
    </RoleGuard>
  );
}
