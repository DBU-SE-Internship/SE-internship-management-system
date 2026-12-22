'use client';

import { useState } from 'react';
import Link from 'next/link';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';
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
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { cn, formatDate, formatEnum } from '@/lib/utils';
import {
  downloadSupervisorFinalReportPdf,
  getSupervisorErrorMessage,
} from '../api/supervisor.api';
import { SUPERVISOR_INPUT_LIMITS } from '../constants/supervisor-input-limits';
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

const RATING_BADGE_VARIANT: Record<string, BadgeVariant> = {
  EXCELLENT: 'success',
  VERY_GOOD: 'success',
  GOOD: 'primary',
  YES: 'success',
  AVERAGE: 'warning',
  SATISFACTORY: 'warning',
  MAYBE: 'warning',
  UNSATISFACTORY: 'destructive',
  FAIL: 'destructive',
  NO: 'destructive',
};

const finalReportFormSchema = z.object({
  completionSummary: z
    .string()
    .trim()
    .min(
      SUPERVISOR_INPUT_LIMITS.completionSummaryMin,
      `Completion summary must be at least ${SUPERVISOR_INPUT_LIMITS.completionSummaryMin} characters.`
    )
    .max(
      SUPERVISOR_INPUT_LIMITS.completionSummaryMax,
      `Completion summary must not exceed ${SUPERVISOR_INPUT_LIMITS.completionSummaryMax} characters.`
    ),
  tasksOverview: z
    .string()
    .trim()
    .min(
      SUPERVISOR_INPUT_LIMITS.tasksOverviewMin,
      `Tasks overview must be at least ${SUPERVISOR_INPUT_LIMITS.tasksOverviewMin} characters.`
    )
    .max(
      SUPERVISOR_INPUT_LIMITS.tasksOverviewMax,
      `Tasks overview must not exceed ${SUPERVISOR_INPUT_LIMITS.tasksOverviewMax} characters.`
    ),
  attendanceOverview: z
    .string()
    .trim()
    .min(
      SUPERVISOR_INPUT_LIMITS.attendanceOverviewMin,
      `Attendance overview must be at least ${SUPERVISOR_INPUT_LIMITS.attendanceOverviewMin} characters.`
    )
    .max(
      SUPERVISOR_INPUT_LIMITS.attendanceOverviewMax,
      `Attendance overview must not exceed ${SUPERVISOR_INPUT_LIMITS.attendanceOverviewMax} characters.`
    ),
  organizationBenefit: z
    .string()
    .trim()
    .min(
      SUPERVISOR_INPUT_LIMITS.organizationBenefitMin,
      `Describe how the intern benefited your organization (min ${SUPERVISOR_INPUT_LIMITS.organizationBenefitMin} chars).`
    )
    .max(
      SUPERVISOR_INPUT_LIMITS.organizationBenefitMax,
      `Response must not exceed ${SUPERVISOR_INPUT_LIMITS.organizationBenefitMax} characters.`
    ),
  strengths: z
    .string()
    .trim()
    .min(
      SUPERVISOR_INPUT_LIMITS.strengthsMin,
      `Strengths must be at least ${SUPERVISOR_INPUT_LIMITS.strengthsMin} characters.`
    )
    .max(
      SUPERVISOR_INPUT_LIMITS.strengthsMax,
      `Strengths must not exceed ${SUPERVISOR_INPUT_LIMITS.strengthsMax} characters.`
    ),
  areasForImprovement: z
    .string()
    .trim()
    .max(
      SUPERVISOR_INPUT_LIMITS.areasForImprovementMax,
      `Areas for improvement must not exceed ${SUPERVISOR_INPUT_LIMITS.areasForImprovementMax} characters.`
    ),
  functionalArea: z
    .string()
    .trim()
    .min(
      SUPERVISOR_INPUT_LIMITS.functionalAreaMin,
      'Specify the functional area where the intern worked.'
    )
    .max(
      SUPERVISOR_INPUT_LIMITS.functionalAreaMax,
      `Functional area must not exceed ${SUPERVISOR_INPUT_LIMITS.functionalAreaMax} characters.`
    ),
  functionalAreaStrengths: z
    .string()
    .trim()
    .min(
      SUPERVISOR_INPUT_LIMITS.functionalAreaStrengthsMin,
      `Comment on strengths for this functional area (min ${SUPERVISOR_INPUT_LIMITS.functionalAreaStrengthsMin} chars).`
    )
    .max(
      SUPERVISOR_INPUT_LIMITS.functionalAreaStrengthsMax,
      `Response must not exceed ${SUPERVISOR_INPUT_LIMITS.functionalAreaStrengthsMax} characters.`
    ),
  overallExperienceRating: z.enum(
    ['EXCELLENT', 'GOOD', 'AVERAGE', 'UNSATISFACTORY'],
    { message: 'Select an overall experience rating.' }
  ),
  observedDevelopment: z
    .string()
    .trim()
    .min(
      SUPERVISOR_INPUT_LIMITS.observedDevelopmentMin,
      `Describe observed skill/knowledge development (min ${SUPERVISOR_INPUT_LIMITS.observedDevelopmentMin} chars).`
    )
    .max(
      SUPERVISOR_INPUT_LIMITS.observedDevelopmentMax,
      `Response must not exceed ${SUPERVISOR_INPUT_LIMITS.observedDevelopmentMax} characters.`
    ),
  completedProjectsSummary: z
    .string()
    .trim()
    .min(
      SUPERVISOR_INPUT_LIMITS.completedProjectsSummaryMin,
      `Describe the project(s) completed by the intern (min ${SUPERVISOR_INPUT_LIMITS.completedProjectsSummaryMin} chars).`
    )
    .max(
      SUPERVISOR_INPUT_LIMITS.completedProjectsSummaryMax,
      `Completed projects summary must not exceed ${SUPERVISOR_INPUT_LIMITS.completedProjectsSummaryMax} characters.`
    ),
  projectRating: z.enum(
    ['EXCELLENT', 'VERY_GOOD', 'GOOD', 'SATISFACTORY', 'FAIL'],
    { message: 'Select a rating for the completed project(s).' }
  ),
  wouldEmployAgain: z.enum(['YES', 'NO', 'MAYBE'], {
    message: 'Select whether you would employ this student again.',
  }),
  employAgainReason: z
    .string()
    .trim()
    .max(
      SUPERVISOR_INPUT_LIMITS.employAgainReasonMax,
      `Hiring note must not exceed ${SUPERVISOR_INPUT_LIMITS.employAgainReasonMax} characters.`
    ),
  recommendation: z
    .string()
    .trim()
    .min(
      SUPERVISOR_INPUT_LIMITS.recommendationMin,
      `Recommendation must be at least ${SUPERVISOR_INPUT_LIMITS.recommendationMin} characters.`
    )
    .max(
      SUPERVISOR_INPUT_LIMITS.recommendationMax,
      `Recommendation must not exceed ${SUPERVISOR_INPUT_LIMITS.recommendationMax} characters.`
    ),
});

