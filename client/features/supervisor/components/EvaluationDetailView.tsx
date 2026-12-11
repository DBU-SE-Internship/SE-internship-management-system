'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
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
import { cn, formatDate, formatEnum } from '@/lib/utils';
import { getSupervisorErrorMessage } from '../api/supervisor.api';
import { useSupervisorEvaluationDetail } from '../hooks/useSupervisorEvaluationDetail';
import type {
  DbuCriterionKey,
  DbuCriterionScores,
  EvaluationActionPayload,
  MonthlyEvaluationActionPayload,
  MonthlyEvaluationRecord,
  SupervisorEvaluationDetail,
  WeightedTaskComponent,
} from '../types/supervisor.types';

interface RubricRowConfig {
  key: DbuCriterionKey;
  label: string;
  description: string;
  maxWeight: number;
}

const GENERAL_CRITERIA: ReadonlyArray<RubricRowConfig> = [
  {
    key: 'ethicalBehavior',
    label: 'Ethical Behavior',
    description:
      'Takes responsibility for personal behavior and makes decisions to the best interest of Company and its stakeholders.',
    maxWeight: 5,
  },
  {
    key: 'reliability',
    label: 'Reliability',
    description: 'Is punctual and does not need to be managed at every step.',
    maxWeight: 5,
  },
  {
    key: 'dedication',
    label: 'Dedication',
    description:
      'Does whatever it takes in time and effort to complete the job.',
    maxWeight: 5,
  },
  {
    key: 'effectiveCommunication',
    label: 'Effective Communication & Teamwork',
    description: 'Effective communication and teamwork skills of the intern.',
    maxWeight: 5,
  },
  {
    key: 'teamCooperation',
    label: 'Team Cooperation',
    description:
      'Works efficiently as a member of a team and cooperates with organizational procedures.',
    maxWeight: 5,
  },
];

const PERSONAL_CRITERIA: ReadonlyArray<RubricRowConfig> = [
  {
    key: 'professionalTools',
    label: 'Ability to Use Professional Tools',
    description:
      'Hardware, software, new Software Development Platforms, etc.',
    maxWeight: 5,
  },
  {
    key: 'taskCompletion',
    label: 'Ability to Successfully Complete a Given Task',
    description: 'Completes assigned workplace tasks independently and cleanly.',
    maxWeight: 5,
  },
  {
    key: 'problemSolving',
    label: 'Ability to Identify & Solve Software Engineering Problems',
    description: 'Diagnoses issues and applies sound engineering solutions.',
    maxWeight: 5,
  },
  {
    key: 'professionalDevelopment',
    label: 'Professional Development Displayed',
    description: 'Growth in engineering practices throughout the internship.',
    maxWeight: 5,
  },
  {
    key: 'innovationAwareness',
    label: 'Entrepreneurship, Innovation & Sustainability Awareness',
    description:
      'Awareness in project management, risk management, and change management.',
    maxWeight: 5,
  },
];

const PROFESSIONAL_CRITERIA: ReadonlyArray<RubricRowConfig> = [
  {
    key: 'technicalSkills',
    label: 'Technical Skills',
    description: 'Applied software engineering technical competence.',
    maxWeight: 5,
  },
  {
    key: 'organizationalSkills',
    label: 'Organizational Skills',
    description: 'Work planning, time organization, and structured execution.',
    maxWeight: 5,
  },
  {
    key: 'timelyProjectDelivery',
    label: 'Project Completion & Task Delivery on Time',
    description: 'Delivering milestones and assigned tasks on schedule.',
    maxWeight: 15,
  },
  {
    key: 'projectQuality',
    label: 'Quality of the Project',
    description: 'Overall engineering quality of the project developed.',
    maxWeight: 25,
  },
];

const ALL_CRITERIA: ReadonlyArray<RubricRowConfig> = [
  ...GENERAL_CRITERIA,
  ...PERSONAL_CRITERIA,
  ...PROFESSIONAL_CRITERIA,
];

type ScoreInputMap = Record<DbuCriterionKey, string>;
type ScoreErrorMap = Partial<Record<DbuCriterionKey, string>>;

interface MonthValidationErrors {
  monthLabel?: string;
  remark?: string;
  scores: ScoreErrorMap;
}

function roundTwo(value: number): number {
  return Math.round(value * 100) / 100;
}

