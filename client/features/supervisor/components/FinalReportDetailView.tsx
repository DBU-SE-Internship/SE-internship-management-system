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
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { cn, formatDate, formatEnum } from '@/lib/utils';
import { getSupervisorErrorMessage } from '../api/supervisor.api';
import { useSupervisorFinalReportDetail } from '../hooks/useSupervisorFinalReports';
import type {
  DbuEmployAgainDecision,
  DbuOverallExperienceRating,
  DbuProjectRating,
  SaveFinalReportDraftPayload,
  SubmitFinalReportPayload,
  SupervisorFinalReportDetail,
} from '../types/supervisor.types';

const OVERALL_RATING_OPTIONS: Array<{
  value: DbuOverallExperienceRating;
  label: string;
}> = [
  { value: 'EXCELLENT', label: 'Excellent' },
  { value: 'GOOD', label: 'Good' },
  { value: 'AVERAGE', label: 'Average' },
  { value: 'UNSATISFACTORY', label: 'Unsatisfactory' },
];

const PROJECT_RATING_OPTIONS: Array<{
  value: DbuProjectRating;
  label: string;
}> = [
  { value: 'EXCELLENT', label: 'Excellent' },
  { value: 'VERY_GOOD', label: 'V.good' },
  { value: 'GOOD', label: 'Good' },
  { value: 'SATISFACTORY', label: 'Satisfactory' },
  { value: 'FAIL', label: 'Fail' },
];

