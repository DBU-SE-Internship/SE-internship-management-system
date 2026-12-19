'use client';

import React, { useEffect, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { Alert } from '@/components/feedback/alert';
import { EmptyState } from '@/components/feedback/empty-state';
import { PageLoader } from '@/components/feedback/loading-spinner';
import { BarChart } from '@/components/ui/bar-chart';
import { buttonVariants } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import type { ChartDataPoint } from '@/components/ui/chart.types';
import { DonutChart } from '@/components/ui/donut-chart';
import { Select } from '@/components/ui/select';
import { getMyCompanyProfile } from '../api/companies.api';
import { fetchMyCompanyReports } from '../api/reports-settings.api';
import type { CompanyProfileDetail } from '../types/companies.types';
import type { CompanyReportsResult } from '../types/reports-settings.types';

type DashboardState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | {
      status: 'success';
      reports: CompanyReportsResult;
      profile: CompanyProfileDetail;
    };

function formatNumber(value: number): string {
  return new Intl.NumberFormat().format(value);
}

function getErrorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : 'Unable to load company analytics.';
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
  icon: 'students' | 'supervisors' | 'slots' | 'attendance';
}) {
  const iconContent: Record<typeof icon, ReactNode> = {
    students: (
      <>
        <path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
        <circle cx="10" cy="7" r="4" />
        <path d="M20 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
      </>
    ),
    supervisors: (
      <>
        <circle cx="9" cy="8" r="4" />
        <path d="M3 21v-2a6 6 0 0 1 12 0v2M19 8v6m-3-3h6" />
      </>
    ),
    slots: (
      <>
        <path d="M4 21V5l8-2 8 2v16M4 9h16M8 9v3m4-3v3m4-3v3M8 21v-5h8v5" />
      </>
    ),
    attendance: (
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

function buildAssignmentDonutData(reports: CompanyReportsResult): ChartDataPoint[] {
  return [
    {
      label: 'Assigned',
      value: reports.summary.assignedSupervisorCount,
      color: 'primary',
    },
    {
      label: 'Unassigned',
      value: reports.summary.unassignedSupervisorCount,
      color: 'secondary',
    },
  ];
}

function buildAttendanceDonutData(reports: CompanyReportsResult): ChartDataPoint[] {
  return [
    {
      label: 'Present',
      value: reports.summary.totalPresentDays,
      color: 'primary',
    },
    {
      label: 'Late',
      value: reports.summary.totalLateDays,
      color: 'secondary',
    },
    {
      label: 'Excused',
      value: reports.summary.totalExcusedDays,
      color: 'muted',
    },
    {
      label: 'Absent',
      value: reports.summary.totalAbsentDays,
      color: 'danger',
    },
  ];
}

function buildSupervisorWorkloadData(reports: CompanyReportsResult): ChartDataPoint[] {
  const counts = new Map<string, { label: string; value: number }>();

  for (const sup of reports.filterOptions.supervisors) {
    if (sup.serviceStatus === 'ACTIVE') {
      counts.set(sup.userId, { label: sup.fullName, value: 0 });
    }
  }

  let unassigned = 0;
  for (const student of reports.studentReports) {
    if (!student.supervisor) {
      unassigned += 1;
      continue;
    }
    const existing = counts.get(student.supervisor.userId);
    if (existing) {
      existing.value += 1;
    } else {
      counts.set(student.supervisor.userId, {
        label: student.supervisor.fullName,
        value: 1,
      });
    }
  }

  const points: ChartDataPoint[] = Array.from(counts.values())
    .sort((a, b) => b.value - a.value)
    .slice(0, 7)
    .map((entry) => ({
      label: entry.label,
      value: entry.value,
      color: 'primary',
    }));

  if (unassigned > 0) {
    points.push({ label: 'Unassigned', value: unassigned, color: 'secondary' });
  }

  return points;
}

export function CompanyRepAnalyticsDashboard() {
  const [state, setState] = useState<DashboardState>({ status: 'loading' });
  const [academicYear, setAcademicYear] = useState<string>('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;

    void Promise.all([
      fetchMyCompanyReports(academicYear ? { academicYear } : {}),
      getMyCompanyProfile(),
    ])
      .then(([reports, profile]) => {
        if (active) {
          setState({ status: 'success', reports, profile });
        }
      })
      .catch((error: unknown) => {
        if (active) {
          setState({ status: 'error', message: getErrorMessage(error) });
        }
      });

    return () => {
      active = false;
    };
  }, [academicYear, reloadKey]);

  if (state.status === 'loading') {
    return <PageLoader message="Loading company analytics..." />;
  }

  if (state.status === 'error') {
    return (
      <Alert variant="error" title="Could not load company analytics">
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

  const { reports, profile } = state;
  const { summary, filterOptions } = reports;
  const activeSupervisorsCount = filterOptions.supervisors.filter(
    (s) => s.serviceStatus === 'ACTIVE'
  ).length;
  const totalSupervisorsCount = filterOptions.supervisors.length;
  const utilizedSlots = Math.max(
    0,
    summary.approvedTotalSlots - summary.remainingTotalSlots
  );
  const yearOptions = [
    { value: '', label: 'All academic years' },
    ...filterOptions.academicYears.map((year) => ({
      value: year,
      label: `Academic year ${year}`,
    })),
  ];

  const supervisorWorkloadData = buildSupervisorWorkloadData(reports);
  const assignmentDonutData = buildAssignmentDonutData(reports);
  const attendanceDonutData = buildAttendanceDonutData(reports);
  const totalAttendanceDays =
    summary.totalPresentDays +
    summary.totalLateDays +
    summary.totalExcusedDays +
    summary.totalAbsentDays;

  return (
    <div className="space-y-6">
      <header className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div>  </div>

        <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:items-end">
          <Link
            className={buttonVariants({ variant: 'primary' })}
            href="/company-rep/assignments"
          >
            Assign supervisors
          </Link>
          <Link
            className={buttonVariants({ variant: 'outline' })}
            href="/company-rep/capacities/new"
          >
            Create opportunity
          </Link>
          <div className="w-full sm:w-56">
            <Select
              value={academicYear}
              options={yearOptions}
              disabled={filterOptions.academicYears.length === 0}
              onChange={(event) => {
                setState({ status: 'loading' });
                setAcademicYear(event.currentTarget.value);
              }}
            />
          </div>
        </div>
      </header>

      {!profile.isProfileCompleted && (
        <Alert variant="warning" title="Complete your company profile">
          <p>
            Finish submitting your organization profile details so university
            verification and capacity announcements stay up to date.
          </p>
          <Link
            href="/company-rep/profile"
            className={buttonVariants({
              variant: 'outline',
              size: 'sm',
              className: 'mt-2',
            })}
          >
            Complete company profile
          </Link>
        </Alert>
      )}

      <section className="grid gap-4 lg:grid-cols-12">
        <div
          aria-label="Company key performance indicators"
          className="grid gap-4 sm:grid-cols-2 lg:col-span-8"
          role="group"
        >
          <MetricCard
            label="Placed students"
            value={formatNumber(summary.totalPlacements)}
            detail={`${formatNumber(summary.activePlacements)} active · ${formatNumber(summary.completedPlacements)} completed`}
            icon="students"
          />
          <MetricCard
            label="Industry supervisors"
            value={formatNumber(activeSupervisorsCount)}
            detail={`${formatNumber(totalSupervisorsCount)} registered · ${formatNumber(summary.unassignedSupervisorCount)} students unassigned`}
            icon="supervisors"
          />
          <MetricCard
            label="Approved capacity slots"
            value={formatNumber(summary.approvedTotalSlots)}
            detail={`${formatNumber(summary.remainingTotalSlots)} available · ${formatNumber(utilizedSlots)} filled`}
            icon="slots"
          />
          <MetricCard
            label="Attendance rate"
            value={
              summary.attendanceRatePercent !== null
                ? `${summary.attendanceRatePercent.toFixed(1)}%`
                : 'N/A'
            }
            detail={`${formatNumber(summary.submittedEvaluationsCount)} evaluations · ${formatNumber(summary.highAbsenceRiskCount)} absence risks`}
            icon="attendance"
          />
        </div>

        <Card className="lg:col-span-4">
          <CardHeader className="pb-3">
            <CardTitle>Supervisor coverage</CardTitle>
            <CardDescription>
              Assigned vs unassigned placed students
            </CardDescription>
          </CardHeader>
          <CardContent>
            {summary.totalPlacements === 0 ? (
              <EmptyState
                title="No placed students yet"
                description="Students placed at your company will appear here."
              />
            ) : (
              <DonutChart
                ariaLabel="Donut chart of assigned and unassigned placed students"
                centerLabel="students"
                className="lg:flex-col 2xl:flex-row"
                data={assignmentDonutData}
              />
            )}
          </CardContent>
        </Card>
      </section>

      <section className="grid gap-4 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader className="pb-3">
            <CardTitle>Supervisor workload</CardTitle>
            <CardDescription>
              Placed interns per active industry supervisor
            </CardDescription>
          </CardHeader>
          <CardContent>
            <BarChart
              ariaLabel="Bar chart of placed students per industry supervisor"
              data={supervisorWorkloadData}
            />
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader className="pb-3">
            <CardTitle>Attendance breakdown</CardTitle>
            <CardDescription>
              Recorded internship days across placed students
            </CardDescription>
          </CardHeader>
          <CardContent>
            {totalAttendanceDays === 0 ? (
              <EmptyState
                title="No attendance recorded yet"
                description="Attendance distribution will appear once supervisors log daily attendance."
              />
            ) : (
              <DonutChart
                ariaLabel="Donut chart of student attendance status breakdown"
                centerLabel="days"
                className="lg:flex-col 2xl:flex-row"
                data={attendanceDonutData}
              />
            )}
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