const FINAL_REPORT_DRAFT_MAX_LIMITS: Array<{
  field: keyof FinalReportFormValues;
  max: number;
  label: string;
}> = [
  {
    field: 'completionSummary',
    max: SUPERVISOR_INPUT_LIMITS.completionSummaryMax,
    label: 'Completion summary',
  },
  {
    field: 'tasksOverview',
    max: SUPERVISOR_INPUT_LIMITS.tasksOverviewMax,
    label: 'Tasks overview',
  },
  {
    field: 'attendanceOverview',
    max: SUPERVISOR_INPUT_LIMITS.attendanceOverviewMax,
    label: 'Attendance overview',
  },
  {
    field: 'organizationBenefit',
    max: SUPERVISOR_INPUT_LIMITS.organizationBenefitMax,
    label: 'Organization benefit answer',
  },
  {
    field: 'strengths',
    max: SUPERVISOR_INPUT_LIMITS.strengthsMax,
    label: 'Strengths',
  },
  {
    field: 'areasForImprovement',
    max: SUPERVISOR_INPUT_LIMITS.areasForImprovementMax,
    label: 'Areas for improvement',
  },
  {
    field: 'functionalArea',
    max: SUPERVISOR_INPUT_LIMITS.functionalAreaMax,
    label: 'Functional area',
  },
  {
    field: 'functionalAreaStrengths',
    max: SUPERVISOR_INPUT_LIMITS.functionalAreaStrengthsMax,
    label: 'Functional area strengths',
  },
  {
    field: 'observedDevelopment',
    max: SUPERVISOR_INPUT_LIMITS.observedDevelopmentMax,
    label: 'Observed development',
  },
  {
    field: 'completedProjectsSummary',
    max: SUPERVISOR_INPUT_LIMITS.completedProjectsSummaryMax,
    label: 'Completed projects summary',
  },
  {
    field: 'employAgainReason',
    max: SUPERVISOR_INPUT_LIMITS.employAgainReasonMax,
    label: 'Hiring note',
  },
  {
    field: 'recommendation',
    max: SUPERVISOR_INPUT_LIMITS.recommendationMax,
    label: 'Recommendation',
  },
];

type FinalReportFormValues = z.infer<typeof finalReportFormSchema>;

function QuestionNumberBadge({ label }: Readonly<{ label: string }>) {
  return (
    <span className="inline-flex h-5 min-w-[26px] items-center justify-center rounded-md bg-primary-light px-1.5 text-[11px] font-bold text-primary">
      {label}
    </span>
  );
}

function RatingPillGroup<T extends string>({
  label,
  required,
  value,
  options,
  error,
  disabled,
  onChange,
}: Readonly<{
  label: string;
  required?: boolean;
  value: T;
  options: ReadonlyArray<{ value: T; label: string }>;
  error?: string;
  disabled?: boolean;
  onChange: (next: T) => void;
}>) {
  return (
    <div className="space-y-2">
      <p className="text-sm font-medium text-foreground">
        {label} {required && <span className="text-destructive">*</span>}
      </p>
      <div className="flex flex-wrap gap-2">
        {options.map((opt) => {
          const isSelected = value === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              disabled={disabled}
              aria-pressed={isSelected}
              onClick={() => onChange(opt.value)}
              className={cn(
                'rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60',
                isSelected
                  ? 'border-primary bg-primary text-primary-foreground shadow-xs'
                  : 'border-border bg-background text-muted-foreground hover:bg-muted hover:text-foreground'
              )}
            >
              {opt.label}
            </button>
          );
        })}
      </div>
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}

function LockedAnswerBlock({
  qLabel,
  title,
  answer,
  badge,
}: Readonly<{
  qLabel: string;
  title: string;
  answer: string;
  badge?: { label: string; variant: BadgeVariant };
}>) {
  return (
    <div className="space-y-1.5 rounded-lg border border-border bg-muted/20 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <QuestionNumberBadge label={qLabel} />
          <h4 className="text-sm font-semibold text-foreground">{title}</h4>
        </div>
        {badge && <Badge variant={badge.variant}>{badge.label}</Badge>}
      </div>
      <p className="whitespace-pre-wrap text-sm leading-relaxed text-foreground/90">
        {answer || '—'}
      </p>
    </div>
  );
}

