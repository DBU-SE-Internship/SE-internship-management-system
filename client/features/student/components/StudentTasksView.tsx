'use client';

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
import { Input } from '@/components/ui/input';
import { formatDate, formatEnum } from '@/lib/utils';
import { STUDENT_API_ORIGIN } from '../api/student.api';
import { useStudentTasks } from '../hooks/useStudentTasks';
import type {
  StudentAssignedTaskItem,
  SubmissionReviewStatus,
  SupervisorTaskStatus,
} from '../types/student.types';
import { TaskSubmissionModal } from './TaskSubmissionModal';

const TASK_STATUS_VARIANTS: Record<SupervisorTaskStatus, BadgeVariant> = {
  ASSIGNED: 'primary',
  SUBMITTED: 'secondary',
  REVIEWED: 'success',
  RETURNED: 'warning',
  CANCELLED: 'destructive',
};

const SUBMISSION_STATUS_VARIANTS: Record<SubmissionReviewStatus, BadgeVariant> =
  {
    PENDING_REVIEW: 'primary',
    APPROVED: 'success',
    RETURNED: 'warning',
  };

const STATUS_FILTERS: Array<{
  label: string;
  value: SupervisorTaskStatus | undefined;
}> = [
  { label: 'All Tasks', value: undefined },
  { label: 'Assigned (Pending)', value: 'ASSIGNED' },
  { label: 'Submitted (In Review)', value: 'SUBMITTED' },
  { label: 'Returned for Revision', value: 'RETURNED' },
  { label: 'Reviewed & Scored', value: 'REVIEWED' },
  { label: 'Cancelled', value: 'CANCELLED' },
];

