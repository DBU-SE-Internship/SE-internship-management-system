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
import { cn } from '@/lib/utils';
import type { SupervisorDashboardSummary } from '../types/supervisor.types';

interface SupervisorDashboardCardsProps {
  summary: SupervisorDashboardSummary;
}

export function SupervisorDashboardCards({ summary }: SupervisorDashboardCardsProps) {
  const {
    assignedStudentsCount,
    activePlacementsCount,
    pendingTaskReviewsCount,
    absenceWarningsCount,
    unreadMessagesCount,
  } = summary;

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {/* FR-1.1 & FR-1.2 (#89, #94): Assigned Students */}
      <Card className="flex flex-col justify-between transition-colors hover:border-primary/50">
        <CardHeader>
          <div className="flex items-center justify-between gap-2">
            <CardDescription>Assigned Students</CardDescription>
            <Badge variant="primary">{activePlacementsCount} Active</Badge>
          </div>
          <CardTitle className="text-3xl font-bold tabular-nums">
            <Link
              href="/supervisor/students"
              className="hover:text-primary focus-visible:underline focus-visible:outline-none"
            >
              {assignedStudentsCount}
            </Link>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Students placed under your workplace supervision.
          </p>
        </CardContent>
        <CardFooter>
          <Link
            href="/supervisor/students"
            className={buttonVariants({
              variant: 'outline',
              size: 'sm',
              className: 'w-full',
            })}
          >
            View Assigned Students
          </Link>
        </CardFooter>
      </Card>

      {/* FR-1.2 & FR-1.3 (#90, #94): Pending Task Reviews */}
      <Card className="flex flex-col justify-between transition-colors hover:border-primary/50">
        <CardHeader>
          <div className="flex items-center justify-between gap-2">
            <CardDescription>Pending Task Reviews</CardDescription>
            <Badge variant={pendingTaskReviewsCount > 0 ? 'warning' : 'success'}>
              {pendingTaskReviewsCount > 0 ? 'Needs Review' : 'All Reviewed'}
            </Badge>
          </div>
          <CardTitle className="text-3xl font-bold tabular-nums">
            <Link
              href="/supervisor/submissions"
              className="hover:text-primary focus-visible:underline focus-visible:outline-none"
            >
              {pendingTaskReviewsCount}
            </Link>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Student task submissions awaiting supervisor review and feedback.
          </p>
        </CardContent>
        <CardFooter>
          <Link
            href="/supervisor/submissions"
            className={buttonVariants({
              variant: 'outline',
              size: 'sm',
              className: 'w-full',
            })}
          >
            Review Submissions
          </Link>
        </CardFooter>
      </Card>

      {/* FR-1.2 & FR-1.4 (#91, #94): 5-Day Absence Alerts */}
      <Card
        className={cn(
          'flex flex-col justify-between transition-colors',
          absenceWarningsCount > 0
            ? 'border-destructive/40 hover:border-destructive'
            : 'hover:border-primary/50'
        )}
      >
        <CardHeader>
          <div className="flex items-center justify-between gap-2">
            <CardDescription>5-Day Absence Alerts</CardDescription>
            <Badge variant={absenceWarningsCount > 0 ? 'destructive' : 'success'}>
              {absenceWarningsCount > 0 ? 'Action Flagged' : 'Clear'}
            </Badge>
          </div>
          <CardTitle className="text-3xl font-bold tabular-nums">
            <Link
              href="/supervisor/attendance"
              className="hover:text-primary focus-visible:underline focus-visible:outline-none"
            >
              {absenceWarningsCount}
            </Link>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Students at 5 ABSENT days (final warning) or &gt; 5 ABSENT days
            (Department Head fail review).
          </p>
        </CardContent>
        <CardFooter>
          <Link
            href="/supervisor/attendance"
            className={buttonVariants({
              variant: 'outline',
              size: 'sm',
              className: 'w-full',
            })}
          >
            Open Attendance
          </Link>
        </CardFooter>
      </Card>

      {/* FR-1.5 (#93, #94): Unread Direct Messages */}
      <Card className="flex flex-col justify-between transition-colors hover:border-primary/50">
        <CardHeader>
          <div className="flex items-center justify-between gap-2">
            <CardDescription>Unread Messages</CardDescription>
            <Badge variant={unreadMessagesCount > 0 ? 'secondary' : 'outline'}>
              {unreadMessagesCount > 0 ? 'Unread' : 'Caught Up'}
            </Badge>
          </div>
          <CardTitle className="text-3xl font-bold tabular-nums">
            <Link
              href="/supervisor/messages"
              className="hover:text-primary focus-visible:underline focus-visible:outline-none"
            >
              {unreadMessagesCount}
            </Link>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Direct messages from Academic Advisors awaiting reply.
          </p>
        </CardContent>
        <CardFooter>
          <Link
            href="/supervisor/messages"
            className={buttonVariants({
              variant: 'outline',
              size: 'sm',
              className: 'w-full',
            })}
          >
            Open Messages
          </Link>
        </CardFooter>
      </Card>
    </div>
  );
}