function LockedFinalReportDocumentView({
  detail,
}: Readonly<{ detail: SupervisorFinalReportDetail }>) {
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const dbu = detail.dbuAssessment;

  const reportRef = detail.reportId
    ? `DBU/SEIMS/${detail.academicYear}/${detail.reportId.slice(-6).toUpperCase()}`
    : `DBU/SEIMS/${detail.academicYear}/FINAL`;

  const unexcused = detail.attendanceSummary.totalAbsentWithoutPermission;

  const handleDownloadPdf = async () => {
    setIsDownloadingPdf(true);
    setDownloadError(null);
    try {
      const { blob, fileName } = await downloadSupervisorFinalReportPdf(
        detail.studentId
      );
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = fileName;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
    } catch (err: unknown) {
      setDownloadError(
        getSupervisorErrorMessage(err, 'Could not download Final Report PDF.')
      );
    } finally {
      setIsDownloadingPdf(false);
    }
  };

  return (
    <div className="space-y-6">
      {downloadError && (
        <Alert variant="error" className="print:hidden">
          {downloadError}
        </Alert>
      )}

      {/* Action Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-3 print:hidden">
        <div className="text-xs text-muted-foreground">
          Submitted &amp; locked on{' '}
          <strong className="text-foreground">
            {detail.submittedAt ? formatDate(detail.submittedAt) : 'record'}
          </strong>{' '}
          &bull; Sent to Department Head 
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => window.print()}
          >
            Print Report
          </Button>
          <Button
            type="button"
            variant="primary"
            size="sm"
            isLoading={isDownloadingPdf}
            onClick={() => void handleDownloadPdf()}
          >
            Download PDF
          </Button>
        </div>
      </div>

      {/* PAGE 1: Header + Placement Info + 1. Attendance Summary + 2. Evaluation Summary */}
      <Card className="overflow-hidden border-t-4 border-t-primary bg-card print:border print:shadow-none">
        <CardHeader className="space-y-3 border-b border-border bg-muted/15 pb-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-widest text-primary">
                Debre Berhan University &bull; College of Computing
              </p>
              <CardTitle className="mt-0.5 text-xl font-bold text-foreground">
                Final Internship Evaluation &amp; Attendance Report
              </CardTitle>
              <CardDescription className="mt-0.5">
                Official 4-Month Attendance &amp; Overall Performance Summary
              </CardDescription>
            </div>
            <div className="flex flex-col items-end gap-1">
              <Badge variant="success">FINAL &bull; SUBMITTED TO HEAD</Badge>
              <span className="text-[11px] font-medium text-muted-foreground tabular-nums">
                Report ID: {reportRef} &bull; Page 1 of 2
              </span>
            </div>
          </div>

          <div className="grid divide-y divide-border rounded-xl border border-border bg-background/90 text-xs lg:grid-cols-3 lg:divide-x lg:divide-y-0">
            <div className="space-y-1.5 p-3.5">
              <p className="font-bold uppercase tracking-wide text-primary">
                Student Information
              </p>
              <div className="grid grid-cols-[88px_1fr] gap-y-1">
                <span className="text-muted-foreground">Name:</span>
                <span className="font-medium text-foreground">
                  {detail.studentName}
                </span>
                <span className="text-muted-foreground">Student ID:</span>
                <span className="font-medium text-foreground tabular-nums">
                  {detail.studentIdentifier}
                </span>
                <span className="text-muted-foreground">Department:</span>
                <span className="font-medium text-foreground">
                  {detail.studentDepartment}
                </span>
                <span className="text-muted-foreground">AY / Batch:</span>
                <span className="font-medium text-foreground">
                  {detail.academicYear} ({detail.batch})
                </span>
              </div>
            </div>

            <div className="space-y-1.5 p-3.5">
              <p className="font-bold uppercase tracking-wide text-primary">
                Company / Organization
              </p>
              <div className="grid grid-cols-[88px_1fr] gap-y-1">
                <span className="text-muted-foreground">Company:</span>
                <span className="font-medium text-foreground">
                  {detail.companyName}
                </span>
                <span className="text-muted-foreground">Sector:</span>
                <span className="font-medium text-foreground">
                  {detail.companySector}
                </span>
                <span className="text-muted-foreground">Address:</span>
                <span className="font-medium text-foreground">
                  {detail.companyAddress}
                </span>
                <span className="text-muted-foreground">Period:</span>
                <span className="font-medium text-foreground tabular-nums">
                  {formatDate(detail.placementStartDate)} &ndash;{' '}
                  {formatDate(detail.placementEndDate)}
                </span>
              </div>
            </div>

            <div className="space-y-1.5 p-3.5">
              <p className="font-bold uppercase tracking-wide text-primary">
                Supervisor Information
              </p>
              <div className="grid grid-cols-[88px_1fr] gap-y-1">
                <span className="text-muted-foreground">Supervisor:</span>
                <span className="font-medium text-foreground">
                  {detail.supervisorName}
                </span>
                {detail.supervisorIdentifier && (
                  <>
                    <span className="text-muted-foreground">Supervisor ID:</span>
                    <span className="font-medium text-foreground tabular-nums">
                      {detail.supervisorIdentifier}
                    </span>
                  </>
                )}
                {(detail.supervisorPhoneNumber || detail.supervisorEmail) && (
                  <>
                    <span className="text-muted-foreground">Contact:</span>
                    <span className="font-medium text-foreground">
                      {detail.supervisorPhoneNumber && (
                        <span className="block tabular-nums">
                          {detail.supervisorPhoneNumber}
                        </span>
                      )}
                      {detail.supervisorEmail && (
                        <span className="block break-all text-muted-foreground">
                          {detail.supervisorEmail}
                        </span>
                      )}
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-6 pt-5">
          {/* 1. 4-Month Workplace Attendance Summary */}
          <section className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold uppercase tracking-wide text-primary">
                1. Workplace Attendance Summary
              </h3>
              <Badge
                variant={
                  unexcused > 5
                    ? 'destructive'
                    : unexcused === 5
                      ? 'warning'
                      : 'success'
                }
                className="tabular-nums"
              >
                Unexcused Absences: {unexcused} /{' '}
                {detail.attendanceSummary.absenceLimit}
              </Badge>
            </div>

            <div className="overflow-x-auto rounded-lg border border-border">
              <table className="w-full border-collapse text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/50 text-xs font-semibold text-foreground">
                    <th className="px-3 py-2.5">Month</th>
                    <th className="px-3 py-2.5 text-center">Working Days</th>
                    <th className="px-3 py-2.5 text-center">
                      Absent w/ Permission (Excused)
                    </th>
                    <th className="px-3 py-2.5 text-center">
                      Absent w/o Permission
                    </th>
                    <th className="px-3 py-2.5 text-center">Total Absent</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/70">
                  {detail.attendanceSummary.months.map((row) => (
                    <tr key={row.monthNumber} className="hover:bg-muted/20">
                      <td className="px-3 py-2 font-medium text-foreground">
                        {row.monthLabel}
                      </td>
                      <td className="px-3 py-2 text-center tabular-nums">
                        {row.workingDays}
                      </td>
                      <td className="px-3 py-2 text-center tabular-nums">
                        {row.absentWithPermission}
                      </td>
                      <td className="px-3 py-2 text-center font-medium tabular-nums text-foreground">
                        {row.absentWithoutPermission}
                      </td>
                      <td className="px-3 py-2 text-center font-semibold tabular-nums">
                        {row.totalAbsent}
                      </td>
                    </tr>
                  ))}
                  <tr className="border-t border-border bg-muted/40 font-bold text-foreground">
                    <td className="px-3 py-2.5">Total</td>
                    <td className="px-3 py-2.5 text-center tabular-nums">
                      {detail.attendanceSummary.totalWorkingDays}
                    </td>
                    <td className="px-3 py-2.5 text-center tabular-nums">
                      {detail.attendanceSummary.totalAbsentWithPermission}
                    </td>
                    <td className="px-3 py-2.5 text-center tabular-nums">
                      {detail.attendanceSummary.totalAbsentWithoutPermission}
                    </td>
                    <td className="px-3 py-2.5 text-center tabular-nums">
                      {detail.attendanceSummary.totalAbsent}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          {/* 2. Overall Performance Summary (Average of 4 Months) */}
          <section className="space-y-3">
            <h3 className="text-sm font-bold uppercase tracking-wide text-primary">
              2. Overall Performance Summary (Average of 4 Months)
            </h3>

            <div className="overflow-x-auto rounded-lg border border-border">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-border bg-muted/50 font-semibold text-foreground">
                    <th className="px-3 py-2.5">Category &amp; Criteria</th>
                    <th className="px-2 py-2.5 text-center">Weight</th>
                    <th className="px-2 py-2.5 text-center">Month 1</th>
                    <th className="px-2 py-2.5 text-center">Month 2</th>
                    <th className="px-2 py-2.5 text-center">Month 3</th>
                    <th className="px-2 py-2.5 text-center">Month 4</th>
                    <th className="px-3 py-2.5 text-right">Average</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/70">
                  {detail.performanceSummary.categories.map((cat) => {
                    const catCriteria =
                      detail.performanceSummary.criteria.filter(
                        (c) => c.category === cat.category
                      );
                    return (
                      <FragmentGroup
                        key={cat.category}
                        category={cat}
                        criteria={catCriteria}
                      />
                    );
                  })}
                  <tr className="border-t border-border bg-muted/40 font-bold text-foreground">
                    <td className="px-3 py-2.5">Total Score</td>
                    <td className="px-2 py-2.5 text-center tabular-nums">100</td>
                    {detail.performanceSummary.monthTotals.map((tot, idx) => (
                      <td
                        key={idx}
                        className="px-2 py-2.5 text-center tabular-nums"
                      >
                        {formatScoreDisplay(tot)}
                      </td>
                    ))}
                    <td className="px-3 py-2.5 text-right tabular-nums text-primary">
                      {formatScoreDisplay(
                        detail.performanceSummary.totalWeightedScore
                      )}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="grid gap-3 rounded-xl border border-primary/30 bg-primary/[0.04] p-4 sm:grid-cols-3">
              <div>
                <p className="text-xs font-medium text-muted-foreground">
                  Total Score (Out of 100)
                </p>
                <p className="mt-0.5 text-xl font-bold tabular-nums text-foreground">
                  {detail.performanceSummary.totalWeightedScore.toFixed(2)} / 100
                </p>
              </div>
              <div>
                <p className="text-xs font-medium text-muted-foreground">
                  Final Result
                </p>
                <p className="mt-0.5 text-xl font-bold tabular-nums text-primary">
                  {detail.performanceSummary.overallPercentage.toFixed(2)}%
                </p>
              </div>
              <div className="flex flex-col justify-center sm:items-end">
                <p className="text-xs font-medium text-muted-foreground">
                  Overall Rating / Grade
                </p>
                <Badge variant="success" className="mt-1">
                  {detail.performanceSummary.gradeLabel}
                </Badge>
              </div>
            </div>
          </section>
        </CardContent>

        <CardFooter className="flex items-center justify-between border-t border-border bg-muted/15 py-2.5 text-[11px] text-muted-foreground">
          <span>
            System generated &bull; SEIMS Workplace Supervisor Module
          </span>
          <span className="font-semibold text-foreground">Page 1 of 2</span>
        </CardFooter>
      </Card>

      {/* PAGE 2: DBU Q1-Q7 Overall Comments & Recommendations (Stacked Vertically) + Authorization */}
      <Card className="overflow-hidden border-t-4 border-t-primary bg-card print:break-before-page print:border print:shadow-none">
        <CardHeader className="space-y-2 border-b border-border bg-muted/15 pb-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <CardTitle className="text-lg font-bold text-foreground">
                Overall Comments &amp; Recommendations (DBU Form Q1&ndash;Q7)
              </CardTitle>
              <CardDescription>
                {detail.studentName} ({detail.studentIdentifier}) &bull;{' '}
                {detail.companyName}
              </CardDescription>
            </div>
            <span className="text-[11px] font-semibold text-muted-foreground tabular-nums">
              Report ID: {reportRef} &bull; Page 2 of 2
            </span>
          </div>
        </CardHeader>

        <CardContent className="space-y-3 pt-5">
          <h3 className="text-sm font-bold uppercase tracking-wide text-primary">
            3. Overall Comments &amp; Recommendations
          </h3>

          <LockedAnswerBlock
            qLabel="Q1"
            title="Ways in which the intern's performance benefited the organization"
            answer={dbu.organizationBenefit}
          />

          <LockedAnswerBlock
            qLabel="Q2a"
            title="Intern's key strengths"
            answer={detail.strengths}
          />

          <LockedAnswerBlock
            qLabel="Q2b"
            title="Areas the intern needs to improve"
            answer={detail.areasForImprovement || 'None noted'}
          />

          <LockedAnswerBlock
            qLabel="Q3"
            title={`Functional area (${dbu.functionalArea || 'N/A'}) — Strengths & Role Fit`}
            answer={dbu.functionalAreaStrengths}
          />

          <LockedAnswerBlock
            qLabel="Q4"
            title="Overall experience rating with this intern"
            answer={
              dbu.overallExperienceRating
                ? formatEnum(dbu.overallExperienceRating)
                : 'Not rated'
            }
            badge={
              dbu.overallExperienceRating
                ? {
                    label: formatEnum(dbu.overallExperienceRating),
                    variant:
                      RATING_BADGE_VARIANT[dbu.overallExperienceRating] ??
                      'outline',
                  }
                : undefined
            }
          />

          <LockedAnswerBlock
            qLabel="Q5"
            title="Observed development in skills, knowledge & professional performance"
            answer={dbu.observedDevelopment}
          />

          <LockedAnswerBlock
            qLabel="Q6"
            title="Project(s) completed by the intern"
            answer={dbu.completedProjectsSummary}
            badge={
              dbu.projectRating
                ? {
                    label: `Project: ${formatEnum(dbu.projectRating)}`,
                    variant:
                      RATING_BADGE_VARIANT[dbu.projectRating] ?? 'outline',
                  }
                : undefined
            }
          />

          <LockedAnswerBlock
            qLabel="Q7"
            title="If the opportunity arose, would you employ this student again?"
            answer={
              dbu.employAgainReason
                ? dbu.employAgainReason
                : dbu.wouldEmployAgain
                  ? formatEnum(dbu.wouldEmployAgain)
                  : 'Not specified'
            }
            badge={
              dbu.wouldEmployAgain
                ? {
                    label: `Employ Again: ${formatEnum(dbu.wouldEmployAgain)}`,
                    variant:
                      RATING_BADGE_VARIANT[dbu.wouldEmployAgain] ?? 'outline',
                  }
                : undefined
            }
          />

          <LockedAnswerBlock
            qLabel="Final"
            title="Final Recommendation Statement"
            answer={detail.recommendation}
          />
        </CardContent>

        <CardFooter className="flex flex-wrap items-center justify-between gap-3 border-t border-border bg-muted/15 pt-3">
          <span className="text-xs text-muted-foreground">
            Submitted &amp; locked &bull;{' '}
            <strong className="text-foreground"></strong>
          </span>
          <div className="flex flex-wrap gap-2 print:hidden">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => window.print()}
            >
              Print Report
            </Button>
            <Button
              type="button"
              variant="primary"
              size="sm"
              isLoading={isDownloadingPdf}
              onClick={() => void handleDownloadPdf()}
            >
              Download PDF
            </Button>
          </div>
        </CardFooter>
      </Card>
    </div>
  );
}

function formatScoreDisplay(val: number | null): string {
  if (val === null) return '—';
  return Number.isInteger(val)
    ? String(val)
    : val.toFixed(2).replace(/\.?0+$/, '');
}

function FragmentGroup({
  category,
  criteria,
}: Readonly<{
  category: SupervisorFinalReportDetail['performanceSummary']['categories'][number];
  criteria: SupervisorFinalReportDetail['performanceSummary']['criteria'];
}>) {
  return (
    <>
      <tr className="bg-primary/[0.04] font-semibold text-foreground">
        <td className="px-3 py-2">{category.title}</td>
        <td className="px-2 py-2 text-center tabular-nums">
          {category.maxWeight}
        </td>
        {category.monthSubtotals.map((sub, idx) => (
          <td key={idx} className="px-2 py-2 text-center tabular-nums">
            {formatScoreDisplay(sub)}
          </td>
        ))}
        <td className="px-3 py-2 text-right tabular-nums text-primary">
          {formatScoreDisplay(category.averageScore)}
        </td>
      </tr>
      {criteria.map((row, idx) => (
        <tr key={row.key} className="hover:bg-muted/20">
          <td className="px-3 py-2 pl-6 text-foreground">
            {idx + 1}. {row.label}
          </td>
          <td className="px-2 py-2 text-center text-muted-foreground tabular-nums">
            {row.maxWeight}
          </td>
          {row.monthScores.map((val, mIdx) => (
            <td key={mIdx} className="px-2 py-2 text-center tabular-nums">
              {formatScoreDisplay(val)}
            </td>
          ))}
          <td className="px-3 py-2 text-right font-semibold tabular-nums">
            {formatScoreDisplay(row.averageScore)}
          </td>
        </tr>
      ))}
    </>
  );
}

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
  const [confirmingFinalSubmit, setConfirmingFinalSubmit] = useState(false);

  const {
    register,
    handleSubmit,
    getValues,
    setValue,
    setError,
    control,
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

  const watchedValues = useWatch({ control });
  const overallExperienceRating =
    watchedValues.overallExperienceRating ?? 'GOOD';
  const projectRating = watchedValues.projectRating ?? 'GOOD';
  const wouldEmployAgain = watchedValues.wouldEmployAgain ?? 'YES';

  const checklistItems = [
    {
      id: 'q1',
      label: 'Q1 Organization Benefit',
      done: (watchedValues.organizationBenefit?.trim().length ?? 0) >= 10,
    },
    {
      id: 'q2a',
      label: 'Q2a Key Strengths',
      done: (watchedValues.strengths?.trim().length ?? 0) >= 10,
    },
    {
      id: 'q3a',
      label: 'Q3 Functional Area',
      done: (watchedValues.functionalArea?.trim().length ?? 0) >= 2,
    },
    {
      id: 'q3b',
      label: 'Q3 Functional Strengths',
      done: (watchedValues.functionalAreaStrengths?.trim().length ?? 0) >= 10,
    },
    {
      id: 'q5',
      label: 'Q5 Observed Development',
      done: (watchedValues.observedDevelopment?.trim().length ?? 0) >= 10,
    },
    {
      id: 'q6',
      label: 'Q6 Completed Projects',
      done: (watchedValues.completedProjectsSummary?.trim().length ?? 0) >= 10,
    },
    {
      id: 'sum',
      label: 'Completion Summary',
      done: (watchedValues.completionSummary?.trim().length ?? 0) >= 20,
    },
    {
      id: 'tasks',
      label: 'Tasks Overview',
      done: (watchedValues.tasksOverview?.trim().length ?? 0) >= 10,
    },
    {
      id: 'att',
      label: 'Attendance Overview',
      done: (watchedValues.attendanceOverview?.trim().length ?? 0) >= 10,
    },
    {
      id: 'rec',
      label: 'Final Recommendation',
      done: (watchedValues.recommendation?.trim().length ?? 0) >= 10,
    },
  ];
  const completedCount = checklistItems.filter((item) => item.done).length;
  const studentInitials = detail.studentName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');

  const isLocked = !detail.canEdit;

  const handleSaveDraftClick = async () => {
    setFeedback(null);
    const v = getValues();
    let hasLengthError = false;
    for (const rule of FINAL_REPORT_DRAFT_MAX_LIMITS) {
      const raw = String(v[rule.field] ?? '');
      if (raw.trim().length > rule.max) {
        setError(rule.field, {
          type: 'maxLength',
          message: `${rule.label} must not exceed ${rule.max} characters.`,
        });
        hasLengthError = true;
      }
    }
    if (hasLengthError) {
      setFeedback({
        variant: 'error',
        message: 'One or more draft fields exceed the maximum character limit.',
      });
      return;
    }

    setIsSavingDraft(true);
    try {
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
        message: 'Final report draft saved to PostgreSQL.',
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

  const handleAutoFillAllOverviews = () => {
    setValue('tasksOverview', detail.autoGeneratedTasksOverview, {
      shouldValidate: true,
    });
    setValue('attendanceOverview', detail.autoGeneratedAttendanceOverview, {
      shouldValidate: true,
    });
    if (detail.autoGeneratedProjectsSummary) {
      setValue('completedProjectsSummary', detail.autoGeneratedProjectsSummary, {
        shouldValidate: true,
      });
    }
    setFeedback({
      variant: 'success',
      message:
        'Populated tasks, attendance, and deliverables overviews from live placement records.',
    });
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
      setConfirmingFinalSubmit(false);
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
    <div className="w-full space-y-6">
      <Card className="overflow-hidden border-t-4 border-t-primary print:hidden">
        <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-2">
            <Link
              href="/supervisor/reports"
              className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
            >
              &larr; Back to Final Reports
            </Link>
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary-light text-sm font-bold text-primary">
                {studentInitials || 'ST'}
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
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
                    {detail.status === 'SUBMITTED'
                      ? 'Submitted & Locked'
                      : formatEnum(detail.status)}
                  </Badge>
                  {!isLocked && (
                    <Badge
                      variant={completedCount === 10 ? 'success' : 'secondary'}
                      className="tabular-nums"
                    >
                      {completedCount} / 10 Sections Ready
                    </Badge>
                  )}
                </div>
                <p className="mt-0.5 text-xs text-muted-foreground sm:text-sm">
                  {detail.studentIdentifier} &bull; {detail.studentDepartment}{' '}
                  &bull; {detail.companyName}
                  {detail.advisorName ? ` • Advisor: ${detail.advisorName}` : ''}
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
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
              className={buttonVariants({ variant: 'primary', size: 'sm' })}
            >
              Monthly Evaluations
            </Link>
          </div>
        </CardContent>
      </Card>

      {detail.status === 'SUBMITTED' && (
        <Alert variant="info" title="Submitted & Locked" className="print:hidden">
          This Final Internship Report (including all 7 DBU assessment questions)
          was submitted on{' '}
          {detail.submittedAt ? formatDate(detail.submittedAt) : 'record'} and
          is now available to the Department Head and Defense Committee.
        </Alert>
      )}

      {feedback && (
        <Alert variant={feedback.variant} className="print:hidden">
          {feedback.message}
        </Alert>
      )}

      {isLocked ? (
        <LockedFinalReportDocumentView detail={detail} />
      ) : (
        <div className="grid gap-6 xl:grid-cols-12">
          <form
            className="space-y-6 xl:col-span-8"
            onSubmit={(e) => {
              setConfirmingFinalSubmit(false);
              void handleSubmit(handleFinalSubmit)(e);
            }}
          >
          {/* Part A: DBU 7 Questions */}
          <Card className="border-t-4 border-t-primary">
            <CardHeader className="border-b border-border">
              <CardTitle className="text-lg">
                Part A &mdash; Overall Comments and Recommendation (DBU Form)
              </CardTitle>
              <CardDescription>
                Student: <strong>{detail.studentName}</strong> (
                {detail.studentIdentifier}) &bull; Company:{' '}
                <strong>{detail.companyName}</strong> &bull; Supervisor:{' '}
                <strong>{detail.supervisorName}</strong>
              </CardDescription>
            </CardHeader>

            <CardContent className="space-y-5 pt-5">
              {/* Q1 */}
              <div className="space-y-1.5">
                <label className="flex items-center gap-2 text-sm font-medium text-foreground">
                  <QuestionNumberBadge label="Q1" />
                  <span>
                    Describe the ways in which the intern&apos;s performance
                    benefited your organization.{' '}
                    <span className="text-destructive">*</span>
                  </span>
                </label>
                <textarea
                  rows={3}
                  maxLength={SUPERVISOR_INPUT_LIMITS.organizationBenefitMax}
                  placeholder="Explain tangible contributions, deliverables, or operational value added..."
                  className={textareaClass(Boolean(errors.organizationBenefit))}
                  {...register('organizationBenefit')}
                />
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="text-destructive">
                    {errors.organizationBenefit?.message ?? ''}
                  </span>
                  <span className="text-muted-foreground tabular-nums">
                    {(watchedValues.organizationBenefit ?? '').length} /{' '}
                    {SUPERVISOR_INPUT_LIMITS.organizationBenefitMax}
                  </span>
                </div>
              </div>

              {/* Q2 */}
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <label className="flex items-center gap-2 text-sm font-medium text-foreground">
                    <QuestionNumberBadge label="Q2a" />
                    <span>
                      Intern&apos;s key strengths{' '}
                      <span className="text-destructive">*</span>
                    </span>
                  </label>
                  <textarea
                    rows={3}
                    maxLength={SUPERVISOR_INPUT_LIMITS.strengthsMax}
                    placeholder="Technical strengths, teamwork, reliability, and communication..."
                    className={textareaClass(Boolean(errors.strengths))}
                    {...register('strengths')}
                  />
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="text-destructive">
                      {errors.strengths?.message ?? ''}
                    </span>
                    <span className="text-muted-foreground tabular-nums">
                      {(watchedValues.strengths ?? '').length} /{' '}
                      {SUPERVISOR_INPUT_LIMITS.strengthsMax}
                    </span>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="flex items-center gap-2 text-sm font-medium text-foreground">
                    <QuestionNumberBadge label="Q2b" />
                    <span>Areas the intern needs to improve</span>
                  </label>
                  <textarea
                    rows={3}
                    maxLength={SUPERVISOR_INPUT_LIMITS.areasForImprovementMax}
                    placeholder="Recommended skills, habits, or engineering practices to strengthen..."
                    className={textareaClass(
                      Boolean(errors.areasForImprovement)
                    )}
                    {...register('areasForImprovement')}
                  />
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="text-destructive">
                      {errors.areasForImprovement?.message ?? ''}
                    </span>
                    <span className="text-muted-foreground tabular-nums">
                      {(watchedValues.areasForImprovement ?? '').length} /{' '}
                      {SUPERVISOR_INPUT_LIMITS.areasForImprovementMax}
                    </span>
                  </div>
                </div>
              </div>

              {/* Q3 */}
              <div className="space-y-3 rounded-lg border border-border bg-muted/20 p-4">
                <div className="flex items-center gap-2">
                  <QuestionNumberBadge label="Q3" />
                  <span className="text-sm font-medium text-foreground">
                    Functional Area &amp; Role Fit{' '}
                    <span className="text-destructive">*</span>
                  </span>
                </div>
                <Input
                  label="Functional area where the intern was occupied"
                  required
                  maxLength={SUPERVISOR_INPUT_LIMITS.functionalAreaMax}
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
                    maxLength={
                      SUPERVISOR_INPUT_LIMITS.functionalAreaStrengthsMax
                    }
                    placeholder="Assess how suited the student is for this functional role..."
                    className={textareaClass(
                      Boolean(errors.functionalAreaStrengths)
                    )}
                    {...register('functionalAreaStrengths')}
                  />
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="text-destructive">
                      {errors.functionalAreaStrengths?.message ?? ''}
                    </span>
                    <span className="text-muted-foreground tabular-nums">
                      {(watchedValues.functionalAreaStrengths ?? '').length} /{' '}
                      {SUPERVISOR_INPUT_LIMITS.functionalAreaStrengthsMax}
                    </span>
                  </div>
                </div>
              </div>

              {/* Q4 */}
              <div className="rounded-lg border border-border bg-muted/20 p-4">
                <div className="mb-2 flex items-center gap-2">
                  <QuestionNumberBadge label="Q4" />
                  <span className="text-sm font-medium text-foreground">
                    Overall Experience Rating
                  </span>
                </div>
                <RatingPillGroup
                  label="Overall, how do you rate your experience with this intern?"
                  required
                  value={overallExperienceRating}
                  options={OVERALL_RATING_OPTIONS}
                  error={errors.overallExperienceRating?.message}
                  onChange={(next) =>
                    setValue('overallExperienceRating', next, {
                      shouldValidate: true,
                    })
                  }
                />
              </div>

              {/* Q5 */}
              <div className="space-y-1.5">
                <label className="flex items-center gap-2 text-sm font-medium text-foreground">
                  <QuestionNumberBadge label="Q5" />
                  <span>
                    What development have you observed in the intern&apos;s
                    skills, knowledge, personal and/or professional performance?{' '}
                    <span className="text-destructive">*</span>
                  </span>
                </label>
                <textarea
                  rows={3}
                  maxLength={SUPERVISOR_INPUT_LIMITS.observedDevelopmentMax}
                  placeholder="Describe growth from the start of the internship to completion..."
                  className={textareaClass(Boolean(errors.observedDevelopment))}
                  {...register('observedDevelopment')}
                />
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="text-destructive">
                    {errors.observedDevelopment?.message ?? ''}
                  </span>
                  <span className="text-muted-foreground tabular-nums">
                    {(watchedValues.observedDevelopment ?? '').length} /{' '}
                    {SUPERVISOR_INPUT_LIMITS.observedDevelopmentMax}
                  </span>
                </div>
              </div>

              {/* Q6 */}
              <div className="space-y-3 rounded-lg border border-border bg-muted/20 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="flex items-center gap-2 text-sm font-medium text-foreground">
                    <QuestionNumberBadge label="Q6" />
                    <span>
                      What project(s) did the intern complete?{' '}
                      <span className="text-destructive">*</span>
                    </span>
                  </label>
                  {detail.autoGeneratedProjectsSummary && (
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
                  maxLength={
                    SUPERVISOR_INPUT_LIMITS.completedProjectsSummaryMax
                  }
                  placeholder="Describe the project(s) or modules delivered during the internship..."
                  className={textareaClass(
                    Boolean(errors.completedProjectsSummary)
                  )}
                  {...register('completedProjectsSummary')}
                />
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="text-destructive">
                    {errors.completedProjectsSummary?.message ?? ''}
                  </span>
                  <span className="text-muted-foreground tabular-nums">
                    {(watchedValues.completedProjectsSummary ?? '').length} /{' '}
                    {SUPERVISOR_INPUT_LIMITS.completedProjectsSummaryMax}
                  </span>
                </div>
                <RatingPillGroup
                  label="Completed Project(s) Rating"
                  required
                  value={projectRating}
                  options={PROJECT_RATING_OPTIONS}
                  error={errors.projectRating?.message}
                  onChange={(next) =>
                    setValue('projectRating', next, { shouldValidate: true })
                  }
                />
              </div>

              {/* Q7 */}
              <div className="space-y-3 rounded-lg border border-border bg-muted/20 p-4">
                <div className="flex items-center gap-2">
                  <QuestionNumberBadge label="Q7" />
                  <span className="text-sm font-medium text-foreground">
                    Future Employment Decision
                  </span>
                </div>
                <RatingPillGroup
                  label="If the opportunity arose, would you employ this student again?"
                  required
                  value={wouldEmployAgain}
                  options={EMPLOY_AGAIN_OPTIONS}
                  error={errors.wouldEmployAgain?.message}
                  onChange={(next) =>
                    setValue('wouldEmployAgain', next, { shouldValidate: true })
                  }
                />
                <Input
                  label="Re-employment / Hiring Note (optional)"
                  maxLength={SUPERVISOR_INPUT_LIMITS.employAgainReasonMax}
                  error={errors.employAgainReason?.message}
                  placeholder="Optional hiring context or readiness note..."
                  {...register('employAgainReason')}
                />
              </div>
            </CardContent>
          </Card>

          {/* Part B: Executive Summary for Department Head & Defense */}
          <Card>
            <CardHeader className="flex flex-col gap-3 border-b border-border sm:flex-row sm:items-center sm:justify-between">
              <div>
                <CardTitle className="text-lg">
                  Part B &mdash; Placement Execution Summary
                </CardTitle>
                <CardDescription>
                  Structured summary shared with the Department Head and Defense
                  Committee.
                </CardDescription>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleAutoFillAllOverviews}
              >
                Auto-fill Live Overviews
              </Button>
            </CardHeader>

            <CardContent className="space-y-4 pt-5">
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-foreground">
                  Completion Summary <span className="text-destructive">*</span>
                </label>
                <textarea
                  rows={3}
                  maxLength={SUPERVISOR_INPUT_LIMITS.completionSummaryMax}
                  placeholder="Executive completion summary for the Department Head..."
                  className={textareaClass(Boolean(errors.completionSummary))}
                  {...register('completionSummary')}
                />
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="text-destructive">
                    {errors.completionSummary?.message ?? ''}
                  </span>
                  <span className="text-muted-foreground tabular-nums">
                    {(watchedValues.completionSummary ?? '').length} /{' '}
                    {SUPERVISOR_INPUT_LIMITS.completionSummaryMax}
                  </span>
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-sm font-medium text-foreground">
                      Tasks &amp; Performance Overview{' '}
                      <span className="text-destructive">*</span>
                    </label>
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
                      Auto-fill
                    </Button>
                  </div>
                  <textarea
                    rows={3}
                    maxLength={SUPERVISOR_INPUT_LIMITS.tasksOverviewMax}
                    className={textareaClass(Boolean(errors.tasksOverview))}
                    {...register('tasksOverview')}
                  />
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="text-destructive">
                      {errors.tasksOverview?.message ?? ''}
                    </span>
                    <span className="text-muted-foreground tabular-nums">
                      {(watchedValues.tasksOverview ?? '').length} /{' '}
                      {SUPERVISOR_INPUT_LIMITS.tasksOverviewMax}
                    </span>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-sm font-medium text-foreground">
                      Attendance &amp; Punctuality Overview{' '}
                      <span className="text-destructive">*</span>
                    </label>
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
                      Auto-fill
                    </Button>
                  </div>
                  <textarea
                    rows={3}
                    maxLength={SUPERVISOR_INPUT_LIMITS.attendanceOverviewMax}
                    className={textareaClass(
                      Boolean(errors.attendanceOverview)
                    )}
                    {...register('attendanceOverview')}
                  />
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="text-destructive">
                      {errors.attendanceOverview?.message ?? ''}
                    </span>
                    <span className="text-muted-foreground tabular-nums">
                      {(watchedValues.attendanceOverview ?? '').length} /{' '}
                      {SUPERVISOR_INPUT_LIMITS.attendanceOverviewMax}
                    </span>
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-medium text-foreground">
                  Final Recommendation Statement{' '}
                  <span className="text-destructive">*</span>
                </label>
                <textarea
                  rows={2}
                  maxLength={SUPERVISOR_INPUT_LIMITS.recommendationMax}
                  placeholder="Final recommendation regarding internship completion and defense readiness..."
                  className={textareaClass(Boolean(errors.recommendation))}
                  {...register('recommendation')}
                />
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="text-destructive">
                    {errors.recommendation?.message ?? ''}
                  </span>
                  <span className="text-muted-foreground tabular-nums">
                    {(watchedValues.recommendation ?? '').length} /{' '}
                    {SUPERVISOR_INPUT_LIMITS.recommendationMax}
                  </span>
                </div>
              </div>
            </CardContent>

            <CardFooter className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
              <div className="text-xs text-muted-foreground">
                {detail.updatedAt
                  ? `Draft last saved ${formatDate(detail.updatedAt)}`
                  : 'Draft not saved yet'}{' '}
                &bull; {completedCount} / 10 required sections ready
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  isLoading={isSavingDraft}
                  disabled={isSubmittingFinal}
                  onClick={() => void handleSaveDraftClick()}
                >
                  Save Draft
                </Button>

                {confirmingFinalSubmit ? (
                  <>
                    <Button
                      type="button"
                      variant="ghost"
                      disabled={isSubmittingFinal}
                      onClick={() => setConfirmingFinalSubmit(false)}
                    >
                      Cancel
                    </Button>
                    <Button
                      type="submit"
                      variant="primary"
                      isLoading={isSubmittingFinal}
                      disabled={isSavingDraft}
                    >
                      Confirm &amp; Lock Final Report
                    </Button>
                  </>
                ) : (
                  <Button
                    type="button"
                    variant="primary"
                    disabled={isSavingDraft || isSubmittingFinal}
                    onClick={() => setConfirmingFinalSubmit(true)}
                  >
                    Submit &amp; Lock Final Report
                  </Button>
                )}
              </div>
            </CardFooter>
          </Card>
          </form>

          {/* Right Sticky Summary & Readiness Checklist */}
          <aside className="space-y-4 xl:col-span-4 xl:sticky xl:top-20 xl:self-start print:hidden">
            <Card>
              <CardHeader className="border-b border-border pb-3">
                <CardTitle className="text-base">Placement Snapshot</CardTitle>
                <CardDescription>
                  Live verified data from tasks, attendance &amp; evaluations.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4 pt-4">
                <div className="rounded-lg border border-primary/25 bg-primary/[0.04] p-3.5">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-xs font-medium text-primary">
                      DBU Evaluation Grade
                    </span>
                    <Badge variant="outline">
                      {formatEnum(detail.metrics.evaluationStatus)}
                    </Badge>
                  </div>
                  <p className="mt-1 text-2xl font-bold tabular-nums text-primary">
                    {detail.metrics.evaluationPercentage !== null
                      ? `${detail.metrics.evaluationPercentage.toFixed(2)}%`
                      : 'Not graded'}
                  </p>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-primary transition-all"
                      style={{
                        width: `${Math.min(100, Math.max(0, detail.metrics.evaluationPercentage ?? 0))}%`,
                      }}
                    />
                  </div>
                </div>

                <div className="rounded-lg border border-border bg-muted/20 p-3.5">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-xs font-medium text-muted-foreground">
                      Attendance Record
                    </span>
                    <span className="text-sm font-bold tabular-nums text-foreground">
                      {detail.metrics.attendanceRate.toFixed(1)}%
                    </span>
                  </div>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-primary transition-all"
                      style={{
                        width: `${Math.min(100, Math.max(0, detail.metrics.attendanceRate))}%`,
                      }}
                    />
                  </div>
                  <p className="mt-2 text-xs text-muted-foreground tabular-nums">
                    {detail.metrics.presentDays} present &bull;{' '}
                    {detail.metrics.absentDays} absent (
                    {detail.metrics.attendanceDaysRecorded} days logged)
                  </p>
                </div>

                <div className="rounded-lg border border-border bg-muted/20 p-3.5">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-xs font-medium text-muted-foreground">
                      Tasks &amp; Deliverables
                    </span>
                    <span className="text-sm font-bold tabular-nums text-foreground">
                      {detail.metrics.reviewedTasksCount} /{' '}
                      {detail.metrics.activeTasksCount} reviewed
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground tabular-nums">
                    {detail.metrics.submittedTasksCount} awaiting review
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="border-b border-border pb-3">
                <div className="flex items-center justify-between gap-2">
                  <CardTitle className="text-base">Report Checklist</CardTitle>
                  <Badge
                    variant={completedCount === 10 ? 'success' : 'secondary'}
                    className="tabular-nums"
                  >
                    {completedCount} / 10
                  </Badge>
                </div>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-primary transition-all"
                    style={{ width: `${(completedCount / 10) * 100}%` }}
                  />
                </div>
              </CardHeader>
              <CardContent className="space-y-2 pt-4">
                {checklistItems.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-2 text-xs"
                  >
                    <span
                      className={cn(
                        item.done
                          ? 'font-medium text-foreground'
                          : 'text-muted-foreground'
                      )}
                    >
                      {item.label}
                    </span>
                    <span
                      className={cn(
                        'inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold',
                        item.done
                          ? 'bg-emerald-500/15 text-emerald-600'
                          : 'bg-muted text-muted-foreground'
                      )}
                    >
                      {item.done ? '✓' : '•'}
                    </span>
                  </div>
                ))}
              </CardContent>
              <CardFooter className="border-t border-border pt-3">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="w-full"
                  isLoading={isSavingDraft}
                  disabled={isSubmittingFinal}
                  onClick={() => void handleSaveDraftClick()}
                >
                  Save Draft Progress
                </Button>
              </CardFooter>
            </Card>
          </aside>
        </div>
      )}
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
