'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Alert } from '@/components/feedback/alert';
import { EmptyState } from '@/components/feedback/empty-state';
import { PageLoader } from '@/components/feedback/loading-spinner';
import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { DonutChart } from '@/components/ui/donut-chart';
import { BarChart } from '@/components/ui/bar-chart';
import { LineChart } from '@/components/ui/line-chart';
import { Select } from '@/components/ui/select';
import type { ChartDataPoint } from '@/components/ui/chart.types';
import { cn } from '@/lib/utils';
import { fetchDepartmentHeadDashboardAnalytics } from '../api/dashboard-analytics.api';
import type {
  DashboardApplicationStatus,
  DepartmentHeadBatchAnalytics,
  DepartmentHeadDashboardAnalyticsResponse,
} from '../types/dashboard-analytics.types';

type DashboardState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'success'; data: DepartmentHeadDashboardAnalyticsResponse };

const APPLICATION_STATUS_LABELS: Record<DashboardApplicationStatus, string> = {
  PENDING: 'Pending',
  APPROVED: 'Approved',
  REJECTED: 'Rejected',
  WITHDRAWN: 'Withdrawn',
};

function getErrorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : 'Unable to load department analytics.';
}

function formatNumber(value: number): string {
  return new Intl.NumberFormat().format(value);
}

function formatBatchLabel(batch: string): string {
  const yearMatch = /^\s*(\d{4})(?:\s*E\.?C\.?)?\s*$/i.exec(batch);
  return yearMatch ? `${yearMatch[1]} E.C. Batch` : `${batch} Batch`;
}

function formatMonth(month: string): string {
  const date = new Date(`${month}-01T00:00:00.000Z`);
  return Number.isNaN(date.getTime())
    ? month
    : new Intl.DateTimeFormat(undefined, {
        month: 'short',
        year: '2-digit',
        timeZone: 'UTC',
      }).format(date);
}

function MetricCard({
  label,
  value,
  detail,
}: {
  label: string;
  value: string;
  detail: string;
}) {
  return (
    <Card>
      <CardContent className="p-5">
        <p className="text-sm font-medium text-muted-foreground">{label}</p>
        <p className="mt-2 text-3xl font-semibold tracking-tight text-foreground">
          {value}
        </p>
        <p className="mt-1 text-xs text-muted-foreground">{detail}</p>
      </CardContent>
    </Card>
  );
}

function buildPlacementStatusData(
  analytics: DepartmentHeadBatchAnalytics
): ChartDataPoint[] {
  return [
    { label: 'Placed', value: analytics.placedStudents, color: 'primary' },
    { label: 'Unplaced', value: analytics.unplacedStudents, color: 'secondary' },
  ];
}

