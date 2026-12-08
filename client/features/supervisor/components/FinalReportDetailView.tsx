'use client';

import { useState } from 'react';
import Link from 'next/link';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { RoleGuard } from '@/components/auth/role-guard';
import { Alert } from '@/components/feedback/alert';
import { EmptyState } from '@/components/feedback/empty-state';
import { PageLoader } from '@/components/feedback/loading-spinner';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { formatDate, formatEnum } from '@/lib/utils';
import { getSupervisorErrorMessage } from '../api/supervisor.api';
import { useSupervisorFinalReportDetail } from '../hooks/useSupervisorFinalReports';
import type {
  SaveFinalReportDraftPayload,
  SubmitFinalReportPayload,
  SupervisorFinalReportDetail,
} from '../types/supervisor.types';

const finalReportFormSchema = z.object({
  completionSummary: z
    .string()
    .trim()
    .min(20, 'Completion summary must be at least 20 characters.')
    .max(5000),
  tasksOverview: z
    .string()
    .trim()
    .min(10, 'Tasks overview must be at least 10 characters.')
    .max(4000),
  attendanceOverview: z
    .string()
    .trim()
    .min(10, 'Attendance overview must be at least 10 characters.')
    .max(4000),
  strengths: z
    .string()
    .trim()
    .min(10, 'Strengths must be at least 10 characters.')
    .max(3000),
  areasForImprovement: z.string().trim().max(3000),
  recommendation: z
    .string()
    .trim()
    .min(10, 'Recommendation must be at least 10 characters.')
    .max(3000),
});

type FinalReportFormValues = z.infer<typeof finalReportFormSchema>;

interface FinalReportEditorProps {
  detail: SupervisorFinalReportDetail;
  onSaveDraft: (
    payload: SaveFinalReportDraftPayload
  ) => Promise<SupervisorFinalReportDetail>;
  onSubmitFinal: (
    payload: SubmitFinalReportPayload
  ) => Promise<SupervisorFinalReportDetail>;
}

