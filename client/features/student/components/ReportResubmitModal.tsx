'use client';

import React, { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { formatDate, formatEnum } from '@/lib/utils';
import type {
  ResubmitReportPayload,
  StudentReportItem,
  UploadedReportFileResult,
  WeeklyLogFieldsPayload,
} from '../types/student.types';
import { ReportFileUploadField } from './ReportFileUploadField';
import { WeeklyActivityFields } from './WeeklyActivityFields';

interface ReportResubmitModalProps {
  report: StudentReportItem;
  isSubmitting: boolean;
  onClose: () => void;
  onUploadFile: (file: File) => Promise<UploadedReportFileResult>;
  onResubmit: (
    reportId: string,
    payload: ResubmitReportPayload
  ) => Promise<void>;
}

export function ReportResubmitModal({
  report,
  isSubmitting,
  onClose,
  onUploadFile,
  onResubmit,
}: ReportResubmitModalProps) {
  const [title, setTitle] = useState<string>(report.title);
  const [summary, setSummary] = useState<string>(report.summary);
  const [weeklyLogs, setWeeklyLogs] = useState<WeeklyLogFieldsPayload>({
    weekStartDate: report.weekStartDate
      ? report.weekStartDate.slice(0, 10)
      : '',
    weekEndDate: report.weekEndDate ? report.weekEndDate.slice(0, 10) : '',
    mondayActivity: report.mondayActivity ?? '',
    tuesdayActivity: report.tuesdayActivity ?? '',
    wednesdayActivity: report.wednesdayActivity ?? '',
    thursdayActivity: report.thursdayActivity ?? '',
    fridayActivity: report.fridayActivity ?? '',
    saturdayActivity: report.saturdayActivity ?? '',
    sundayActivity: report.sundayActivity ?? '',
  });
  const [uploadedFile, setUploadedFile] =
    useState<UploadedReportFileResult | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setErrorMessage(null);

    if (title.trim().length < 3) {
      setErrorMessage('Report title must be at least 3 characters.');
      return;
    }
    if (summary.trim().length < 10) {
      setErrorMessage('Abstract / summary must be at least 10 characters.');
      return;
    }
    if (!uploadedFile) {
      setErrorMessage(
        'Please upload a revised PDF, PNG, or JPG/JPEG file before resubmitting.'
      );
      return;
    }

    try {
      await onResubmit(report.id, {
        title: title.trim(),
        summary: summary.trim(),
        fileUrl: uploadedFile.fileUrl,
        fileName: uploadedFile.originalName,
        ...(report.reportType === 'WEEKLY' ? weeklyLogs : {}),
      });
      onClose();
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : 'Failed to resubmit revised report.'
      );
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="resubmit-modal-title"
    >
      <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-border bg-card p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4 border-b border-border pb-4">
          <div>
            <h2
              id="resubmit-modal-title"
              className="text-lg font-semibold text-foreground"
            >
              Submit Revised Report (v{report.currentVersion + 1})
            </h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Previous submissions (v1–v{report.currentVersion}) will remain
              preserved in version history.
            </p>
          </div>
          <Button variant="ghost" size="sm" onClick={onClose}>
            Close
          </Button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="mt-5 space-y-4">
          {report.comments.length > 0 && (
            <div className="space-y-2 rounded-lg border border-border bg-muted/40 p-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Reviewer Revision Notes
              </p>
              <div className="space-y-2">
                {report.comments.map((comment) => (
                  <div
                    key={comment.id}
                    className="rounded-md bg-background p-2.5 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-foreground">
                        {comment.authorName}{' '}
                        <Badge variant="outline">
                          {formatEnum(comment.authorRole)}
                        </Badge>
                      </span>
                      <span className="text-muted-foreground">
                        {formatDate(comment.createdAt)}
                      </span>
                    </div>
                    <p className="mt-1 text-foreground">{comment.comment}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="space-y-1.5">
            <label
              htmlFor="reviseTitle"
              className="text-sm font-medium text-foreground"
            >
              Revised Report Title <span className="text-destructive">*</span>
            </label>
            <Input
              id="reviseTitle"
              disabled={isSubmitting}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="reviseSummary"
              className="text-sm font-medium text-foreground"
            >
              Revised {report.reportType === 'WEEKLY' ? 'Abstract' : 'Summary'}{' '}
              <span className="text-destructive">*</span>
            </label>
            <textarea
              id="reviseSummary"
              rows={3}
              disabled={isSubmitting}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>

          {report.reportType === 'WEEKLY' && (
            <WeeklyActivityFields
              values={weeklyLogs}
              onChange={setWeeklyLogs}
              disabled={isSubmitting}
            />
          )}

          <ReportFileUploadField
            id="reviseFileUpload"
            label="Upload Revised Document"
            maxSizeMb={10}
            uploadedFile={uploadedFile}
            disabled={isSubmitting}
            onUploaded={setUploadedFile}
            onUploadFile={onUploadFile}
          />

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
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? 'Resubmitting...' : 'Resubmit Revised Report'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
