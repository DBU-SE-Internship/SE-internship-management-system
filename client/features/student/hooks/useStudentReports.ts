'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  downloadWeeklyReportTemplatePdf,
  fetchStudentFeedbackOverview,
  fetchStudentReportContext,
  fetchStudentReports,
  resubmitStudentReportRequest,
  submitStudentReportRequest,
  uploadStudentReportFile,
} from '../api/student.api';
import type {
  ReportStatus,
  ReportType,
  ResubmitReportPayload,
  StudentFeedbackSummary,
  StudentReportContext,
  StudentReportItem,
  SubmitReportPayload,
  UploadedReportFileResult,
  WeeklyLogFieldsPayload,
} from '../types/student.types';

export function useStudentReports() {
  const [context, setContext] = useState<StudentReportContext | null>(null);
  const [reports, setReports] = useState<StudentReportItem[]>([]);
  const [feedbackSummary, setFeedbackSummary] =
    useState<StudentFeedbackSummary | null>(null);
  const [typeFilter, setTypeFilter] = useState<ReportType | undefined>(undefined);
  const [statusFilter, setStatusFilter] = useState<ReportStatus | undefined>(
    undefined
  );
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [refreshCounter, setRefreshCounter] = useState<number>(0);

  useEffect(() => {
    let active = true;

    async function loadAll() {
      try {
        const [ctx, list, feedback] = await Promise.all([
          fetchStudentReportContext(),
          fetchStudentReports({
            reportType: typeFilter,
            status: statusFilter,
          }),
          fetchStudentFeedbackOverview(),
        ]);

        if (!active) return;
        setContext(ctx);
        setReports(list);
        setFeedbackSummary(feedback);
        setErrorMessage(null);
      } catch (error) {
        if (!active) return;
        const message =
          error instanceof Error
            ? error.message
            : 'Unable to load internship reports and feedback.';
        setErrorMessage(message);
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }

    void loadAll();
    return () => {
      active = false;
    };
  }, [typeFilter, statusFilter, refreshCounter]);

  const refresh = useCallback(() => {
    setIsLoading(true);
    setRefreshCounter((prev) => prev + 1);
  }, []);

  const uploadReportFile = useCallback(
    async (file: File): Promise<UploadedReportFileResult> => {
      return uploadStudentReportFile(file);
    },
    []
  );

  const submitReport = useCallback(
    async (payload: SubmitReportPayload): Promise<StudentReportItem> => {
      setIsSubmitting(true);
      try {
        const created = await submitStudentReportRequest(payload);
        setRefreshCounter((prev) => prev + 1);
        return created;
      } finally {
        setIsSubmitting(false);
      }
    },
    []
  );

  const resubmitReport = useCallback(
    async (
      reportId: string,
      payload: ResubmitReportPayload
    ): Promise<StudentReportItem> => {
      setIsSubmitting(true);
      try {
        const updated = await resubmitStudentReportRequest(reportId, payload);
        setRefreshCounter((prev) => prev + 1);
        return updated;
      } finally {
        setIsSubmitting(false);
      }
    },
    []
  );

  const exportWeeklyTemplatePdf = useCallback(
    async (
      payload: WeeklyLogFieldsPayload & {
        weekNumber?: number;
        title?: string;
        summary?: string;
      }
    ): Promise<void> => {
      const blob = await downloadWeeklyReportTemplatePdf(payload);
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `DBU-Weekly-Report-${
        payload.weekNumber ? `Week-${payload.weekNumber}` : 'Template'
      }.pdf`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
    },
    []
  );

  return {
    context,
    reports,
    feedbackSummary,
    typeFilter,
    statusFilter,
    isLoading,
    isSubmitting,
    errorMessage,
    setTypeFilter,
    setStatusFilter,
    uploadReportFile,
    submitReport,
    resubmitReport,
    exportWeeklyTemplatePdf,
    refresh,
  };
}