function FinalReportEditorForm({
  detail,
  onSaveDraft,
  onSubmitFinal,
}: Readonly<FinalReportEditorProps>) {
  const [feedback, setFeedback] = useState<{
    variant: 'success' | 'error';
    message: string;
  } | null>(null);
  const [isSavingDraft, setIsSavingDraft] = useState(false);
  const [isSubmittingFinal, setIsSubmittingFinal] = useState(false);

  const {
    register,
    handleSubmit,
    getValues,
    setValue,
    formState: { errors },
  } = useForm<FinalReportFormValues>({
    resolver: zodResolver(finalReportFormSchema),
    defaultValues: {
      completionSummary: detail.completionSummary,
      tasksOverview: detail.tasksOverview,
      attendanceOverview: detail.attendanceOverview,
      strengths: detail.strengths,
      areasForImprovement: detail.areasForImprovement,
      recommendation: detail.recommendation,
    },
  });

  const isLocked = !detail.canEdit;

  const handleSaveDraftClick = async () => {
    setFeedback(null);
    setIsSavingDraft(true);
    try {
      const current = getValues();
      await onSaveDraft({
        completionSummary: current.completionSummary,
        tasksOverview: current.tasksOverview,
        attendanceOverview: current.attendanceOverview,
        strengths: current.strengths,
        areasForImprovement: current.areasForImprovement,
        recommendation: current.recommendation,
      });
      setFeedback({
        variant: 'success',
        message: 'Final report draft saved.',
      });
    } catch (err: unknown) {
      setFeedback({
        variant: 'error',
        message: getSupervisorErrorMessage(
          err,
          'Could not save final report draft.'
        ),
      });
    } finally {
      setIsSavingDraft(false);
    }
  };

  const handleFinalSubmit = async (values: FinalReportFormValues) => {
    setFeedback(null);
    setIsSubmittingFinal(true);
    try {
      await onSubmitFinal({
        completionSummary: values.completionSummary,
        tasksOverview: values.tasksOverview,
        attendanceOverview: values.attendanceOverview,
        strengths: values.strengths,
        areasForImprovement: values.areasForImprovement,
        recommendation: values.recommendation,
      });
      setFeedback({
        variant: 'success',
        message:
          'Final internship report submitted to the Department Head and locked.',
      });
    } catch (err: unknown) {
      setFeedback({
        variant: 'error',
        message: getSupervisorErrorMessage(
          err,
          'Could not submit final internship report.'
        ),
      });
    } finally {
      setIsSubmittingFinal(false);
    }
  };

  const textareaClass =
    'w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring disabled:cursor-not-allowed disabled:opacity-60';

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-4 md:p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            href="/supervisor/reports"
            className="text-xs font-medium text-primary hover:underline"
          >
            &larr; Back to Final Reports
          </Link>
          <div className="mt-1 flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              {detail.studentName}
            </h1>
            <Badge
              variant={
                detail.status === 'SUBMITTED'
                  ? 'success'
                  : detail.status === 'DRAFT'
                    ? 'warning'
                    : 'outline'
              }
            >
              {formatEnum(detail.status)}
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground">
            {detail.studentIdentifier} &bull; {detail.studentDepartment} &bull;{' '}
            {detail.companyName}
            {detail.advisorName ? ` • Advisor: ${detail.advisorName}` : ''}
          </p>
        </div>

        <Link
          href={`/supervisor/students/${encodeURIComponent(detail.studentId)}`}
          className={buttonVariants({ variant: 'outline', size: 'sm' })}
        >
          View Student Profile
        </Link>
      </div>

      {detail.status === 'SUBMITTED' && (
        <Alert variant="info" title="Submitted & Locked">
          This Final Internship Report was submitted on{' '}
          {detail.submittedAt ? formatDate(detail.submittedAt) : 'record'} and
          is now visible to the Department Head in read-only mode.
        </Alert>
      )}

      {feedback && <Alert variant={feedback.variant}>{feedback.message}</Alert>}

      {/* Pre-built Live Metrics Cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="pt-4">
            <p className="text-xs font-medium text-muted-foreground">
              Tasks &amp; Scoring
            </p>
            <p className="mt-1 text-xl font-bold text-foreground tabular-nums">
              {detail.metrics.reviewedTasksCount} /{' '}
              {detail.metrics.activeTasksCount} reviewed
            </p>
            <p className="text-xs text-muted-foreground tabular-nums">
              {detail.metrics.totalAwardedPoints} /{' '}
              {detail.metrics.totalMaxPoints} raw points
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <p className="text-xs font-medium text-muted-foreground">
              Supervisor Evaluation
            </p>
            <p className="mt-1 text-xl font-bold text-primary tabular-nums">
              {detail.metrics.evaluationPercentage !== null
                ? `${detail.metrics.evaluationPercentage.toFixed(2)}%`
                : 'Not graded'}
            </p>
            <p className="text-xs text-muted-foreground">
              Status: {formatEnum(detail.metrics.evaluationStatus)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <p className="text-xs font-medium text-muted-foreground">
              Attendance Record
            </p>
            <p className="mt-1 text-xl font-bold text-foreground tabular-nums">
              {detail.metrics.attendanceRate.toFixed(1)}% rate
            </p>
            <p className="text-xs text-muted-foreground tabular-nums">
              {detail.metrics.presentDays} present &bull;{' '}
              {detail.metrics.absentDays} absent ({detail.metrics.attendanceDaysRecorded}{' '}
              days)
            </p>
          </CardContent>
        </Card>
      </div>

      <form onSubmit={(e) => void handleSubmit(handleFinalSubmit)(e)}>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              Final Internship Report Details
            </CardTitle>
            <CardDescription>
              You can save a draft at any time. Submitting locks the report and
              makes it visible to the Department Head.
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-5">
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-foreground">
                Completion Summary <span className="text-destructive">*</span>
              </label>
              <textarea
                rows={4}
                disabled={isLocked}
                placeholder="Summarize the intern's overall internship scope, deliverables, and workplace integration..."
                className={textareaClass}
                {...register('completionSummary')}
              />
              {errors.completionSummary && (
                <p className="text-xs text-destructive">
                  {errors.completionSummary.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-sm font-medium text-foreground">
                  Tasks &amp; Performance Overview{' '}
                  <span className="text-destructive">*</span>
                </label>
                {!isLocked && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() =>
                      setValue(
                        'tasksOverview',
                        detail.autoGeneratedTasksOverview,
                        { shouldValidate: true }
                      )
                    }
                  >
                    Auto-fill from Live Tasks
                  </Button>
                )}
              </div>
              <textarea
                rows={3}
                disabled={isLocked}
                className={textareaClass}
                {...register('tasksOverview')}
              />
              {errors.tasksOverview && (
                <p className="text-xs text-destructive">
                  {errors.tasksOverview.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-sm font-medium text-foreground">
                  Attendance &amp; Punctuality Overview{' '}
                  <span className="text-destructive">*</span>
                </label>
                {!isLocked && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() =>
                      setValue(
                        'attendanceOverview',
                        detail.autoGeneratedAttendanceOverview,
                        { shouldValidate: true }
                      )
                    }
                  >
                    Auto-fill from Live Attendance
                  </Button>
                )}
              </div>
              <textarea
                rows={3}
                disabled={isLocked}
                className={textareaClass}
                {...register('attendanceOverview')}
              />
              {errors.attendanceOverview && (
                <p className="text-xs text-destructive">
                  {errors.attendanceOverview.message}
                </p>
              )}
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-foreground">
                  Key Strengths <span className="text-destructive">*</span>
                </label>
                <textarea
                  rows={4}
                  disabled={isLocked}
                  placeholder="Technical strengths, teamwork, reliability, and communication..."
                  className={textareaClass}
                  {...register('strengths')}
                />
                {errors.strengths && (
                  <p className="text-xs text-destructive">
                    {errors.strengths.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-medium text-foreground">
                  Areas for Improvement
                </label>
                <textarea
                  rows={4}
                  disabled={isLocked}
                  placeholder="Growth areas or skills recommended for further development..."
                  className={textareaClass}
                  {...register('areasForImprovement')}
                />
                {errors.areasForImprovement && (
                  <p className="text-xs text-destructive">
                    {errors.areasForImprovement.message}
                  </p>
                )}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-sm font-medium text-foreground">
                Supervisor Recommendation{' '}
                <span className="text-destructive">*</span>
              </label>
              <textarea
                rows={3}
                disabled={isLocked}
                placeholder="Final recommendation regarding internship completion and readiness for defense..."
                className={textareaClass}
                {...register('recommendation')}
              />
              {errors.recommendation && (
                <p className="text-xs text-destructive">
                  {errors.recommendation.message}
                </p>
              )}
            </div>
          </CardContent>

          {!isLocked && (
            <CardFooter className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
              <span className="text-xs text-muted-foreground">
                {detail.updatedAt
                  ? `Last saved ${formatDate(detail.updatedAt)}`
                  : 'Not saved yet'}
              </span>
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="outline"
                  isLoading={isSavingDraft}
                  disabled={isSubmittingFinal}
                  onClick={() => void handleSaveDraftClick()}
                >
                  Save Draft
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  isLoading={isSubmittingFinal}
                  disabled={isSavingDraft}
                >
                  Submit &amp; Lock Final Report
                </Button>
              </div>
            </CardFooter>
          )}
        </Card>
      </form>
    </div>
  );
}

export function FinalReportDetailClient({
  studentId,
}: Readonly<{ studentId: string }>) {
  const {
    detail,
    isLoading,
    error,
    refresh,
    saveDraft,
    submitFinalReport,
  } = useSupervisorFinalReportDetail(studentId);

  return (
    <RoleGuard allowedRoles={['SUPERVISOR']}>
      {isLoading ? (
        <PageLoader message="Assembling final internship report..." />
      ) : error ? (
        <div className="mx-auto max-w-3xl p-6">
          <Alert variant="error">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span>{error}</span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void refresh()}
              >
                Retry
              </Button>
            </div>
          </Alert>
        </div>
      ) : !detail ? (
        <div className="mx-auto max-w-3xl p-6">
          <EmptyState
            title="Student placement not found"
            description="Could not locate an active or completed placement for this student."
          />
        </div>
      ) : (
        <FinalReportEditorForm
          key={`${detail.studentId}-${detail.status}-${detail.updatedAt ?? 'new'}`}
          detail={detail}
          onSaveDraft={saveDraft}
          onSubmitFinal={submitFinalReport}
        />
      )}
    </RoleGuard>
  );
}