export function DepartmentHeadAnalyticsDashboard() {
  const [state, setState] = useState<DashboardState>({ status: 'loading' });
  const [requestedBatch, setRequestedBatch] = useState<string>();
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;

    void fetchDepartmentHeadDashboardAnalytics(requestedBatch)
      .then((data) => {
        if (active) setState({ status: 'success', data });
      })
      .catch((error: unknown) => {
        if (active) setState({ status: 'error', message: getErrorMessage(error) });
      });

    return () => {
      active = false;
    };
  }, [requestedBatch, reloadKey]);

  if (state.status === 'loading') {
    return <PageLoader message="Loading department analytics..." />;
  }

  if (state.status === 'error') {
    return (
      <Alert variant="error" title="Could not load department analytics">
        <p>{state.message}</p>
        <button
          className={buttonVariants({ variant: 'outline', size: 'sm' })}
          onClick={() => {
            setState({ status: 'loading' });
            setReloadKey((current) => current + 1);
          }}
          type="button"
        >
          Retry
        </button>
      </Alert>
    );
  }

  const { batchSelection, analytics } = state.data;
  const selectedBatch = requestedBatch ?? batchSelection.selectedBatch;
  const selectedBatchIsOfficial = selectedBatch
    ? batchSelection.officiallyActiveBatches.includes(selectedBatch)
    : false;
  const batchOptions = batchSelection.availableBatches.map((batch) => ({
    value: batch,
    label: `${formatBatchLabel(batch)}${
      batchSelection.officiallyActiveBatches.includes(batch)
        ? ' (Officially active)'
        : ''
    }`,
  }));

  return (
    <div className="space-y-6">
      <section className="flex flex-col justify-between gap-5 rounded-2xl border border-primary/15 bg-primary-light p-6 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">
            Department overview
          </p>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Department Head Dashboard
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
            Batch-scoped insights into student placements, internship activity,
            company participation, and mentor assignments.
          </p>
        </div>
        {selectedBatch && selectedBatchIsOfficial && (
          <Link
            className={buttonVariants({ variant: 'primary' })}
            href="/department-head/placements"
          >
            Manage placements
          </Link>
        )}
      </section>

      <Card>
        <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="w-full max-w-sm">
            <Select
              label="Student batch"
              value={selectedBatch ?? ''}
              options={batchOptions}
              placeholder={
                batchOptions.length === 0 ? 'No student batches available' : undefined
              }
              disabled={batchOptions.length <= 1}
              onChange={(event) => {
                setState({ status: 'loading' });
                setRequestedBatch(event.currentTarget.value);
              }}
            />
            <p className="mt-2 text-sm font-medium text-foreground">
              {selectedBatch
                ? formatBatchLabel(selectedBatch)
                : 'No batch selected'}
            </p>
          </div>
          <div className="flex flex-col items-start gap-2 sm:items-end">
            {selectedBatch && (
              <Badge variant={selectedBatchIsOfficial ? 'success' : 'outline'}>
                {selectedBatchIsOfficial
                  ? 'Officially active batch'
                  : 'Historical batch · read-only'}
              </Badge>
            )}
            <p className="text-xs text-muted-foreground">
              {batchSelection.officiallyActiveBatches.length > 0
                ? `Official batch: ${batchSelection.officiallyActiveBatches
                    .map(formatBatchLabel)
                    .join(', ')}`
                : 'No officially active batch is configured.'}
              {!batchSelection.applicationCycleOpen && ' Application cycle is closed.'}
            </p>
          </div>
        </CardContent>
      </Card>

      {selectedBatch && !selectedBatchIsOfficial && (
        <Alert variant="info" title="Historical batch">
          This batch is shown as read-only historical analytics. Placement and
          mentor management actions are unavailable from this view.
        </Alert>
      )}

      {!analytics ? (
        <EmptyState
          title="No student batches found"
          description="Batch analytics will appear here after student profiles are registered with a batch."
        />
      ) : (
        <DashboardAnalyticsContent
          analytics={analytics}
          selectedBatchIsOfficial={selectedBatchIsOfficial}
        />
      )}
    </div>
  );
}

