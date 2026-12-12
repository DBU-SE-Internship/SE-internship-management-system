'use client';

import Link from 'next/link';
import React from 'react';
import { RoleGuard } from '@/components/auth/role-guard';
import { PageLoader } from '@/components/feedback/loading-spinner';
import { Badge, type BadgeVariant } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { formatDate, formatEnum } from '@/lib/utils';
import { useStudentDashboard } from '../hooks/useStudentDashboard';
import type {
  PlacementStatus,
  StudentDefenseScheduleStatus,
} from '../types/student.types';

const PLACEMENT_STATUS_VARIANTS: Record<PlacementStatus, BadgeVariant> = {
  ASSIGNED: 'primary',
  ACTIVE: 'success',
  COMPLETED: 'secondary',
  TERMINATED: 'destructive',
};

const SCHEDULE_STATUS_VARIANTS: Record<
  StudentDefenseScheduleStatus,
  BadgeVariant
> = {
  SCHEDULED: 'primary',
  IN_PROGRESS: 'warning',
  EVALUATED: 'success',
  ABSENT: 'destructive',
  RESCHEDULED: 'secondary',
};

function formatTimeRange(startIso: string, endIso: string): string {
  const start = new Date(startIso);
  const end = new Date(endIso);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return 'Time TBD';
  }
  const formatter = new Intl.DateTimeFormat('en-US', {
    hour: '2-digit',
    minute: '2-digit',
  });
  return `${formatter.format(start)} – ${formatter.format(end)}`;
}