function scoresToInputMap(scores: DbuCriterionScores): ScoreInputMap {
  return {
    ethicalBehavior: String(scores.ethicalBehavior),
    reliability: String(scores.reliability),
    dedication: String(scores.dedication),
    effectiveCommunication: String(scores.effectiveCommunication),
    teamCooperation: String(scores.teamCooperation),
    professionalTools: String(scores.professionalTools),
    taskCompletion: String(scores.taskCompletion),
    problemSolving: String(scores.problemSolving),
    professionalDevelopment: String(scores.professionalDevelopment),
    innovationAwareness: String(scores.innovationAwareness),
    technicalSkills: String(scores.technicalSkills),
    organizationalSkills: String(scores.organizationalSkills),
    timelyProjectDelivery: String(scores.timelyProjectDelivery),
    projectQuality: String(scores.projectQuality),
  };
}

function validateCriterionInput(
  rawValue: string,
  row: RubricRowConfig
): { value: number; error?: string } {
  const trimmed = rawValue.trim();
  if (trimmed === '') {
    return {
      value: 0,
      error: `Enter a score between 0 and ${row.maxWeight}.`,
    };
  }
  const num = Number(trimmed);
  if (!Number.isFinite(num)) {
    return {
      value: 0,
      error: `${row.label} must be a valid number.`,
    };
  }
  if (num < 0) {
    return {
      value: 0,
      error: `${row.label} cannot be negative.`,
    };
  }
  if (num > row.maxWeight) {
    return {
      value: row.maxWeight,
      error: `${row.label} cannot exceed ${row.maxWeight}%.`,
    };
  }
  return { value: roundTwo(num) };
}

function validateMonthFields(
  monthLabel: string,
  remark: string,
  scoreInputs: ScoreInputMap
): {
  isValid: boolean;
  errors: MonthValidationErrors;
  parsedScores: DbuCriterionScores;
} {
  const errors: MonthValidationErrors = { scores: {} };
  const trimmedLabel = monthLabel.trim();
  const trimmedRemark = remark.trim();

  if (!trimmedLabel) {
    errors.monthLabel = 'Month label is required (e.g. Month 1).';
  } else if (trimmedLabel.length > 60) {
    errors.monthLabel = 'Month label must not exceed 60 characters.';
  }

  if (trimmedRemark.length > 1000) {
    errors.remark = 'Monthly remark must not exceed 1000 characters.';
  }

  const parsedScores = {} as DbuCriterionScores;
  let hasError = Boolean(errors.monthLabel || errors.remark);

  for (const row of ALL_CRITERIA) {
    const result = validateCriterionInput(scoreInputs[row.key], row);
    parsedScores[row.key] = result.value;
    if (result.error) {
      errors.scores[row.key] = result.error;
      hasError = true;
    }
  }

  return {
    isValid: !hasError,
    errors,
    parsedScores,
  };
}

function sumCategoryInputs(
  scoreInputs: ScoreInputMap,
  rows: ReadonlyArray<RubricRowConfig>
): number {
  return roundTwo(
    rows.reduce((acc, row) => {
      const n = Number(scoreInputs[row.key]);
      if (!Number.isFinite(n) || n < 0) return acc;
      return acc + Math.min(row.maxWeight, n);
    }, 0)
  );
}

interface RubricSectionTableProps {
  sectionTitle: string;
  sectionNote?: string;
  maxSectionPercent: number;
  subtotal: number;
  rows: ReadonlyArray<RubricRowConfig>;
  scoreInputs: ScoreInputMap;
  scoreErrors: ScoreErrorMap;
  isLocked: boolean;
  onChangeScore: (key: DbuCriterionKey, rawVal: string) => void;
}

