'use client';

import React from 'react';
import { RoleGuard } from '@/components/auth/role-guard';
import { Alert } from '@/components/feedback/alert';
import { EmptyState } from '@/components/feedback/empty-state';
import { PageLoader } from '@/components/feedback/loading-spinner';
import { Badge, type BadgeVariant } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { formatDate, formatEnum } from '@/lib/utils';
import { useStudentSchedule } from '../hooks/useStudentSchedule';
import type { DefensePanelRoleType } from '../types/student.types';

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
  const { schedules, isLoading, errorMessage, refresh } = useStudentSchedule();

  return (
    <RoleGuard
      allowedRoles={['STUDENT']}
      fallback={
        <Alert variant="error" title="Access restricted">
          Only authenticated students can access defense schedules.
        </Alert>
      }
    >
      <div className="space-y-6">
        <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              Defense Schedule
            </h1>
          </div>
          <Button type="button" variant="outline" size="sm" onClick={refresh}>
            Refresh Schedule
          </Button>
        </header>

        {isLoading && <PageLoader message="Loading your defense schedule..." />}

        {!isLoading && errorMessage && (
          <Alert variant="error" title="Could not load defense schedule">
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

        {!isLoading && !errorMessage && (
          <section
            aria-label="Defense schedule and committee panel"
            className="space-y-5"
          >
            {schedules.length === 0 ? (
              <Card>
                <CardContent className="p-8">
                  <EmptyState
                    title="No Defense Schedule Assigned"
                    description="Your assigned room, time slot, and Defense Committee panel will appear here once scheduled."
                  />
                </CardContent>
              </Card>
            ) : (
              schedules.map((schedule) => (
                <Card key={schedule.id}>
                  <CardContent className="space-y-5 pt-6">
                    {schedule.status === 'RESCHEDULED' && (
                      <div
                        role="status"
                        className="rounded-md border border-border bg-secondary-light px-3.5 py-2.5 text-xs text-foreground"
                      >
                        This defense session was{' '}
                        <span className="font-semibold">Rescheduled</span>.
                        Please check the updated date, time slot, and venue
                        below (updated {formatDate(schedule.updatedAt)}).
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

                    <div className="space-y-2.5 border-t border-border pt-4">
                      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        Assigned Defense Committee Panel (
                        {schedule.panelMembers.length})
                      </p>
                      {schedule.panelMembers.length === 0 ? (
                        <p className="rounded-md border border-border bg-muted/30 px-3 py-2 text-xs text-muted-foreground">
                          Defense Committee panel members have not been
                          assigned to this room yet.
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
                              <Badge
                                variant={PANEL_ROLE_VARIANTS[member.panelRole]}
                              >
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
          </section>
        )}
      </div>
    </RoleGuard>
  );
}
