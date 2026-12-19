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
import { Select } from '@/components/ui/select';
import { formatDate, formatEnum } from '@/lib/utils';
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

const FILTER_OPTIONS: Array<{ value: FinalReportStatus | ''; label: string }> = [
  { value: '', label: 'All Report Statuses' },
  { value: 'NOT_STARTED', label: 'Not Started' },
  { value: 'DRAFT', label: 'Draft Saved' },
  { value: 'SUBMITTED', label: 'Submitted (Locked)' },
];

function ReportsTable({
  items,
}: Readonly<{ items: SupervisorFinalReportListItem[] }>) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead>
          <tr className="border-b border-border text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            <th className="px-3 py-3">Student</th>
            <th className="px-3 py-3">Company &amp; Advisor</th>
            <th className="px-3 py-3 text-right">Evaluation</th>
            <th className="px-3 py-3">Report Status</th>
            <th className="px-3 py-3 text-right">Action</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {items.map((item) => (
            <tr key={item.placementId} className="hover:bg-muted/30">
              <td className="px-3 py-3">
                <p className="font-medium text-foreground">
                  {item.studentName}
                </p>
                <p className="text-xs text-muted-foreground">
                  {item.studentIdentifier} &bull; {item.studentDepartment}
                </p>
              </td>
              <td className="px-3 py-3">
                <p className="text-foreground">{item.companyName}</p>
                <p className="text-xs text-muted-foreground">
                  Advisor: {item.advisorName ?? 'Not assigned'}
                </p>
              </td>
              <td className="px-3 py-3 text-right tabular-nums">
                {item.evaluationPercentage !== null ? (
                  <div>
                    <span className="font-semibold text-primary">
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
              <td className="px-3 py-3">
                <Badge variant={STATUS_BADGE[item.status]}>
                  {formatEnum(item.status)}
                </Badge>
                {item.submittedAt ? (
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Submitted {formatDate(item.submittedAt)}
                  </p>
                ) : item.updatedAt ? (
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Saved {formatDate(item.updatedAt)}
                  </p>
                ) : null}
              </td>
              <td className="px-3 py-3 text-right">
                <Link
                  href={`/supervisor/reports/${encodeURIComponent(item.studentId)}`}
                  className={buttonVariants({
                    variant:
                      item.status === 'SUBMITTED' ? 'outline' : 'primary',
                    size: 'sm',
                  })}
                >
                  {item.status === 'SUBMITTED'
                    ? 'View Locked Report'
                    : item.status === 'DRAFT'
                      ? 'Continue Draft'
                      : 'Draft Final Report'}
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

  return (
    <RoleGuard allowedRoles={['SUPERVISOR']}>
      <div className="mx-auto max-w-6xl space-y-6 p-4 md:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <Link
              href="/supervisor"
              className="text-xs font-medium text-primary hover:underline"
            >
              &larr; Back to Supervisor Dashboard
            </Link>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-foreground">
              Final Internship Reports
            </h1>
            <p className="text-sm text-muted-foreground">
              Assemble and submit final post-internship supervisor reports to
              the Department Head. Tasks and attendance summaries are
              automatically pre-built from live records.
            </p>
          </div>
          <Link
            href="/supervisor/evaluations"
            className={buttonVariants({ variant: 'outline', size: 'sm' })}
          >
            View Evaluations
          </Link>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <Card>
            <CardContent className="pt-4">
              <p className="text-xs font-medium text-muted-foreground">
                Assigned Placements
              </p>
              <p className="mt-1 text-2xl font-bold text-foreground">
                {items.length}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-4">
              <p className="text-xs font-medium text-muted-foreground">
                Drafts in Progress
              </p>
              <p className="mt-1 text-2xl font-bold text-secondary-foreground">
                {draftCount}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-4">
              <p className="text-xs font-medium text-muted-foreground">
                Submitted &amp; Locked
              </p>
              <p className="mt-1 text-2xl font-bold text-primary">
                {submittedCount}
              </p>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Student Final Reports</CardTitle>
            <CardDescription>
              Select a student to draft, edit, or finalize their post-internship
              report. Submitted reports cannot be edited silently.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="flex-1">
                <Input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search by student name, ID, or company..."
                />
              </div>
              <div className="w-full sm:w-56">
                <Select
                  value={statusFilter}
                  onChange={(e) =>
                    setStatusFilter(e.target.value as FinalReportStatus | '')
                  }
                  options={FILTER_OPTIONS}
                />
              </div>
            </div>

            {error && (
              <Alert variant="error">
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
                title="No matching student placements"
                description="Assigned student placements matching your filters will appear here for final report drafting."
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
