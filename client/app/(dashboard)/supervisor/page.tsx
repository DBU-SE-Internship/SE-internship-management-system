'use client';

import { RoleGuard } from '@/components/auth/role-guard';
import { Alert } from '@/components/feedback/alert';
import { EmptyState } from '@/components/feedback/empty-state';
import { PageLoader } from '@/components/feedback/loading-spinner';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { AbsenceWarningsCard } from '@/features/supervisor/components/AbsenceWarningsCard';
import { SupervisorDashboardCards } from '@/features/supervisor/components/SupervisorDashboardCards';
import { UpcomingVisitsCard } from '@/features/supervisor/components/UpcomingVisitsCard';
import { useSupervisorDashboard } from '@/features/supervisor/hooks/useSupervisorDashboard';

export default function SupervisorDashboardPage() {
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
        {/* #88: Dashboard Header */}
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
          <Button
            variant="outline"
            size="sm"
            onClick={() => void refresh()}
            isLoading={isLoading}
          >
            Refresh
          </Button>
        </div>

        {/* #96: Error State */}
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

        {/* #96: Loading State */}
        {isLoading && !summary && (
          <Card>
            <CardContent className="p-0">
              <PageLoader message="Loading supervisor dashboard..." />
            </CardContent>
          </Card>
        )}

        {/* #96: Empty State (no assigned students or activity yet) */}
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

        {/* #94 & #95: Summary Cards + Attendance Warnings & Upcoming Visits */}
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