export function StudentDashboardView() {
  const { dashboard, isLoading, errorMessage, refresh } = useStudentDashboard();

  const nextSchedule = dashboard?.defenseSchedules[0] ?? null;
  const resolvedMentor =
    dashboard?.assignedMentor.mentor ?? dashboard?.placement?.mentor ?? null;
  const resolvedSupervisor = dashboard?.placement?.supervisor ?? null;

  return (
    <RoleGuard
      allowedRoles={['STUDENT']}
      fallback={
        <Card>
          <CardContent className="p-6 text-sm text-destructive">
            Only authenticated students can access the student dashboard.
          </CardContent>
        </Card>
      }
    >
      <div className="space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              Student Dashboard
            </h1>
          </div>
          <Button type="button" variant="outline" size="sm" onClick={refresh}>
            Refresh Overview
          </Button>
        </div>

        {isLoading && <PageLoader message="Loading your student overview..." />}

        {!isLoading && errorMessage && (
          <Card>
            <CardContent className="flex flex-col items-start justify-between gap-3 p-6 sm:flex-row sm:items-center">
              <p className="text-sm text-destructive">{errorMessage}</p>
              <Button variant="outline" size="sm" onClick={refresh}>
                Retry
              </Button>
            </CardContent>
          </Card>
        )}

        {!isLoading && !errorMessage && dashboard && (
          <>
            <Card className="flex flex-col justify-between">
              <div>
                <CardHeader className="border-b border-border pb-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <CardTitle className="text-lg">Profile Status</CardTitle>
                      <CardDescription>
                        {dashboard.eligibility.fullName} · {dashboard.eligibility.studentId}
                      </CardDescription>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge
                        variant={
                          dashboard.eligibility.enrollmentStatus === 'ACTIVE'
                            ? 'primary'
                            : 'warning'
                        }
                      >
                        Enrollment: {formatEnum(dashboard.eligibility.enrollmentStatus)}
                      </Badge>
                      <Badge
                        variant={
                          dashboard.eligibility.canApply ? 'success' : 'destructive'
                        }
                      >
                        {dashboard.eligibility.canApply
                          ? 'Eligible to Apply'
                          : 'Application Restricted'}
                      </Badge>
                      {dashboard.eligibility.hasActivePlacement && (
                        <Badge variant="secondary">Active Placement Assigned</Badge>
                      )}
                    </div>
                  </div>
                </CardHeader>

                <CardContent className="space-y-4 pt-4 text-sm">
                  <div className="grid gap-3 rounded-md border border-border bg-background p-3 text-xs sm:grid-cols-2 lg:grid-cols-5">
                    <div>
                      <p className="text-muted-foreground">Department</p>
                      <p className="mt-0.5 font-semibold text-foreground">
                        {dashboard.eligibility.department}
                      </p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Program</p>
                      <p className="mt-0.5 font-semibold text-foreground">
                        {formatEnum(dashboard.eligibility.program)}
                      </p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Batch</p>
                      <p className="mt-0.5 font-semibold text-foreground">
                        {dashboard.eligibility.batch}
                      </p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Gender</p>
                      <p className="mt-0.5 font-semibold text-foreground">
                        {dashboard.eligibility.gender
                          ? formatEnum(dashboard.eligibility.gender)
                          : 'Not recorded'}
                      </p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Verified CGPA</p>
                      <p className="mt-0.5 font-semibold text-foreground">
                        {dashboard.eligibility.cgpa !== null
                          ? dashboard.eligibility.cgpa.toFixed(2)
                          : 'Not recorded'}
                      </p>
                    </div>
                  </div>

                  {!dashboard.eligibility.canApply &&
                    !dashboard.eligibility.hasActivePlacement &&
                    dashboard.eligibility.reasons.length > 0 && (
                      <div className="rounded-md border border-border bg-muted/30 p-3 text-xs text-destructive">
                        <ul className="list-disc space-y-0.5 pl-4">
                          {dashboard.eligibility.reasons.map((reason) => (
                            <li key={reason}>{reason}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                </CardContent>
              </div>

              <CardFooter className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4">
                <span className="text-xs text-muted-foreground">
                  Academic Year {dashboard.eligibility.academicYear}
                </span>
                <Link
                  href={
                    dashboard.eligibility.hasActivePlacement
                      ? '/student/placement'
                      : '/student/companies'
                  }
                >
                  <Button size="sm" variant="outline">
                    {dashboard.eligibility.hasActivePlacement
                      ? 'View My Placement'
                      : 'Browse Companies'}
                  </Button>
                </Link>
              </CardFooter>
            </Card>

            <div className="grid gap-5 lg:grid-cols-2">
              <Card className="flex flex-col justify-between">
                <div>
                  <CardHeader className="border-b border-border pb-4">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <CardTitle className="text-lg">
                          My Placement &amp; Assigned Team
                        </CardTitle>
                      </div>
                      {dashboard.placement ? (
                        <Badge
                          variant={
                            PLACEMENT_STATUS_VARIANTS[dashboard.placement.status]
                          }
                        >
                          {formatEnum(dashboard.placement.status)}
                        </Badge>
                      ) : (
                        <Badge variant="warning">Pending Assignment</Badge>
                      )}
                    </div>
                  </CardHeader>

                  <CardContent className="space-y-4 pt-4 text-sm">
                    {dashboard.placement ? (
                      <>
                        <div className="rounded-md bg-muted/50 p-3.5">
                          <p className="text-base font-semibold text-foreground">
                            {dashboard.placement.company.name}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {dashboard.placement.company.industrySector} ·{' '}
                            {dashboard.placement.company.address}
                          </p>
                          <p className="mt-1 text-xs text-muted-foreground">
                            Period: {formatDate(dashboard.placement.startDate)} –{' '}
                            {formatDate(dashboard.placement.endDate)}
                          </p>
                        </div>

                        <div className="grid gap-3 sm:grid-cols-2">
                          <div className="rounded-md border border-border bg-background p-3">
                            <div className="flex items-center justify-between gap-2">
                              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                                Academic Mentor
                              </p>
                              <Badge
                                variant={resolvedMentor ? 'success' : 'warning'}
                              >
                                {resolvedMentor ? 'Assigned' : 'Pending'}
                              </Badge>
                            </div>
                            {resolvedMentor ? (
                              <div className="mt-2 space-y-0.5">
                                <p className="text-sm font-medium text-foreground">
                                  {resolvedMentor.fullName}
                                </p>
                                <p className="text-xs text-muted-foreground">
                                  {resolvedMentor.staffId}
                                </p>
                                <p className="truncate text-xs text-muted-foreground">
                                  {resolvedMentor.email}
                                </p>
                              </div>
                            ) : (
                              <p className="mt-2 text-xs text-muted-foreground">
                                Waiting for Department Head mentor assignment.
                              </p>
                            )}
                          </div>

                          <div className="rounded-md border border-border bg-background p-3">
                            <div className="flex items-center justify-between gap-2">
                              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                                Industry Supervisor
                              </p>
                              <Badge
                                variant={resolvedSupervisor ? 'success' : 'warning'}
                              >
                                {resolvedSupervisor ? 'Assigned' : 'Pending'}
                              </Badge>
                            </div>
                            {resolvedSupervisor ? (
                              <div className="mt-2 space-y-0.5">
                                <p className="text-sm font-medium text-foreground">
                                  {resolvedSupervisor.fullName}
                                </p>
                                <p className="truncate text-xs text-muted-foreground">
                                  {resolvedSupervisor.email}
                                </p>
                                <p className="text-xs text-muted-foreground">
                                  {resolvedSupervisor.phoneNumber ||
                                    'No phone provided'}
                                </p>
                              </div>
                            ) : (
                              <p className="mt-2 text-xs text-muted-foreground">
                                Waiting for company representative supervisor assignment.
                              </p>
                            )}
                          </div>
                        </div>
                      </>
                    ) : (
                      <div className="space-y-3">
                        <div className="rounded-md border border-border bg-muted/30 p-3.5 text-xs text-muted-foreground">
                          Pending assignment.
                        </div>
                        {resolvedMentor && (
                          <div className="rounded-md border border-border bg-background p-3">
                            <div className="flex items-center justify-between gap-2">
                              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                                Academic Mentor (Assigned)
                              </p>
                              <Badge variant="success">Assigned</Badge>
                            </div>
                            <p className="mt-1.5 text-sm font-medium text-foreground">
                              {resolvedMentor.fullName}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {resolvedMentor.staffId} · {resolvedMentor.email}
                            </p>
                          </div>
                        )}
                      </div>
                    )}
                  </CardContent>
                </div>

                <CardFooter className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4">
                  <span className="text-xs text-muted-foreground">
                    {dashboard.placement
                      ? `Academic Year ${dashboard.placement.academicYear}`
                      : `${dashboard.applicationsSummary.pending} pending application(s)`}
                  </span>
                  <Link
                    href={
                      dashboard.placement
                        ? '/student/placement'
                        : '/student/companies'
                    }
                  >
                    <Button size="sm" variant="primary">
                      {dashboard.placement
                        ? 'View Full Placement'
                        : 'Browse Companies'}
                    </Button>
                  </Link>
                </CardFooter>
              </Card>

              <Card className="flex flex-col justify-between">
                <div>
                  <CardHeader className="border-b border-border pb-4">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <CardTitle className="text-lg">
                          Defense Schedule
                        </CardTitle>
                      </div>
                      {nextSchedule ? (
                        <Badge variant={SCHEDULE_STATUS_VARIANTS[nextSchedule.status]}>
                          {formatEnum(nextSchedule.status)}
                        </Badge>
                      ) : (
                        <Badge variant="outline">Not Scheduled</Badge>
                      )}
                    </div>
                  </CardHeader>

                  <CardContent className="space-y-4 pt-4 text-sm">
                    {nextSchedule ? (
                      <>
                        <div className="rounded-md bg-muted/50 p-3.5">
                          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                            Defense Project Title
                          </p>
                          <p className="mt-1 text-base font-semibold text-foreground">
                            {nextSchedule.projectTitle}
                          </p>
                          <p className="mt-1 text-xs text-muted-foreground">
                            {nextSchedule.room.name} ·{' '}
                            {nextSchedule.room.buildingLocation}
                          </p>
                        </div>

                        <div className="grid grid-cols-2 gap-3 rounded-md border border-border bg-background p-3 text-xs">
                          <div>
                            <p className="text-muted-foreground">Date</p>
                            <p className="mt-0.5 font-semibold text-foreground">
                              {formatDate(nextSchedule.scheduledStartTime)}
                            </p>
                          </div>
                          <div>
                            <p className="text-muted-foreground">Time Window</p>
                            <p className="mt-0.5 font-semibold text-foreground">
                              {formatTimeRange(
                                nextSchedule.scheduledStartTime,
                                nextSchedule.scheduledEndTime
                              )}
                            </p>
                          </div>
                          <div>
                            <p className="text-muted-foreground">Panel Members</p>
                            <p className="mt-0.5 font-semibold text-foreground">
                              {nextSchedule.panelMembers.length} assigned
                            </p>
                          </div>
                          <div>
                            <p className="text-muted-foreground">Session</p>
                            <p className="mt-0.5 font-semibold text-foreground">
                              {nextSchedule.room.sessionWindow}
                            </p>
                          </div>
                        </div>
                      </>
                    ) : (
                      <div className="rounded-md border border-border bg-muted/30 p-4 text-xs text-muted-foreground">
                        Not scheduled yet.
                      </div>
                    )}
                  </CardContent>
                </div>

                <CardFooter className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4">
                  <span className="text-xs text-muted-foreground">
                    {dashboard.defenseSchedules.length} scheduled session
                    {dashboard.defenseSchedules.length === 1 ? '' : 's'}
                  </span>
                  <Link href="/student/schedule">
                    <Button size="sm" variant="outline">
                      Open Defense Schedule
                    </Button>
                  </Link>
                </CardFooter>
              </Card>
            </div>

            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              <Card>
                <CardHeader className="pb-2">
                  <CardDescription>Internship Applications</CardDescription>
                  <CardTitle className="text-2xl">
                    {dashboard.applicationsSummary.total}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3 text-xs text-muted-foreground">
                  <p>
                    Pending: {dashboard.applicationsSummary.pending} · Approved:{' '}
                    {dashboard.applicationsSummary.approved}
                  </p>
                  <Link href="/student/companies">
                    <Button size="sm" variant="outline">
                      Manage Applications
                    </Button>
                  </Link>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardDescription>Assigned Tasks</CardDescription>
                  <CardTitle className="text-2xl">
                    {dashboard.tasksSummary.total}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3 text-xs text-muted-foreground">
                  <p>
                    Pending: {dashboard.tasksSummary.pending} · Submitted:{' '}
                    {dashboard.tasksSummary.submitted} · Completed:{' '}
                    {dashboard.tasksSummary.completed}
                  </p>
                  <Link href="/student/tasks">
                    <Button size="sm" variant="outline">
                      Open Tasks
                    </Button>
                  </Link>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardDescription>Internship Reports</CardDescription>
                  <CardTitle className="text-2xl">
                    {dashboard.reportsSummary.total}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3 text-xs text-muted-foreground">
                  <p>
                    Submitted: {dashboard.reportsSummary.submitted} · Revisions:{' '}
                    {dashboard.reportsSummary.revisionRequested} · Approved:{' '}
                    {dashboard.reportsSummary.approved}
                  </p>
                  <Link href="/student/reports">
                    <Button size="sm" variant="outline">
                      Open Reports
                    </Button>
                  </Link>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardDescription>Submitted Appeals</CardDescription>
                  <CardTitle className="text-2xl">
                    {dashboard.appealsSummary.total}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3 text-xs text-muted-foreground">
                  <p>
                    Open: {dashboard.appealsSummary.open} · Under Review:{' '}
                    {dashboard.appealsSummary.underReview} · Resolved:{' '}
                    {dashboard.appealsSummary.resolved}
                  </p>
                  <Link href="/student/appeals">
                    <Button size="sm" variant="outline">
                      Open Appeals
                    </Button>
                  </Link>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardDescription>Evaluations &amp; Grades</CardDescription>
                  <CardTitle className="text-2xl">
                    {dashboard.gradesSummary.isDepartmentalResultPublished &&
                    dashboard.gradesSummary.totalScore !== null
                      ? `${dashboard.gradesSummary.totalScore}/${dashboard.gradesSummary.totalMaxScore ?? 100}${
                          dashboard.gradesSummary.letterGrade
                            ? ` (${dashboard.gradesSummary.letterGrade})`
                            : ''
                        }`
                      : `${dashboard.gradesSummary.finalizedEvaluationCount} Finalized`}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3 text-xs text-muted-foreground">
                  <p>
                    {dashboard.gradesSummary.isDepartmentalResultPublished
                      ? 'Official departmental marks available.'
                      : 'Results not available yet.'}
                  </p>
                  <Link href="/student/grades">
                    <Button size="sm" variant="outline">
                      View Grades
                    </Button>
                  </Link>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardDescription>Unread Notifications</CardDescription>
                  <CardTitle className="text-2xl text-primary">
                    {dashboard.unreadNotificationsCount}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3 text-xs text-muted-foreground">
                  <p>
                    {dashboard.unreadNotificationsCount > 0
                      ? `${dashboard.unreadNotificationsCount} unread alert${
                          dashboard.unreadNotificationsCount === 1 ? '' : 's'
                        }`
                      : 'All notifications read'}
                  </p>
                  <Link href="/student/notifications">
                    <Button size="sm" variant="outline">
                      Open Notifications
                    </Button>
                  </Link>
                </CardContent>
              </Card>
            </div>
          </>
        )}
      </div>
    </RoleGuard>
  );
}
