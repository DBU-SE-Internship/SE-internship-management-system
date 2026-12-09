'use client';

import React, { useState } from 'react';
import { EmptyState } from '@/components/feedback/empty-state';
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
import { STUDENT_API_ORIGIN } from '../api/student.api';
import type {
  ReportStatus,
  ReportType,
  StudentReportItem,
} from '../types/student.types';

interface ReportHistoryPanelProps {
  reports: StudentReportItem[];
  typeFilter: ReportType | undefined;
  statusFilter: ReportStatus | undefined;
  onTypeFilterChange: (value?: ReportType) => void;
  onStatusFilterChange: (value?: ReportStatus) => void;
  onSelectForRevision: (report: StudentReportItem) => void;
  onSwitchToSubmit: () => void;
}

const REPORT_STATUS_VARIANTS: Record<ReportStatus, BadgeVariant> = {
  SUBMITTED: 'primary',
  REVISION_REQUESTED: 'warning',
  APPROVED: 'success',
};

const TYPE_FILTERS: Array<{ label: string; value: ReportType | undefined }> = [
  { label: 'All Types', value: undefined },
  { label: 'Weekly', value: 'WEEKLY' },
  { label: 'Interim', value: 'INTERIM' },
  { label: 'Final', value: 'FINAL' },
];

const STATUS_FILTERS: Array<{ label: string; value: ReportStatus | undefined }> = [
  { label: 'All Statuses', value: undefined },
  { label: 'Submitted', value: 'SUBMITTED' },
  { label: 'Revision Requested', value: 'REVISION_REQUESTED' },
  { label: 'Approved', value: 'APPROVED' },
];

function formatRoleLabel(role: string): string {
  if (role === 'MENTOR') return 'Academic Mentor';
  if (role === 'SUPERVISOR') return 'Industry Supervisor';
  return formatEnum(role);
}

function formatDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function ReportHistoryPanel({
  reports,
  typeFilter,
  statusFilter,
  onTypeFilterChange,
  onStatusFilterChange,
  onSelectForRevision,
  onSwitchToSubmit,
}: ReportHistoryPanelProps) {
  const [expandedActivitiesId, setExpandedActivitiesId] = useState<string | null>(
    null
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 rounded-lg border border-border bg-card p-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-muted-foreground">Type:</span>
          {TYPE_FILTERS.map((item) => (
            <Button
              key={item.label}
              type="button"
              size="sm"
              variant={typeFilter === item.value ? 'primary' : 'outline'}
              onClick={() => onTypeFilterChange(item.value)}
            >
              {item.label}
            </Button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-muted-foreground">
            Status:
          </span>
          {STATUS_FILTERS.map((item) => (
            <Button
              key={item.label}
              type="button"
              size="sm"
              variant={statusFilter === item.value ? 'primary' : 'outline'}
              onClick={() => onStatusFilterChange(item.value)}
            >
              {item.label}
            </Button>
          ))}
        </div>
      </div>

      {reports.length === 0 ? (
        <Card>
          <CardContent className="p-6">
            <EmptyState
              title="No Internship Reports Found"
              description={
                typeFilter || statusFilter
                  ? 'No reports match the selected type or status filter.'
                  : 'You have not submitted any weekly, interim, or final internship reports yet.'
              }
              action={
                <Button size="sm" onClick={onSwitchToSubmit}>
                  Submit Your First Report
                </Button>
              }
            />
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {reports.map((report) => {
            const hasWeeklyLogs =
              report.reportType === 'WEEKLY' &&
              Boolean(
                report.mondayActivity ||
                  report.tuesdayActivity ||
                  report.wednesdayActivity ||
                  report.thursdayActivity ||
                  report.fridayActivity ||
                  report.saturdayActivity ||
                  report.sundayActivity
              );
            const isExpanded = expandedActivitiesId === report.id;

            return (
              <Card key={report.id}>
                <CardHeader className="border-b border-border pb-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="outline">
                          {formatEnum(report.reportType)}
                        </Badge>
                        {report.reportType === 'WEEKLY' &&
                          report.weekNumber !== null && (
                            <Badge variant="secondary">
                              Week {report.weekNumber}
                            </Badge>
                          )}
                        <Badge variant={REPORT_STATUS_VARIANTS[report.status]}>
                          {formatEnum(report.status)}
                        </Badge>
                        <Badge variant="outline">v{report.currentVersion}</Badge>
                      </div>
                      <CardTitle className="pt-1 text-base">
                        {report.title}
                      </CardTitle>
                      <CardDescription className="text-xs">
                        Submitted: {formatDateTime(report.submittedAt)}
                        {report.weekStartDate && report.weekEndDate && (
                          <>
                            {' · '}Period: {formatDate(report.weekStartDate)} –{' '}
                            {formatDate(report.weekEndDate)}
                          </>
                        )}
                      </CardDescription>
                    </div>

                    <a
                      href={`${STUDENT_API_ORIGIN}${report.fileUrl}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex h-8 items-center rounded-md border border-border bg-background px-3 text-xs font-medium text-primary hover:bg-muted/40"
                    >
                      Download Latest ({report.fileName || 'Document'})
                    </a>
                  </div>
                </CardHeader>

                <CardContent className="space-y-4 pt-4 text-xs">
                  <div className="space-y-1">
                    <p className="font-semibold uppercase tracking-wide text-muted-foreground">
                      {report.reportType === 'WEEKLY' ? 'Abstract' : 'Summary'}
                    </p>
                    <p className="rounded-md bg-muted/40 p-3 text-sm leading-relaxed text-foreground">
                      {report.summary}
                    </p>
                  </div>

                  {report.reportType === 'WEEKLY' && (
                    <div className="rounded-md border border-border bg-background p-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="font-semibold uppercase tracking-wide text-muted-foreground">
                          Department Review &amp; Mentor Acceptance
                        </p>
                        {hasWeeklyLogs && (
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            onClick={() =>
                              setExpandedActivitiesId(
                                isExpanded ? null : report.id
                              )
                            }
                          >
                            {isExpanded
                              ? 'Hide Daily Activities'
                              : 'View Daily Activities'}
                          </Button>
                        )}
                      </div>
                      <div className="mt-2 grid gap-2 sm:grid-cols-3">
                        <div>
                          <span className="text-muted-foreground">
                            Submission Date:{' '}
                          </span>
                          <span className="font-medium text-foreground">
                            {formatDate(report.submittedAt)}
                          </span>
                        </div>
                        <div>
                          <span className="text-muted-foreground">
                            Accepted by Mentor:{' '}
                          </span>
                          <span className="font-medium text-foreground">
                            {report.acceptedByMentorName
                              ? `${report.acceptedByMentorName}${
                                  report.acceptedByMentorAt
                                    ? ` (${formatDate(report.acceptedByMentorAt)})`
                                    : ''
                                }`
                              : 'Pending Review'}
                          </span>
                        </div>
                        <div>
                          <span className="text-muted-foreground">
                            Signature / Ref:{' '}
                          </span>
                          <span className="font-medium text-foreground">
                            {report.mentorSignature || 'Pending'}
                          </span>
                        </div>
                      </div>
                      {report.departmentComments && (
                        <p className="mt-2 text-muted-foreground">
                          Department Notes:{' '}
                          <span className="text-foreground">
                            {report.departmentComments}
                          </span>
                        </p>
                      )}

                      {isExpanded && hasWeeklyLogs && (
                        <div className="mt-3 overflow-hidden rounded-md border border-border">
                          <table className="w-full border-collapse text-left text-xs">
                            <thead className="bg-muted/50 text-muted-foreground">
                              <tr>
                                <th className="px-2.5 py-1.5">Scope</th>
                                <th className="px-2.5 py-1.5">Weekday</th>
                                <th className="px-2.5 py-1.5">Activities</th>
                              </tr>
                            </thead>
                            <tbody>
                              {[
                                ['In Company', 'Monday', report.mondayActivity],
                                ['In Company', 'Tuesday', report.tuesdayActivity],
                                [
                                  'In Company',
                                  'Wednesday',
                                  report.wednesdayActivity,
                                ],
                                ['In Company', 'Thursday', report.thursdayActivity],
                                ['In Company', 'Friday', report.fridayActivity],
                                ['By Own', 'Saturday', report.saturdayActivity],
                                ['By Own', 'Sunday', report.sundayActivity],
                              ]
                                .filter(([, , act]) => Boolean(act))
                                .map(([scope, day, act]) => (
                                  <tr
                                    key={day}
                                    className="border-t border-border"
                                  >
                                    <td className="px-2.5 py-1.5 font-medium text-muted-foreground">
                                      {scope}
                                    </td>
                                    <td className="px-2.5 py-1.5 font-medium text-foreground">
                                      {day}
                                    </td>
                                    <td className="px-2.5 py-1.5 text-foreground">
                                      {act}
                                    </td>
                                  </tr>
                                ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  )}

                  {report.versions.length > 0 && (
                    <div className="space-y-1.5">
                      <p className="font-semibold uppercase tracking-wide text-muted-foreground">
                        Submission Versions ({report.versions.length})
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {report.versions.map((ver) => (
                          <a
                            key={ver.id}
                            href={`${STUDENT_API_ORIGIN}${ver.fileUrl}`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-md border border-border bg-muted/30 px-2.5 py-1 text-xs font-medium text-foreground hover:border-primary hover:text-primary"
                          >
                            <span>v{ver.versionNumber}</span>
                            <span className="text-muted-foreground">·</span>
                            <span className="max-w-[160px] truncate">
                              {ver.fileName || 'Document'}
                            </span>
                            <span className="text-muted-foreground">
                              ({formatDate(ver.submittedAt)})
                            </span>
                          </a>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="space-y-2 rounded-lg border border-border bg-muted/30 p-3">
                    <p className="font-semibold uppercase tracking-wide text-muted-foreground">
                      Mentor &amp; Supervisor Feedback ({report.comments.length})
                    </p>
                    {report.comments.length === 0 ? (
                      <p className="text-muted-foreground">
                        No reviewer comments on this report yet.
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {report.comments.map((comment) => (
                          <div
                            key={comment.id}
                            className="rounded-md border border-border bg-background p-2.5"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-semibold text-foreground">
                                  {comment.authorName}
                                </span>
                                <Badge variant="primary">
                                  {formatRoleLabel(comment.authorRole)}
                                </Badge>
                              </div>
                              <span className="text-muted-foreground">
                                {formatDateTime(comment.createdAt)}
                              </span>
                            </div>
                            <p className="mt-1.5 text-sm text-foreground">
                              {comment.comment}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </CardContent>

                <CardFooter className="flex items-center justify-between border-t border-border bg-muted/20 py-3">
                  <span className="text-xs text-muted-foreground">
                    {report.status === 'APPROVED'
                      ? 'Approved — report is finalized and locked.'
                      : report.status === 'REVISION_REQUESTED'
                        ? 'Revision requested — upload a revised PDF or DOCX.'
                        : 'Awaiting Academic Mentor / Industry Supervisor review.'}
                  </span>

                  {report.status === 'REVISION_REQUESTED' && (
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => onSelectForRevision(report)}
                    >
                      Submit Revised Version
                    </Button>
                  )}
                </CardFooter>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