function DashboardAnalyticsContent({
  analytics,
  selectedBatchIsOfficial,
}: {
  analytics: DepartmentHeadBatchAnalytics;
  selectedBatchIsOfficial: boolean;
}) {
  const applicationStatusData: ChartDataPoint[] =
    analytics.applicationStatuses.map(({ status, count }) => ({
      label: APPLICATION_STATUS_LABELS[status],
      value: count,
      color:
        status === 'APPROVED'
          ? 'primary'
          : status === 'REJECTED'
            ? 'danger'
            : status === 'WITHDRAWN'
              ? 'muted'
              : 'secondary',
    }));
  const companyParticipationData: ChartDataPoint[] =
    analytics.companyParticipation.slice(0, 8).map((company) => ({
      label: company.companyName,
      value: company.studentsEngaged,
      color: 'primary',
    }));
  const mentorWorkloadData: ChartDataPoint[] = analytics.mentorWorkloads
    .slice(0, 8)
    .map((mentor) => ({
      label: mentor.mentorName,
      value: mentor.studentsAssigned,
      color: 'secondary',
    }));
  const applicationTrend: ChartDataPoint[] = analytics.monthlyApplications.map(
    ({ month, count }) => ({ label: formatMonth(month), value: count })
  );
  const assignedStudents = analytics.studentsWithMentorAssignment;
  const averageWorkload =
    analytics.mentorWorkloads.length > 0
      ? (assignedStudents / analytics.mentorWorkloads.length).toFixed(1)
      : '0';

  return (
    <>
      <section
        aria-label="Department key performance indicators"
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        <MetricCard
          label="Registered students"
          value={formatNumber(analytics.registeredStudents)}
          detail={`${formatNumber(analytics.placedStudents)} placed`}
        />
        <MetricCard
          label="Placement success"
          value={`${analytics.placementSuccessRate.toFixed(1)}%`}
          detail={`${formatNumber(analytics.unplacedStudents)} students unplaced`}
        />
        <MetricCard
          label="Awaiting manual review"
          value={formatNumber(analytics.awaitingManualReviewStudents)}
          detail="Unique students in pending placement reviews"
        />
        <MetricCard
          label="Internship applications"
          value={formatNumber(analytics.applicationsCount)}
          detail={`${formatNumber(
            analytics.applicationStatuses.find(
              ({ status }) => status === 'PENDING'
            )?.count ?? 0
          )} pending`}
        />
        <MetricCard
          label="Participating companies"
          value={formatNumber(analytics.participatingCompanies)}
          detail={`${formatNumber(analytics.associatedOpportunities)} associated opportunities`}
        />
        <MetricCard
          label="Mentors assigned"
          value={formatNumber(analytics.mentorWorkloads.length)}
          detail={`${formatNumber(analytics.mentorAssignmentCount)} batch assignments`}
        />
        <MetricCard
          label="Students with a mentor"
          value={formatNumber(assignedStudents)}
          detail={`${averageWorkload} students per assigned mentor`}
        />
        <MetricCard
          label="Internships completed"
          value={formatNumber(analytics.internshipProgress.completed)}
          detail={`${analytics.internshipProgress.completionRate.toFixed(1)}% of non-terminated internships`}
        />
      </section>

      <section className="grid gap-4 xl:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Student placement status</CardTitle>
            <CardDescription>
              Unique students in the selected batch, grouped by placement.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <DonutChart
              ariaLabel="Donut chart of placed and unplaced students"
              centerLabel="students"
              data={buildPlacementStatusData(analytics)}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Internship application status</CardTitle>
            <CardDescription>
              Application records submitted by students in this batch.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <BarChart
              ariaLabel="Bar chart of internship application statuses"
              data={applicationStatusData}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Monthly internship applications</CardTitle>
            <CardDescription>
              Monthly application volume for the selected batch, up to 12 months.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <LineChart
              ariaLabel="Line chart of monthly internship application counts"
              data={applicationTrend}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Internship progress</CardTitle>
            <CardDescription>
              Placement records for students in the selected batch.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <DonutChart
              ariaLabel="Donut chart of internship progress statuses"
              centerLabel="placements"
              data={[
                {
                  label: 'Assigned',
                  value: analytics.internshipProgress.assigned,
                  color: 'muted',
                },
                {
                  label: 'Active',
                  value: analytics.internshipProgress.active,
                  color: 'primary',
                },
                {
                  label: 'Completed',
                  value: analytics.internshipProgress.completed,
                  color: 'secondary',
                },
                {
                  label: 'Terminated',
                  value: analytics.internshipProgress.terminated,
                  color: 'danger',
                },
              ]}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Company participation</CardTitle>
            <CardDescription>
              Students engaged with each company through applications or
              placements.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <BarChart
              ariaLabel="Bar chart of students engaged by participating company"
              data={companyParticipationData}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Mentor workload</CardTitle>
            <CardDescription>
              Students assigned to each mentor in the selected batch.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <BarChart
              ariaLabel="Bar chart of batch students assigned to each mentor"
              data={mentorWorkloadData}
            />
          </CardContent>
        </Card>
      </section>

      {selectedBatchIsOfficial && (
        <div className="flex justify-end">
          <Link
            className={cn(buttonVariants({ variant: 'outline' }))}
            href="/department-head/reports"
          >
            Open reports
          </Link>
        </div>
      )}
    </>
  );
}
