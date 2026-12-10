'use client';

import Link from 'next/link';
import React, { useState } from 'react';
import { RoleGuard } from '@/components/auth/role-guard';
import { EmptyState } from '@/components/feedback/empty-state';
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
import { cn, formatDate, formatEnum } from '@/lib/utils';
import { useStudentSchedule } from '../hooks/useStudentSchedule';
import type {
  DefensePanelRoleType,
  ReportStatus,
  StudentAcademicMilestoneItem,
  StudentDefenseScheduleStatus,
} from '../types/student.types';

type ScheduleTab = 'SCHEDULE' | 'ROOMS' | 'TIMELINE' | 'SCORES';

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

const MILESTONE_STATUS_VARIANTS: Record<
  StudentAcademicMilestoneItem['status'],
  BadgeVariant
> = {
  COMPLETED: 'success',
  IN_PROGRESS: 'primary',
  UPCOMING: 'outline',
  OVERDUE: 'destructive',
  RESCHEDULED: 'secondary',
};

const REPORT_STATUS_VARIANTS: Record<ReportStatus, BadgeVariant> = {
  SUBMITTED: 'primary',
  REVISION_REQUESTED: 'warning',
  APPROVED: 'success',
};

const PANEL_ROLE_VARIANTS: Record<DefensePanelRoleType, BadgeVariant> = {
  CHAIR: 'primary',
  SECRETARY: 'secondary',
  MEMBER: 'outline',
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

function ReadOnlyField({
  label,
  value,
}: {
  label: string;
  value: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <p className="text-xs font-medium text-foreground">{label}</p>
      <div className="flex min-h-10 items-center rounded-md border border-border bg-muted/40 px-3 py-2 text-sm text-foreground">
        {value}
      </div>
    </div>
  );
}

export function StudentScheduleView() {
  const { milestones, schedules, isLoading, errorMessage, refresh } =
    useStudentSchedule();
  const [activeTab, setActiveTab] = useState<ScheduleTab>('SCHEDULE');

  return (
    <RoleGuard
      allowedRoles={['STUDENT']}
      fallback={
        <Card>
          <CardContent className="p-6 text-sm text-destructive">
            Only authenticated students can access academic milestones and defense schedules.
          </CardContent>
        </Card>
      }
    >
      <div className="space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              Academic &amp; Defense Schedule
            </h1>
            <p className="text-sm text-muted-foreground">
              View your defense schedule, assigned room and panel, academic internship deadlines, and defense evaluation status.
            </p>
          </div>
          <Button type="button" variant="outline" size="sm" onClick={refresh}>
            Refresh Schedule
          </Button>
        </div>

        <div className="flex flex-wrap gap-2 border-b border-border pb-3">
          {(
            [
              { id: 'SCHEDULE', label: 'Defense Schedule' },
              { id: 'ROOMS', label: 'Rooms & Panels' },
              { id: 'TIMELINE', label: 'Academic Timeline' },
              { id: 'SCORES', label: 'Status & Scores' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                'rounded-md px-4 py-2 text-sm font-medium transition-colors',
                activeTab === tab.id
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:bg-muted hover:text-foreground'
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {isLoading && (
          <PageLoader message="Loading your academic milestones and defense schedule..." />
        )}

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

        {!isLoading && !errorMessage && activeTab === 'SCHEDULE' && (
          <div className="space-y-5">
            {schedules.length === 0 ? (
              <Card>
                <CardContent className="p-8">
                  <EmptyState
                    title="No Defense Schedule Assigned Yet"
                    description="Your internship defense room, date, and time slot have not been scheduled yet. Once the Department Head publishes your schedule, it will appear here."
                  />
                </CardContent>
              </Card>
            ) : (
              schedules.map((schedule) => (
                <Card key={schedule.id}>
                  <CardHeader className="border-b border-border pb-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="space-y-1">
                        <CardTitle className="text-lg">
                          {schedule.projectTitle}
                        </CardTitle>
                        <CardDescription>
                          Individual defense session scheduled by the Department Head.
                        </CardDescription>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant={SCHEDULE_STATUS_VARIANTS[schedule.status]}>
                          {schedule.statusLabel || formatEnum(schedule.status)}
                        </Badge>
                        <Badge variant="outline">
                          {schedule.room.sessionWindow}
                        </Badge>
                      </div>
                    </div>
                  </CardHeader>

                  <CardContent className="space-y-5 pt-5">
                    {schedule.status === 'RESCHEDULED' && (
                      <div
                        role="status"
                        className="rounded-md border border-border bg-secondary-light px-3.5 py-2.5 text-xs text-foreground"
                      >
                        This defense session was <span className="font-semibold">Rescheduled</span>. Please check the updated date, time slot, and venue below (updated {formatDate(schedule.updatedAt)}).
                      </div>
                    )}

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                      <ReadOnlyField
                        label="Room Name"
                        value={schedule.room.name}
                      />
                      <ReadOnlyField
                        label={
                          schedule.meetingLink
                            ? 'Virtual Meeting Link'
                            : 'Building / Location'
                        }
                        value={
                          schedule.meetingLink ? (
                            <a
                              href={schedule.meetingLink}
                              target="_blank"
                              rel="noreferrer"
                              className="font-medium text-primary underline underline-offset-2"
                            >
                              Join Online Meeting
                            </a>
                          ) : (
                            schedule.room.buildingLocation
                          )
                        }
                      />
                      <ReadOnlyField
                        label="Defense Date"
                        value={formatDate(schedule.scheduledStartTime)}
                      />
                      <ReadOnlyField
                        label="Time Slot"
                        value={formatTimeRange(
                          schedule.scheduledStartTime,
                          schedule.scheduledEndTime
                        )}
                      />
                    </div>
                  </CardContent>

                  <CardFooter className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-muted/20 py-3 text-xs text-muted-foreground">
                    <span>Session Window: {schedule.room.sessionWindow}</span>
                    <span>Last Updated: {formatDate(schedule.updatedAt)}</span>
                  </CardFooter>
                </Card>
              ))
            )}
          </div>
        )}

        {!isLoading && !errorMessage && activeTab === 'ROOMS' && (
          <div className="space-y-5">
            {schedules.length === 0 ? (
              <Card>
                <CardContent className="p-8">
                  <EmptyState
                    title="No Defense Room or Panel Assigned Yet"
                    description="Once your defense room and committee panel are assigned by the Department Head, room details and evaluators will appear here."
                  />
                </CardContent>
              </Card>
            ) : (
              schedules.map((schedule) => (
                <Card key={schedule.id}>
                  <CardHeader className="border-b border-border pb-4">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <CardTitle className="text-lg">
                          Assigned Defense Room &amp; Panel
                        </CardTitle>
                        <CardDescription>
                          Physical or virtual room details and assigned Defense Committee evaluators.
                        </CardDescription>
                      </div>
                      <Badge variant="outline">{schedule.room.sessionWindow}</Badge>
                    </div>
                  </CardHeader>

                  <CardContent className="space-y-5 pt-5">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                      <ReadOnlyField
                        label="Room Name"
                        value={schedule.room.name}
                      />
                      <ReadOnlyField
                        label="Building / Location"
                        value={
                          schedule.meetingLink ? (
                            <a
                              href={schedule.meetingLink}
                              target="_blank"
                              rel="noreferrer"
                              className="font-medium text-primary underline underline-offset-2"
                            >
                              {schedule.room.buildingLocation}
                            </a>
                          ) : (
                            schedule.room.buildingLocation
                          )
                        }
                      />
                      <ReadOnlyField
                        label="Defense Date"
                        value={formatDate(schedule.room.date)}
                      />
                      <ReadOnlyField
                        label="Session Window"
                        value={schedule.room.sessionWindow}
                      />
                    </div>

                    <div className="space-y-2.5">
                      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        Assigned Panel Members ({schedule.panelMembers.length})
                      </p>
                      {schedule.panelMembers.length === 0 ? (
                        <p className="rounded-md border border-border bg-muted/30 px-3 py-2 text-xs text-muted-foreground">
                          Panel members have not been assigned to this room yet.
                        </p>
                      ) : (
                        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                          {schedule.panelMembers.map((member) => (
                            <div
                              key={member.userId}
                              className="flex items-start justify-between gap-2 rounded-md border border-border bg-background p-3"
                            >
                              <div className="min-w-0">
                                <p className="truncate text-sm font-medium text-foreground">
                                  {member.fullName}
                                </p>
                                <p className="truncate text-xs text-muted-foreground">
                                  {member.email}
                                </p>
                              </div>
                              <Badge variant={PANEL_ROLE_VARIANTS[member.panelRole]}>
                                {formatEnum(member.panelRole)}
                              </Badge>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        )}

        {!isLoading && !errorMessage && activeTab === 'TIMELINE' && milestones && (
          <Card>
            <CardHeader className="border-b border-border pb-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <CardTitle className="text-lg">
                    Academic Internship Timeline &amp; Deadlines
                  </CardTitle>
                  <CardDescription>
                    Track your internship start/end dates and interim and final report deadlines.
                  </CardDescription>
                </div>
                {milestones.hasPlacement && milestones.academicYear && (
                  <Badge variant="primary">
                    Academic Year {milestones.academicYear}
                  </Badge>
                )}
              </div>
            </CardHeader>

            <CardContent className="pt-5">
              {!milestones.hasPlacement ? (
                <EmptyState
                  title="Internship Timeline Pending"
                  description="Your internship start date, end date, and report deadlines will appear once the Department Head finalizes your placement."
                  action={
                    <Link href="/student/placement">
                      <Button size="sm" variant="outline">
                        Check My Placement
                      </Button>
                    </Link>
                  }
                />
              ) : (
                <div className="space-y-5">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <ReadOnlyField
                      label="Internship Start Date"
                      value={
                        milestones.internshipStartDate
                          ? formatDate(milestones.internshipStartDate)
                          : 'N/A'
                      }
                    />
                    <ReadOnlyField
                      label="Interim Report Deadline"
                      value={
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span>
                            {milestones.interimReportDeadline
                              ? formatDate(milestones.interimReportDeadline)
                              : 'N/A'}
                          </span>
                          {milestones.interimReportStatus && (
                            <Badge
                              variant={
                                REPORT_STATUS_VARIANTS[
                                  milestones.interimReportStatus
                                ]
                              }
                            >
                              {formatEnum(milestones.interimReportStatus)}
                            </Badge>
                          )}
                        </div>
                      }
                    />
                    <ReadOnlyField
                      label="Final Report Deadline"
                      value={
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span>
                            {milestones.finalReportDeadline
                              ? formatDate(milestones.finalReportDeadline)
                              : 'N/A'}
                          </span>
                          {milestones.finalReportStatus && (
                            <Badge
                              variant={
                                REPORT_STATUS_VARIANTS[
                                  milestones.finalReportStatus
                                ]
                              }
                            >
                              {formatEnum(milestones.finalReportStatus)}
                            </Badge>
                          )}
                        </div>
                      }
                    />
                    <ReadOnlyField
                      label="Internship End Date"
                      value={
                        milestones.internshipEndDate
                          ? formatDate(milestones.internshipEndDate)
                          : 'N/A'
                      }
                    />
                  </div>

                  <div className="space-y-3">
                    {milestones.milestones.map((milestone) => (
                      <div
                        key={milestone.key}
                        className="flex flex-col gap-2 rounded-md border border-border bg-background p-3.5 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="space-y-0.5">
                          <p className="text-sm font-semibold text-foreground">
                            {milestone.title}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {milestone.description}
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
                          <span className="text-xs font-medium text-foreground">
                            {formatDate(milestone.date)}
                          </span>
                          <Badge
                            variant={MILESTONE_STATUS_VARIANTS[milestone.status]}
                          >
                            {formatEnum(milestone.status)}
                          </Badge>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>

            {milestones.hasPlacement && (
              <CardFooter className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-muted/20 py-3 text-xs text-muted-foreground">
                <span>Hosting Company: {milestones.companyName}</span>
                <Link href="/student/reports">
                  <Button size="sm" variant="outline">
                    Submit Interim / Final Reports
                  </Button>
                </Link>
              </CardFooter>
            )}
          </Card>
        )}

        {!isLoading && !errorMessage && activeTab === 'SCORES' && (
          <div className="space-y-5">
            {schedules.length === 0 ? (
              <Card>
                <CardContent className="p-8">
                  <EmptyState
                    title="No Defense Status or Scores Yet"
                    description="Defense attendance status and finalized committee scores will appear here after your defense session is scheduled and evaluated."
                  />
                </CardContent>
              </Card>
            ) : (
              schedules.map((schedule) => (
                <Card key={schedule.id}>
                  <CardHeader className="border-b border-border pb-4">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <CardTitle className="text-lg">
                          {schedule.projectTitle}
                        </CardTitle>
                        <CardDescription>
                          Defense attendance status and finalized panel evaluation summary.
                        </CardDescription>
                      </div>
                      <Badge variant={SCHEDULE_STATUS_VARIANTS[schedule.status]}>
                        {schedule.statusLabel || formatEnum(schedule.status)}
                      </Badge>
                    </div>
                  </CardHeader>

                  <CardContent className="grid grid-cols-1 gap-4 pt-5 sm:grid-cols-3">
                    <ReadOnlyField
                      label="Current Defense Status"
                      value={schedule.statusLabel || formatEnum(schedule.status)}
                    />
                    <ReadOnlyField
                      label="Panel Evaluations"
                      value={`${schedule.evaluationSummary.finalizedCount} finalized (${schedule.evaluationSummary.submittedCount} submitted)`}
                    />
                    <ReadOnlyField
                      label="Finalized Average Score"
                      value={
                        schedule.evaluationSummary.finalizedCount > 0 &&
                        schedule.evaluationSummary.averageScore !== null
                          ? `${schedule.evaluationSummary.averageScore.toFixed(1)}%`
                          : 'Pending Evaluation'
                      }
                    />
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        )}
      </div>
    </RoleGuard>
  );
}
