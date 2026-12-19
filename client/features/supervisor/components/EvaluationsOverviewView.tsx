'use client';

import Link from 'next/link';
import { RoleGuard } from '@/components/auth/role-guard';
import { Alert } from '@/components/feedback/alert';
import { EmptyState } from '@/components/feedback/empty-state';
import { PageLoader } from '@/components/feedback/loading-spinner';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { formatDate, formatEnum } from '@/lib/utils';
import { useSupervisorEvaluations } from '../hooks/useSupervisorEvaluations';
import type { SupervisorEvaluationListItem } from '../types/supervisor.types';

function EvaluationsTable({ items }: Readonly<{ items: SupervisorEvaluationListItem[] }>) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead>
          <tr className="border-b border-border text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            <th className="px-3 py-3">Student</th>
            <th className="px-3 py-3">Monthly Forms</th>
            <th className="px-3 py-3 text-right">General (25%)</th>
            <th className="px-3 py-3 text-right">Personal (25%)</th>
            <th className="px-3 py-3 text-right">Professional (50%)</th>
            <th className="px-3 py-3 text-right">Total (100%)</th>
            <th className="px-3 py-3">Final Status</th>
            <th className="px-3 py-3 text-right">Action</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {items.map((item) => (
            <tr key={item.placementId} className="hover:bg-muted/30">
              <td className="px-3 py-3">
                <p className="font-medium text-foreground">{item.studentName}</p>
                <p className="text-xs text-muted-foreground">
                  {item.studentIdentifier} &bull; {formatEnum(item.placementStatus)}
                </p>
              </td>
              <td className="px-3 py-3">
                <Badge variant={item.scoredMonthsCount > 0 ? 'primary' : 'outline'}>
                  {item.scoredMonthsCount} / 4 scored
                </Badge>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {item.submittedMonthsCount} submitted
                </p>
              </td>
              <td className="px-3 py-3 text-right tabular-nums text-foreground">
                {item.attendanceScore.toFixed(2)} / {item.attendanceWeight}
              </td>
              <td className="px-3 py-3 text-right tabular-nums text-foreground">
                {item.dailyContributionsScore.toFixed(2)} /{' '}
                {item.dailyContributionsWeight}
              </td>
              <td className="px-3 py-3 text-right tabular-nums text-foreground">
                {item.finalProjectScore.toFixed(2)} / {item.finalProjectWeight}
              </td>
              <td className="px-3 py-3 text-right font-semibold tabular-nums text-primary">
                {item.totalPercentage.toFixed(2)}%
              </td>
              <td className="px-3 py-3">
                <Badge
                  variant={item.status === 'SUBMITTED' ? 'success' : 'secondary'}
                >
                  {formatEnum(item.status)}
                </Badge>
                {item.submittedAt && (
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {formatDate(item.submittedAt)}
                  </p>
                )}
              </td>
              <td className="px-3 py-3 text-right">
                <Link
                  href={`/supervisor/evaluations/${encodeURIComponent(item.studentId)}`}
                  className={buttonVariants({
                    variant: item.status === 'SUBMITTED' ? 'outline' : 'primary',
                    size: 'sm',
                  })}
                >
                  {item.status === 'SUBMITTED' ? 'View Locked Grade' : 'Review & Submit'}
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function SupervisorEvaluationsOverviewClient() {
  const { items, isLoading, error, refresh } = useSupervisorEvaluations();

  const submittedCount = items.filter((i) => i.status === 'SUBMITTED').length;
  const draftCount = items.length - submittedCount;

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
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              Supervisor Evaluations
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Monthly DBU Performance Evaluations across General Performance (25%),
              Personal Skills (25%), and Professional Skills (50%).
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => void refresh()}>
              Refresh
            </Button>
            <Link
              href="/supervisor"
              className={buttonVariants({ variant: 'outline', size: 'sm' })}
            >
              Dashboard
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Total Assigned Interns</CardDescription>
              <CardTitle className="text-2xl font-bold tabular-nums">
                {items.length}
              </CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Draft Evaluations</CardDescription>
              <CardTitle className="text-2xl font-bold tabular-nums">
                {draftCount}
              </CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Submitted & Locked</CardDescription>
              <CardTitle className="text-2xl font-bold tabular-nums text-primary">
                {submittedCount}
              </CardTitle>
            </CardHeader>
          </Card>
        </div>

        {error && (
          <Alert variant="error" title="Unable to load evaluations">
            <div className="mt-1 flex items-center justify-between gap-3">
              <span>{error}</span>
              <Button variant="outline" size="sm" onClick={() => void refresh()}>
                Retry
              </Button>
            </div>
          </Alert>
        )}

        {isLoading ? (
          <PageLoader message="Calculating student evaluations..." />
        ) : items.length === 0 ? (
          <Card>
            <CardContent className="p-6">
              <EmptyState
                title="No assigned interns found"
                description="Evaluations become available once students are assigned to your workplace supervision."
              />
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardHeader>
              <CardTitle>DBU Performance Evaluation Summary (0–100%)</CardTitle>
              <CardDescription>
                Open any student row to fill monthly DBU evaluation rubrics (Months
                1–4), inspect live task/attendance evidence, and lock the final
                grade.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <EvaluationsTable items={items} />
            </CardContent>
          </Card>
        )}
      </div>
    </RoleGuard>
  );
}
