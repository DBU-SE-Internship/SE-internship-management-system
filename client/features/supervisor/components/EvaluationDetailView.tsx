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
import { SUPERVISOR_INPUT_LIMITS } from '../constants/supervisor-input-limits';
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
import { CombinedMonthlyReportModal } from './CombinedMonthlyReportModal';
import {
  ALL_CRITERIA,
  GENERAL_CRITERIA,
  PERSONAL_CRITERIA,
  PROFESSIONAL_CRITERIA,
  type RubricRowConfig,
} from './dbu-rubric.constants';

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

function scoresToInputMap(
  scores: DbuCriterionScores,
  status: MonthlyEvaluationRecord['status']
): ScoreInputMap {
  const allZero = ALL_CRITERIA.every((c) => scores[c.key] === 0);
  if (status === 'NOT_STARTED' || (status === 'DRAFT' && allZero)) {
    return {
      ethicalBehavior: '',
      reliability: '',
      dedication: '',
      effectiveCommunication: '',
      teamCooperation: '',
      professionalTools: '',
      taskCompletion: '',
      problemSolving: '',
      professionalDevelopment: '',
      innovationAwareness: '',
      technicalSkills: '',
      organizationalSkills: '',
      timelyProjectDelivery: '',
      projectQuality: '',
    };
  }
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
  } else if (trimmedLabel.length > SUPERVISOR_INPUT_LIMITS.evaluationMonthLabelMax) {
    errors.monthLabel = `Month label must not exceed ${SUPERVISOR_INPUT_LIMITS.evaluationMonthLabelMax} characters.`;
  }

  if (trimmedRemark.length > SUPERVISOR_INPUT_LIMITS.evaluationRemarkMax) {
    errors.remark = `Monthly remark must not exceed ${SUPERVISOR_INPUT_LIMITS.evaluationRemarkMax} characters.`;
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

function ScoreProgressBar({
  value,
  max,
  className,
}: Readonly<{
  value: number;
  max: number;
  className?: string;
}>) {
  const pct = max > 0 ? Math.min(100, Math.max(0, (value / max) * 100)) : 0;
  return (
    <div
      className={cn(
        'h-1.5 w-full overflow-hidden rounded-full bg-muted',
        className
      )}
    >
      <div
        className="h-full rounded-full bg-primary transition-all duration-300"
        style={{ width: `${pct}%` }}
      />
    </div>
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
    <div className="overflow-hidden rounded-xl border border-border bg-card shadow-xs">
      <div className="space-y-2 border-b border-border bg-muted/40 px-4 py-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-foreground">
              {sectionTitle}{' '}
              <span className="font-normal text-muted-foreground">
                ({maxSectionPercent}% weight)
              </span>
            </h3>
            {sectionNote && (
              <p className="mt-0.5 text-xs italic text-muted-foreground">
                {sectionNote}
              </p>
            )}
          </div>
          <Badge variant="primary" className="px-2.5 py-0.5 text-xs tabular-nums">
            {subtotal.toFixed(2)} / {maxSectionPercent}%
          </Badge>
        </div>
        <ScoreProgressBar value={subtotal} max={maxSectionPercent} />
      </div>

      <div className="divide-y divide-border/70">
        {rows.map((row, idx) => {
          const fieldError = scoreErrors[row.key];
          const numericVal = Number(scoreInputs[row.key]);
          const safeNumericVal =
            Number.isFinite(numericVal) && numericVal >= 0
              ? Math.min(row.maxWeight, numericVal)
              : 0;
          return (
            <div
              key={row.key}
              className="grid grid-cols-1 items-center gap-3 px-4 py-3 transition-colors hover:bg-muted/20 sm:grid-cols-12"
            >
              <div className="flex items-start gap-3 sm:col-span-7">
                <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-muted text-[11px] font-semibold text-muted-foreground tabular-nums">
                  {idx + 1}
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-medium text-foreground">
                    {row.label}
                  </p>
                  <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                    {row.description}
                  </p>
                </div>
              </div>
              <div className="flex items-center sm:col-span-2 sm:justify-end">
                <span className="inline-flex items-center rounded-full border border-border bg-muted/50 px-2.5 py-0.5 text-[11px] font-semibold text-muted-foreground tabular-nums">
                  Max {row.maxWeight}%
                </span>
              </div>
              <div className="sm:col-span-3">
                <div className="flex items-center gap-1.5">
                  <input
                    type="number"
                    min={0}
                    max={row.maxWeight}
                    step="0.5"
                    placeholder={`0–${row.maxWeight}`}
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
                      'h-9 w-full rounded-md border bg-background px-2.5 text-right text-sm font-semibold tabular-nums text-foreground focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:opacity-60',
                      fieldError
                        ? 'border-destructive focus:ring-destructive'
                        : 'border-border focus:ring-ring'
                    )}
                  />
                  <span className="shrink-0 text-xs font-medium text-muted-foreground tabular-nums">
                    / {row.maxWeight}%
                  </span>
                </div>
                <ScoreProgressBar
                  value={safeNumericVal}
                  max={row.maxWeight}
                  className="mt-1.5 h-1"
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
    scoresToInputMap(selectedServerMonth.scores, selectedServerMonth.status)
  );
  const [remark, setRemark] = useState(selectedServerMonth.remark ?? '');
  const [signatureName, setSignatureName] = useState(
    selectedServerMonth.digitalSignature?.signedByName ?? detail.supervisorName
  );
  const [signatureError, setSignatureError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<MonthValidationErrors>({
    scores: {},
  });

  const [overallComment, setOverallComment] = useState(detail.comment ?? '');
  const [overallCommentError, setOverallCommentError] = useState<string | null>(
    null
  );

  const [showEvidence, setShowEvidence] = useState(false);
  const [confirmingFinalSubmit, setConfirmingFinalSubmit] = useState(false);
  const [previewMonthNumber, setPreviewMonthNumber] = useState<
    1 | 2 | 3 | 4 | null
  >(null);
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
    setScoreInputs(scoresToInputMap(next.scores, next.status));
    setRemark(next.remark ?? '');
    setSignatureName(
      next.digitalSignature?.signedByName ?? detail.supervisorName
    );
    setSignatureError(null);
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
        : trimmed.length > SUPERVISOR_INPUT_LIMITS.evaluationMonthLabelMax
          ? `Month label must not exceed ${SUPERVISOR_INPUT_LIMITS.evaluationMonthLabelMax} characters.`
          : undefined,
    }));
  };

  const handleRemarkChange = (value: string) => {
    setRemark(value);
    setFieldErrors((prev) => ({
      ...prev,
      remark:
        value.trim().length > SUPERVISOR_INPUT_LIMITS.evaluationRemarkMax
          ? `Monthly remark must not exceed ${SUPERVISOR_INPUT_LIMITS.evaluationRemarkMax} characters.`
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

  const filledCriteriaCount = ALL_CRITERIA.filter(
    (row) => scoreInputs[row.key].trim() !== ''
  ).length;

  const handleSaveMonth = async (submitMonth: boolean) => {
    setActionError(null);
    setActionSuccess(null);

    const validation = validateMonthFields(monthLabel, remark, scoreInputs);
    setFieldErrors(validation.errors);

    const trimmedSignature = signatureName.trim();
    let nextSignatureError: string | null = null;
    if (submitMonth) {
      if (
        trimmedSignature.length < SUPERVISOR_INPUT_LIMITS.evaluationSignatureMin
      ) {
        nextSignatureError = `Enter your full name (min ${SUPERVISOR_INPUT_LIMITS.evaluationSignatureMin} characters) to sign.`;
      } else if (
        trimmedSignature.length > SUPERVISOR_INPUT_LIMITS.evaluationSignatureMax
      ) {
        nextSignatureError = `Signature name must not exceed ${SUPERVISOR_INPUT_LIMITS.evaluationSignatureMax} characters.`;
      }
    }
    setSignatureError(nextSignatureError);

    const emptyCriteriaCount = ALL_CRITERIA.length - filledCriteriaCount;
    if (!validation.isValid || nextSignatureError) {
      if (emptyCriteriaCount > 0) {
        setActionError(
          `Please fill in all ${ALL_CRITERIA.length} evaluation fields (${emptyCriteriaCount} remaining) before ${submitMonth ? `submitting Month ${selectedMonthNumber} to the Department Head` : `saving Month ${selectedMonthNumber} draft`}.`
        );
      } else if (nextSignatureError) {
        setActionError(nextSignatureError);
      } else {
        setActionError(
          'Please fix the highlighted evaluation fields before continuing.'
        );
      }
      return;
    }

    if (submitMonth && monthTotal <= 0) {
      setActionError(
        'Cannot submit an empty evaluation (0.00%). Please enter evaluation scores for the criteria.'
      );
      return;
    }

    setIsMutating(true);
    const payload: MonthlyEvaluationActionPayload = {
      monthLabel: monthLabel.trim(),
      remark: remark.trim() || null,
      ...(submitMonth ? { signatureName: trimmedSignature } : {}),
      scores: validation.parsedScores,
    };

    try {
      if (submitMonth) {
        await onSubmitMonthly(selectedMonthNumber, payload);
        setActionSuccess(
          `${payload.monthLabel} combined report (Attendance Sheet + ${monthTotal.toFixed(2)}% Performance Evaluation) submitted to Department Head.`
        );
        setPreviewMonthNumber(selectedMonthNumber);
      } else {
        await onSaveMonthlyDraft(selectedMonthNumber, payload);
        setActionSuccess(`${payload.monthLabel} draft saved.`);
      }
      setScoreInputs(
        scoresToInputMap(
          validation.parsedScores,
          submitMonth ? 'SUBMITTED' : 'DRAFT'
        )
      );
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
    if (overallComment.trim().length > SUPERVISOR_INPUT_LIMITS.evaluationOverallCommentMax) {
      setOverallCommentError(
        `Evaluation comment must not exceed ${SUPERVISOR_INPUT_LIMITS.evaluationOverallCommentMax} characters.`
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
    if (overallComment.trim().length > SUPERVISOR_INPUT_LIMITS.evaluationOverallCommentMax) {
      setOverallCommentError(
        `Evaluation comment must not exceed ${SUPERVISOR_INPUT_LIMITS.evaluationOverallCommentMax} characters.`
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

  const previewMonthRecord = useMemo(
    () =>
      previewMonthNumber
        ? (detail.monthlyEvaluations.find(
            (m) => m.monthNumber === previewMonthNumber
          ) ?? null)
        : null,
    [detail.monthlyEvaluations, previewMonthNumber]
  );

  const previewAttendanceSheet = useMemo(
    () =>
      previewMonthNumber
        ? detail.monthlyAttendanceSheets?.find(
            (s) => s.periodNumber === previewMonthNumber
          )
        : undefined,
    [detail.monthlyAttendanceSheets, previewMonthNumber]
  );

  const { overallDbuSummary } = detail;
  const studentInitials = detail.student.name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');

  return (
    <>
      <div className={cn('space-y-6', previewMonthNumber !== null && 'print:hidden')}>
      {/* Header Card */}
      <Card className="overflow-hidden border-t-4 border-t-primary print:hidden">
        <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-2">
            <Link
              href="/supervisor/evaluations"
              className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
            >
              &larr; Back to Evaluations
            </Link>
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary-light text-sm font-bold text-primary">
                {studentInitials || 'ST'}
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
                    {detail.student.name}
                  </h1>
                  <Badge variant={isOverallLocked ? 'success' : 'secondary'}>
                    {isOverallLocked ? 'SUBMITTED & LOCKED' : 'IN PROGRESS'}
                  </Badge>
                </div>
                <p className="mt-0.5 text-xs text-muted-foreground sm:text-sm">
                  {detail.student.identifier} &bull; {detail.student.department}{' '}
                  &bull; {detail.companyName}
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {selectedServerMonth.status === 'SUBMITTED' ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setPreviewMonthNumber(selectedMonthNumber)}
              >
                View / Print Month {selectedMonthNumber} Report
              </Button>
            ) : (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => window.print()}
              >
                Print DBU Monthly Form
              </Button>
            )}
            <Link
              href={`/supervisor/reports/${encodeURIComponent(detail.student.id)}`}
              className={buttonVariants({ variant: 'primary', size: 'sm' })}
            >
              Final Report
            </Link>
          </div>
        </CardContent>
      </Card>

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
              {overallDbuSummary.generalPerformanceAvg.toFixed(2)}{' '}
              <span className="text-sm font-medium text-muted-foreground">
                / 25
              </span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-xs text-muted-foreground">
            <ScoreProgressBar
              value={overallDbuSummary.generalPerformanceAvg}
              max={25}
            />
            <p>Ethics, reliability &amp; teamwork avg</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Personal Skills (25%)</CardDescription>
            <CardTitle className="text-2xl font-bold tabular-nums">
              {overallDbuSummary.personalSkillsAvg.toFixed(2)}{' '}
              <span className="text-sm font-medium text-muted-foreground">
                / 25
              </span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-xs text-muted-foreground">
            <ScoreProgressBar
              value={overallDbuSummary.personalSkillsAvg}
              max={25}
            />
            <p>Tools, task completion &amp; problem solving</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Professional Skills (50%)</CardDescription>
            <CardTitle className="text-2xl font-bold tabular-nums">
              {overallDbuSummary.professionalSkillsAvg.toFixed(2)}{' '}
              <span className="text-sm font-medium text-muted-foreground">
                / 50
              </span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-xs text-muted-foreground">
            <ScoreProgressBar
              value={overallDbuSummary.professionalSkillsAvg}
              max={50}
            />
            <p>Technical, delivery &amp; project quality</p>
          </CardContent>
        </Card>
        <Card className="border-primary/30 bg-primary/[0.03]">
          <CardHeader className="pb-2">
            <CardDescription className="font-medium text-primary">
              Overall Placement Grade
            </CardDescription>
            <CardTitle className="text-2xl font-bold tabular-nums text-primary">
              {detail.totalPercentage.toFixed(2)}%
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-xs text-muted-foreground">
            <ScoreProgressBar value={detail.totalPercentage} max={100} />
            <p>
              {overallDbuSummary.monthsStartedCount} / 4 months scored (
              {overallDbuSummary.monthsSubmittedCount} sent to Head)
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Month Switcher Stepper Tabs */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 print:hidden">
        {detail.monthlyEvaluations.map((month) => {
          const isSelected = month.monthNumber === selectedMonthNumber;
          return (
            <button
              key={month.monthNumber}
              type="button"
              onClick={() => switchMonth(month.monthNumber)}
              className={cn(
                'group flex flex-col justify-between rounded-xl border p-3.5 text-left transition-all',
                isSelected
                  ? 'border-primary bg-primary/[0.05] ring-1 ring-primary shadow-xs'
                  : 'border-border bg-card hover:border-primary/40 hover:bg-muted/30'
              )}
            >
              <div className="flex w-full items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className={cn(
                      'inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold tabular-nums transition-colors',
                      isSelected
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-muted text-muted-foreground group-hover:bg-primary-light group-hover:text-primary'
                    )}
                  >
                    {month.monthNumber}
                  </span>
                  <span className="text-sm font-semibold text-foreground">
                    Month {month.monthNumber}
                  </span>
                </div>
                <Badge
                  variant={
                    month.status === 'SUBMITTED'
                      ? 'success'
                      : month.status === 'DRAFT'
                        ? 'warning'
                        : 'outline'
                  }
                >
                  {month.status === 'SUBMITTED'
                    ? 'Sent to Head'
                    : formatEnum(month.status)}
                </Badge>
              </div>
              <div className="mt-3 space-y-1.5">
                <div className="flex items-baseline justify-between gap-2">
                  <p className="truncate text-xs text-muted-foreground">
                    {month.monthLabel}
                  </p>
                  <p className="text-sm font-bold tabular-nums text-primary">
                    {month.status === 'NOT_STARTED'
                      ? '—'
                      : `${month.totalPercentage.toFixed(1)}%`}
                  </p>
                </div>
                <ScoreProgressBar
                  value={
                    month.status === 'NOT_STARTED' ? 0 : month.totalPercentage
                  }
                  max={100}
                  className="h-1"
                />
              </div>
            </button>
          );
        })}
      </div>

      {/* Official DBU Monthly Performance Evaluation Sheet */}
      <Card className="overflow-hidden border-t-4 border-t-primary print:border-0 print:shadow-none">
        <CardHeader className="space-y-4 border-b border-border bg-muted/15">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <CardTitle className="text-lg tracking-tight">
                  Month {selectedMonthNumber} &mdash; Performance Evaluation
                </CardTitle>
                <Badge
                  variant={
                    selectedServerMonth.status === 'SUBMITTED'
                      ? 'success'
                      : selectedServerMonth.status === 'DRAFT'
                        ? 'warning'
                        : 'outline'
                  }
                >
                  {selectedServerMonth.status === 'SUBMITTED'
                    ? 'Sent to Head'
                    : formatEnum(selectedServerMonth.status)}
                </Badge>
                {!isOverallLocked && (
                  <Badge
                    variant={
                      filledCriteriaCount === ALL_CRITERIA.length
                        ? 'success'
                        : 'outline'
                    }
                    className="tabular-nums"
                  >
                    {filledCriteriaCount} / {ALL_CRITERIA.length} filled
                  </Badge>
                )}
              </div>
              <CardDescription className="mt-1">
                DBU Official Monthly Format &bull; Enter an appropriate percentage
                out of each criterion&apos;s maximum weight.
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
          <div className="grid gap-3 rounded-xl border border-border bg-card p-4 text-sm sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <Input
                label="Month Label"
                value={monthLabel}
                maxLength={SUPERVISOR_INPUT_LIMITS.evaluationMonthLabelMax}
                disabled={isOverallLocked || isMutating}
                error={fieldErrors.monthLabel}
                onChange={(e) => handleMonthLabelChange(e.target.value)}
                placeholder={`Month ${selectedMonthNumber} (e.g. July 2026)`}
                className="h-9"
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
                Company Supervisor
              </p>
              <p className="mt-1.5 font-medium text-foreground">
                {detail.supervisorName}
              </p>
            </div>
            <div>
              <p className="text-xs font-medium text-muted-foreground">
                Student Name &amp; ID
              </p>
              <p className="mt-1.5 font-medium text-foreground">
                {detail.student.name}{' '}
                <span className="text-xs text-muted-foreground">
                  ({detail.student.identifier})
                </span>
              </p>
            </div>
            <div>
              <p className="text-xs font-medium text-muted-foreground">
                Department (at the Faculty)
              </p>
              <p className="mt-1.5 font-medium text-foreground">
                {detail.student.department}
              </p>
            </div>
            <div className="rounded-lg bg-primary-light/60 px-3 py-2">
              <p className="text-xs font-medium text-primary">
                Current Month Result
              </p>
              <p className="mt-0.5 text-xl font-bold tabular-nums text-primary">
                {monthTotal.toFixed(2)}{' '}
                <span className="text-xs font-semibold text-primary/80">
                  / 100%
                </span>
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

          <div className="flex flex-col gap-3 rounded-xl border border-primary/30 bg-primary/[0.04] p-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-semibold text-foreground">
                Result &mdash; Total Percentage (
                {monthLabel || `Month ${selectedMonthNumber}`})
              </p>
              <div className="mt-1.5 flex flex-wrap gap-2 text-xs text-muted-foreground tabular-nums">
                <span className="rounded-md bg-background/80 px-2 py-0.5 ring-1 ring-border">
                  General: {generalSubtotal.toFixed(2)} / 25%
                </span>
                <span className="rounded-md bg-background/80 px-2 py-0.5 ring-1 ring-border">
                  Personal: {personalSubtotal.toFixed(2)} / 25%
                </span>
                <span className="rounded-md bg-background/80 px-2 py-0.5 ring-1 ring-border">
                  Professional: {professionalSubtotal.toFixed(2)} / 50%
                </span>
              </div>
            </div>
            <div className="text-left sm:text-right">
              <span className="text-2xl font-bold tabular-nums text-primary">
                {monthTotal.toFixed(2)}%
              </span>
              <p className="text-[11px] font-medium text-muted-foreground">
                out of 100%
              </p>
            </div>
          </div>

          <div className="grid gap-4 lg:grid-cols-2 print:hidden">
            <div className="rounded-xl border border-border bg-muted/20 p-4">
              <Input
                label="Monthly Supervisor Note (optional)"
                value={remark}
                maxLength={SUPERVISOR_INPUT_LIMITS.evaluationRemarkMax}
                disabled={isOverallLocked || isMutating}
                error={fieldErrors.remark}
                onChange={(e) => handleRemarkChange(e.target.value)}
                placeholder="Optional performance remark for this month..."
                className="bg-background"
              />
            </div>

            {!isOverallLocked && (
              <div className="rounded-xl border border-border bg-muted/20 p-4">
                <Input
                  label="Supervisor Digital Signature (applied to PDF & Head Submission)"
                  value={signatureName}
                  maxLength={SUPERVISOR_INPUT_LIMITS.evaluationSignatureMax}
                  disabled={isMutating}
                  error={signatureError ?? undefined}
                  onChange={(e) => {
                    const next = e.target.value;
                    setSignatureName(next);
                    const trimmed = next.trim();
                    if (
                      trimmed.length >=
                        SUPERVISOR_INPUT_LIMITS.evaluationSignatureMin &&
                      trimmed.length <=
                        SUPERVISOR_INPUT_LIMITS.evaluationSignatureMax
                    ) {
                      setSignatureError(null);
                    }
                  }}
                  placeholder="Type your full name to digitally sign..."
                  className="bg-background"
                />
              </div>
            )}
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

        {(selectedServerMonth.status === 'SUBMITTED' || !isOverallLocked) && (
          <CardFooter className="flex flex-wrap items-center justify-between gap-3 border-t border-border bg-muted/15 pt-4 print:hidden">
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              {selectedServerMonth.submittedAt ? (
                <>
                  <Badge variant="success">Signed &amp; Sent</Badge>
                  <span>
                    by{' '}
                    <strong className="text-foreground">
                      {selectedServerMonth.digitalSignature?.signedByName ??
                        detail.supervisorName}
                    </strong>{' '}
                    on {formatDate(selectedServerMonth.submittedAt)}
                  </span>
                </>
              ) : selectedServerMonth.updatedAt ? (
                <span>
                  Draft saved {formatDate(selectedServerMonth.updatedAt)}
                </span>
              ) : (
                <span>Not saved yet</span>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              {selectedServerMonth.status === 'SUBMITTED' && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setPreviewMonthNumber(selectedMonthNumber)}
                >
                  View / Download Combined Report
                </Button>
              )}
              {!isOverallLocked && (
                <>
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
                      ? `Resign & Resend Month ${selectedMonthNumber} to Head`
                      : `Sign & Submit Month ${selectedMonthNumber} to Head`}
                  </Button>
                </>
              )}
            </div>
          </CardFooter>
        )}
      </Card>

      {/* Final Overall Evaluation Lock Section */}
      <Card className="print:hidden">
        <CardHeader className="border-b border-border pb-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <CardTitle className="text-base">
                Final Semester Evaluation Sign-Off
              </CardTitle>
              <CardDescription className="mt-1">
                Locks all monthly evaluations and publishes the overall{' '}
                <strong className="text-foreground">
                  {detail.totalPercentage.toFixed(2)}%
                </strong>{' '}
                grade to the Academic Mentor, Defense Committee, and Student.
              </CardDescription>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {detail.monthlyEvaluations.map((m) => (
                <Badge
                  key={m.monthNumber}
                  variant={
                    m.status === 'SUBMITTED'
                      ? 'success'
                      : m.status === 'DRAFT'
                        ? 'warning'
                        : 'outline'
                  }
                >
                  M{m.monthNumber}{' '}
                  {m.status === 'SUBMITTED'
                    ? '✓'
                    : m.status === 'DRAFT'
                      ? '•'
                      : '—'}
                </Badge>
              ))}
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-3 pt-4">
          <textarea
            rows={3}
            maxLength={SUPERVISOR_INPUT_LIMITS.evaluationOverallCommentMax}
            disabled={isOverallLocked || isMutating}
            value={overallComment}
            onChange={(e) => {
              setOverallComment(e.target.value);
              setOverallCommentError(
                e.target.value.trim().length >
                  SUPERVISOR_INPUT_LIMITS.evaluationOverallCommentMax
                  ? `Evaluation comment must not exceed ${SUPERVISOR_INPUT_LIMITS.evaluationOverallCommentMax} characters.`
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
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="text-destructive">
              {overallCommentError ?? ''}
            </span>
            <span className="text-muted-foreground tabular-nums">
              {overallComment.length} /{' '}
              {SUPERVISOR_INPUT_LIMITS.evaluationOverallCommentMax}
            </span>
          </div>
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
      <Card className="print:hidden">
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3 py-4">
          <div className="space-y-1">
            <CardTitle className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
              Live Tasks &amp; Attendance Evidence
            </CardTitle>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <Badge variant="success" className="tabular-nums">
                {detail.breakdown.attendance.presentDays} Present
              </Badge>
              <Badge
                variant={
                  detail.breakdown.attendance.absentDays >= 5
                    ? 'destructive'
                    : 'outline'
                }
                className="tabular-nums"
              >
                {detail.breakdown.attendance.absentDays} Absent
              </Badge>
            </div>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setShowEvidence((prev) => !prev)}
          >
            {showEvidence ? 'Hide Evidence' : 'Show Live Tasks & Attendance'}
          </Button>
        </CardHeader>

        {showEvidence && (
          <CardContent className="border-t border-border pt-4">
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
          </CardContent>
        )}
      </Card>
      </div>

      {previewMonthRecord && (
        <CombinedMonthlyReportModal
          open={previewMonthNumber !== null}
          detail={detail}
          month={previewMonthRecord}
          attendanceSheet={previewAttendanceSheet}
          onClose={() => setPreviewMonthNumber(null)}
        />
      )}
    </>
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