function RubricSectionTable({
  sectionTitle,
  sectionNote,
  maxSectionPercent,
  subtotal,
  rows,
  scoreInputs,
  scoreErrors,
  isLocked,
  onChangeScore,
}: Readonly<RubricSectionTableProps>) {
  return (
    <div className="overflow-hidden rounded-lg border border-border">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-muted/50 px-4 py-2.5">
        <div>
          <h3 className="text-sm font-semibold text-foreground">
            {sectionTitle} ({maxSectionPercent}%)
          </h3>
          {sectionNote && (
            <p className="text-xs italic text-muted-foreground">
              {sectionNote}
            </p>
          )}
        </div>
        <Badge variant="primary" className="tabular-nums">
          {subtotal.toFixed(2)} / {maxSectionPercent}%
        </Badge>
      </div>

      <div className="divide-y divide-border">
        {rows.map((row) => {
          const fieldError = scoreErrors[row.key];
          return (
            <div
              key={row.key}
              className="grid grid-cols-1 items-start gap-3 px-4 py-3 sm:grid-cols-12"
            >
              <div className="sm:col-span-8">
                <p className="text-sm font-medium text-foreground">
                  {row.label}
                </p>
                <p className="text-xs text-muted-foreground">
                  {row.description}
                </p>
              </div>
              <div className="pt-1 text-left sm:col-span-1 sm:text-right">
                <span className="inline-block rounded bg-muted px-2 py-0.5 text-xs font-semibold text-muted-foreground">
                  [{row.maxWeight}%]
                </span>
              </div>
              <div className="sm:col-span-3">
                <input
                  type="number"
                  min={0}
                  max={row.maxWeight}
                  step="0.5"
                  aria-label={`${row.label} score out of ${row.maxWeight}`}
                  aria-invalid={Boolean(fieldError)}
                  disabled={isLocked}
                  value={scoreInputs[row.key]}
                  onWheel={(e) => e.currentTarget.blur()}
                  onKeyDown={(e) => {
                    if (
                      e.key === '-' ||
                      e.key === '+' ||
                      e.key === 'e' ||
                      e.key === 'E'
                    ) {
                      e.preventDefault();
                      return;
                    }
                    const current = Number(scoreInputs[row.key] || 0);
                    if (e.key === 'ArrowUp' && current >= row.maxWeight) {
                      e.preventDefault();
                    }
                    if (e.key === 'ArrowDown' && current <= 0) {
                      e.preventDefault();
                    }
                  }}
                  onChange={(e) => onChangeScore(row.key, e.target.value)}
                  className={cn(
                    'h-9 w-full rounded-md border bg-background px-2.5 text-right text-sm font-medium tabular-nums text-foreground focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:opacity-60',
                    fieldError
                      ? 'border-destructive focus:ring-destructive'
                      : 'border-border focus:ring-ring'
                  )}
                />
                {fieldError && (
                  <p className="mt-1 text-xs text-destructive">{fieldError}</p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function WeightedEvidenceSection({
  title,
  component,
}: Readonly<{
  title: string;
  component: WeightedTaskComponent;
}>) {
  return (
    <Card className="print:hidden">
      <CardHeader className="pb-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle className="text-base">{title}</CardTitle>
          <span className="text-xs text-muted-foreground tabular-nums">
            {component.reviewedCount} / {component.tasksCount} reviewed
          </span>
        </div>
      </CardHeader>
      <CardContent>
        {component.tasks.length === 0 ? (
          <p className="text-xs text-muted-foreground">
            No active items assigned in this category yet.
          </p>
        ) : (
          <div className="divide-y divide-border text-sm">
            {component.tasks.map((task) => (
              <div
                key={task.id}
                className="flex flex-wrap items-center justify-between gap-2 py-2"
              >
                <div className="min-w-0">
                  <Link
                    href={`/supervisor/tasks/${encodeURIComponent(task.id)}`}
                    className="font-medium text-foreground hover:text-primary hover:underline"
                  >
                    {task.title}
                  </Link>
                  <p className="text-xs text-muted-foreground">
                    {formatEnum(task.status)}
                    {task.projectName ? ` • ${task.projectName}` : ''}
                  </p>
                </div>
                <span className="text-xs font-medium text-muted-foreground">
                  {formatEnum(task.status)}
                </span>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

interface EvaluationDetailContentProps {
  detail: SupervisorEvaluationDetail;
  onSaveMonthlyDraft: (
    monthNumber: 1 | 2 | 3 | 4,
    payload: MonthlyEvaluationActionPayload
  ) => Promise<void>;
  onSubmitMonthly: (
    monthNumber: 1 | 2 | 3 | 4,
    payload: MonthlyEvaluationActionPayload
  ) => Promise<void>;
  onSaveOverallDraft: (payload: EvaluationActionPayload) => Promise<void>;
  onSubmitOverallFinal: (payload: EvaluationActionPayload) => Promise<void>;
}

function EvaluationDetailContent({
  detail,
  onSaveMonthlyDraft,
  onSubmitMonthly,
  onSaveOverallDraft,
  onSubmitOverallFinal,
}: Readonly<EvaluationDetailContentProps>) {
  const initialActiveMonth =
    detail.monthlyEvaluations.find((m) => m.status === 'DRAFT')?.monthNumber ??
    detail.monthlyEvaluations.find((m) => m.status === 'SUBMITTED')
      ?.monthNumber ??
    1;

  const [selectedMonthNumber, setSelectedMonthNumber] =
    useState<1 | 2 | 3 | 4>(initialActiveMonth);

  const selectedServerMonth: MonthlyEvaluationRecord = useMemo(
    () =>
      detail.monthlyEvaluations.find(
        (m) => m.monthNumber === selectedMonthNumber
      ) ?? detail.monthlyEvaluations[0],
    [detail.monthlyEvaluations, selectedMonthNumber]
  );

  const [monthLabel, setMonthLabel] = useState(selectedServerMonth.monthLabel);
  const [scoreInputs, setScoreInputs] = useState<ScoreInputMap>(() =>
    scoresToInputMap(selectedServerMonth.scores)
  );
  const [remark, setRemark] = useState(selectedServerMonth.remark ?? '');
  const [fieldErrors, setFieldErrors] = useState<MonthValidationErrors>({
    scores: {},
  });

  const [overallComment, setOverallComment] = useState(detail.comment ?? '');
  const [overallCommentError, setOverallCommentError] = useState<string | null>(
    null
  );

  const [showEvidence, setShowEvidence] = useState(false);
  const [confirmingFinalSubmit, setConfirmingFinalSubmit] = useState(false);
  const [isMutating, setIsMutating] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  const isOverallLocked = detail.status === 'SUBMITTED';

  const switchMonth = (monthNumber: 1 | 2 | 3 | 4) => {
    const next = detail.monthlyEvaluations.find(
      (m) => m.monthNumber === monthNumber
    );
    if (!next) return;
    setSelectedMonthNumber(monthNumber);
    setMonthLabel(next.monthLabel);
    setScoreInputs(scoresToInputMap(next.scores));
    setRemark(next.remark ?? '');
    setFieldErrors({ scores: {} });
    setActionError(null);
    setActionSuccess(null);
  };

  const handleScoreChange = (key: DbuCriterionKey, rawVal: string) => {
    const def = ALL_CRITERIA.find((c) => c.key === key);
    if (!def) return;

    if (rawVal === '') {
      setScoreInputs((prev) => ({ ...prev, [key]: '' }));
      setFieldErrors((prev) => ({
        ...prev,
        scores: {
          ...prev.scores,
          [key]: `Enter a score between 0 and ${def.maxWeight}.`,
        },
      }));
      return;
    }

    const parsed = Number(rawVal);
    if (!Number.isFinite(parsed)) {
      return;
    }

    const boundedValue =
      parsed < 0 ? '0' : parsed > def.maxWeight ? String(def.maxWeight) : rawVal;

    setScoreInputs((prev) => ({ ...prev, [key]: boundedValue }));
    setFieldErrors((prev) => {
      const nextScores = { ...prev.scores };
      delete nextScores[key];
      return { ...prev, scores: nextScores };
    });
  };

  const handleMonthLabelChange = (value: string) => {
    setMonthLabel(value);
    const trimmed = value.trim();
    setFieldErrors((prev) => ({
      ...prev,
      monthLabel: !trimmed
        ? 'Month label is required (e.g. Month 1).'
        : trimmed.length > 60
          ? 'Month label must not exceed 60 characters.'
          : undefined,
    }));
  };

  const handleRemarkChange = (value: string) => {
    setRemark(value);
    setFieldErrors((prev) => ({
      ...prev,
      remark:
        value.trim().length > 1000
          ? 'Monthly remark must not exceed 1000 characters.'
          : undefined,
    }));
  };

  const handleAutoFillSuggested = () => {
    const s = detail.overallDbuSummary.suggestedScores;
    setScoreInputs((prev) => ({
      ...prev,
      reliability: String(s.reliability),
      taskCompletion: String(s.taskCompletion),
      timelyProjectDelivery: String(s.timelyProjectDelivery),
      projectQuality: String(s.projectQuality),
    }));
    setFieldErrors((prev) => {
      const nextScores = { ...prev.scores };
      delete nextScores.reliability;
      delete nextScores.taskCompletion;
      delete nextScores.timelyProjectDelivery;
      delete nextScores.projectQuality;
      return { ...prev, scores: nextScores };
    });
    setActionSuccess(
      'Populated Reliability, Task Completion, Delivery, and Project Quality from live attendance & task records.'
    );
    setActionError(null);
  };

  const generalSubtotal = sumCategoryInputs(scoreInputs, GENERAL_CRITERIA);
  const personalSubtotal = sumCategoryInputs(scoreInputs, PERSONAL_CRITERIA);
  const professionalSubtotal = sumCategoryInputs(
    scoreInputs,
    PROFESSIONAL_CRITERIA
  );
  const monthTotal = roundTwo(
    generalSubtotal + personalSubtotal + professionalSubtotal
  );

  const handleSaveMonth = async (submitMonth: boolean) => {
    setActionError(null);
    setActionSuccess(null);

    const validation = validateMonthFields(monthLabel, remark, scoreInputs);
    setFieldErrors(validation.errors);
    if (!validation.isValid) {
      return;
    }

    setIsMutating(true);
    const payload: MonthlyEvaluationActionPayload = {
      monthLabel: monthLabel.trim(),
      remark: remark.trim() || null,
      scores: validation.parsedScores,
    };

    try {
      if (submitMonth) {
        await onSubmitMonthly(selectedMonthNumber, payload);
        setActionSuccess(
          `${payload.monthLabel} performance evaluation submitted (${monthTotal.toFixed(2)}%).`
        );
      } else {
        await onSaveMonthlyDraft(selectedMonthNumber, payload);
        setActionSuccess(`${payload.monthLabel} draft saved.`);
      }
      setScoreInputs(scoresToInputMap(validation.parsedScores));
    } catch (err: unknown) {
      setActionError(
        getSupervisorErrorMessage(
          err,
          'Could not save monthly performance evaluation.'
        )
      );
    } finally {
      setIsMutating(false);
    }
  };

  const handleSaveOverallDraft = async () => {
    setActionError(null);
    setActionSuccess(null);
    if (overallComment.trim().length > 2000) {
      setOverallCommentError(
        'Evaluation comment must not exceed 2000 characters.'
      );
      return;
    }
    setOverallCommentError(null);
    setIsMutating(true);
    try {
      await onSaveOverallDraft({
        comment: overallComment.trim() || null,
      });
      setActionSuccess('Overall supervisor evaluation draft saved.');
    } catch (err: unknown) {
      setActionError(
        getSupervisorErrorMessage(err, 'Could not save overall evaluation.')
      );
    } finally {
      setIsMutating(false);
    }
  };

  const handleSubmitOverallFinal = async () => {
    setActionError(null);
    setActionSuccess(null);
    if (overallComment.trim().length > 2000) {
      setOverallCommentError(
        'Evaluation comment must not exceed 2000 characters.'
      );
      return;
    }
    setOverallCommentError(null);
    setIsMutating(true);
    try {
      await onSubmitOverallFinal({
        comment: overallComment.trim() || null,
      });
      setConfirmingFinalSubmit(false);
      setActionSuccess(
        'Final internship evaluation submitted and locked. Now visible to Academic Mentor, Defense Committee, and Student.'
      );
    } catch (err: unknown) {
      setActionError(
        getSupervisorErrorMessage(err, 'Could not lock final evaluation.')
      );
    } finally {
      setIsMutating(false);
    }
  };

  const { overallDbuSummary } = detail;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4 print:hidden">
        <div>
          <Link
            href="/supervisor/evaluations"
            className="text-xs font-medium text-primary hover:underline"
          >
            &larr; Back to Evaluations
          </Link>
          <div className="mt-1 flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              {detail.student.name}
            </h1>
            <Badge variant={isOverallLocked ? 'success' : 'secondary'}>
              {isOverallLocked ? 'SUBMITTED & LOCKED' : 'DRAFT'}
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground">
            {detail.student.identifier} &bull; {detail.student.department}{' '}
            &bull; {detail.companyName}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => window.print()}
          >
            Print DBU Monthly Form
          </Button>
          <Link
            href={`/supervisor/reports/${encodeURIComponent(detail.student.id)}`}
            className={buttonVariants({ variant: 'outline', size: 'sm' })}
          >
            Final Report
          </Link>
        </div>
      </div>

      {isOverallLocked && (
        <Alert variant="info" title="Final Evaluation Submitted & Locked">
          Submitted on{' '}
          {detail.submittedAt ? formatDate(detail.submittedAt) : 'record'}. All
          monthly rubric scores and final percentages are permanently locked.
        </Alert>
      )}

      {actionError && <Alert variant="error">{actionError}</Alert>}
      {actionSuccess && <Alert variant="success">{actionSuccess}</Alert>}

      {/* Overall Average Metric Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 print:hidden">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>General Performance (25%)</CardDescription>
            <CardTitle className="text-2xl font-bold tabular-nums">
              {overallDbuSummary.generalPerformanceAvg.toFixed(2)} / 25
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Average across scored months
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Personal Skills (25%)</CardDescription>
            <CardTitle className="text-2xl font-bold tabular-nums">
              {overallDbuSummary.personalSkillsAvg.toFixed(2)} / 25
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Tools, tasks, problem solving
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Professional Skills (50%)</CardDescription>
            <CardTitle className="text-2xl font-bold tabular-nums">
              {overallDbuSummary.professionalSkillsAvg.toFixed(2)} / 50
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Technical, org, delivery &amp; quality
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Overall Placement Grade</CardDescription>
            <CardTitle className="text-2xl font-bold tabular-nums text-primary">
              {detail.totalPercentage.toFixed(2)}%
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            {overallDbuSummary.monthsStartedCount} / 4 months scored (
            {overallDbuSummary.monthsSubmittedCount} submitted)
          </CardContent>
        </Card>
      </div>

      {/* Month Switcher Tabs */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 print:hidden">
        {detail.monthlyEvaluations.map((month) => {
          const isSelected = month.monthNumber === selectedMonthNumber;
          return (
            <button
              key={month.monthNumber}
              type="button"
              onClick={() => switchMonth(month.monthNumber)}
              className={cn(
                'rounded-xl border p-3 text-left transition-colors',
                isSelected
                  ? 'border-primary bg-primary/10'
                  : 'border-border bg-card hover:bg-muted/40'
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-foreground">
                  Month {month.monthNumber}
                </span>
                <Badge
                  variant={
                    month.status === 'SUBMITTED'
                      ? 'success'
                      : month.status === 'DRAFT'
                        ? 'warning'
                        : 'outline'
                  }
                >
                  {formatEnum(month.status)}
                </Badge>
              </div>
              <p className="mt-1 truncate text-xs text-muted-foreground">
                {month.monthLabel}
              </p>
              <p className="mt-1 text-sm font-bold tabular-nums text-primary">
                {month.status === 'NOT_STARTED'
                  ? '—'
                  : `${month.totalPercentage.toFixed(2)}%`}
              </p>
            </button>
          );
        })}
      </div>

      {/* Official DBU Monthly Performance Evaluation Sheet */}
      <Card className="print:border-0 print:shadow-none">
        <CardHeader className="space-y-3 border-b border-border">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="text-lg uppercase tracking-wide">
                Monthly Performance Evaluation (DBU Format)
              </CardTitle>
              <CardDescription>
                Please give an appropriate percentage value out of the maximum
                weight for each evaluation criterion.
              </CardDescription>
            </div>
            {!isOverallLocked && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="print:hidden"
                disabled={isMutating}
                onClick={handleAutoFillSuggested}
              >
                Auto-fill from Live Tasks &amp; Attendance
              </Button>
            )}
          </div>

          {/* Official DBU Form Metadata Header */}
          <div className="grid gap-3 rounded-lg border border-border bg-muted/30 p-3.5 text-sm sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <Input
                label="Month"
                value={monthLabel}
                disabled={isOverallLocked || isMutating}
                error={fieldErrors.monthLabel}
                onChange={(e) => handleMonthLabelChange(e.target.value)}
                placeholder={`Month ${selectedMonthNumber} (e.g. July 2026)`}
                className="h-8"
              />
            </div>
            <div>
              <p className="text-xs font-medium text-muted-foreground">
                Company Name
              </p>
              <p className="mt-1.5 font-medium text-foreground">
                {detail.companyName}
              </p>
            </div>
            <div>
              <p className="text-xs font-medium text-muted-foreground">
                Company Supervisor Name
              </p>
              <p className="mt-1.5 font-medium text-foreground">
                {detail.supervisorName}
              </p>
            </div>
            <div>
              <p className="text-xs font-medium text-muted-foreground">
                Student Name
              </p>
              <p className="mt-1.5 font-medium text-foreground">
                {detail.student.name} ({detail.student.identifier})
              </p>
            </div>
            <div>
              <p className="text-xs font-medium text-muted-foreground">
                Student Department (at the Faculty)
              </p>
              <p className="mt-1.5 font-medium text-foreground">
                {detail.student.department}
              </p>
            </div>
            <div>
              <p className="text-xs font-medium text-muted-foreground">
                Month Result
              </p>
              <p className="mt-1 text-lg font-bold tabular-nums text-primary">
                {monthTotal.toFixed(2)} / 100%
              </p>
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-5 pt-5">
          <RubricSectionTable
            sectionTitle="General Performance"
            maxSectionPercent={25}
            subtotal={generalSubtotal}
            rows={GENERAL_CRITERIA}
            scoreInputs={scoreInputs}
            scoreErrors={fieldErrors.scores}
            isLocked={isOverallLocked || isMutating}
            onChangeScore={handleScoreChange}
          />

          <RubricSectionTable
            sectionTitle="Personal Skills"
            maxSectionPercent={25}
            subtotal={personalSubtotal}
            rows={PERSONAL_CRITERIA}
            scoreInputs={scoreInputs}
            scoreErrors={fieldErrors.scores}
            isLocked={isOverallLocked || isMutating}
            onChangeScore={handleScoreChange}
          />

          <RubricSectionTable
            sectionTitle="Professional Skills"
            sectionNote="N.B. The interns are just 4th year students and they are not graduates."
            maxSectionPercent={50}
            subtotal={professionalSubtotal}
            rows={PROFESSIONAL_CRITERIA}
            scoreInputs={scoreInputs}
            scoreErrors={fieldErrors.scores}
            isLocked={isOverallLocked || isMutating}
            onChangeScore={handleScoreChange}
          />

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-primary/30 bg-primary/5 px-4 py-3">
            <span className="text-sm font-semibold text-foreground">
              Result &mdash; Total Percentage ({monthLabel || `Month ${selectedMonthNumber}`})
            </span>
            <span className="text-xl font-bold tabular-nums text-primary">
              {monthTotal.toFixed(2)}%
            </span>
          </div>

          <div className="print:hidden">
            <Input
              label="Monthly Supervisor Note (optional)"
              value={remark}
              disabled={isOverallLocked || isMutating}
              error={fieldErrors.remark}
              onChange={(e) => handleRemarkChange(e.target.value)}
              placeholder="Optional performance remark for this month..."
            />
          </div>

          {/* Print-only signature footer matching DBU Form Page 6 */}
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

        {!isOverallLocked && (
          <CardFooter className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4 print:hidden">
            <span className="text-xs text-muted-foreground">
              {selectedServerMonth.submittedAt
                ? `Submitted ${formatDate(selectedServerMonth.submittedAt)}`
                : selectedServerMonth.updatedAt
                  ? `Draft saved ${formatDate(selectedServerMonth.updatedAt)}`
                  : 'Not saved yet'}
            </span>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={isMutating}
                onClick={() => void handleSaveMonth(false)}
              >
                Save Month {selectedMonthNumber} Draft
              </Button>
              <Button
                type="button"
                variant="primary"
                isLoading={isMutating}
                onClick={() => void handleSaveMonth(true)}
              >
                {selectedServerMonth.status === 'SUBMITTED'
                  ? `Update Month ${selectedMonthNumber}`
                  : `Submit Month ${selectedMonthNumber}`}
              </Button>
            </div>
          </CardFooter>
        )}
      </Card>

      {/* Final Overall Evaluation Lock Section */}
      <Card className="print:hidden">
        <CardHeader>
          <CardTitle className="text-base">
            Final Semester Evaluation Sign-Off
          </CardTitle>
          <CardDescription>
            Submitting locks all monthly evaluations and publishes the overall{' '}
            <strong>{detail.totalPercentage.toFixed(2)}%</strong> score to the
            Academic Mentor, Defense Committee, and Student.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <textarea
            rows={3}
            disabled={isOverallLocked || isMutating}
            value={overallComment}
            onChange={(e) => {
              setOverallComment(e.target.value);
              setOverallCommentError(
                e.target.value.trim().length > 2000
                  ? 'Evaluation comment must not exceed 2000 characters.'
                  : null
              );
            }}
            placeholder="Overall supervisor assessment comment across the internship..."
            className={cn(
              'w-full rounded-md border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:opacity-60',
              overallCommentError
                ? 'border-destructive focus:ring-destructive'
                : 'border-border focus:ring-ring'
            )}
          />
          {overallCommentError && (
            <p className="text-xs text-destructive">{overallCommentError}</p>
          )}
          {detail.submitBlockedReason && !isOverallLocked && (
            <Alert variant="warning">{detail.submitBlockedReason}</Alert>
          )}
        </CardContent>
        {!isOverallLocked && (
          <CardFooter className="flex flex-wrap items-center justify-end gap-2 border-t border-border pt-4">
            <Button
              type="button"
              variant="outline"
              disabled={isMutating}
              onClick={() => void handleSaveOverallDraft()}
            >
              Save Overall Comment
            </Button>

            {confirmingFinalSubmit ? (
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  disabled={isMutating}
                  onClick={() => setConfirmingFinalSubmit(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  variant="primary"
                  isLoading={isMutating}
                  disabled={!detail.canSubmit}
                  onClick={() => void handleSubmitOverallFinal()}
                >
                  Confirm &amp; Lock Final Evaluation
                </Button>
              </div>
            ) : (
              <Button
                type="button"
                variant="primary"
                disabled={!detail.canSubmit || isMutating}
                onClick={() => setConfirmingFinalSubmit(true)}
              >
                Submit &amp; Lock Final Evaluation
              </Button>
            )}
          </CardFooter>
        )}
      </Card>

      {/* Collapsible Live Tasks & Attendance Reference Evidence */}
      <div className="space-y-4 print:hidden">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
            Live Tasks &amp; Attendance Evidence (
            {detail.breakdown.attendance.presentDays} present,{' '}
            {detail.breakdown.attendance.absentDays} absent)
          </h2>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setShowEvidence((prev) => !prev)}
          >
            {showEvidence ? 'Hide Evidence' : 'Show Live Tasks & Attendance'}
          </Button>
        </div>

        {showEvidence && (
          <div className="grid gap-4 lg:grid-cols-2">
            <WeightedEvidenceSection
              title="Project Deliverables"
              component={detail.breakdown.finalProject}
            />
            <WeightedEvidenceSection
              title="Daily Contributions & Tasks"
              component={detail.breakdown.dailyContributions}
            />
          </div>
        )}
      </div>
    </div>
  );
}

export function SupervisorEvaluationDetailClient({
  studentId,
}: Readonly<{ studentId: string }>) {
  const {
    detail,
    isLoading,
    error,
    refresh,
    saveDraft,
    submitFinal,
    saveMonthlyDraft,
    submitMonthly,
  } = useSupervisorEvaluationDetail(studentId);

  return (
    <RoleGuard allowedRoles={['SUPERVISOR']}>
      {isLoading ? (
        <PageLoader message="Loading DBU performance evaluation..." />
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
            description="No active or completed placement exists for this student under your supervision."
          />
        </div>
      ) : (
        <div className="mx-auto max-w-5xl p-4 md:p-6">
          <EvaluationDetailContent
            key={`${detail.placementId}-${detail.status}-${detail.submittedAt ?? 'draft'}`}
            detail={detail}
            onSaveMonthlyDraft={async (monthNumber, payload) => {
              await saveMonthlyDraft(monthNumber, payload);
            }}
            onSubmitMonthly={async (monthNumber, payload) => {
              await submitMonthly(monthNumber, payload);
            }}
            onSaveOverallDraft={async (payload) => {
              await saveDraft(payload);
            }}
            onSubmitOverallFinal={async (payload) => {
              await submitFinal(payload);
            }}
          />
        </div>
      )}
    </RoleGuard>
  );
}
