'use client';

import Link from 'next/link';
import React, { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import type {
  ReportType,
  StudentReportContext,
  SubmitReportPayload,
  UploadedReportFileResult,
  WeeklyLogFieldsPayload,
} from '../types/student.types';
import { ReportFileUploadField } from './ReportFileUploadField';
import { WeeklyActivityFields } from './WeeklyActivityFields';

interface ReportSubmissionFormProps {
  context: StudentReportContext | null;
  isSubmitting: boolean;
  onUploadFile: (file: File) => Promise<UploadedReportFileResult>;
  onExportWeeklyPdf: (
    payload: WeeklyLogFieldsPayload & {
      weekNumber?: number;
      title?: string;
      summary?: string;
    }
  ) => Promise<void>;
  onSubmitReport: (payload: SubmitReportPayload) => Promise<void>;
}

const REPORT_TYPES: Array<{ value: ReportType; label: string }> = [
  { value: 'WEEKLY', label: 'Weekly Internship Report' },
  { value: 'INTERIM', label: 'Interim Report' },
  { value: 'FINAL', label: 'Final Internship Report' },
];

const EMPTY_WEEKLY_LOGS: WeeklyLogFieldsPayload = {
  weekStartDate: '',
  weekEndDate: '',
  mondayActivity: '',
  tuesdayActivity: '',
  wednesdayActivity: '',
  thursdayActivity: '',
  fridayActivity: '',
  saturdayActivity: '',
  sundayActivity: '',
};

export function ReportSubmissionForm({
  context,
  isSubmitting,
  onUploadFile,
  onExportWeeklyPdf,
  onSubmitReport,
}: ReportSubmissionFormProps) {
  const [reportType, setReportType] = useState<ReportType>('WEEKLY');
  const [weekNumber, setWeekNumber] = useState<string>('1');
  const [title, setTitle] = useState<string>('Week 1 Internship Report');
  const [summary, setSummary] = useState<string>('');
  const [weeklyLogs, setWeeklyLogs] =
    useState<WeeklyLogFieldsPayload>(EMPTY_WEEKLY_LOGS);
  const [uploadedFile, setUploadedFile] =
    useState<UploadedReportFileResult | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isExportingPdf, setIsExportingPdf] = useState<boolean>(false);

  const canSubmit = Boolean(context?.canSubmitReport);

  const handleTypeChange = (nextType: ReportType) => {
    setReportType(nextType);
    setFormError(null);
    setSuccessMessage(null);
    if (nextType === 'WEEKLY') {
      const parsedWeek = Number(weekNumber) || 1;
      setTitle(`Week ${parsedWeek} Internship Report`);
    } else if (nextType === 'INTERIM') {
      setTitle('Interim Internship Progress Report');
    } else {
      setTitle('Final Internship Report');
    }
  };

  const handleExportTemplatePdf = async () => {
    setFormError(null);
    setIsExportingPdf(true);
    try {
      await onExportWeeklyPdf({
        weekNumber: Number(weekNumber) || undefined,
        title: title.trim() || undefined,
        summary: summary.trim() || undefined,
        ...weeklyLogs,
      });
    } catch (error) {
      setFormError(
        error instanceof Error
          ? error.message
          : 'Failed to export weekly report template PDF.'
      );
    } finally {
      setIsExportingPdf(false);
    }
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setFormError(null);
    setSuccessMessage(null);

    if (!canSubmit) {
      setFormError(
        'You need an active internship placement before submitting reports.'
      );
      return;
    }

    const trimmedTitle = title.trim();
    if (trimmedTitle.length < 3) {
      setFormError('Report title must be at least 3 characters.');
      return;
    }

    const trimmedSummary = summary.trim();
    if (trimmedSummary.length < 10) {
      setFormError('Abstract / summary must be at least 10 characters.');
      return;
    }

    let parsedWeek: number | undefined;
    if (reportType === 'WEEKLY') {
      parsedWeek = Number(weekNumber);
      if (!Number.isInteger(parsedWeek) || parsedWeek < 1 || parsedWeek > 52) {
        setFormError('Please enter a valid week number between 1 and 52.');
        return;
      }
      if (
        weeklyLogs.weekStartDate &&
        weeklyLogs.weekEndDate &&
        weeklyLogs.weekEndDate < weeklyLogs.weekStartDate
      ) {
        setFormError('Week end date cannot be earlier than week start date.');
        return;
      }
    }

    if (!uploadedFile) {
      setFormError('Please upload your report document in PDF or DOCX format.');
      return;
    }

    try {
      await onSubmitReport({
        reportType,
        weekNumber: parsedWeek,
        title: trimmedTitle,
        summary: trimmedSummary,
        fileUrl: uploadedFile.fileUrl,
        fileName: uploadedFile.originalName,
        ...(reportType === 'WEEKLY' ? weeklyLogs : {}),
      });

      setSummary('');
      setWeeklyLogs(EMPTY_WEEKLY_LOGS);
      setUploadedFile(null);
      setSuccessMessage('Internship report submitted successfully.');
    } catch (error) {
      setFormError(
        error instanceof Error
          ? error.message
          : 'Failed to submit internship report.'
      );
    }
  };

  return (
    <Card>
      <CardHeader className="border-b border-border pb-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle className="text-lg">Submit Internship Report</CardTitle>
            <CardDescription>
              Submit your Weekly, Interim, or Final internship report in PDF or
              DOCX format (max 5 MB).
            </CardDescription>
          </div>
          <Badge variant={canSubmit ? 'success' : 'warning'}>
            {canSubmit ? 'Placement Active' : 'Active Placement Required'}
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="pt-5">
        {!canSubmit && (
          <div className="mb-5 flex flex-col gap-2 rounded-lg border border-secondary bg-secondary-light p-4 text-xs text-secondary-foreground sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <p className="font-semibold">
                Active Internship Placement Required to Submit
              </p>
              <p>
                Your account does not have an assigned or active placement yet,
                so submitting to the department is disabled. You can still type
                your Weekly Report draft below and export it as a PDF template.
              </p>
            </div>
            <Link href="/student/placement" className="shrink-0">
              <Button type="button" size="sm" variant="outline">
                Check My Placement
              </Button>
            </Link>
          </div>
        )}

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-5">
          <div className="flex flex-wrap gap-2">
            {REPORT_TYPES.map((item) => (
              <Button
                key={item.value}
                type="button"
                size="sm"
                variant={reportType === item.value ? 'primary' : 'outline'}
                onClick={() => handleTypeChange(item.value)}
              >
                {item.label}
              </Button>
            ))}
          </div>

          {reportType === 'WEEKLY' && (
            <div className="space-y-4 rounded-lg border border-border bg-muted/20 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
                <div>
                  <h3 className="text-sm font-bold uppercase tracking-wide text-foreground">
                    Weekly Internship Report Template
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    Debre Birhan University · Department of{' '}
                    {context?.department === 'SE'
                      ? 'Software Engineering'
                      : context?.department ?? 'Software Engineering'}
                  </p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={isExportingPdf}
                  onClick={() => void handleExportTemplatePdf()}
                >
                  {isExportingPdf
                    ? 'Generating PDF...'
                    : 'Export Filled Template PDF'}
                </Button>
              </div>

              <div className="grid gap-3 rounded-md border border-border bg-background p-3 text-xs sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <p className="text-muted-foreground">Name of student</p>
                  <p className="font-semibold text-foreground">
                    {context?.studentName || 'Authenticated Student'}
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground">Student ID No.</p>
                  <p className="font-semibold text-foreground">
                    {context?.studentIdentifier || 'N/A'}
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground">Mentor&apos;s name</p>
                  <p className="font-semibold text-foreground">
                    {context?.mentorName || 'Pending Mentor Assignment'}
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground">Department</p>
                  <p className="font-semibold text-foreground">
                    {context?.department === 'SE'
                      ? 'Software Engineering'
                      : context?.department ?? 'Software Engineering'}
                  </p>
                </div>
              </div>

              <div className="rounded-md border border-dashed border-border bg-background/80 p-3 text-xs text-muted-foreground">
                <p className="font-semibold text-foreground">
                  To be filled out by the department (Read-Only):
                </p>
                <div className="mt-1.5 grid gap-2 sm:grid-cols-3">
                  <span>Submission date: Recorded automatically on submit</span>
                  <span>Accepted by mentor: Pending Mentor Review</span>
                  <span>Comments: Shown in report feedback after review</span>
                </div>
              </div>
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-3">
            {reportType === 'WEEKLY' && (
              <div className="space-y-1.5">
                <label
                  htmlFor="weekNumber"
                  className="text-sm font-medium text-foreground"
                >
                  Week No. <span className="text-destructive">*</span>
                </label>
                <Input
                  id="weekNumber"
                  type="number"
                  min={1}
                  max={52}
                  disabled={isSubmitting}
                  value={weekNumber}
                  onChange={(e) => {
                    setWeekNumber(e.target.value);
                    if (reportType === 'WEEKLY' && e.target.value) {
                      setTitle(`Week ${e.target.value} Internship Report`);
                    }
                  }}
                />
              </div>
            )}

            <div
              className={`space-y-1.5 ${
                reportType === 'WEEKLY' ? 'sm:col-span-2' : 'sm:col-span-3'
              }`}
            >
              <label
                htmlFor="reportTitle"
                className="text-sm font-medium text-foreground"
              >
                Report Title <span className="text-destructive">*</span>
              </label>
              <Input
                id="reportTitle"
                disabled={isSubmitting}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Enter report title..."
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label
                htmlFor="reportSummary"
                className="text-sm font-medium text-foreground"
              >
                {reportType === 'WEEKLY' ? 'Abstract' : 'Summary'}{' '}
                <span className="text-destructive">*</span>
              </label>
              <span className="text-xs text-muted-foreground">
                {summary.length} / 4000
              </span>
            </div>
            <textarea
              id="reportSummary"
              rows={3}
              disabled={isSubmitting}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder={
                reportType === 'WEEKLY'
                  ? 'Write a concise abstract summarizing your key engineering tasks, learning outcomes, and progress for this week...'
                  : 'Provide an executive summary of your internship progress and deliverables...'
              }
              className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>

          {reportType === 'WEEKLY' && (
            <WeeklyActivityFields
              values={weeklyLogs}
              onChange={setWeeklyLogs}
              disabled={isSubmitting}
            />
          )}

          <ReportFileUploadField
            id="reportFileUpload"
            label="Upload Report Document"
            uploadedFile={uploadedFile}
            disabled={!canSubmit || isSubmitting}
            onUploaded={setUploadedFile}
            onUploadFile={onUploadFile}
          />

          {formError && (
            <div
              role="alert"
              className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive"
            >
              {formError}
            </div>
          )}

          {successMessage && (
            <div className="rounded-md border border-border bg-primary-light px-3 py-2 text-xs font-medium text-primary">
              {successMessage}
            </div>
          )}

          <div className="flex justify-end border-t border-border pt-4">
            <Button type="submit" disabled={!canSubmit || isSubmitting}>
              {isSubmitting ? 'Submitting Report...' : 'Submit Report'}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
