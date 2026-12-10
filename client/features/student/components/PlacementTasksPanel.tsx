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
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { formatDate, formatEnum } from '@/lib/utils';
import type {
  StudentPlacementTaskItem,
  StudentTaskStatus,
  StudentTaskType,
  UpdateStudentTaskProgressPayload,
} from '../types/student.types';

const STATUS_VARIANTS: Record<StudentTaskStatus, BadgeVariant> = {
  PENDING: 'warning',
  IN_PROGRESS: 'primary',
  SUBMITTED: 'secondary',
  COMPLETED: 'success',
};

const TYPE_OPTIONS = [
  { value: '', label: 'All Task Types' },
  { value: 'WORKPLACE', label: 'Workplace Tasks (Supervisor)' },
  { value: 'ACADEMIC_REVIEW', label: 'Academic Review Tasks (Mentor)' },
];

const STATUS_OPTIONS = [
  { value: '', label: 'All Statuses' },
  { value: 'PENDING', label: 'Pending' },
  { value: 'IN_PROGRESS', label: 'In Progress' },
  { value: 'SUBMITTED', label: 'Submitted' },
  { value: 'COMPLETED', label: 'Completed' },
];

function isValidUrl(url: string): boolean {
  if (url.startsWith('/api/')) return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

interface PlacementTasksPanelProps {
  tasks: StudentPlacementTaskItem[];
  typeFilter: StudentTaskType | undefined;
  statusFilter: StudentTaskStatus | undefined;
  searchQuery: string;
  referenceNowMs: number;
  updatingTaskId: string | null;
  onTypeFilterChange: (value?: StudentTaskType) => void;
  onStatusFilterChange: (value?: StudentTaskStatus) => void;
  onSearchChange: (value: string) => void;
  onUpdateProgress: (
    taskId: string,
    payload: UpdateStudentTaskProgressPayload
  ) => Promise<StudentPlacementTaskItem>;
}

export function PlacementTasksPanel({
  tasks,
  typeFilter,
  statusFilter,
  searchQuery,
  referenceNowMs,
  updatingTaskId,
  onTypeFilterChange,
  onStatusFilterChange,
  onSearchChange,
  onUpdateProgress,
}: PlacementTasksPanelProps) {
  const [submittingTask, setSubmittingTask] =
    useState<StudentPlacementTaskItem | null>(null);
  const [studentNote, setStudentNote] = useState<string>('');
  const [attachmentUrl, setAttachmentUrl] = useState<string>('');
  const [actionError, setActionError] = useState<string | null>(null);

  const openSubmitDialog = (task: StudentPlacementTaskItem) => {
    setSubmittingTask(task);
    setStudentNote(task.studentNote ?? '');
    setAttachmentUrl(task.attachmentUrl ?? '');
    setActionError(null);
  };

  const handleStartTask = async (taskId: string) => {
    setActionError(null);
    try {
      await onUpdateProgress(taskId, { status: 'IN_PROGRESS' });
    } catch (error) {
      setActionError(
        error instanceof Error
          ? error.message
          : 'Unable to mark task as in progress.'
      );
    }
  };

  const handleSubmitCompletion = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!submittingTask) return;
    setActionError(null);

    const trimmedNote = studentNote.trim();
    if (trimmedNote.length < 5) {
      setActionError('Completion note must be at least 5 characters.');
      return;
    }

    const trimmedUrl = attachmentUrl.trim();
    if (submittingTask.requiresArtifact && !trimmedUrl) {
      setActionError('An artifact URL is required for this task.');
      return;
    }
    if (trimmedUrl && !isValidUrl(trimmedUrl)) {
      setActionError(
        'Artifact URL must be a valid http(s):// URL or internal file path.'
      );
      return;
    }

    try {
      await onUpdateProgress(submittingTask.id, {
        status: 'SUBMITTED',
        studentNote: trimmedNote,
        ...(trimmedUrl ? { attachmentUrl: trimmedUrl } : {}),
      });
      setSubmittingTask(null);
    } catch (error) {
      setActionError(
        error instanceof Error ? error.message : 'Failed to submit task.'
      );
    }
  };

  return (
    <div className="space-y-4">
      <div className="grid gap-3 rounded-lg border border-border bg-card p-4 md:grid-cols-3">
        <Input
          aria-label="Search assigned tasks"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search title, description, or assigner..."
        />
        <Select
          aria-label="Filter by task type"
          options={TYPE_OPTIONS}
          value={typeFilter ?? ''}
          onChange={(e) =>
            onTypeFilterChange(
              (e.target.value || undefined) as StudentTaskType | undefined
            )
          }
        />
        <Select
          aria-label="Filter by task status"
          options={STATUS_OPTIONS}
          value={statusFilter ?? ''}
          onChange={(e) =>
            onStatusFilterChange(
              (e.target.value || undefined) as StudentTaskStatus | undefined
            )
          }
        />
      </div>

      {actionError && !submittingTask && (
        <div
          role="alert"
          className="rounded-md border border-destructive/30 bg-destructive/10 px-4 py-3 text-xs text-destructive"
        >
          {actionError}
        </div>
      )}

      {tasks.length === 0 ? (
        <Card>
          <CardContent className="p-6">
            <EmptyState
              title="No Assigned Placement or Academic Tasks"
              description={
                typeFilter || statusFilter || searchQuery.trim()
                  ? 'No tasks match your current filters.'
                  : 'Tasks assigned by your Academic Mentor or Industry Supervisor will appear here.'
              }
            />
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {tasks.map((task) => {
            const isOverdue =
              Boolean(task.dueDate) &&
              (task.status === 'PENDING' || task.status === 'IN_PROGRESS') &&
              new Date(task.dueDate as string).getTime() < referenceNowMs;
            const isBusy = updatingTaskId === task.id;

            return (
              <Card key={task.id}>
                <CardHeader className="border-b border-border pb-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge
                          variant={
                            task.taskType === 'ACADEMIC_REVIEW'
                              ? 'primary'
                              : 'secondary'
                          }
                        >
                          {task.taskType === 'ACADEMIC_REVIEW'
                            ? 'Academic Review'
                            : 'Workplace Task'}
                        </Badge>
                        <Badge variant={STATUS_VARIANTS[task.status]}>
                          {formatEnum(task.status)}
                        </Badge>
                        {task.requiresArtifact && (
                          <Badge variant="outline">Artifact URL Required</Badge>
                        )}
                      </div>

                      <CardTitle className="pt-1 text-base">
                        {task.title}
                      </CardTitle>
                      <CardDescription className="text-xs">
                        Assigned by:{' '}
                        <span className="font-medium text-foreground">
                          {task.assignedByName}
                        </span>{' '}
                        ({formatEnum(task.assignedByRole)})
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
                  </div>
                </CardHeader>

                <CardContent className="space-y-3 pt-4 text-xs">
                  <p className="whitespace-pre-line rounded-md bg-muted/40 p-3 text-sm text-foreground">
                    {task.description}
                  </p>

                  {task.studentNote && (
                    <div className="rounded-md border border-border bg-background p-3">
                      <p className="font-semibold uppercase tracking-wide text-muted-foreground">
                        Your Completion Note
                      </p>
                      <p className="mt-1 text-sm text-foreground">
                        {task.studentNote}
                      </p>
                    </div>
                  )}

                  {task.attachmentUrl && (
                    <div>
                      <a
                        href={task.attachmentUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="font-medium text-primary hover:underline"
                      >
                        View Submitted Artifact Link ({task.attachmentUrl})
                      </a>
                    </div>
                  )}
                </CardContent>

                <CardFooter className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-muted/20 py-3">
                  <span className="text-xs text-muted-foreground">
                    {task.status === 'PENDING'
                      ? 'Start this task to mark it In Progress.'
                      : task.status === 'IN_PROGRESS'
                        ? 'Submit your completion note and artifact URL when ready.'
                        : task.status === 'SUBMITTED'
                          ? 'Submitted — awaiting reviewer confirmation.'
                          : 'Completed.'}
                  </span>

                  <div className="flex items-center gap-2">
                    {task.status === 'PENDING' && (
                      <Button
                        size="sm"
                        disabled={isBusy}
                        onClick={() => void handleStartTask(task.id)}
                      >
                        {isBusy ? 'Updating...' : 'Mark In Progress'}
                      </Button>
                    )}

                    {task.status === 'IN_PROGRESS' && (
                      <Button
                        size="sm"
                        variant="secondary"
                        disabled={isBusy}
                        onClick={() => openSubmitDialog(task)}
                      >
                        Submit Completion
                      </Button>
                    )}
                  </div>
                </CardFooter>
              </Card>
            );
          })}
        </div>
      )}

      {submittingTask && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="task-progress-modal-title"
        >
          <div className="w-full max-w-lg rounded-xl border border-border bg-card p-6 shadow-xl">
            <div className="flex items-start justify-between gap-3 border-b border-border pb-3">
              <div>
                <h2
                  id="task-progress-modal-title"
                  className="text-lg font-semibold text-foreground"
                >
                  Submit Task Completion
                </h2>
                <p className="text-xs text-muted-foreground">
                  {submittingTask.title}
                </p>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setSubmittingTask(null)}
              >
                Close
              </Button>
            </div>

            <form
              onSubmit={(e) => void handleSubmitCompletion(e)}
              className="mt-4 space-y-4"
            >
              <div className="space-y-1.5">
                <label
                  htmlFor="completionNote"
                  className="text-sm font-medium text-foreground"
                >
                  Completion Note <span className="text-destructive">*</span>
                </label>
                <textarea
                  id="completionNote"
                  rows={4}
                  value={studentNote}
                  onChange={(e) => setStudentNote(e.target.value)}
                  placeholder="Summarize the completed work or academic review deliverables..."
                  className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="artifactUrl"
                  className="text-sm font-medium text-foreground"
                >
                  Artifact / Deliverable URL{' '}
                  {submittingTask.requiresArtifact ? (
                    <span className="text-destructive">*</span>
                  ) : (
                    <span className="text-xs font-normal text-muted-foreground">
                      (Optional)
                    </span>
                  )}
                </label>
                <Input
                  id="artifactUrl"
                  value={attachmentUrl}
                  onChange={(e) => setAttachmentUrl(e.target.value)}
                  placeholder="https://github.com/... or https://..."
                />
              </div>

              {actionError && (
                <div
                  role="alert"
                  className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive"
                >
                  {actionError}
                </div>
              )}

              <div className="flex justify-end gap-2 border-t border-border pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setSubmittingTask(null)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={updatingTaskId === submittingTask.id}
                >
                  {updatingTaskId === submittingTask.id
                    ? 'Submitting...'
                    : 'Mark as Submitted'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
