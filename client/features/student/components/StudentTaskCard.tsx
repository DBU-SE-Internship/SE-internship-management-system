'use client';

import React, { useState } from 'react';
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
  StudentAssignedTaskItem,
  SubmissionReviewStatus,
  SupervisorTaskStatus,
} from '../types/student.types';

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

interface StudentTaskCardProps {
  task: StudentAssignedTaskItem;
  supervisorName: string | null;
  referenceNowMs: number;
  isNestedSubtask?: boolean;
  onSelectForSubmit: (task: StudentAssignedTaskItem) => void;
}

export function StudentTaskCard({
  task,
  supervisorName,
  referenceNowMs,
  isNestedSubtask = false,
  onSelectForSubmit,
}: StudentTaskCardProps) {
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);

  const isOverdue =
    Boolean(task.dueDate) &&
    (task.status === 'ASSIGNED' || task.status === 'RETURNED') &&
    new Date(task.dueDate as string).getTime() < referenceNowMs;
  const latestSubmission = task.submissions[0] ?? null;

  return (
    <Card className={isNestedSubtask ? 'border-l-4 border-l-primary' : ''}>
      <CardHeader className="border-b border-border pb-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={task.taskType === 'PROJECT' ? 'secondary' : 'outline'}>
                {task.taskType === 'PROJECT' ? 'Project' : 'Task / Subtask'}
              </Badge>
              {task.taskType === 'TASK' && task.projectName && (
                <Badge variant="primary">Project: {task.projectName}</Badge>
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

            <CardTitle className="pt-1 text-base">{task.title}</CardTitle>
            <CardDescription className="text-xs">
              Assigned by:{' '}
              <span className="font-medium text-foreground">
                {supervisorName || 'Industry Supervisor'}
              </span>{' '}
              (Industry Supervisor)
              {' · '}Assigned: {formatDate(task.createdAt)}
              {task.dueDate && (
                <>
                  {' · '}
                  <span
                    className={
                      isOverdue ? 'font-semibold text-destructive' : ''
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
              {task.taskType === 'PROJECT' ? 'Project Spec: ' : 'Brief: '}
              {task.attachmentName || 'Download'}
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
                Supervisor Evaluation ({task.activeEvaluation.awardedScore} /{' '}
                {task.maxScore} pts)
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

        {latestSubmission?.supervisorFeedback && !task.activeEvaluation && (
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
              {task.submissions.length > 1 && (
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => setIsHistoryOpen((prev) => !prev)}
                >
                  {isHistoryOpen
                    ? 'Show Latest Only'
                    : `Show All ${task.submissions.length} Versions`}
                </Button>
              )}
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
                    <Badge variant={SUBMISSION_STATUS_VARIANTS[sub.status]}>
                      {formatEnum(sub.status)}
                    </Badge>
                  </div>
                  <span className="text-muted-foreground">
                    {formatDate(sub.submittedAt)}
                  </span>
                </div>

                <p className="text-sm text-foreground">{sub.submissionText}</p>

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
                    <span className="font-semibold">Reviewer Note: </span>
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
            ? 'Reviewed and finalized — submission locked.'
            : task.status === 'CANCELLED'
              ? 'Cancelled by Industry Supervisor.'
              : task.status === 'RETURNED'
                ? 'Returned by supervisor — please submit a revised deliverable.'
                : task.status === 'SUBMITTED'
                  ? 'Submitted for supervisor review — you may upload an updated version.'
                  : 'Ready for your deliverable submission.'}
        </span>

        {task.canSubmit && (
          <Button
            size="sm"
            variant={task.status === 'RETURNED' ? 'secondary' : 'primary'}
            onClick={() => onSelectForSubmit(task)}
          >
            {task.status === 'RETURNED'
              ? 'Resubmit Work'
              : task.status === 'SUBMITTED'
                ? 'Submit Updated Version'
                : task.taskType === 'PROJECT'
                  ? 'Submit Project'
                  : 'Submit Work'}
          </Button>
        )}
      </CardFooter>
    </Card>
  );
}