export function StudentTasksView() {
  const {
    tasks,
    stats,
    statusFilter,
    searchQuery,
    isLoading,
    isSubmitting,
    errorMessage,
    setStatusFilter,
    setSearchQuery,
    uploadAttachment,
    submitTaskWork,
    refresh,
  } = useStudentTasks();

  const [selectedTask, setSelectedTask] =
    useState<StudentAssignedTaskItem | null>(null);
  const [expandedTaskId, setExpandedTaskId] = useState<string | null>(null);

  return (
    <RoleGuard
      allowedRoles={['STUDENT']}
      fallback={
        <Card>
          <CardContent className="p-6 text-sm text-destructive">
            Only authenticated students can access assigned internship tasks.
          </CardContent>
        </Card>
      }
    >
      <div className="space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              Assigned Internship Tasks
            </h1>
            <p className="text-sm text-muted-foreground">
              Review tasks and projects assigned by your Industry Supervisor,
              submit deliverables with repository or demo links, and track
              feedback and scores.
            </p>
          </div>

          <Button type="button" variant="outline" size="sm" onClick={refresh}>
            Refresh Tasks
          </Button>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardContent className="p-4">
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Total Assigned
              </p>
              <p className="mt-1 text-2xl font-bold text-foreground">
                {stats.total}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Action Required
              </p>
              <p className="mt-1 text-2xl font-bold text-primary">
                {stats.pending}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Submitted / In Review
              </p>
              <p className="mt-1 text-2xl font-bold text-foreground">
                {stats.submitted}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Reviewed &amp; Graded
              </p>
              <p className="mt-1 text-2xl font-bold text-foreground">
                {stats.reviewed}
              </p>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-3 rounded-lg border border-border bg-card p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              {STATUS_FILTERS.map((item) => (
                <Button
                  key={item.label}
                  type="button"
                  size="sm"
                  variant={statusFilter === item.value ? 'primary' : 'outline'}
                  onClick={() => setStatusFilter(item.value)}
                >
                  {item.label}
                </Button>
              ))}
            </div>
            <div className="w-full sm:w-64">
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search title, project, instructions..."
              />
            </div>
          </div>
        </div>

        {isLoading && <PageLoader message="Loading your assigned tasks..." />}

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

        {!isLoading && !errorMessage && tasks.length === 0 && (
          <Card>
            <CardContent className="p-6">
              <EmptyState
                title="No Assigned Tasks Found"
                description={
                  statusFilter || searchQuery.trim()
                    ? 'No tasks match your current status filter or search query.'
                    : 'Your Industry Supervisor has not assigned any workplace tasks to your active placement yet.'
                }
              />
            </CardContent>
          </Card>
        )}

        {!isLoading && !errorMessage && tasks.length > 0 && (
          <div className="space-y-4">
            {tasks.map((task) => {
              const isOverdue =
                Boolean(task.dueDate) &&
                (task.status === 'ASSIGNED' || task.status === 'RETURNED') &&
                new Date(task.dueDate as string).getTime() < Date.now();
              const isHistoryOpen = expandedTaskId === task.id;
              const latestSubmission = task.submissions[0] ?? null;

              return (
                <Card key={task.id}>
                  <CardHeader className="border-b border-border pb-3">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge variant="outline">
                            {formatEnum(task.taskType)}
                          </Badge>
                          {task.projectName && (
                            <Badge variant="primary">{task.projectName}</Badge>
                          )}
                          <Badge variant={TASK_STATUS_VARIANTS[task.status]}>
                            {formatEnum(task.status)}
                          </Badge>
                          <Badge variant="outline">
                            {task.awardedScore !== null
                              ? `Score: ${task.awardedScore} / ${task.maxScore}`
                              : `Max: ${task.maxScore} pts`}
                          </Badge>
                        </div>

                        <CardTitle className="pt-1 text-base">
                          {task.title}
                        </CardTitle>
                        <CardDescription className="text-xs">
                          Assigned: {formatDate(task.createdAt)}
                          {task.dueDate && (
                            <>
                              {' · '}
                              <span
                                className={
                                  isOverdue
                                    ? 'font-semibold text-destructive'
                                    : ''
                                }
                              >
                                Due: {formatDate(task.dueDate)}
                                {isOverdue ? ' (Overdue)' : ''}
                              </span>
                            </>
                          )}
                        </CardDescription>
                      </div>

                      {task.attachmentUrl && (
                        <a
                          href={`${STUDENT_API_ORIGIN}${task.attachmentUrl}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex h-8 items-center rounded-md border border-border bg-background px-3 text-xs font-medium text-primary hover:bg-muted/40"
                        >
                          Brief: {task.attachmentName || 'Download'}
                        </a>
                      )}
                    </div>
                  </CardHeader>

                  <CardContent className="space-y-4 pt-4 text-xs">
                    <div className="space-y-1">
                      <p className="font-semibold uppercase tracking-wide text-muted-foreground">
                        Instructions
                      </p>
                      <p className="whitespace-pre-line rounded-md bg-muted/40 p-3 text-sm leading-relaxed text-foreground">
                        {task.instructions}
                      </p>
                    </div>

                    {task.activeEvaluation && (
                      <div className="rounded-md border border-border bg-primary-light p-3 text-xs">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-semibold text-primary">
                            Supervisor Evaluation ({task.activeEvaluation.awardedScore}{' '}
                            / {task.maxScore} pts)
                          </span>
                          <span className="text-muted-foreground">
                            {formatDate(task.activeEvaluation.evaluatedAt)}
                          </span>
                        </div>
                        <p className="mt-1.5 text-sm text-foreground">
                          {task.activeEvaluation.feedback}
                        </p>
                      </div>
                    )}

                    {latestSubmission?.supervisorFeedback &&
                      !task.activeEvaluation && (
                        <div className="rounded-md border border-secondary bg-secondary-light p-3 text-xs text-secondary-foreground">
                          <p className="font-semibold">
                            Supervisor Feedback on v{latestSubmission.version}:
                          </p>
                          <p className="mt-1 text-sm">
                            {latestSubmission.supervisorFeedback}
                          </p>
                        </div>
                      )}

                    {task.submissions.length > 0 && (
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <p className="font-semibold uppercase tracking-wide text-muted-foreground">
                            Your Submissions ({task.submissions.length})
                          </p>
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            onClick={() =>
                              setExpandedTaskId(isHistoryOpen ? null : task.id)
                            }
                          >
                            {isHistoryOpen
                              ? 'Hide Submission History'
                              : 'View Submission History'}
                          </Button>
                        </div>

                        {(isHistoryOpen
                          ? task.submissions
                          : task.submissions.slice(0, 1)
                        ).map((sub) => (
                          <div
                            key={sub.id}
                            className="space-y-2 rounded-md border border-border bg-background p-3"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex flex-wrap items-center gap-2">
                                <Badge variant="outline">v{sub.version}</Badge>
                                <Badge
                                  variant={SUBMISSION_STATUS_VARIANTS[sub.status]}
                                >
                                  {formatEnum(sub.status)}
                                </Badge>
                              </div>
                              <span className="text-muted-foreground">
                                {formatDate(sub.submittedAt)}
                              </span>
                            </div>

                            <p className="text-sm text-foreground">
                              {sub.submissionText}
                            </p>

                            <div className="flex flex-wrap gap-3 text-xs">
                              {sub.repositoryUrl && (
                                <a
                                  href={sub.repositoryUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="font-medium text-primary hover:underline"
                                >
                                  Repository Link
                                </a>
                              )}
                              {sub.liveDemoUrl && (
                                <a
                                  href={sub.liveDemoUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="font-medium text-primary hover:underline"
                                >
                                  Live Demo Link
                                </a>
                              )}
                              {sub.attachmentUrl && (
                                <a
                                  href={`${STUDENT_API_ORIGIN}${sub.attachmentUrl}`}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="font-medium text-primary hover:underline"
                                >
                                  Attachment: {sub.attachmentName || 'Download'}
                                </a>
                              )}
                            </div>

                            {sub.supervisorFeedback && (
                              <p className="rounded bg-muted/40 p-2 text-xs text-foreground">
                                <span className="font-semibold">
                                  Reviewer Note:{' '}
                                </span>
                                {sub.supervisorFeedback}
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </CardContent>

                  <CardFooter className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-muted/20 py-3">
                    <span className="text-xs text-muted-foreground">
                      {task.status === 'REVIEWED'
                        ? 'Task reviewed and finalized — submission locked.'
                        : task.status === 'CANCELLED'
                          ? 'Task cancelled by Industry Supervisor.'
                          : task.status === 'RETURNED'
                            ? 'Returned by supervisor — please submit a revised deliverable.'
                            : task.status === 'SUBMITTED'
                              ? 'Submitted for supervisor review — you may upload an updated version until reviewed.'
                              : 'Ready for your deliverable submission.'}
                    </span>

                    {task.canSubmit && (
                      <Button
                        size="sm"
                        variant={
                          task.status === 'RETURNED' ? 'secondary' : 'primary'
                        }
                        onClick={() => setSelectedTask(task)}
                      >
                        {task.status === 'RETURNED'
                          ? 'Resubmit Work'
                          : task.status === 'SUBMITTED'
                            ? 'Submit Updated Version'
                            : 'Submit Work'}
                      </Button>
                    )}
                  </CardFooter>
                </Card>
              );
            })}
          </div>
        )}

        {selectedTask && (
          <TaskSubmissionModal
            task={selectedTask}
            isSubmitting={isSubmitting}
            onClose={() => setSelectedTask(null)}
            onUploadAttachment={uploadAttachment}
            onSubmitWork={async (taskId, payload) => {
              await submitTaskWork(taskId, payload);
            }}
          />
        )}
      </div>
    </RoleGuard>
  );
}
