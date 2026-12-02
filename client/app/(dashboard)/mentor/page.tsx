'use client';

import { RoleGuard } from '@/components/auth/role-guard';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { DashboardSummaryCards } from '@/features/mentor/components/DashboardSummaryCards';
import { useMentorDashboard } from '@/features/mentor/hooks/useMentorDashboard';

export default function MentorDashboardPage() {
  const { summary, isLoading, error, refresh } = useMentorDashboard();

  return (
    <RoleGuard
      allowedRoles={['MENTOR']}
      fallback={
        <Card>
          <CardContent className="p-6 text-sm text-destructive">
            Access restricted. Academic Advisor (MENTOR) privileges are required.
          </CardContent>
        </Card>
      }
    >
      <div className="space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              Academic Mentor Dashboard
            </h1>
            <p className="text-sm text-muted-foreground">
              Overview of assigned students, pending weekly reports, and upcoming supervision visits.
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

        {error && (
          <Card className="border-destructive/40">
            <CardContent className="flex items-center justify-between gap-4 p-4 text-sm text-destructive">
              <span>{error}</span>
              <Button variant="outline" size="sm" onClick={() => void refresh()}>
                Retry
              </Button>
            </CardContent>
          </Card>
        )}

        {isLoading && !summary && (
          <Card>
            <CardContent className="p-6 text-sm text-muted-foreground">
              Loading dashboard summary...
            </CardContent>
          </Card>
        )}

        {summary && <DashboardSummaryCards summary={summary} />}
      </div>
    </RoleGuard>
  );
}
