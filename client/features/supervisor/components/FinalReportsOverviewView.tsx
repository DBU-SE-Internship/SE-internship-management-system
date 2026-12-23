'use client';

import Link from 'next/link';
import { RoleGuard } from '@/components/auth/role-guard';
import { Alert } from '@/components/feedback/alert';
import { EmptyState } from '@/components/feedback/empty-state';
import { PageLoader } from '@/components/feedback/loading-spinner';
import { Badge, type BadgeVariant } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { cn, formatDate, formatEnum } from '@/lib/utils';
import { SUPERVISOR_INPUT_LIMITS } from '../constants/supervisor-input-limits';
import { useSupervisorFinalReports } from '../hooks/useSupervisorFinalReports';
import type {
  FinalReportStatus,
  SupervisorFinalReportListItem,
} from '../types/supervisor.types';

const STATUS_BADGE: Record<FinalReportStatus, BadgeVariant> = {
  NOT_STARTED: 'outline',
  DRAFT: 'warning',
  SUBMITTED: 'success',
};

const FILTER_TABS: Array<{ value: FinalReportStatus | ''; label: string }> = [
  { value: '', label: 'All' },
  { value: 'NOT_STARTED', label: 'Not Started' },
  { value: 'DRAFT', label: 'Draft Saved' },
  { value: 'SUBMITTED', label: 'Submitted (Locked)' },
];

