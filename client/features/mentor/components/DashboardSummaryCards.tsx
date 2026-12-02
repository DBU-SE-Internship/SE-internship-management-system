'use client';

import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import type { MentorDashboardSummary, SupervisionVisitStatus } from '../types/mentor.types';
import { VisitCountdown } from './VisitCountdown';

interface DashboardSummaryCardsProps {
  summary: MentorDashboardSummary;
}

const VISIT_STATUS_VARIANT: Record<
  SupervisionVisitStatus,
  'primary' | 'success' | 'warning' | 'destructive' | 'outline'
> = {
  SCHEDULED: 'primary',
  CONFIRMED: 'success',
  RESCHEDULE_REQUESTED: 'warning',
  CANCELLED: 'destructive',
  COMPLETED: 'outline',
};

function formatVisitDateTime(isoString: string): string {
  return new Date(isoString).toLocaleString('en-US', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

export function DashboardSummaryCards({ summary }: DashboardSummaryCardsProps) {
  const {
    assignedStudentsCount,
    activePlacementsCount,
    pendingWeeklyReportsCount,
    nextVisit,
  } = summary;

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
      {/* FR-1.1 & FR-1.2 (#70, #72): Assigned Students Count & Navigation */}
      <Card className="flex flex-col justify-between transition-colors hover:border-primary/50">
        <CardHeader>
          <div className="flex items-center justify-between gap-2">
            <CardDescription>Assigned Students</CardDescription>
            <Badge variant={assignedStudentsCount > 0 ? 'primary' : 'outline'}>
              {assignedStudentsCount > 0 ? `${activePlacementsCount} Active` : 'None Assigned'}
            </Badge>
          </div>
          <CardTitle className="text-3xl font-bold tabular-nums">
            <Link
              href="/mentor/students"
              className="hover:text-primary focus-visible:underline focus-visible:outline-none"
            >
              {assignedStudentsCount}
            </Link>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            {assignedStudentsCount > 0
              ? 'Students currently assigned under your academic supervision.'
              : 'No students are assigned to you yet. Placements will appear once allocated.'}
          </p>
        </CardContent>
        <CardFooter>
          <Link
            href="/mentor/students"
            className={buttonVariants({ variant: 'outline', size: 'sm', className: 'w-full' })}
          >
            View Assigned Students
          </Link>
        </CardFooter>
      </Card>

      {/* FR-1.3 (#72): Pending Weekly Reports */}
      <Card className="flex flex-col justify-between">
        <CardHeader>
          <div className="flex items-center justify-between gap-2">
            <CardDescription>Pending Weekly Reports</CardDescription>
            <Badge variant={pendingWeeklyReportsCount > 0 ? 'warning' : 'success'}>
              {pendingWeeklyReportsCount > 0 ? 'Awaiting Review' : 'Up to Date'}
            </Badge>
          </div>
          <CardTitle className="text-3xl font-bold tabular-nums">
            {pendingWeeklyReportsCount}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            {pendingWeeklyReportsCount > 0
              ? 'Submitted weekly internship reports pending your feedback or approval.'
              : 'All submitted weekly reports have been reviewed.'}
          </p>
        </CardContent>
        <CardFooter>
          <Link
            href="/mentor/reports"
            className={buttonVariants({ variant: 'outline', size: 'sm', className: 'w-full' })}
          >
            Review Weekly Reports
          </Link>
        </CardFooter>
      </Card>

      {/* FR-1.4 (#71, #72): Next Supervision Visit & Live Countdown */}
      <Card className="flex flex-col justify-between">
        <CardHeader>
          <div className="flex items-center justify-between gap-2">
            <CardDescription>Next Supervision Visit</CardDescription>
            {nextVisit ? (
              <Badge variant={VISIT_STATUS_VARIANT[nextVisit.status]}>
                {nextVisit.status}
              </Badge>
            ) : (
              <Badge variant="outline">None Scheduled</Badge>
            )}
          </div>
          <CardTitle className="text-lg font-semibold">
            {nextVisit ? nextVisit.studentName : 'No upcoming visit'}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {nextVisit ? (
            <>
              <div className="space-y-1 text-sm text-muted-foreground">
                <p className="font-medium text-foreground">{nextVisit.companyName}</p>
                <p>Scheduled: {formatVisitDateTime(nextVisit.scheduledAt)}</p>
                <p>Supervisor: {nextVisit.supervisorName}</p>
              </div>
              <VisitCountdown
                scheduledAt={nextVisit.scheduledAt}
                status={nextVisit.status}
              />
            </>
          ) : (
            <p className="text-sm text-muted-foreground">
              No upcoming company supervision visits are scheduled.
            </p>
          )}
        </CardContent>
        <CardFooter>
          <span className="text-xs text-muted-foreground">
            {nextVisit
              ? `ID: ${nextVisit.studentIdentifier}`
              : 'Scheduled visits will appear here automatically'}
          </span>
        </CardFooter>
      </Card>
    </div>
  );
}
