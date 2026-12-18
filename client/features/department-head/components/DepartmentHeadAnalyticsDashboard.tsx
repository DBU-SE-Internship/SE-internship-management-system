'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import type { ReactNode } from 'react';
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
  icon,
}: {
  label: string;
  value: string;
  detail: string;
  icon: 'students' | 'mentors' | 'companies' | 'internships';
}) {
  const iconContent: Record<typeof icon, ReactNode> = {
    students: (
      <>
        <path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
        <circle cx="10" cy="7" r="4" />
        <path d="M20 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
      </>
    ),
    mentors: (
      <>
        <circle cx="9" cy="8" r="4" />
        <path d="M3 21v-2a6 6 0 0 1 12 0v2M19 8v6m-3-3h6" />
      </>
    ),
    companies: (
      <>
        <path d="M4 21V5l8-2 8 2v16M4 9h16M8 9v3m4-3v3m4-3v3M8 21v-5h8v5" />
      </>
    ),
    internships: (
      <>
        <rect x="3" y="7" width="18" height="14" rx="2" />
        <path d="M8 7V4h8v3m-13 6h18m-12 0v2h6v-2" />
      </>
    ),
  };

  return (
    <Card className="h-full transition-shadow hover:shadow-md">
      <CardContent className="flex h-full items-start justify-between gap-4 pt-5">
        <div className="min-w-0">
          <p className="text-sm font-medium text-muted-foreground">{label}</p>
          <p className="mt-2 text-3xl font-semibold tracking-tight text-foreground">
            {value}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">{detail}</p>
        </div>
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary-light text-primary">
          <svg
            aria-hidden="true"
            className="h-5 w-5"
            fill="none"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="1.8"
            viewBox="0 0 24 24"
          >
            {iconContent[icon]}
          </svg>
        </span>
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
      <header className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm font-medium text-primary">Department overview</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Dashboard
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
            A snapshot of student placements, internship activity, companies,
            and mentor assignments.
          </p>
        </div>
        <div className="flex flex-col gap-3 sm:items-end">
          <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:items-end">
            {selectedBatch && selectedBatchIsOfficial && (
              <Link
                className={buttonVariants({ variant: 'primary' })}
                href="/department-head/placements"
              >
                Manage placements
              </Link>
            )}
            <div className="w-full sm:w-64">
              <Select
                // label="Batch"
                value={selectedBatch ?? ''}
                options={batchOptions}
                placeholder={
                  batchOptions.length === 0
                    ? 'No student batches available'
                    : undefined
                }
                disabled={batchOptions.length <= 1}
                onChange={(event) => {
                  setState({ status: 'loading' });
                  setRequestedBatch(event.currentTarget.value);
                }}
              />
            </div>
          </div>
          {/* <div className="flex flex-wrap items-center gap-2 sm:justify-end">
            {selectedBatch && (
              <Badge variant={selectedBatchIsOfficial ? 'success' : 'outline'}>
                {selectedBatchIsOfficial
                  ? 'Officially active batch'
                  : 'Historical batch · read-only'}
              </Badge>
            )}
            <p className="text-xs text-muted-foreground">
              {batchSelection.applicationCycleOpen
                ? 'Application cycle open'
                : 'Application cycle closed'}
            </p>
          </div> */}
        </div>
      </header>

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
  const totalInternships =
    analytics.internshipProgress.assigned +
    analytics.internshipProgress.active +
    analytics.internshipProgress.completed +
    analytics.internshipProgress.terminated;

  return (
    <>
      <section className="grid gap-4 lg:grid-cols-12">
        <div
          aria-label="Department key performance indicators"
          className="grid gap-4 sm:grid-cols-2 lg:col-span-8"
          role="group"
        >
          <MetricCard
            label="Registered students"
            value={formatNumber(analytics.registeredStudents)}
            detail={`${formatNumber(analytics.placedStudents)} placed · ${analytics.placementSuccessRate.toFixed(1)}% success`}
            icon="students"
          />
          <MetricCard
            label="Mentors assigned"
            value={formatNumber(analytics.mentorWorkloads.length)}
            detail={`${formatNumber(assignedStudents)} students supported`}
            icon="mentors"
          />
          <MetricCard
            label="Participating companies"
            value={formatNumber(analytics.participatingCompanies)}
            detail={`${formatNumber(analytics.associatedOpportunities)} associated opportunities`}
            icon="companies"
          />
          <MetricCard
            label="Total internships"
            value={formatNumber(totalInternships)}
            detail={`${formatNumber(analytics.internshipProgress.active)} active · ${formatNumber(analytics.internshipProgress.completed)} completed`}
            icon="internships"
          />
        </div>

        <Card className="lg:col-span-4">
          <CardHeader className="pb-3">
            <CardTitle>Student placement status</CardTitle>
            <CardDescription>
              Placement progress in the selected batch
            </CardDescription>
          </CardHeader>
          <CardContent>
            <DonutChart
              ariaLabel="Donut chart of placed and unplaced students"
              centerLabel="students"
              className="lg:flex-col 2xl:flex-row"
              data={buildPlacementStatusData(analytics)}
            />
          </CardContent>
        </Card>
      </section>

    </>
  );
}
