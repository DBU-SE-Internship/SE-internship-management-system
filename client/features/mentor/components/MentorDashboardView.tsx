'use client';

import { useEffect, useState } from 'react';
import { RoleGuard } from '@/components/auth/role-guard';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useMentorDashboard } from '../hooks/useMentorDashboard';
import { DashboardSkeleton } from './DashboardSkeleton';
import { DashboardSummaryCards } from './DashboardSummaryCards';
import { VisitCountdownModal } from './VisitCountdownModal';

function formatCompactCountdown(scheduledAt: string): string {
  const diffMs = new Date(scheduledAt).getTime() - Date.now();
  if (Number.isNaN(diffMs) || diffMs <= 0) return 'Time passed';
  const totalSeconds = Math.floor(diffMs / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return `${days}d ${String(hours).padStart(2, '0')}h ${String(minutes).padStart(2, '0')}m ${String(seconds).padStart(2, '0')}s`;
}

export function MentorDashboardView() {
  const { summary, isLoading, error, refresh } = useMentorDashboard();
  const [isCountdownOpen, setIsCountdownOpen] = useState(false);
  const [countdownLabel, setCountdownLabel] = useState<string | null>(null);

  const nextVisit = summary?.nextVisit ?? null;

  useEffect(() => {
    if (!nextVisit) return;

    const timer = setInterval(() => {
      setCountdownLabel(formatCompactCountdown(nextVisit.scheduledAt));
    }, 1000);

    return () => clearInterval(timer);
  }, [nextVisit]);

  const activeCountdown = nextVisit
    ? countdownLabel ?? formatCompactCountdown(nextVisit.scheduledAt)
    : 'No Upcoming Visits';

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

          </div>

          {/* Top-right Next Visit Countdown Popup Trigger + Refresh */}
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsCountdownOpen(true)}
              className="border-primary/40 bg-primary-light/50 text-primary hover:bg-primary-light"
            >
              <span className="font-medium">Next Visit:</span>
              <span className="font-mono font-semibold tabular-nums">
                {activeCountdown}
              </span>
            </Button>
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
          <Card className="border-destructive/40">
            <CardContent className="flex items-center justify-between gap-4 p-4 text-sm text-destructive">
              <span>{error}</span>
              <Button variant="outline" size="sm" onClick={() => void refresh()}>
                Retry
              </Button>
            </CardContent>
          </Card>
        )}

        {isLoading && !summary && <DashboardSkeleton />}

        {summary && <DashboardSummaryCards summary={summary} />}

        <VisitCountdownModal
          visit={nextVisit}
          upcomingCount={summary?.upcomingVisitsCount ?? 0}
          isOpen={isCountdownOpen}
          onClose={() => setIsCountdownOpen(false)}
        />
      </div>
    </RoleGuard>
  );
}
