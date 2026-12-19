'use client';

import Link from 'next/link';
import { EmptyState } from '@/components/feedback/empty-state';
import { Badge, type BadgeVariant } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { formatEnum } from '@/lib/utils';
import type {
  SupervisionVisitStatus,
  UpcomingSupervisionVisit,
} from '../types/supervisor.types';

interface UpcomingVisitsCardProps {
  visits: UpcomingSupervisionVisit[];
  unreadMessagesCount: number;
}

const VISIT_STATUS_VARIANT: Record<SupervisionVisitStatus, BadgeVariant> = {
  SCHEDULED: 'warning',
  CONFIRMED: 'success',
  RESCHEDULE_REQUESTED: 'secondary',
  COMPLETED: 'outline',
  CANCELLED: 'destructive',
};

function formatVisitDateTime(isoString: string): string {
  return new Date(isoString).toLocaleString('en-US', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

export function UpcomingVisitsCard({
  visits,
  unreadMessagesCount,
}: UpcomingVisitsCardProps) {
  return (
    <Card className="flex flex-col justify-between">
      <CardHeader>
        <div className="flex items-center justify-between gap-2">
          <div>
            <CardTitle>Upcoming Supervision Visits</CardTitle>
            <CardDescription>
              Company visits scheduled by Academic Advisors awaiting confirmation or upcoming.
            </CardDescription>
          </div>
          <Badge variant={visits.length > 0 ? 'primary' : 'outline'}>
            {visits.length} Scheduled
          </Badge>
        </div>
      </CardHeader>

      <CardContent>
        {visits.length === 0 ? (
          <EmptyState
            title="No upcoming supervision visits"
            description="Scheduled visits from Academic Advisors will appear here."
          />
        ) : (
          <ul className="divide-y divide-border">
            {visits.map((visit) => (
              <li key={visit.id} className="space-y-1.5 py-3 first:pt-0 last:pb-0">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-foreground">
                    {visit.studentName}{' '}
                    <span className="font-normal text-muted-foreground">
                      ({visit.studentIdentifier})
                    </span>
                  </p>
                  <Badge variant={VISIT_STATUS_VARIANT[visit.status]}>
                    {formatEnum(visit.status)}
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground">
                  Advisor: {visit.advisorName} &bull; {visit.location} &bull;{' '}
                  {formatVisitDateTime(visit.scheduledAt)}
                </p>
                <p className="text-xs text-foreground">{visit.purpose}</p>
              </li>
            ))}
          </ul>
        )}
      </CardContent>

      <CardFooter className="flex-wrap justify-between gap-2 border-t border-border pt-4">
        <Link
          href="/supervisor/messages"
          className="text-xs font-medium text-primary hover:underline"
        >
          {unreadMessagesCount > 0
            ? `${unreadMessagesCount} unread advisor message(s)`
            : 'View advisor messages'}
        </Link>
        <Link
          href="/supervisor/visits"
          className={buttonVariants({ variant: 'outline', size: 'sm' })}
        >
          View All Visits
        </Link>
      </CardFooter>
    </Card>
  );
}
