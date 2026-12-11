'use client';

import Link from 'next/link';
import { Alert } from '@/components/feedback/alert';
import { EmptyState } from '@/components/feedback/empty-state';
import { LoadingSpinner } from '@/components/feedback/loading-spinner';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { formatDate, formatEnum } from '@/lib/utils';
import { useDepartmentHeadAppealsOverview } from '../hooks/useDepartmentHeadAppeals';
import type { AppealStatus } from '../types/appeals.types';

function appealStatusVariant(
  status: AppealStatus
): 'warning' | 'secondary' {
  return status === 'OPEN' ? 'warning' : 'secondary';
}

export function AppealsOverviewCard() {
  const { overview, isLoading, errorMessage, refresh } =
    useDepartmentHeadAppealsOverview();
  const summary = overview?.summary;

  return (
    <section aria-labelledby="appeals-overview-title">
      {errorMessage ? (
        <Alert variant="error" title="Could not load appeal overview">
          <p>{errorMessage}</p>
          <Button className="mt-3" size="sm" variant="outline" onClick={refresh}>
            Retry
          </Button>
        </Alert>
      ) : (
        <Card>
          <CardHeader className="flex-row items-start justify-between gap-4">
            <div>
              <CardTitle id="appeals-overview-title">
                Student Appeals
              </CardTitle>
              <p className="mt-1 text-sm text-muted-foreground">
                Pending appeals that may need your attention.
              </p>
            </div>
            <Link
              className={buttonVariants({ variant: 'outline', size: 'sm' })}
              href="/department-head/appeals"
            >
              Review Appeals
            </Link>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="grid gap-3 sm:grid-cols-3">
              <Summary label="Open" value={summary?.open} />
              <Summary label="Under review" value={summary?.underReview} />
              <Summary
                label="Resolved / dismissed"
                value={
                  summary ? summary.resolved + summary.dismissed : undefined
                }
              />
            </div>
            {isLoading ? (
              <div className="flex justify-center py-4">
                <LoadingSpinner label="Loading pending appeals" />
              </div>
            ) : overview?.latestPending.length ? (
              <ul className="divide-y divide-border">
                {overview.latestPending.map((appeal) => (
                  <li
                    key={appeal.id}
                    className="flex flex-wrap items-start justify-between gap-3 py-3 first:pt-0 last:pb-0"
                  >
                    <div className="min-w-0 space-y-1">
                      <p className="truncate text-sm font-medium text-foreground">
                        {appeal.subject}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {appeal.student.name} · {formatDate(appeal.createdAt)}
                      </p>
                    </div>
                    <div className="flex shrink-0 gap-2">
                      <Badge variant={appealStatusVariant(appeal.status)}>
                        {formatEnum(appeal.status)}
                      </Badge>
                      <Badge variant="outline">
                        {formatEnum(appeal.category)}
                      </Badge>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState
                title="No pending appeals"
                description="New open or under-review appeals will appear here."
              />
            )}
          </CardContent>
        </Card>
      )}
    </section>
  );
}

function Summary({ label, value }: { label: string; value?: number }) {
  return (
    <div className="rounded-lg border border-border p-3">
      <p className="text-xs text-muted-foreground">{label}</p>
      {value === undefined ? (
        <div className="mt-2 h-7 w-10 animate-pulse rounded bg-muted" />
      ) : (
        <p className="mt-1 text-2xl font-semibold text-foreground">{value}</p>
      )}
    </div>
  );
}
