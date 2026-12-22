'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { RoleGuard } from '@/components/auth/role-guard';
import { Alert } from '@/components/feedback/alert';
import { EmptyState } from '@/components/feedback/empty-state';
import { PageLoader } from '@/components/feedback/loading-spinner';
import { Badge, type BadgeVariant } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { cn, formatDate, formatEnum } from '@/lib/utils';
import {
  cancelSupervisorTask,
  deleteSupervisorTask,
  getSupervisorAttachmentDownloadUrl,
  getSupervisorErrorMessage,
  reviewSupervisorTask,
  updateSupervisorTask,
} from '../api/supervisor.api';
import {
  SUPERVISOR_INPUT_LIMITS,
  validateTextLength,
} from '../constants/supervisor-input-limits';
import { useSupervisorTaskDetails } from '../hooks/useSupervisorTaskDetails';
import type {
  SubmissionReviewStatus,
  SupervisorProject,
  SupervisorTaskDetail,
  SupervisorTaskStatus,
  UpdateTaskPayload,
} from '../types/supervisor.types';
import { TaskForm } from './TaskForm';

interface TaskDetailReviewViewProps {
  task: SupervisorTaskDetail;
  projects?: SupervisorProject[];
  mode?: 'task' | 'submission';
  backHref?: string;
  backLabel?: string;
  onTaskUpdated: (updated: SupervisorTaskDetail) => void;
}

const TASK_STATUS_BADGE: Record<SupervisorTaskStatus, BadgeVariant> = {
  ASSIGNED: 'primary',
  SUBMITTED: 'warning',
  REVIEWED: 'success',
  RETURNED: 'secondary',
  CANCELLED: 'outline',
};

const SUBMISSION_STATUS_BADGE: Record<SubmissionReviewStatus, BadgeVariant> = {
  PENDING_REVIEW: 'warning',
  APPROVED: 'success',
  RETURNED: 'secondary',
};

