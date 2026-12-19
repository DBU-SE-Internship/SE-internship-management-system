'use client';

import Link from 'next/link';
import { RoleGuard } from '@/components/auth/role-guard';
import { Alert } from '@/components/feedback/alert';
import { EmptyState } from '@/components/feedback/empty-state';
import { PageLoader } from '@/components/feedback/loading-spinner';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useSupervisorDashboard } from '../hooks/useSupervisorDashboard';
import { AbsenceWarningsCard } from './AbsenceWarningsCard';
import { SupervisorDashboardCards } from './SupervisorDashboardCards';
import { UpcomingVisitsCard } from './UpcomingVisitsCard';

export function SupervisorDashboardView() {
  const { summary, isLoading, error, refresh } = useSupervisorDashboard();

  const isDashboardEmpty =
    summary !== null &&
    summary.assignedStudentsCount === 0 &&
    summary.pendingTaskReviewsCount === 0 &&
    summary.absenceWarningsCount === 0 &&
    summary.upcomingVisitsCount === 0 &&
    summary.unreadMessagesCount === 0;

  return (
    <RoleGuard
      allowedRoles={['SUPERVISOR']}
      fallback={
        <Card>
          <CardContent className="p-6 text-sm text-destructive">
            Access restricted. Workplace Supervisor (SUPERVISOR) privileges are required.
          </CardContent>
        </Card>
      }
    >
      <div className="space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              Workplace Supervisor Dashboard
            </h1>
            <p className="text-sm text-muted-foreground">
              Monitor assigned interns, pending task reviews, 5-day absence alerts,
              and upcoming Academic Advisor visits.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/supervisor/evaluations"
              className={buttonVariants({ variant: 'outline', size: 'sm' })}
            >
              Evaluations &amp; Grading
            </Link>
            <Button
              variant="outline"
              size="sm"
              onClick={() => void refresh()}
              isLoading={isLoading}
            >
              Refresh
            </Button>
          </div>
        </div>

        {error && (
          <Alert variant="error" title="Unable to load dashboard">
            <div className="mt-1 flex flex-wrap items-center justify-between gap-3">
              <span>{error}</span>
              <Button variant="outline" size="sm" onClick={() => void refresh()}>
                Retry
              </Button>
            </div>
          </Alert>
        )}

        {isLoading && !summary && (
          <Card>
            <CardContent className="p-0">
              <PageLoader message="Loading supervisor dashboard..." />
            </CardContent>
          </Card>
        )}

        {!isLoading && !error && isDashboardEmpty && (
          <Card>
            <CardContent className="p-0">
              <EmptyState
                title="No assigned interns yet"
                description="Once your Company Representative assigns internship students to you, your dashboard summaries, tasks, and attendance alerts will appear here."
                action={
                  <Button variant="outline" size="sm" onClick={() => void refresh()}>
                    Check Again
                  </Button>
                }
              />
            </CardContent>
          </Card>
        )}

        {summary && !isDashboardEmpty && (
          <>
            <SupervisorDashboardCards summary={summary} />

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <AbsenceWarningsCard warnings={summary.absenceWarnings} />
              <UpcomingVisitsCard
                visits={summary.upcomingVisits}
                unreadMessagesCount={summary.unreadMessagesCount}
              />
            </div>
          </>
        )}
      </div>
    </RoleGuard>
  );
}
