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
  updateSupervisorTaskScore,
} from '../api/supervisor.api';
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
  onTaskUpdated,
}: TaskDetailReviewViewProps) {
  const router = useRouter();

  const [isEditingTask, setIsEditingTask] = useState(false);
  const [showCancelBox, setShowCancelBox] = useState(false);
  const [cancelReason, setCancelReason] = useState('');

  // Review state (#122, #123, #124)
  const [decision, setDecision] = useState<'REVIEWED' | 'RETURNED'>('REVIEWED');
  const [reviewFeedback, setReviewFeedback] = useState('');
  const [reviewScore, setReviewScore] = useState(
    task.awardedScore !== null ? String(task.awardedScore) : String(task.maxScore)
  );

  // Score edit state (#124)
  const [editScore, setEditScore] = useState(
    task.awardedScore !== null ? String(task.awardedScore) : ''
  );
  const [editScoreFeedback, setEditScoreFeedback] = useState(
    task.activeEvaluation?.feedback ?? ''
  );

  const [actionBusy, setActionBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  function applyUpdatedTask(updated: SupervisorTaskDetail) {
    setReviewScore(
      updated.awardedScore !== null
        ? String(updated.awardedScore)
        : String(updated.maxScore)
    );
    setEditScore(
      updated.awardedScore !== null ? String(updated.awardedScore) : ''
    );
    setEditScoreFeedback(updated.activeEvaluation?.feedback ?? '');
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
      router.replace('/supervisor/tasks');
    } catch (err) {
      setActionError(getSupervisorErrorMessage(err, 'Failed to delete task.'));
      setActionBusy(false);
    }
  }

  async function handleCancelTask() {
    clearFeedbackBanners();
    setActionBusy(true);
    try {
      const cancelled = await cancelSupervisorTask(task.id, {
        reason: cancelReason.trim() || undefined,
      });
      applyUpdatedTask(cancelled);
      setShowCancelBox(false);
      setCancelReason('');
      setActionSuccess(
        'Task cancelled and excluded from future evaluation scoring.'
      );
    } catch (err) {
      setActionError(getSupervisorErrorMessage(err, 'Failed to cancel task.'));
    } finally {
      setActionBusy(false);
    }
  }

  async function handleReviewSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    clearFeedbackBanners();

    const trimmedFeedback = reviewFeedback.trim();
    if (trimmedFeedback.length < 3) {
      setActionError('Please enter at least 3 characters of review feedback.');
      return;
    }

    let awardedScore: number | undefined;
    if (decision === 'REVIEWED') {
      const parsed = Number(reviewScore);
      if (!Number.isFinite(parsed) || parsed < 0 || parsed > task.maxScore) {
        setActionError(
          `Awarded score must be between 0 and ${task.maxScore}.`
        );
        return;
      }
      awardedScore = parsed;
    }

    setActionBusy(true);
    try {
      const updated = await reviewSupervisorTask(task.id, {
        decision,
        feedback: trimmedFeedback,
        ...(awardedScore !== undefined ? { awardedScore } : {}),
      });
      applyUpdatedTask(updated);
      setReviewFeedback('');
      setActionSuccess(
        decision === 'REVIEWED'
          ? 'Submission approved and task score saved.'
          : 'Submission returned to the student for revision.'
      );
    } catch (err) {
      setActionError(getSupervisorErrorMessage(err, 'Failed to submit review.'));
    } finally {
      setActionBusy(false);
    }
  }

  async function handleScoreEditSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    clearFeedbackBanners();

    const parsed = Number(editScore);
    if (!Number.isFinite(parsed) || parsed < 0 || parsed > task.maxScore) {
      setActionError(`Score must be between 0 and ${task.maxScore}.`);
      return;
    }

    setActionBusy(true);
    try {
      const updated = await updateSupervisorTaskScore(task.id, {
        awardedScore: parsed,
        ...(editScoreFeedback.trim().length >= 3
          ? { feedback: editScoreFeedback.trim() }
          : {}),
      });
      applyUpdatedTask(updated);
      setActionSuccess('Task score updated successfully.');
    } catch (err) {
      setActionError(getSupervisorErrorMessage(err, 'Failed to update score.'));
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
            </Link>{' '}
            &bull; Max Score: {task.maxScore}
            {task.dueDate ? ` • Due: ${formatDate(task.dueDate)}` : ''}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {task.canEdit && (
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
          {task.canHardDelete && (
            <Button
              variant="destructive"
              size="sm"
              isLoading={actionBusy}
              onClick={() => void handleDeleteTask()}
            >
              Delete Mistaken Task
            </Button>
          )}
          {!task.canHardDelete && task.canCancel && (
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
          <Link
            href="/supervisor/tasks"
            className={buttonVariants({ variant: 'outline', size: 'sm' })}
          >
            Back to Tasks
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
          {task.cancelledAt ? ` on ${formatDate(task.cancelledAt)}` : ''} and is
          excluded from score calculations.
          {task.cancelReason ? ` Reason: ${task.cancelReason}` : ''}
        </Alert>
      )}

      {/* Cancel confirmation panel (FR-3.4) */}
      {showCancelBox && task.canCancel && (
        <Card>
          <CardHeader>
            <CardTitle>Cancel Task</CardTitle>
            <CardDescription>
              Cancelled tasks keep submission history for audit but are excluded
              from evaluation scoring.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <Input
              label="Reason for cancellation (optional)"
              placeholder="e.g. Replaced by updated deliverable or created twice"
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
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
            maxScore: task.maxScore,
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

      {/* Instructions & Current Active Evaluation (FR-3.8) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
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

        <Card>
          <CardHeader>
            <CardTitle>Active Task Evaluation</CardTitle>
            <CardDescription>
              At most one active evaluation is kept per task to prevent
              double-counting.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="rounded-lg bg-primary-light p-4">
              <p className="text-xs font-medium uppercase tracking-wide text-primary">
                Awarded Score
              </p>
              <p className="mt-1 text-2xl font-bold text-foreground">
                {task.status === 'CANCELLED'
                  ? 'Excluded'
                  : task.activeEvaluation
                    ? `${task.activeEvaluation.awardedScore} / ${task.maxScore}`
                    : `Not scored yet (0 / ${task.maxScore})`}
              </p>
            </div>

            {task.activeEvaluation && (
              <div className="text-xs text-muted-foreground space-y-1">
                <p className="font-medium text-foreground">Evaluation Feedback</p>
                <p>{task.activeEvaluation.feedback}</p>
                <p>Updated {formatDate(task.activeEvaluation.updatedAt)}</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Review & Scoring Controls (FR-3.6, FR-3.7) */}
      {(task.canReview || task.canEditScore) && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {task.canReview && (
            <Card>
              <form onSubmit={(e) => void handleReviewSubmit(e)}>
                <CardHeader>
                  <CardTitle>Review Latest Submission</CardTitle>
                  <CardDescription>
                    Approve & score this submission or return it for student
                    revision with feedback.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <Select
                    label="Review Decision"
                    value={decision}
                    options={[
                      { value: 'REVIEWED', label: 'Approve & Award Score' },
                      { value: 'RETURNED', label: 'Return for Revision' },
                    ]}
                    onChange={(e) =>
                      setDecision(e.target.value as 'REVIEWED' | 'RETURNED')
                    }
                  />

                  {decision === 'REVIEWED' && (
                    <Input
                      label={`Awarded Score (0 – ${task.maxScore})`}
                      type="number"
                      min={0}
                      max={task.maxScore}
                      step="0.5"
                      required
                      value={reviewScore}
                      onChange={(e) => setReviewScore(e.target.value)}
                    />
                  )}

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
                      placeholder="Write constructive feedback for the student..."
                      value={reviewFeedback}
                      onChange={(e) => setReviewFeedback(e.target.value)}
                      className={cn(
                        'w-full rounded-md border border-border bg-background px-3 py-2',
                        'text-sm text-foreground placeholder:text-muted-foreground',
                        'focus:outline-none focus:ring-2 focus:ring-ring focus:border-transparent'
                      )}
                    />
                  </div>

                  <div className="flex justify-end">
                    <Button
                      type="submit"
                      variant={decision === 'REVIEWED' ? 'primary' : 'secondary'}
                      isLoading={actionBusy}
                    >
                      {decision === 'REVIEWED'
                        ? 'Approve & Save Score'
                        : 'Return for Revision'}
                    </Button>
                  </div>
                </CardContent>
              </form>
            </Card>
          )}

          {task.canEditScore && (
            <Card>
              <form onSubmit={(e) => void handleScoreEditSubmit(e)}>
                <CardHeader>
                  <CardTitle>
                    {task.taskType === 'PROJECT' && !task.activeEvaluation
                      ? 'Grade Final Project'
                      : 'Edit Task Score'}
                  </CardTitle>
                  <CardDescription>
                    {task.taskType === 'PROJECT' && !task.activeEvaluation
                      ? `Assign the student's project mark (0 – ${task.maxScore}) directly while the final Supervisor evaluation remains in DRAFT.`
                      : `Adjust the awarded score (0 – ${task.maxScore}) while the final Supervisor evaluation remains in DRAFT.`}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <Input
                    label={`${task.activeEvaluation ? 'New Awarded Score' : 'Awarded Score'} (0 – ${task.maxScore})`}
                    type="number"
                    min={0}
                    max={task.maxScore}
                    step="0.5"
                    required
                    value={editScore}
                    onChange={(e) => setEditScore(e.target.value)}
                  />
                  <Input
                    label="Score Note / Feedback (Optional)"
                    value={editScoreFeedback}
                    onChange={(e) => setEditScoreFeedback(e.target.value)}
                  />
                  <div className="flex justify-end">
                    <Button type="submit" variant="outline" isLoading={actionBusy}>
                      {task.activeEvaluation ? 'Update Score' : 'Save Project Score'}
                    </Button>
                  </div>
                </CardContent>
              </form>
            </Card>
          )}
        </div>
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

export function SupervisorTaskDetailClient({ taskId }: { taskId: string }) {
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
                  href="/supervisor/tasks"
                  className={buttonVariants({ variant: 'outline', size: 'sm' })}
                >
                  Back to Tasks
                </Link>
              </div>
            </div>
          </Alert>
        )}

        {!isLoading && !error && task && (
          <TaskDetailReviewView
            task={task}
            projects={projects}
            onTaskUpdated={setTask}
          />
        )}
      </div>
    </RoleGuard>
  );
}
