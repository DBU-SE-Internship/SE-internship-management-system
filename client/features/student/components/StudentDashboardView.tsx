'use client';

import React from 'react';
import Link from 'next/link';
import { RoleGuard } from '@/components/auth/role-guard';
import { Alert } from '@/components/feedback/alert';
import { PageLoader } from '@/components/feedback/loading-spinner';
import { Badge } from '@/components/ui/badge';
import { BarChart } from '@/components/ui/bar-chart';
import { Button, buttonVariants } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import type { ChartDataPoint } from '@/components/ui/chart.types';
import { DonutChart } from '@/components/ui/donut-chart';
import { formatDate, formatEnum } from '@/lib/utils';
import { useStudentDashboard } from '../hooks/useStudentDashboard';
import type { StudentDashboardSummary } from '../types/student.types';

interface MetricCardProps {
  title: string;
  value: number | string;
  detail: string;
  href: string;
  actionLabel: string;
  icon: React.ReactNode;
}

function MetricCard({
  title,
  value,
  detail,
  href,
  actionLabel,
  icon,
}: MetricCardProps) {
  return (
    <Card className="transition-shadow hover:shadow-md">
      <CardContent className="flex h-full items-start justify-between gap-4 pt-5">
        <div className="flex h-full min-w-0 flex-col justify-between gap-3">
          <div>
            <p className="text-sm font-medium text-muted-foreground">{title}</p>
            <p className="mt-2 text-3xl font-semibold tracking-tight text-foreground">
              {value}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">{detail}</p>
          </div>
          <div>
            <Link
              href={href}
              className="text-xs font-medium text-primary hover:underline"
            >
              {actionLabel} →
            </Link>
          </div>
        </div>
        <div
          aria-hidden="true"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary-light text-primary"
        >
          {icon}
        </div>
      </CardContent>
    </Card>
  );
}

interface CompactStatProps {
  label: string;
  value: number | string;
}

function CompactStat({ label, value }: CompactStatProps) {
  return (
    <div className="rounded-lg border border-border bg-muted/40 p-3">
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <p className="mt-1 text-2xl font-semibold text-foreground">{value}</p>
    </div>
  );
}

function buildProgressDonut(dashboard: StudentDashboardSummary): {
  title: string;
  subtitle: string;
  centerLabel: string;
  data: ChartDataPoint[];
} {
  if (dashboard.tasksSummary.total > 0) {
    const activeTasks =
      dashboard.tasksSummary.pending + dashboard.tasksSummary.inProgress;
    return {
      title: 'Task progress',
      subtitle: 'Completion status across your assigned tasks.',
      centerLabel: 'Tasks',
      data: [
        {
          label: 'Completed',
          value: dashboard.tasksSummary.completed,
          color: 'primary',
        },
        {
          label: 'Submitted',
          value: dashboard.tasksSummary.submitted,
          color: 'secondary',
        },
        {
          label: 'Pending / In progress',
          value: activeTasks,
          color: 'muted',
        },
      ],
    };
  }

  return {
    title: 'Application status',
    subtitle: 'Status breakdown of your internship applications.',
    centerLabel: 'Apps',
    data: [
      {
        label: 'Approved',
        value: dashboard.applicationsSummary.approved,
        color: 'primary',
      },
      {
        label: 'Pending',
        value: dashboard.applicationsSummary.pending,
        color: 'secondary',
      },
      {
        label: 'Rejected',
        value: dashboard.applicationsSummary.rejected,
        color: 'danger',
      },
      {
        label: 'Withdrawn',
        value: dashboard.applicationsSummary.withdrawn,
        color: 'muted',
      },
    ],
  };
}

function buildActivityBars(
  dashboard: StudentDashboardSummary
): ChartDataPoint[] {
  return [
    {
      label: 'Applications',
      value: dashboard.applicationsSummary.total,
      color: 'primary',
    },
    {
      label: 'Tasks',
      value: dashboard.tasksSummary.total,
      color: 'secondary',
    },
    {
      label: 'Reports',
      value: dashboard.reportsSummary.total,
      color: 'primary',
    },
    {
      label: 'Appeals',
      value: dashboard.appealsSummary.total,
      color: 'muted',
    },
  ];
}