function formatFileSize(bytes: number | null): string {
  if (!bytes || bytes <= 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function TaskDetailReviewView({
  task,
  projects = [],
  mode = 'task',
  backHref = '/supervisor/tasks',
  backLabel = 'Back to Tasks',
  onTaskUpdated,
}: TaskDetailReviewViewProps) {
  const router = useRouter();

  const [isEditingTask, setIsEditingTask] = useState(false);
  const [showCancelBox, setShowCancelBox] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [cancelReasonError, setCancelReasonError] = useState<string | null>(
    null
  );

  // Review state (#122, #123)
  const [decision, setDecision] = useState<'REVIEWED' | 'RETURNED'>('REVIEWED');
  const [reviewFeedback, setReviewFeedback] = useState('');
  const [reviewFeedbackError, setReviewFeedbackError] = useState<string | null>(
    null
  );

  const [actionBusy, setActionBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  function applyUpdatedTask(updated: SupervisorTaskDetail) {
    onTaskUpdated(updated);
  }

  function clearFeedbackBanners() {
    setActionError(null);
    setActionSuccess(null);
  }

  async function handleUpdateTask(payload: UpdateTaskPayload) {
    clearFeedbackBanners();
    setActionBusy(true);
    try {
      const updated = await updateSupervisorTask(task.id, payload);
      applyUpdatedTask(updated);
      setIsEditingTask(false);
      setActionSuccess('Task details updated successfully.');
    } catch (err) {
      setActionError(getSupervisorErrorMessage(err, 'Failed to update task.'));
    } finally {
      setActionBusy(false);
    }
  }

  async function handleDeleteTask() {
    clearFeedbackBanners();
    setActionBusy(true);
    try {
      await deleteSupervisorTask(task.id);
      router.replace(backHref);
    } catch (err) {
      setActionError(getSupervisorErrorMessage(err, 'Failed to delete task.'));
      setActionBusy(false);
    }
  }

  async function handleCancelTask() {
    clearFeedbackBanners();
    const reasonError = validateTextLength(cancelReason, {
      label: 'Cancellation reason',
      max: SUPERVISOR_INPUT_LIMITS.taskCancelReasonMax,
    });
    if (reasonError) {
      setCancelReasonError(reasonError);
      return;
    }
    setCancelReasonError(null);
    setActionBusy(true);
    try {
      const cancelled = await cancelSupervisorTask(task.id, {
        reason: cancelReason.trim() || undefined,
      });
      applyUpdatedTask(cancelled);
      setShowCancelBox(false);
      setCancelReason('');
      setActionSuccess('Task cancelled successfully.');
    } catch (err) {
      setActionError(getSupervisorErrorMessage(err, 'Failed to cancel task.'));
    } finally {
      setActionBusy(false);
    }
  }

  async function handleReviewSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    clearFeedbackBanners();

    const feedbackError = validateTextLength(reviewFeedback, {
      label: 'Review feedback',
      min: SUPERVISOR_INPUT_LIMITS.taskReviewFeedbackMin,
      max: SUPERVISOR_INPUT_LIMITS.taskReviewFeedbackMax,
      required: true,
    });
    if (feedbackError) {
      setReviewFeedbackError(feedbackError);
      return;
    }

    setReviewFeedbackError(null);
    setActionBusy(true);
    try {
      const updated = await reviewSupervisorTask(task.id, {
        decision,
        feedback: reviewFeedback.trim(),
      });
      applyUpdatedTask(updated);
      setReviewFeedback('');
      setActionSuccess(
        decision === 'REVIEWED'
          ? 'Submission approved and review feedback saved.'
          : 'Submission returned to the student for revision.'
      );
    } catch (err) {
      setActionError(getSupervisorErrorMessage(err, 'Failed to submit review.'));
    } finally {
      setActionBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              {task.title}
            </h1>
            <Badge variant={TASK_STATUS_BADGE[task.status]}>
              {formatEnum(task.status)}
            </Badge>
            {task.taskType === 'PROJECT' ? (
              <Badge variant="secondary">Project</Badge>
            ) : (
              task.projectName && (
                <Badge variant="secondary">Project: {task.projectName}</Badge>
              )
            )}
            {task.evaluationLocked && (
              <Badge variant="outline">Evaluation Locked</Badge>
            )}
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            Assigned to{' '}
            <Link
              href={`/supervisor/students/${encodeURIComponent(task.studentId)}`}
              className="font-medium text-primary hover:underline"
            >
              {task.studentName} ({task.studentIdentifier})
            </Link>
            {task.dueDate ? ` • Due: ${formatDate(task.dueDate)}` : ''}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {mode === 'task' && task.canEdit && (
            <Button
              variant="outline"
              size="sm"
              disabled={actionBusy}
              onClick={() => {
                clearFeedbackBanners();
                setIsEditingTask((prev) => !prev);
              }}
            >
              {isEditingTask ? 'Close Editor' : 'Edit Task'}
            </Button>
          )}
          {mode === 'task' && task.canHardDelete && (
            <Button
              variant="destructive"
              size="sm"
              isLoading={actionBusy}
              onClick={() => void handleDeleteTask()}
            >
              Delete Mistaken Task
            </Button>
          )}
          {mode === 'task' && !task.canHardDelete && task.canCancel && (
            <Button
              variant="outline"
              size="sm"
              disabled={actionBusy}
              onClick={() => {
                clearFeedbackBanners();
                setShowCancelBox((prev) => !prev);
              }}
            >
              Cancel Task
            </Button>
          )}
          {mode === 'task' && task.submissionsCount > 0 && (
            <Link
              href={`/supervisor/submissions/${encodeURIComponent(task.id)}`}
              className={buttonVariants({ variant: 'primary', size: 'sm' })}
            >
              Open in Submissions
            </Link>
          )}
          <Link
            href={backHref}
            className={buttonVariants({ variant: 'outline', size: 'sm' })}
          >
            {backLabel}
          </Link>
        </div>
      </div>

      {actionSuccess && (
        <Alert variant="success" title="Saved">
          {actionSuccess}
        </Alert>
      )}
      {actionError && (
        <Alert variant="error" title="Action failed">
          {actionError}
        </Alert>
      )}

      {task.status === 'CANCELLED' && (
        <Alert variant="warning" title="Task Cancelled">
          This task was cancelled
          {task.cancelledAt ? ` on ${formatDate(task.cancelledAt)}` : ''}.
          {task.cancelReason ? ` Reason: ${task.cancelReason}` : ''}
        </Alert>
      )}

      {/* Cancel confirmation panel (FR-3.4) */}
      {showCancelBox && task.canCancel && (
        <Card>
          <CardHeader>
            <CardTitle>Cancel Task</CardTitle>
            <CardDescription>
              Cancelled tasks remain visible in history so you and the student
              keep a clear audit trail.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <Input
              label="Reason for cancellation (optional)"
              maxLength={SUPERVISOR_INPUT_LIMITS.taskCancelReasonMax}
              placeholder="e.g. Replaced by updated deliverable or created twice"
              value={cancelReason}
              error={cancelReasonError ?? undefined}
              onChange={(e) => {
                const next = e.target.value;
                setCancelReason(next);
                if (cancelReasonError) {
                  setCancelReasonError(
                    validateTextLength(next, {
                      label: 'Cancellation reason',
                      max: SUPERVISOR_INPUT_LIMITS.taskCancelReasonMax,
                    })
                  );
                }
              }}
            />
            <div className="flex justify-end gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowCancelBox(false)}
              >
                Keep Task
              </Button>
              <Button
                variant="destructive"
                size="sm"
                isLoading={actionBusy}
                onClick={() => void handleCancelTask()}
              >
                Confirm Cancellation
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Inline Task Editor (FR-3.2) */}
      {isEditingTask && task.canEdit && (
        <TaskForm
          mode="edit"
          studentLabel={`${task.studentName} (${task.studentIdentifier})`}
          projects={projects}
          initialValues={{
            taskType: task.taskType,
            projectName: task.projectName,
            title: task.title,
            instructions: task.instructions,
            dueDate: task.dueDate,
            attachmentName: task.attachmentName,
            attachmentUrl: task.attachmentUrl,
            attachmentMimeType: task.attachmentMimeType,
            attachmentSizeBytes: task.attachmentSizeBytes,
          }}
          isSubmitting={actionBusy}
          serverError={null}
          onCancel={() => setIsEditingTask(false)}
          onSubmit={handleUpdateTask}
        />
      )}

      {/* Task Instructions */}
      <Card>
        <CardHeader>
          <CardTitle>Task Instructions</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="whitespace-pre-wrap text-sm leading-relaxed text-foreground">
            {task.instructions}
          </p>
          {task.attachmentName && task.attachmentUrl && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border bg-muted/40 px-3 py-2 text-xs">
              <div>
                <span className="font-semibold text-foreground">
                  Reference Document:{' '}
                </span>
                <span className="text-foreground">{task.attachmentName}</span>
                {task.attachmentSizeBytes ? (
                  <span className="ml-1.5 text-muted-foreground">
                    ({formatFileSize(task.attachmentSizeBytes)})
                  </span>
                ) : null}
              </div>
              <a
                href={getSupervisorAttachmentDownloadUrl(task.attachmentUrl)}
                target="_blank"
                rel="noopener noreferrer"
                className={buttonVariants({ variant: 'outline', size: 'sm' })}
              >
                Download Document
              </a>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Review Controls (FR-3.6) */}
      {mode === 'submission' && task.canReview && (
        <Card>
          <form onSubmit={(e) => void handleReviewSubmit(e)}>
            <CardHeader>
              <CardTitle>Review Latest Submission</CardTitle>
              <CardDescription>
                Approve this submission or return it for student revision with
                feedback.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Select
                label="Review Decision"
                value={decision}
                options={[
                  { value: 'REVIEWED', label: 'Approve Submission' },
                  { value: 'RETURNED', label: 'Return for Revision' },
                ]}
                onChange={(e) =>
                  setDecision(e.target.value as 'REVIEWED' | 'RETURNED')
                }
              />

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="review-feedback"
                  className="text-sm font-medium text-foreground"
                >
                  Feedback Comment <span className="text-destructive">*</span>
                </label>
                <textarea
                  id="review-feedback"
                  rows={3}
                  maxLength={SUPERVISOR_INPUT_LIMITS.taskReviewFeedbackMax}
                  aria-invalid={Boolean(reviewFeedbackError)}
                  placeholder="Write constructive feedback for the student..."
                  value={reviewFeedback}
                  onChange={(e) => {
                    const next = e.target.value;
                    setReviewFeedback(next);
                    if (reviewFeedbackError) {
                      setReviewFeedbackError(
                        validateTextLength(next, {
                          label: 'Review feedback',
                          min: SUPERVISOR_INPUT_LIMITS.taskReviewFeedbackMin,
                          max: SUPERVISOR_INPUT_LIMITS.taskReviewFeedbackMax,
                          required: true,
                        })
                      );
                    }
                  }}
                  className={cn(
                    'w-full rounded-md border border-border bg-background px-3 py-2',
                    'text-sm text-foreground placeholder:text-muted-foreground',
                    'focus:outline-none focus:ring-2 focus:ring-ring focus:border-transparent',
                    reviewFeedbackError &&
                      'border-destructive focus:ring-destructive'
                  )}
                />
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="text-destructive">
                    {reviewFeedbackError ?? ''}
                  </span>
                  <span className="text-muted-foreground tabular-nums">
                    {reviewFeedback.length} /{' '}
                    {SUPERVISOR_INPUT_LIMITS.taskReviewFeedbackMax}
                  </span>
                </div>
              </div>

              <div className="flex justify-end">
                <Button
                  type="submit"
                  variant={decision === 'REVIEWED' ? 'primary' : 'secondary'}
                  isLoading={actionBusy}
                >
                  {decision === 'REVIEWED'
                    ? 'Approve Submission'
                    : 'Return for Revision'}
                </Button>
              </div>
            </CardContent>
          </form>
        </Card>
      )}

      {/* Versioned Submission & Resubmission History (#121 / FR-3.5) */}
      <Card>
        <CardHeader>
          <CardTitle>Submission &amp; Resubmission History</CardTitle>
          <CardDescription>
            All student submission versions ordered newest first.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {task.submissions.length === 0 ? (
            <EmptyState
              title="No student submissions yet"
              description="Once the student submits their work from their portal, every version will appear here."
            />
          ) : (
            <div className="space-y-4">
              {task.submissions.map((sub) => (
                <div
                  key={sub.id}
                  className="rounded-lg border border-border bg-background p-4 space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-foreground">
                        Version {sub.version}
                      </span>
                      <Badge variant={SUBMISSION_STATUS_BADGE[sub.status]}>
                        {formatEnum(sub.status)}
                      </Badge>
                    </div>
                    <span className="text-xs text-muted-foreground">
                      Submitted {formatDate(sub.submittedAt)}
                    </span>
                  </div>

                  <p className="whitespace-pre-wrap text-sm text-foreground">
                    {sub.submissionText}
                  </p>

                  {sub.attachmentName && (
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-md bg-muted/50 px-3 py-2 text-xs">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-medium text-foreground">
                          Document: {sub.attachmentName}
                        </span>
                        {sub.attachmentSizeBytes && (
                          <span className="text-muted-foreground">
                            ({formatFileSize(sub.attachmentSizeBytes)})
                          </span>
                        )}
                      </div>
                      {sub.attachmentUrl && (
                        <a
                          href={getSupervisorAttachmentDownloadUrl(
                            sub.attachmentUrl
                          )}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-medium text-primary hover:underline"
                        >
                          Download
                        </a>
                      )}
                    </div>
                  )}

                  {(sub.repositoryUrl || sub.liveDemoUrl) && (
                    <div className="flex flex-wrap gap-3 rounded-md border border-border bg-background px-3 py-2 text-xs">
                      {sub.repositoryUrl && (
                        <a
                          href={sub.repositoryUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-medium text-primary hover:underline"
                        >
                          GitHub Repository &rarr;
                        </a>
                      )}
                      {sub.liveDemoUrl && (
                        <a
                          href={sub.liveDemoUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-medium text-primary hover:underline"
                        >
                          Live Demo / Deployed URL &rarr;
                        </a>
                      )}
                    </div>
                  )}

                  {sub.supervisorFeedback && (
                    <div className="rounded-md border border-border bg-primary-light/50 px-3 py-2 text-xs">
                      <span className="font-semibold text-foreground">
                        Supervisor Feedback:{' '}
                      </span>
                      <span className="text-foreground">
                        {sub.supervisorFeedback}
                      </span>
                      {sub.reviewedAt && (
                        <span className="ml-2 text-muted-foreground">
                          ({formatDate(sub.reviewedAt)})
                        </span>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export function SupervisorTaskDetailClient({
  taskId,
  mode = 'task',
  backHref = '/supervisor/tasks',
  backLabel = 'Back to Tasks',
}: {
  taskId: string;
  mode?: 'task' | 'submission';
  backHref?: string;
  backLabel?: string;
}) {
  const { task, projects, setTask, isLoading, error, refresh } =
    useSupervisorTaskDetails(taskId);

  return (
    <RoleGuard allowedRoles={['SUPERVISOR']}>
      <div className="space-y-6">
        {isLoading && !task && (
          <Card>
            <CardContent className="p-0">
              <PageLoader message="Loading task details..." />
            </CardContent>
          </Card>
        )}

        {error && (
          <Alert variant="error" title="Unable to load task">
            <div className="mt-1 flex flex-wrap items-center justify-between gap-3">
              <span>{error}</span>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => void refresh()}
                >
                  Retry
                </Button>
                <Link
                  href={backHref}
                  className={buttonVariants({ variant: 'outline', size: 'sm' })}
                >
                  {backLabel}
                </Link>
              </div>
            </div>
          </Alert>
        )}

        {!isLoading && !error && task && (
          <TaskDetailReviewView
            task={task}
            projects={projects}
            mode={mode}
            backHref={backHref}
            backLabel={backLabel}
            onTaskUpdated={setTask}
          />
        )}
      </div>
    </RoleGuard>
  );
}
