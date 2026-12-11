'use client';

import React, { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { formatDate, formatEnum } from '@/lib/utils';
import type {
  StudentAssignedTaskItem,
  SubmitTaskWorkPayload,
  UploadedTaskAttachmentResult,
} from '../types/student.types';

const MAX_ATTACHMENT_BYTES = 5 * 1024 * 1024;
const ALLOWED_EXTENSIONS = ['.pdf', '.doc', '.docx'];

function isSafeHttpUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

interface TaskSubmissionModalProps {
  task: StudentAssignedTaskItem;
  isSubmitting: boolean;
  onClose: () => void;
  onUploadAttachment: (file: File) => Promise<UploadedTaskAttachmentResult>;
  onSubmitWork: (
    taskId: string,
    payload: SubmitTaskWorkPayload
  ) => Promise<void>;
}

export function TaskSubmissionModal({
  task,
  isSubmitting,
  onClose,
  onUploadAttachment,
  onSubmitWork,
}: TaskSubmissionModalProps) {
  const latestSubmission = task.submissions[0] ?? null;

  const [submissionText, setSubmissionText] = useState<string>(
    task.status === 'RETURNED' && latestSubmission
      ? latestSubmission.submissionText
      : ''
  );
  const [repositoryUrl, setRepositoryUrl] = useState<string>(
    latestSubmission?.repositoryUrl ?? ''
  );
  const [liveDemoUrl, setLiveDemoUrl] = useState<string>(
    latestSubmission?.liveDemoUrl ?? ''
  );
  const [uploadedAttachment, setUploadedAttachment] =
    useState<UploadedTaskAttachmentResult | null>(null);
  const [isUploading, setIsUploading] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleFileChange = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setErrorMessage(null);
    const lowerName = file.name.toLowerCase();
    if (!ALLOWED_EXTENSIONS.some((ext) => lowerName.endsWith(ext))) {
      setErrorMessage(
        'Only .pdf, .doc, and .docx deliverable files are supported.'
      );
      event.target.value = '';
      return;
    }

    if (file.size === 0) {
      setErrorMessage('Uploaded document cannot be empty.');
      event.target.value = '';
      return;
    }

    if (file.size > MAX_ATTACHMENT_BYTES) {
      setErrorMessage('Uploaded document must not exceed 5 MB.');
      event.target.value = '';
      return;
    }

    setIsUploading(true);
    try {
      const saved = await onUploadAttachment(file);
      setUploadedAttachment(saved);
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : 'Failed to upload document.'
      );
      event.target.value = '';
    } finally {
      setIsUploading(false);
    }
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setErrorMessage(null);

    const trimmedNotes = submissionText.trim();
    if (trimmedNotes.length < 5) {
      setErrorMessage('Submission notes must be at least 5 characters.');
      return;
    }
    if (trimmedNotes.length > 5000) {
      setErrorMessage('Submission notes must not exceed 5000 characters.');
      return;
    }

    const trimmedRepo = repositoryUrl.trim();
    if (trimmedRepo && !isSafeHttpUrl(trimmedRepo)) {
      setErrorMessage('Repository URL must start with http:// or https://');
      return;
    }

    const trimmedDemo = liveDemoUrl.trim();
    if (trimmedDemo && !isSafeHttpUrl(trimmedDemo)) {
      setErrorMessage('Live Demo URL must start with http:// or https://');
      return;
    }

    const payload: SubmitTaskWorkPayload = {
      submissionText: trimmedNotes,
      ...(trimmedRepo ? { repositoryUrl: trimmedRepo } : {}),
      ...(trimmedDemo ? { liveDemoUrl: trimmedDemo } : {}),
      ...(uploadedAttachment
        ? {
            attachmentName: uploadedAttachment.attachmentName,
            attachmentUrl: uploadedAttachment.attachmentUrl,
            attachmentMimeType: uploadedAttachment.attachmentMimeType,
            attachmentSizeBytes: uploadedAttachment.attachmentSizeBytes,
          }
        : {}),
    };

    try {
      await onSubmitWork(task.id, payload);
      onClose();
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : 'Failed to submit task work.'
      );
    }
  };

  const nextVersion = task.submissions.length + 1;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="task-submit-title"
    >
      <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-border bg-card p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4 border-b border-border pb-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="outline">{formatEnum(task.taskType)}</Badge>
              {task.projectName && (
                <Badge variant="primary">{task.projectName}</Badge>
              )}
              <Badge variant="secondary">Submission v{nextVersion}</Badge>
            </div>
            <h2
              id="task-submit-title"
              className="mt-2 text-lg font-semibold text-foreground"
            >
              {task.title}
            </h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Max Score: {task.maxScore} pts
              {task.dueDate ? ` · Due ${formatDate(task.dueDate)}` : ''}
            </p>
          </div>
          <Button variant="ghost" size="sm" onClick={onClose}>
            Close
          </Button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="mt-5 space-y-4">
          <div className="rounded-md border border-border bg-muted/40 p-3 text-xs">
            <p className="font-semibold uppercase tracking-wide text-muted-foreground">
              Supervisor Instructions
            </p>
            <p className="mt-1 whitespace-pre-line text-sm text-foreground">
              {task.instructions}
            </p>
          </div>

          {latestSubmission?.supervisorFeedback && (
            <div className="rounded-md border border-secondary bg-secondary-light p-3 text-xs text-secondary-foreground">
              <p className="font-semibold">
                Supervisor Return / Review Feedback (v{latestSubmission.version}):
              </p>
              <p className="mt-1 text-sm">{latestSubmission.supervisorFeedback}</p>
            </div>
          )}

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label
                htmlFor="submissionText"
                className="text-sm font-medium text-foreground"
              >
                Work Summary &amp; Deliverable Notes{' '}
                <span className="text-destructive">*</span>
              </label>
              <span className="text-xs text-muted-foreground">
                {submissionText.length} / 5000
              </span>
            </div>
            <textarea
              id="submissionText"
              rows={4}
              disabled={isSubmitting}
              value={submissionText}
              onChange={(e) => setSubmissionText(e.target.value)}
              placeholder="Describe what you implemented, verified, or fixed for this assigned task..."
              className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label
                htmlFor="repositoryUrl"
                className="text-sm font-medium text-foreground"
              >
                GitHub / Repository URL{' '}
                <span className="text-xs font-normal text-muted-foreground">
                  (Optional)
                </span>
              </label>
              <Input
                id="repositoryUrl"
                type="url"
                disabled={isSubmitting}
                value={repositoryUrl}
                onChange={(e) => setRepositoryUrl(e.target.value)}
                placeholder="https://github.com/..."
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="liveDemoUrl"
                className="text-sm font-medium text-foreground"
              >
                Live Demo / PR URL{' '}
                <span className="text-xs font-normal text-muted-foreground">
                  (Optional)
                </span>
              </label>
              <Input
                id="liveDemoUrl"
                type="url"
                disabled={isSubmitting}
                value={liveDemoUrl}
                onChange={(e) => setLiveDemoUrl(e.target.value)}
                placeholder="https://..."
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="taskAttachmentUpload"
              className="block text-sm font-medium text-foreground"
            >
              Deliverable Attachment{' '}
              <span className="text-xs font-normal text-muted-foreground">
                (Optional · PDF, DOC, DOCX, max 5 MB)
              </span>
            </label>

            {uploadedAttachment ? (
              <div className="flex items-center justify-between rounded-md border border-border bg-muted/40 px-3 py-2 text-xs">
                <div className="min-w-0">
                  <p className="truncate font-medium text-foreground">
                    {uploadedAttachment.attachmentName}
                  </p>
                  <p className="text-muted-foreground">
                    {(uploadedAttachment.attachmentSizeBytes / 1024).toFixed(1)}{' '}
                    KB uploaded
                  </p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  disabled={isSubmitting || isUploading}
                  onClick={() => setUploadedAttachment(null)}
                >
                  Remove
                </Button>
              </div>
            ) : (
              <input
                id="taskAttachmentUpload"
                type="file"
                accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                disabled={isSubmitting || isUploading}
                onChange={(e) => void handleFileChange(e)}
                className="block w-full cursor-pointer rounded-md border border-border bg-background px-3 py-2 text-xs text-foreground file:mr-3 file:rounded file:border-0 file:bg-primary-light file:px-3 file:py-1 file:text-xs file:font-medium file:text-primary"
              />
            )}

            {isUploading && (
              <p className="text-xs text-primary">Uploading attachment...</p>
            )}
          </div>

          {errorMessage && (
            <div
              role="alert"
              className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive"
            >
              {errorMessage}
            </div>
          )}

          <div className="flex items-center justify-end gap-2 border-t border-border pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={isSubmitting || isUploading}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting || isUploading}>
              {isSubmitting
                ? 'Submitting...'
                : task.status === 'RETURNED'
                  ? 'Resubmit Work'
                  : 'Submit Deliverable'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