export function StudentDashboardView() {
  const { dashboard, isLoading, errorMessage, refresh } = useStudentDashboard();

  const nextSchedule = dashboard?.defenseSchedules[0] ?? null;
  const resolvedMentor =
    dashboard?.assignedMentor.mentor ?? dashboard?.placement?.mentor ?? null;
  const resolvedSupervisor = dashboard?.placement?.supervisor ?? null;

  const progressDonut = dashboard ? buildProgressDonut(dashboard) : null;
  const activityBars = dashboard ? buildActivityBars(dashboard) : [];

  return (
    <RoleGuard
      allowedRoles={['STUDENT']}
      fallback={
        <Alert variant="error" title="Access restricted">
          Only authenticated students can access the student dashboard.
        </Alert>
      }
    >
      <div className="space-y-6">
        <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-medium text-primary">Student Portal</p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              Dashboard
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
              Overview of your internship applications, assigned tasks, weekly
              reports, placement team, and defense schedule.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button type="button" variant="outline" size="sm" onClick={refresh}>
              Refresh Overview
            </Button>
            <Link
              href={dashboard?.placement ? '/student/tasks' : '/student/companies'}
              className={buttonVariants({ variant: 'primary', size: 'sm' })}
            >
              {dashboard?.placement ? 'Open Tasks' : 'Browse Companies'}
            </Link>
          </div>
        </header>

        {isLoading && <PageLoader message="Loading your student overview..." />}

        {!isLoading && errorMessage && (
          <Alert variant="error" title="Could not load student dashboard">
            <p>{errorMessage}</p>
            <Button
              className="mt-3"
              size="sm"
              variant="outline"
              onClick={refresh}
            >
              Retry
            </Button>
          </Alert>
        )}

        {!isLoading && !errorMessage && dashboard && progressDonut && (
          <>
            <section
              aria-label="Key metrics"
              className="grid gap-4 lg:grid-cols-12"
            >
              <div className="grid gap-4 sm:grid-cols-2 lg:col-span-8">
                <MetricCard
                  title="Internship Applications"
                  value={dashboard.applicationsSummary.total}
                  detail={`Pending: ${dashboard.applicationsSummary.pending} · Approved: ${dashboard.applicationsSummary.approved}`}
                  href="/student/companies"
                  actionLabel="Manage applications"
                  icon={<BriefcaseIcon />}
                />
                <MetricCard
                  title="Assigned Tasks"
                  value={dashboard.tasksSummary.total}
                  detail={`Pending: ${dashboard.tasksSummary.pending} · Submitted: ${dashboard.tasksSummary.submitted} · Completed: ${dashboard.tasksSummary.completed}`}
                  href="/student/tasks"
                  actionLabel="Open tasks"
                  icon={<ChecklistIcon />}
                />
                <MetricCard
                  title="Internship Reports"
                  value={dashboard.reportsSummary.total}
                  detail={`Submitted: ${dashboard.reportsSummary.submitted} · Revisions: ${dashboard.reportsSummary.revisionRequested} · Approved: ${dashboard.reportsSummary.approved}`}
                  href="/student/reports"
                  actionLabel="Open reports"
                  icon={<DocumentIcon />}
                />
                <MetricCard
                  title="Unread Notifications"
                  value={dashboard.unreadNotificationsCount}
                  detail={
                    dashboard.unreadNotificationsCount === 1
                      ? '1 unread alert waiting'
                      : `${dashboard.unreadNotificationsCount} unread alerts waiting`
                  }
                  href="/student/notifications"
                  actionLabel="Open notifications"
                  icon={<BellIcon />}
                />
              </div>

              <Card className="lg:col-span-4">
                <CardHeader className="pb-2">
                  <CardTitle className="text-base">
                    {progressDonut.title}
                  </CardTitle>
                  <p className="text-sm text-muted-foreground">
                    {progressDonut.subtitle}
                  </p>
                </CardHeader>
                <CardContent className="pt-2">
                  <DonutChart
                    ariaLabel={progressDonut.title}
                    centerLabel={progressDonut.centerLabel}
                    data={progressDonut.data}
                  />
                </CardContent>
              </Card>
            </section>

            <section
              aria-label="Activity and evaluation overview"
              className="grid gap-4 lg:grid-cols-12"
            >
              <Card className="lg:col-span-6">
                <CardHeader className="pb-2">
                  <CardTitle className="text-base">Activity Overview</CardTitle>
                  <p className="text-sm text-muted-foreground">
                    Volume across your internship workflows.
                  </p>
                </CardHeader>
                <CardContent className="pt-2">
                  <BarChart
                    ariaLabel="Internship workflow activity totals"
                    data={activityBars}
                  />
                </CardContent>
              </Card>

              <Card className="lg:col-span-6">
                <CardHeader className="flex-row items-start justify-between gap-4">
                  <div>
                    <CardTitle className="text-base">
                      Evaluations & Appeals
                    </CardTitle>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Published grade summary and appeal tracking.
                    </p>
                  </div>
                  <Badge
                    variant={
                      dashboard.gradesSummary.isDepartmentalResultPublished
                        ? 'success'
                        : dashboard.gradesSummary.submittedComponentsCount > 0
                          ? 'warning'
                          : 'outline'
                    }
                  >
                    {dashboard.gradesSummary.isDepartmentalResultPublished
                      ? 'Finalized'
                      : dashboard.gradesSummary.submittedComponentsCount > 0
                        ? `In Progress (${dashboard.gradesSummary.submittedComponentsCount}/3)`
                        : 'Pending Result'}
                  </Badge>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid gap-3 sm:grid-cols-3">
                    <CompactStat
                      label="Evaluations Ready"
                      value={`${dashboard.gradesSummary.submittedComponentsCount} / 3`}
                    />
                    <CompactStat
                      label="Final Grade"
                      value={
                        dashboard.gradesSummary.isDepartmentalResultPublished &&
                        dashboard.gradesSummary.letterGrade
                          ? dashboard.gradesSummary.letterGrade
                          : dashboard.gradesSummary.partialScore !== null &&
                              dashboard.gradesSummary.partialMaxScore !== null &&
                              dashboard.gradesSummary.partialMaxScore > 0
                            ? `${dashboard.gradesSummary.partialScore}/${dashboard.gradesSummary.partialMaxScore}`
                            : '—'
                      }
                    />
                    <CompactStat
                      label="Submitted Appeals"
                      value={dashboard.appealsSummary.total}
                    />
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-muted/30 px-3.5 py-2.5 text-xs text-muted-foreground">
                    <span>
                      Appeals — Open: {dashboard.appealsSummary.open} · Under
                      review: {dashboard.appealsSummary.underReview} · Resolved:{' '}
                      {dashboard.appealsSummary.resolved}
                    </span>
                    <div className="flex items-center gap-2">
                      <Link
                        href="/student/grades"
                        className={buttonVariants({
                          variant: 'outline',
                          size: 'sm',
                        })}
                      >
                        View Grades
                      </Link>
                      <Link
                        href="/student/appeals"
                        className={buttonVariants({
                          variant: 'outline',
                          size: 'sm',
                        })}
                      >
                        Open Appeals
                      </Link>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </section>

            <section
              aria-label="Placement and defense details"
              className="grid gap-5 lg:grid-cols-2"
            >
              <Card>
                <CardHeader className="flex-row items-start justify-between gap-4">
                  <div>
                    <CardTitle className="text-base">
                      My Placement & Assigned Team
                    </CardTitle>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Host organization, academic mentor, and industry
                      supervisor.
                    </p>
                  </div>
                  <Badge
                    variant={dashboard.placement ? 'success' : 'warning'}
                  >
                    {dashboard.placement
                      ? formatEnum(dashboard.placement.status)
                      : 'Pending Assignment'}
                  </Badge>
                </CardHeader>
                <CardContent className="space-y-4">
                  {dashboard.placement ? (
                    <div className="space-y-3 rounded-lg border border-border bg-muted/30 p-4 text-sm">
                      <div>
                        <p className="font-semibold text-foreground">
                          {dashboard.placement.company.name}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {dashboard.placement.company.industrySector} ·{' '}
                          {dashboard.placement.company.address}
                        </p>
                      </div>
                      <div className="grid gap-3 border-t border-border pt-3 sm:grid-cols-2">
                        <div>
                          <p className="text-xs font-medium text-muted-foreground">
                            University Mentor
                          </p>
                          <p className="mt-0.5 font-medium text-foreground">
                            {resolvedMentor
                              ? resolvedMentor.fullName
                              : 'Not assigned yet'}
                          </p>
                          {resolvedMentor && (
                            <p className="text-xs text-muted-foreground">
                              {resolvedMentor.email}
                            </p>
                          )}
                        </div>
                        <div>
                          <p className="text-xs font-medium text-muted-foreground">
                            Industry Supervisor
                          </p>
                          <p className="mt-0.5 font-medium text-foreground">
                            {resolvedSupervisor
                              ? resolvedSupervisor.fullName
                              : 'Not assigned yet'}
                          </p>
                          {resolvedSupervisor && (
                            <p className="text-xs text-muted-foreground">
                              {resolvedSupervisor.email}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="rounded-lg border border-border bg-muted/30 p-4 text-sm text-muted-foreground">
                      Pending assignment.
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3">
                    <span className="text-xs text-muted-foreground">
                      {dashboard.applicationsSummary.pending} pending
                      application(s)
                    </span>
                    <Link
                      href={
                        dashboard.placement
                          ? '/student/placement'
                          : '/student/companies'
                      }
                      className={buttonVariants({
                        variant: 'primary',
                        size: 'sm',
                      })}
                    >
                      {dashboard.placement
                        ? 'View Placement Details'
                        : 'Browse Companies'}
                    </Link>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex-row items-start justify-between gap-4">
                  <div>
                    <CardTitle className="text-base">Defense Schedule</CardTitle>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Assigned room, session window, and evaluation panel.
                    </p>
                  </div>
                  <Badge
                    variant={nextSchedule ? 'primary' : 'outline'}
                  >
                    {nextSchedule ? nextSchedule.statusLabel : 'Not Scheduled'}
                  </Badge>
                </CardHeader>
                <CardContent className="space-y-4">
                  {nextSchedule ? (
                    <div className="space-y-2 rounded-lg border border-border bg-muted/30 p-4 text-sm">
                      <p className="font-semibold text-foreground">
                        {nextSchedule.projectTitle}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {nextSchedule.room.name} ({nextSchedule.room.buildingLocation}) ·{' '}
                        {formatDate(nextSchedule.room.date)} ·{' '}
                        {nextSchedule.room.sessionWindow}
                      </p>
                      {nextSchedule.panelMembers.length > 0 && (
                        <p className="text-xs text-muted-foreground">
                          Panel:{' '}
                          {nextSchedule.panelMembers
                            .map((member) => member.fullName)
                            .join(', ')}
                        </p>
                      )}
                    </div>
                  ) : (
                    <div className="rounded-lg border border-border bg-muted/30 p-4 text-sm text-muted-foreground">
                      Not scheduled yet.
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3">
                    <span className="text-xs text-muted-foreground">
                      {dashboard.defenseSchedules.length} scheduled session(s)
                    </span>
                    <Link
                      href="/student/schedule"
                      className={buttonVariants({
                        variant: 'outline',
                        size: 'sm',
                      })}
                    >
                      Open Defense Schedule
                    </Link>
                  </div>
                </CardContent>
              </Card>
            </section>
          </>
        )}
      </div>
    </RoleGuard>
  );
}

function BriefcaseIcon() {
  return (
    <svg
      className="h-5 w-5"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      viewBox="0 0 24 24"
    >
      <path
        d="M9 6V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v1m4 0H5a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2Z"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function ChecklistIcon() {
  return (
    <svg
      className="h-5 w-5"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      viewBox="0 0 24 24"
    >
      <path
        d="M9 11l3 3L22 4M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function DocumentIcon() {
  return (
    <svg
      className="h-5 w-5"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      viewBox="0 0 24 24"
    >
      <path
        d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M14 2v6h6M8 13h8M8 17h6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function BellIcon() {
  return (
    <svg
      className="h-5 w-5"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      viewBox="0 0 24 24"
    >
      <path
        d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 0 1-3.46 0"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