function ReportsTable({
  items,
}: Readonly<{ items: SupervisorFinalReportListItem[] }>) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[640px] text-left text-sm">
        <thead>
          <tr className="border-b border-border text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            <th className="px-3 py-3">Student</th>
            <th className="px-3 py-3">Company &amp; Advisor</th>
            <th className="px-3 py-3 text-right">DBU Evaluation</th>
            <th className="px-3 py-3">Report Status</th>
            <th className="px-3 py-3 text-right">Action</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {items.map((item) => (
            <tr
              key={item.placementId}
              className="transition-colors hover:bg-muted/30"
            >
              <td className="px-3 py-3.5">
                <p className="font-semibold text-foreground">
                  {item.studentName}
                </p>
                <p className="text-xs text-muted-foreground">
                  {item.studentIdentifier} &bull; {item.studentDepartment}
                </p>
              </td>
              <td className="px-3 py-3.5">
                <p className="font-medium text-foreground">
                  {item.companyName}
                </p>
                <p className="text-xs text-muted-foreground">
                  Advisor: {item.advisorName ?? 'Not assigned'}
                </p>
              </td>
              <td className="px-3 py-3.5 text-right tabular-nums">
                {item.evaluationPercentage !== null ? (
                  <div>
                    <span className="font-bold text-primary">
                      {item.evaluationPercentage.toFixed(2)}%
                    </span>
                    <p className="text-xs text-muted-foreground">
                      {formatEnum(item.evaluationStatus)}
                    </p>
                  </div>
                ) : (
                  <span className="text-xs text-muted-foreground">
                    {formatEnum(item.evaluationStatus)}
                  </span>
                )}
              </td>
              <td className="px-3 py-3.5">
                <Badge variant={STATUS_BADGE[item.status]}>
                  {item.status === 'SUBMITTED'
                    ? 'Submitted & Locked'
                    : formatEnum(item.status)}
                </Badge>
                {item.submittedAt ? (
                  <p className="mt-1 text-xs text-muted-foreground">
                    Sent {formatDate(item.submittedAt)}
                  </p>
                ) : item.updatedAt ? (
                  <p className="mt-1 text-xs text-muted-foreground">
                    Saved {formatDate(item.updatedAt)}
                  </p>
                ) : null}
              </td>
              <td className="px-3 py-3.5 text-right">
                <Link
                  href={`/supervisor/reports/${encodeURIComponent(item.studentId)}`}
                  className={buttonVariants({
                    variant:
                      item.status === 'SUBMITTED' ? 'outline' : 'primary',
                    size: 'sm',
                  })}
                >
                  {item.status === 'SUBMITTED'
                    ? 'View Final Report'
                    : item.status === 'DRAFT'
                      ? 'Continue Draft'
                      : 'Start Final Report'}
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function FinalReportsOverviewView() {
  const {
    items,
    search,
    statusFilter,
    isLoading,
    error,
    setSearch,
    setStatusFilter,
    refresh,
  } = useSupervisorFinalReports();

  const submittedCount = items.filter((i) => i.status === 'SUBMITTED').length;
  const draftCount = items.filter((i) => i.status === 'DRAFT').length;
  const notStartedCount = items.filter(
    (i) => i.status === 'NOT_STARTED'
  ).length;

  return (
    <RoleGuard allowedRoles={['SUPERVISOR']}>
      <div className="space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <Link
              href="/supervisor"
              className="text-xs font-medium text-primary hover:underline"
            >
              &larr; Back to Supervisor Dashboard
            </Link>
            <div className="mt-1 flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl font-bold tracking-tight text-foreground">
                Final Internship Reports
              </h1>
              <Badge variant="outline">
                {submittedCount} / {items.length} Submitted
              </Badge>
            </div>
            <p className="mt-1 text-sm text-muted-foreground">
              Complete the DBU 7-question overall comments &amp; placement
              summary for each intern and submit to the Department Head.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isLoading}
              onClick={() => void refresh()}
            >
              Refresh
            </Button>
            <Link
              href="/supervisor/evaluations"
              className={buttonVariants({ variant: 'outline', size: 'sm' })}
            >
              View Evaluations
            </Link>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Assigned Interns</CardDescription>
              <CardTitle className="text-2xl tabular-nums">
                {items.length}
              </CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Not Started</CardDescription>
              <CardTitle className="text-2xl tabular-nums">
                {notStartedCount}
              </CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Drafts in Progress</CardDescription>
              <CardTitle className="text-2xl tabular-nums text-secondary-foreground">
                {draftCount}
              </CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Submitted &amp; Locked</CardDescription>
              <CardTitle className="text-2xl tabular-nums text-primary">
                {submittedCount}
              </CardTitle>
            </CardHeader>
          </Card>
        </div>

        <Card>
          <CardHeader className="space-y-4 border-b border-border pb-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <CardTitle className="text-base">
                  Student Final Reports
                </CardTitle>
                <CardDescription>
                  Select an intern to draft, review live attendance &amp; tasks,
                  and lock their final report.
                </CardDescription>
              </div>
              <div className="w-full sm:w-72">
                <Input
                  value={search}
                  maxLength={SUPERVISOR_INPUT_LIMITS.finalReportSearchMax}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search student, ID, or company..."
                  className="h-9"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {FILTER_TABS.map((tab) => (
                <button
                  key={tab.value || 'ALL'}
                  type="button"
                  onClick={() => setStatusFilter(tab.value)}
                  className={cn(
                    'rounded-md px-3 py-1.5 text-sm font-medium transition-colors',
                    statusFilter === tab.value
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-muted/50 text-muted-foreground hover:bg-muted hover:text-foreground'
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </CardHeader>

          <CardContent className="pt-4">
            {error && (
              <Alert variant="error" className="mb-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span>{error}</span>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => void refresh()}
                  >
                    Retry
                  </Button>
                </div>
              </Alert>
            )}

            {isLoading ? (
              <PageLoader message="Loading final internship reports..." />
            ) : items.length === 0 ? (
              <EmptyState
                title="No Final Reports Found"
                description="Assigned student placements matching your search or status filter will appear here."
                action={
                  search.trim() !== '' || statusFilter !== '' ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setSearch('');
                        setStatusFilter('');
                      }}
                    >
                      Clear Filters
                    </Button>
                  ) : undefined
                }
              />
            ) : (
              <ReportsTable items={items} />
            )}
          </CardContent>
        </Card>
      </div>
    </RoleGuard>
  );
}