const EMPLOY_AGAIN_OPTIONS: Array<{
  value: DbuEmployAgainDecision;
  label: string;
}> = [
  { value: 'YES', label: 'Yes — Would employ again' },
  { value: 'MAYBE', label: 'Maybe — Depends on role' },
  { value: 'NO', label: 'No' },
];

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
  organizationBenefit: z
    .string()
    .trim()
    .min(10, 'Describe how the intern benefited your organization (min 10 chars).')
    .max(3000),
  strengths: z
    .string()
    .trim()
    .min(10, 'Strengths must be at least 10 characters.')
    .max(3000),
  areasForImprovement: z.string().trim().max(3000),
  functionalArea: z
    .string()
    .trim()
    .min(2, 'Specify the functional area where the intern worked.')
    .max(250),
  functionalAreaStrengths: z
    .string()
    .trim()
    .min(10, 'Comment on strengths for this functional area (min 10 chars).')
    .max(3000),
  overallExperienceRating: z.enum(
    ['EXCELLENT', 'GOOD', 'AVERAGE', 'UNSATISFACTORY'],
    { message: 'Select an overall experience rating.' }
  ),
  observedDevelopment: z
    .string()
    .trim()
    .min(10, 'Describe observed skill/knowledge development (min 10 chars).')
    .max(3000),
  completedProjectsSummary: z
    .string()
    .trim()
    .min(10, 'Describe the project(s) completed by the intern (min 10 chars).')
    .max(4000),
  projectRating: z.enum(
    ['EXCELLENT', 'VERY_GOOD', 'GOOD', 'SATISFACTORY', 'FAIL'],
    { message: 'Select a rating for the completed project(s).' }
  ),
  wouldEmployAgain: z.enum(['YES', 'NO', 'MAYBE'], {
    message: 'Select whether you would employ this student again.',
  }),
  employAgainReason: z.string().trim().max(2000),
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
      organizationBenefit: detail.dbuAssessment.organizationBenefit,
      strengths: detail.strengths,
      areasForImprovement: detail.areasForImprovement,
      functionalArea: detail.dbuAssessment.functionalArea,
      functionalAreaStrengths: detail.dbuAssessment.functionalAreaStrengths,
      overallExperienceRating:
        detail.dbuAssessment.overallExperienceRating ?? 'GOOD',
      observedDevelopment: detail.dbuAssessment.observedDevelopment,
      completedProjectsSummary: detail.dbuAssessment.completedProjectsSummary,
      projectRating: detail.dbuAssessment.projectRating ?? 'GOOD',
      wouldEmployAgain: detail.dbuAssessment.wouldEmployAgain ?? 'YES',
      employAgainReason: detail.dbuAssessment.employAgainReason,
      recommendation: detail.recommendation,
    },
  });

  const isLocked = !detail.canEdit;

  const handleSaveDraftClick = async () => {
    setFeedback(null);
    setIsSavingDraft(true);
    try {
      const v = getValues();
      await onSaveDraft({
        completionSummary: v.completionSummary,
        tasksOverview: v.tasksOverview,
        attendanceOverview: v.attendanceOverview,
        strengths: v.strengths,
        areasForImprovement: v.areasForImprovement,
        recommendation: v.recommendation,
        dbuAssessment: {
          organizationBenefit: v.organizationBenefit,
          functionalArea: v.functionalArea,
          functionalAreaStrengths: v.functionalAreaStrengths,
          overallExperienceRating: v.overallExperienceRating,
          observedDevelopment: v.observedDevelopment,
          completedProjectsSummary: v.completedProjectsSummary,
          projectRating: v.projectRating,
          wouldEmployAgain: v.wouldEmployAgain,
          employAgainReason: v.employAgainReason,
        },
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
        dbuAssessment: {
          organizationBenefit: values.organizationBenefit,
          functionalArea: values.functionalArea,
          functionalAreaStrengths: values.functionalAreaStrengths,
          overallExperienceRating: values.overallExperienceRating,
          observedDevelopment: values.observedDevelopment,
          completedProjectsSummary: values.completedProjectsSummary,
          projectRating: values.projectRating,
          wouldEmployAgain: values.wouldEmployAgain,
          employAgainReason: values.employAgainReason,
        },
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

  const textareaClass = (hasError: boolean) =>
    cn(
      'w-full rounded-md border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:opacity-60',
      hasError
        ? 'border-destructive focus:ring-destructive'
        : 'border-border focus:ring-ring'
    );

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-4 md:p-6">
      <div className="flex flex-wrap items-center justify-between gap-4 print:hidden">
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

        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => window.print()}
          >
            Print DBU Comments Form
          </Button>
          <Link
            href={`/supervisor/evaluations/${encodeURIComponent(detail.studentId)}`}
            className={buttonVariants({ variant: 'outline', size: 'sm' })}
          >
            Monthly Evaluations
          </Link>
        </div>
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
      <div className="grid gap-4 sm:grid-cols-3 print:hidden">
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
              DBU Evaluation Grade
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
        <Card className="print:border-0 print:shadow-none">
          <CardHeader className="border-b border-border">
            <CardTitle className="text-lg">
              Overall Comments and Recommendation 
            </CardTitle>
            <CardDescription>
              Student: <strong>{detail.studentName}</strong> ({detail.studentIdentifier}) &bull;{' '}
              Company: <strong>{detail.companyName}</strong> &bull; Supervisor:{' '}
              <strong>{detail.supervisorName}</strong>
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-6 pt-5">
            {/* Q1 */}
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-foreground">
                1. Describe the ways in which the intern&apos;s performance
                benefited your organization.{' '}
                <span className="text-destructive">*</span>
              </label>
              <textarea
                rows={3}
                disabled={isLocked}
                placeholder="Explain tangible contributions, deliverables, or operational value added..."
                className={textareaClass(Boolean(errors.organizationBenefit))}
                {...register('organizationBenefit')}
              />
              {errors.organizationBenefit && (
                <p className="text-xs text-destructive">
                  {errors.organizationBenefit.message}
                </p>
              )}
            </div>

            {/* Q2 */}
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-foreground">
                  2a. Intern&apos;s key strengths{' '}
                  <span className="text-destructive">*</span>
                </label>
                <textarea
                  rows={3}
                  disabled={isLocked}
                  placeholder="Technical strengths, teamwork, reliability, and communication..."
                  className={textareaClass(Boolean(errors.strengths))}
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
                  2b. Areas the intern needs to improve
                </label>
                <textarea
                  rows={3}
                  disabled={isLocked}
                  placeholder="Recommended skills, habits, or engineering practices to strengthen..."
                  className={textareaClass(Boolean(errors.areasForImprovement))}
                  {...register('areasForImprovement')}
                />
                {errors.areasForImprovement && (
                  <p className="text-xs text-destructive">
                    {errors.areasForImprovement.message}
                  </p>
                )}
              </div>
            </div>

            {/* Q3 */}
            <div className="space-y-3 rounded-lg border border-border bg-muted/20 p-4">
              <Input
                label="3. Functional area where the intern was occupied"
                required
                disabled={isLocked}
                error={errors.functionalArea?.message}
                placeholder="e.g., Backend Engineering, Full-Stack Web Development, QA & Testing..."
                {...register('functionalArea')}
              />
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-foreground">
                  Comment on the intern&apos;s strengths for this functional
                  area <span className="text-destructive">*</span>
                </label>
                <textarea
                  rows={2}
                  disabled={isLocked}
                  placeholder="Assess how suited the student is for this functional role..."
                  className={textareaClass(
                    Boolean(errors.functionalAreaStrengths)
                  )}
                  {...register('functionalAreaStrengths')}
                />
                {errors.functionalAreaStrengths && (
                  <p className="text-xs text-destructive">
                    {errors.functionalAreaStrengths.message}
                  </p>
                )}
              </div>
            </div>

            {/* Q4 */}
            <Select
              label="4. Overall, how do you rate your experience with this intern?"
              required
              disabled={isLocked}
              options={OVERALL_RATING_OPTIONS}
              error={errors.overallExperienceRating?.message}
              {...register('overallExperienceRating')}
            />

            {/* Q5 */}
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-foreground">
                5. What development have you observed in the intern&apos;s
                skills, knowledge, personal and/or professional performance?{' '}
                <span className="text-destructive">*</span>
              </label>
              <textarea
                rows={3}
                disabled={isLocked}
                placeholder="Describe growth from the start of the internship to completion..."
                className={textareaClass(Boolean(errors.observedDevelopment))}
                {...register('observedDevelopment')}
              />
              {errors.observedDevelopment && (
                <p className="text-xs text-destructive">
                  {errors.observedDevelopment.message}
                </p>
              )}
            </div>

            {/* Q6 */}
            <div className="space-y-3 rounded-lg border border-border bg-muted/20 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-sm font-medium text-foreground">
                  6. What project(s) did the intern complete?{' '}
                  <span className="text-destructive">*</span>
                </label>
                {!isLocked && detail.autoGeneratedProjectsSummary && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() =>
                      setValue(
                        'completedProjectsSummary',
                        detail.autoGeneratedProjectsSummary,
                        { shouldValidate: true }
                      )
                    }
                  >
                    Auto-fill from Deliverables
                  </Button>
                )}
              </div>
              <textarea
                rows={3}
                disabled={isLocked}
                placeholder="Describe the project(s) or modules delivered during the internship..."
                className={textareaClass(
                  Boolean(errors.completedProjectsSummary)
                )}
                {...register('completedProjectsSummary')}
              />
              {errors.completedProjectsSummary && (
                <p className="text-xs text-destructive">
                  {errors.completedProjectsSummary.message}
                </p>
              )}
              <Select
                label="Completed Project(s) Rating"
                required
                disabled={isLocked}
                options={PROJECT_RATING_OPTIONS}
                error={errors.projectRating?.message}
                {...register('projectRating')}
              />
            </div>

            {/* Q7 */}
            <div className="grid gap-4 md:grid-cols-2">
              <Select
                label="7. If the opportunity arose, would you employ this student again?"
                required
                disabled={isLocked}
                options={EMPLOY_AGAIN_OPTIONS}
                error={errors.wouldEmployAgain?.message}
                {...register('wouldEmployAgain')}
              />
              <Input
                label="Re-employment / Hiring Note (optional)"
                disabled={isLocked}
                error={errors.employAgainReason?.message}
                placeholder="Optional hiring context or readiness note..."
                {...register('employAgainReason')}
              />
            </div>

            {/* Executive Completion Summary & Auto-Assembled Overviews for Dept Head */}
            <div className="space-y-4 border-t border-border pt-5">
              <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
                Placement Execution Summary (For Department Head &amp; Defense
                Review)
              </h3>

              <div className="space-y-1.5">
                <label className="text-sm font-medium text-foreground">
                  Completion Summary <span className="text-destructive">*</span>
                </label>
                <textarea
                  rows={3}
                  disabled={isLocked}
                  placeholder="Executive completion summary for the Department Head..."
                  className={textareaClass(Boolean(errors.completionSummary))}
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
                  rows={2}
                  disabled={isLocked}
                  className={textareaClass(Boolean(errors.tasksOverview))}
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
                  rows={2}
                  disabled={isLocked}
                  className={textareaClass(Boolean(errors.attendanceOverview))}
                  {...register('attendanceOverview')}
                />
                {errors.attendanceOverview && (
                  <p className="text-xs text-destructive">
                    {errors.attendanceOverview.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-medium text-foreground">
                  Final Recommendation Statement{' '}
                  <span className="text-destructive">*</span>
                </label>
                <textarea
                  rows={2}
                  disabled={isLocked}
                  placeholder="Final recommendation regarding internship completion and defense readiness..."
                  className={textareaClass(Boolean(errors.recommendation))}
                  {...register('recommendation')}
                />
                {errors.recommendation && (
                  <p className="text-xs text-destructive">
                    {errors.recommendation.message}
                  </p>
                )}
              </div>
            </div>

            {/* Print-only signature footer */}
            <div className="hidden justify-between pt-8 text-sm print:flex">
              <div>
                <p>Supervisor Signature: ___________________________</p>
                <p className="mt-4">Company Stamp: ___________________________</p>
              </div>
              <div>
                <p>Date: ________________________</p>
              </div>
            </div>
          </CardContent>

          {!isLocked && (
            <CardFooter className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4 print:hidden">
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
        <PageLoader message="Assembling DBU Final Internship Report..." />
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
