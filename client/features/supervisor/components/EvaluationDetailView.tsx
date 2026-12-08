'use client';

import { useState } from 'react';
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
import { formatDate, formatEnum } from '@/lib/utils';
import { getSupervisorErrorMessage } from '../api/supervisor.api';
import { useSupervisorEvaluationDetail } from '../hooks/useSupervisorEvaluationDetail';
import type {
  EvaluationActionPayload,
  SupervisorEvaluationDetail,
  WeightedTaskComponent,
} from '../types/supervisor.types';

function WeightedTasksSection({
  title,
  description,
  component,
  effectiveWeight,
  effectiveWeightedScore,
  extraNote,
}: Readonly<{
  title: string;
  description: string;
  component: WeightedTaskComponent;
  effectiveWeight: number;
  effectiveWeightedScore: number;
  extraNote?: string | null;
}>) {
  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle>{title}</CardTitle>
            <CardDescription>{description}</CardDescription>
          </div>
          <Badge variant="primary" className="text-sm tabular-nums">
            {effectiveWeightedScore.toFixed(2)} / {effectiveWeight} pts
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-wrap gap-4 text-xs text-muted-foreground">
          <span>
            Items: <strong className="text-foreground">{component.tasksCount}</strong>
          </span>
          <span>
            Reviewed:{' '}
            <strong className="text-foreground">{component.reviewedCount}</strong>
          </span>
          <span>
            Raw Points:{' '}
            <strong className="text-foreground tabular-nums">
              {component.rawAwardedScore.toFixed(2)} /{' '}
              {component.rawMaxScore.toFixed(2)}
            </strong>
          </span>
          {extraNote && (
            <span className="font-medium text-primary">{extraNote}</span>
          )}
        </div>

        {component.tasks.length === 0 ? (
          <EmptyState
            title="No active items in this category"
            description="Assign and score items in this category on the Tasks page to contribute points."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-border text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  <th className="py-2 pr-3">Title</th>
                  <th className="py-2 px-3">Project</th>
                  <th className="py-2 px-3">Status</th>
                  <th className="py-2 pl-3 text-right">Score</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {component.tasks.map((task) => (
                  <tr key={task.id}>
                    <td className="py-2.5 pr-3">
                      <Link
                        href={`/supervisor/tasks/${encodeURIComponent(task.id)}`}
                        className="font-medium text-foreground hover:text-primary hover:underline"
                      >
                        {task.title}
                      </Link>
                    </td>
                    <td className="py-2.5 px-3 text-xs text-muted-foreground">
                      {task.projectName ?? 'Standalone'}
                    </td>
                    <td className="py-2.5 px-3">
                      <Badge
                        variant={
                          task.status === 'REVIEWED'
                            ? 'success'
                            : task.status === 'SUBMITTED'
                              ? 'warning'
                              : 'outline'
                        }
                      >
                        {formatEnum(task.status)}
                      </Badge>
                    </td>
                    <td className="py-2.5 pl-3 text-right tabular-nums">
                      <span
                        className={
                          task.isUnsubmittedOrUnreviewed
                            ? 'text-muted-foreground'
                            : 'font-semibold text-foreground'
                        }
                      >
                        {task.effectiveScore} / {task.maxScore}
                      </span>
                      {task.isUnsubmittedOrUnreviewed && (
                        <span className="ml-1.5 text-xs text-muted-foreground">
                          (0 until reviewed)
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function roundTwo(value: number): number {
  return Math.round(value * 100) / 100;
}

function EditPencilIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.121 2.121 0 1 1 3 3L7 19l-4 1 1-4Z" />
    </svg>
  );
}

interface ParsedDirectScore {
  hasInput: boolean;
  isValid: boolean;
  value: number | null;
  error: string | null;
}

function parseDirectScore(raw: string, maxWeight: number): ParsedDirectScore {
  const trimmed = raw.trim();
  if (trimmed === '') {
    return { hasInput: false, isValid: true, value: null, error: null };
  }
  const num = Number(trimmed);
  if (!Number.isFinite(num) || num < 0 || num > maxWeight) {
    return {
      hasInput: true,
      isValid: false,
      value: null,
      error: `Score must be between 0 and ${maxWeight}.`,
    };
  }
  return {
    hasInput: true,
    isValid: true,
    value: roundTwo(num),
    error: null,
  };
}

function computeComponentPreviewScore(
  isLocked: boolean,
  lockedScore: number,
  parsed: ParsedDirectScore,
  maxWeight: number,
  autoScoreRatio: number
): number {
  if (isLocked) return lockedScore;
  if (parsed.hasInput && parsed.isValid && parsed.value !== null) {
    return parsed.value;
  }
  return roundTwo(Math.min(maxWeight, Math.max(0, autoScoreRatio * maxWeight)));
}

function EditableScoreCard({
  title,
  weight,
  score,
  subtitle,
  inputValue,
  isEditing,
  isLocked,
  isMutating,
  parsedState,
  onToggleEdit,
  onChangeInput,
  onClearManual,
}: Readonly<{
  title: string;
  weight: number;
  score: number;
  subtitle: string;
  inputValue: string;
  isEditing: boolean;
  isLocked: boolean;
  isMutating: boolean;
  parsedState: ParsedDirectScore;
  onToggleEdit: () => void;
  onChangeInput: (val: string) => void;
  onClearManual: () => void;
}>) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <div className="flex items-start justify-between gap-2">
          <CardDescription>
            {title} ({weight}%)
          </CardDescription>
          {!isLocked && (
            <button
              type="button"
              disabled={isMutating}
              onClick={onToggleEdit}
              aria-label={`Edit ${title} score`}
              title={`Edit ${title} score (0 – ${weight})`}
              className="rounded-md p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-50"
            >
              <EditPencilIcon />
            </button>
          )}
        </div>
        {!isEditing && (
          <CardTitle className="text-2xl font-bold tabular-nums">
            {score.toFixed(2)} / {weight}
          </CardTitle>
        )}
      </CardHeader>
      <CardContent className="space-y-2 text-xs text-muted-foreground">
        {isEditing && !isLocked ? (
          <>
            <Input
              label={`Score (0 – ${weight})`}
              type="number"
              min={0}
              max={weight}
              step="0.5"
              disabled={isMutating}
              placeholder={`Auto (${score.toFixed(2)})`}
              value={inputValue}
              error={parsedState.error ?? undefined}
              onChange={(e) => onChangeInput(e.target.value)}
            />
            <div className="flex items-center justify-between gap-2 pt-1">
              {parsedState.hasInput ? (
                <button
                  type="button"
                  disabled={isMutating}
                  onClick={onClearManual}
                  className="text-xs font-medium text-primary hover:underline"
                >
                  Reset to auto
                </button>
              ) : (
                <span>Leave empty for auto</span>
              )}
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isMutating}
                onClick={onToggleEdit}
              >
                Done
              </Button>
            </div>
          </>
        ) : (
          <p>
            {parsedState.hasInput && parsedState.isValid
              ? 'Custom score entered directly'
              : subtitle}
          </p>
        )}
      </CardContent>
    </Card>
  );
}

function EvaluationDetailContent({
  detail,
  onSaveDraft,
  onSubmitFinal,
}: Readonly<{
  detail: SupervisorEvaluationDetail;
  onSaveDraft: (payload: EvaluationActionPayload) => Promise<void>;
  onSubmitFinal: (payload: EvaluationActionPayload) => Promise<void>;
}>) {
  const [comment, setComment] = useState(detail.comment ?? '');
  const [isEditingVolumes, setIsEditingVolumes] = useState(false);
  const [editingScoreBox, setEditingScoreBox] = useState<
    'project' | 'daily' | 'attendance' | null
  >(null);

  const [projectWeightInput, setProjectWeightInput] = useState(
    String(detail.weights.finalProjectWeight)
  );
  const [dailyWeightInput, setDailyWeightInput] = useState(
    String(detail.weights.dailyContributionsWeight)
  );
  const [attendanceWeightInput, setAttendanceWeightInput] = useState(
    String(detail.weights.attendanceWeight)
  );

  const [directProjectScoreInput, setDirectProjectScoreInput] = useState(
    detail.directFinalProjectScore !== null
      ? String(detail.directFinalProjectScore)
      : ''
  );
  const [directDailyScoreInput, setDirectDailyScoreInput] = useState(
    detail.directDailyContributionsScore !== null
      ? String(detail.directDailyContributionsScore)
      : ''
  );
  const [directAttendanceScoreInput, setDirectAttendanceScoreInput] = useState(
    detail.directAttendanceScore !== null
      ? String(detail.directAttendanceScore)
      : ''
  );

  const [confirmingSubmit, setConfirmingSubmit] = useState(false);
  const [isMutating, setIsMutating] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  const isLocked = detail.status === 'SUBMITTED';
  const { finalProject, dailyContributions, attendance } = detail.breakdown;

  const parsedProjectWeight = Number(projectWeightInput);
  const parsedDailyWeight = Number(dailyWeightInput);
  const parsedAttendanceWeight = Number(attendanceWeightInput);

  const effectiveProjectWeight =
    Number.isFinite(parsedProjectWeight) && parsedProjectWeight >= 0
      ? parsedProjectWeight
      : detail.weights.finalProjectWeight;
  const effectiveDailyWeight =
    Number.isFinite(parsedDailyWeight) && parsedDailyWeight >= 0
      ? parsedDailyWeight
      : detail.weights.dailyContributionsWeight;
  const effectiveAttendanceWeight =
    Number.isFinite(parsedAttendanceWeight) && parsedAttendanceWeight >= 0
      ? parsedAttendanceWeight
      : detail.weights.attendanceWeight;

  const weightSum = roundTwo(
    effectiveProjectWeight + effectiveDailyWeight + effectiveAttendanceWeight
  );
  const isWeightSumValid = Math.abs(weightSum - 100) <= 0.01;

  const projectScoreState = parseDirectScore(
    directProjectScoreInput,
    effectiveProjectWeight
  );
  const dailyScoreState = parseDirectScore(
    directDailyScoreInput,
    effectiveDailyWeight
  );
  const attendanceScoreState = parseDirectScore(
    directAttendanceScoreInput,
    effectiveAttendanceWeight
  );

  const areDirectScoresValid =
    projectScoreState.isValid &&
    dailyScoreState.isValid &&
    attendanceScoreState.isValid;

  const hasAnyDirectScore =
    (projectScoreState.hasInput && projectScoreState.isValid) ||
    (dailyScoreState.hasInput && dailyScoreState.isValid) ||
    (attendanceScoreState.hasInput && attendanceScoreState.isValid);

  const previewProjectScore = computeComponentPreviewScore(
    isLocked,
    finalProject.weightedScore,
    projectScoreState,
    effectiveProjectWeight,
    finalProject.rawMaxScore > 0
      ? finalProject.rawAwardedScore / finalProject.rawMaxScore
      : 0
  );

  const previewDailyScore = computeComponentPreviewScore(
    isLocked,
    dailyContributions.weightedScore,
    dailyScoreState,
    effectiveDailyWeight,
    dailyContributions.rawMaxScore > 0
      ? dailyContributions.rawAwardedScore / dailyContributions.rawMaxScore
      : 0
  );

  const previewAttendanceScore = computeComponentPreviewScore(
    isLocked,
    attendance.weightedScore,
    attendanceScoreState,
    effectiveAttendanceWeight,
    attendance.totalDays > 0
      ? attendance.effectiveAttendedDays / attendance.totalDays
      : 0
  );

  const previewTotalPercentage = isLocked
    ? detail.totalPercentage
    : roundTwo(
        Math.min(
          100,
          previewProjectScore + previewDailyScore + previewAttendanceScore
        )
      );

  const canSubmitWithDraftInputs =
    !isLocked &&
    isWeightSumValid &&
    areDirectScoresValid &&
    (detail.rawTasksMaxScore > 0 ||
      attendance.totalDays > 0 ||
      hasAnyDirectScore);

  const scoreValidationError =
    projectScoreState.error ??
    dailyScoreState.error ??
    attendanceScoreState.error;

  function buildValidatedPayload(): EvaluationActionPayload | null {
    if (
      !Number.isFinite(parsedProjectWeight) ||
      !Number.isFinite(parsedDailyWeight) ||
      !Number.isFinite(parsedAttendanceWeight) ||
      parsedProjectWeight < 0 ||
      parsedDailyWeight < 0 ||
      parsedAttendanceWeight < 0 ||
      parsedProjectWeight > 100 ||
      parsedDailyWeight > 100 ||
      parsedAttendanceWeight > 100
    ) {
      setActionError('Each component weight must be between 0 and 100.');
      return null;
    }

    if (!isWeightSumValid) {
      setActionError(
        `Component weights must sum to 100 (currently ${weightSum}).`
      );
      return null;
    }

    if (!areDirectScoresValid) {
      setActionError(
        scoreValidationError ??
          'One or more scores exceed their configured volume.'
      );
      return null;
    }

    return {
      comment: comment.trim() || null,
      finalProjectWeight: roundTwo(parsedProjectWeight),
      dailyContributionsWeight: roundTwo(parsedDailyWeight),
      attendanceWeight: roundTwo(parsedAttendanceWeight),
      finalProjectScore: projectScoreState.value,
      dailyContributionsScore: dailyScoreState.value,
      attendanceScore: attendanceScoreState.value,
    };
  }

  async function handleSaveDraft() {
    setActionError(null);
    setActionSuccess(null);
    const payload = buildValidatedPayload();
    if (!payload) return;

    setIsMutating(true);
    try {
      await onSaveDraft(payload);
      setActionSuccess('Evaluation weights, project grade, and draft saved.');
    } catch (err: unknown) {
      setActionError(
        getSupervisorErrorMessage(err, 'Failed to save evaluation draft.')
      );
    } finally {
      setIsMutating(false);
    }
  }

  async function handleConfirmSubmit() {
    setActionError(null);
    setActionSuccess(null);
    const payload = buildValidatedPayload();
    if (!payload) {
      setConfirmingSubmit(false);
      return;
    }

    setIsMutating(true);
    try {
      await onSubmitFinal(payload);
      setConfirmingSubmit(false);
      setActionSuccess(
        'Final evaluation submitted and locked. Task edits and scores are now frozen.'
      );
    } catch (err: unknown) {
      setActionError(
        getSupervisorErrorMessage(err, 'Failed to submit final evaluation.')
      );
    } finally {
      setIsMutating(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              {detail.student.name}
            </h1>
            <Badge variant={isLocked ? 'success' : 'secondary'}>
              {formatEnum(detail.status)}
            </Badge>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            {detail.student.identifier} &bull; {detail.student.department} &bull;{' '}
            {detail.student.academicYear}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            href={`/supervisor/students/${encodeURIComponent(detail.student.id)}`}
            className={buttonVariants({ variant: 'outline', size: 'sm' })}
          >
            Student Details
          </Link>
          <Link
            href="/supervisor/evaluations"
            className={buttonVariants({ variant: 'outline', size: 'sm' })}
          >
            All Evaluations
          </Link>
        </div>
      </div>

      {isLocked && (
        <Alert variant="success" title="Evaluation Submitted & Locked">
          Final grade ({detail.totalPercentage.toFixed(2)}%) was submitted
          {detail.submittedAt ? ` on ${formatDate(detail.submittedAt)}` : ''}.
          Further edits to task scores and this evaluation are locked.
        </Alert>
      )}

      {actionError && (
        <Alert variant="error" title="Evaluation Action Failed">
          {actionError}
        </Alert>
      )}

      {actionSuccess && (
        <Alert variant="success" title="Saved">
          {actionSuccess}
        </Alert>
      )}

      {/* Score Volume Configuration (label by default, edit icon toggles inputs) */}
      <Card>
        <CardHeader className={isEditingVolumes ? undefined : 'pb-4'}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <CardTitle>Score Volume Configuration</CardTitle>
              <CardDescription>
                {isEditingVolumes
                  ? 'Customize the 100% weight split across Final Project, Daily Contributions, and Attendance.'
                  : 'Configured component maximums (must total 100%).'}
              </CardDescription>
            </div>
            {!isLocked && (
              <div className="flex items-center gap-2">
                {isEditingVolumes && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={isMutating}
                    onClick={() => {
                      setProjectWeightInput('50');
                      setDailyWeightInput('40');
                      setAttendanceWeightInput('10');
                    }}
                  >
                    Reset to 50 / 40 / 10
                  </Button>
                )}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isMutating}
                  onClick={() => setIsEditingVolumes((prev) => !prev)}
                >
                  {isEditingVolumes ? (
                    'Done'
                  ) : (
                    <span className="inline-flex items-center gap-1.5">
                      <EditPencilIcon />
                      Edit Volumes
                    </span>
                  )}
                </Button>
              </div>
            )}
          </div>

          {!isEditingVolumes && (
            <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
              <Badge variant="outline">
                Final Project: {effectiveProjectWeight}%
              </Badge>
              <Badge variant="outline">
                Daily Contributions: {effectiveDailyWeight}%
              </Badge>
              <Badge variant="outline">
                Attendance: {effectiveAttendanceWeight}%
              </Badge>
              <Badge variant={isWeightSumValid ? 'secondary' : 'destructive'}>
                Total: {weightSum}%
              </Badge>
            </div>
          )}
        </CardHeader>

        {isEditingVolumes && !isLocked && (
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <Input
                label="Final Project Weight (%)"
                type="number"
                min={0}
                max={100}
                step="1"
                disabled={isMutating}
                value={projectWeightInput}
                onChange={(e) => setProjectWeightInput(e.target.value)}
              />
              <Input
                label="Daily Contributions Weight (%)"
                type="number"
                min={0}
                max={100}
                step="1"
                disabled={isMutating}
                value={dailyWeightInput}
                onChange={(e) => setDailyWeightInput(e.target.value)}
              />
              <Input
                label="Attendance Weight (%)"
                type="number"
                min={0}
                max={100}
                step="1"
                disabled={isMutating}
                value={attendanceWeightInput}
                onChange={(e) => setAttendanceWeightInput(e.target.value)}
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border bg-muted/30 px-3 py-2 text-xs">
              <span>
                Total Weight Split:{' '}
                <strong
                  className={
                    isWeightSumValid
                      ? 'text-foreground tabular-nums'
                      : 'text-destructive tabular-nums'
                  }
                >
                  {weightSum} / 100%
                </strong>
              </span>
              {!isWeightSumValid && (
                <span className="font-medium text-destructive">
                  Weights must sum to 100% before saving or submitting.
                </span>
              )}
            </div>
          </CardContent>
        )}
      </Card>

      {/* Weighted Summary Cards (edit icons at top-right of the 3 component cards only) */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <EditableScoreCard
          title="Final Project"
          weight={effectiveProjectWeight}
          score={previewProjectScore}
          subtitle={`${finalProject.reviewedCount} of ${finalProject.tasksCount} project item(s) reviewed`}
          inputValue={directProjectScoreInput}
          isEditing={editingScoreBox === 'project'}
          isLocked={isLocked}
          isMutating={isMutating}
          parsedState={projectScoreState}
          onToggleEdit={() =>
            setEditingScoreBox((prev) => (prev === 'project' ? null : 'project'))
          }
          onChangeInput={setDirectProjectScoreInput}
          onClearManual={() => setDirectProjectScoreInput('')}
        />

        <EditableScoreCard
          title="Daily Contributions"
          weight={effectiveDailyWeight}
          score={previewDailyScore}
          subtitle={`${dailyContributions.reviewedCount} of ${dailyContributions.tasksCount} daily task(s) reviewed`}
          inputValue={directDailyScoreInput}
          isEditing={editingScoreBox === 'daily'}
          isLocked={isLocked}
          isMutating={isMutating}
          parsedState={dailyScoreState}
          onToggleEdit={() =>
            setEditingScoreBox((prev) => (prev === 'daily' ? null : 'daily'))
          }
          onChangeInput={setDirectDailyScoreInput}
          onClearManual={() => setDirectDailyScoreInput('')}
        />

        <EditableScoreCard
          title="Attendance"
          weight={effectiveAttendanceWeight}
          score={previewAttendanceScore}
          subtitle={`${attendance.effectiveAttendedDays} / ${attendance.totalDays} attended day(s)`}
          inputValue={directAttendanceScoreInput}
          isEditing={editingScoreBox === 'attendance'}
          isLocked={isLocked}
          isMutating={isMutating}
          parsedState={attendanceScoreState}
          onToggleEdit={() =>
            setEditingScoreBox((prev) =>
              prev === 'attendance' ? null : 'attendance'
            )
          }
          onChangeInput={setDirectAttendanceScoreInput}
          onClearManual={() => setDirectAttendanceScoreInput('')}
        />

        <Card className="border-primary/40 bg-primary/5">
          <CardHeader className="pb-2">
            <CardDescription>Total Supervisor Grade</CardDescription>
            <CardTitle className="text-3xl font-bold tabular-nums text-primary">
              {previewTotalPercentage.toFixed(2)}%
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Raw task points: {detail.rawTasksAwardedScore.toFixed(2)} /{' '}
            {detail.rawTasksMaxScore.toFixed(2)}
          </CardContent>
        </Card>
      </div>

      {/* Component 1: Final Project */}
      <WeightedTasksSection
        title={`1. Final Project Deliverables (${effectiveProjectWeight}%)`}
        description="Evaluates completed project work and individual contribution quality."
        component={finalProject}
        effectiveWeight={effectiveProjectWeight}
        effectiveWeightedScore={previewProjectScore}
        extraNote={
          projectScoreState.hasInput && projectScoreState.isValid
            ? `Direct score active: ${previewProjectScore.toFixed(2)} / ${effectiveProjectWeight}`
            : null
        }
      />

      {/* Component 2: Daily Contributions */}
      <WeightedTasksSection
        title={`2. Daily Contributions & Tasks (${effectiveDailyWeight}%)`}
        description="Evaluates daily assigned tasks, milestones, and submissions (unreviewed items count as 0)."
        component={dailyContributions}
        effectiveWeight={effectiveDailyWeight}
        effectiveWeightedScore={previewDailyScore}
        extraNote={
          dailyScoreState.hasInput && dailyScoreState.isValid
            ? `Direct score active: ${previewDailyScore.toFixed(2)} / ${effectiveDailyWeight}`
            : null
        }
      />

      {/* Component 3: Attendance */}
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle>3. Attendance Score ({effectiveAttendanceWeight}%)</CardTitle>
              <CardDescription>
                Proportional score: (Present + Excused + 0.5 &times; Late) &divide;
                Total Recorded Days &times; {effectiveAttendanceWeight}.
                {attendanceScoreState.hasInput && attendanceScoreState.isValid
                  ? ` Direct score active: ${previewAttendanceScore.toFixed(2)} / ${effectiveAttendanceWeight}.`
                  : ''}
              </CardDescription>
            </div>
            <Badge variant="primary" className="text-sm tabular-nums">
              {previewAttendanceScore.toFixed(2)} / {effectiveAttendanceWeight} pts
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-5">
            <div className="rounded-md border border-border p-3">
              <p className="text-xs text-muted-foreground">Total Recorded</p>
              <p className="mt-1 text-lg font-semibold tabular-nums">
                {attendance.totalDays}
              </p>
            </div>
            <div className="rounded-md border border-border p-3">
              <p className="text-xs text-muted-foreground">Present</p>
              <p className="mt-1 text-lg font-semibold tabular-nums">
                {attendance.presentDays}
              </p>
            </div>
            <div className="rounded-md border border-border p-3">
              <p className="text-xs text-muted-foreground">Excused</p>
              <p className="mt-1 text-lg font-semibold tabular-nums">
                {attendance.excusedDays}
              </p>
            </div>
            <div className="rounded-md border border-border p-3">
              <p className="text-xs text-muted-foreground">Late (0.5 credit)</p>
              <p className="mt-1 text-lg font-semibold tabular-nums">
                {attendance.lateDays}
              </p>
            </div>
            <div className="rounded-md border border-border p-3">
              <p className="text-xs text-muted-foreground">Absent (0 credit)</p>
              <p className="mt-1 text-lg font-semibold tabular-nums text-destructive">
                {attendance.absentDays}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Excluded CANCELLED tasks */}
      {detail.cancelledTasks.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Excluded Cancelled Tasks</CardTitle>
            <CardDescription>
              Cancelled items are preserved for audit history and excluded from
              grading calculations.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="divide-y divide-border text-sm">
              {detail.cancelledTasks.map((task) => (
                <li
                  key={task.id}
                  className="flex flex-wrap items-center justify-between gap-2 py-2 first:pt-0 last:pb-0"
                >
                  <div>
                    <p className="font-medium text-foreground">{task.title}</p>
                    {task.cancelReason && (
                      <p className="text-xs text-muted-foreground">
                        Reason: {task.cancelReason}
                      </p>
                    )}
                  </div>
                  <Badge variant="outline">
                    Cancelled ({task.maxScore} pts excluded)
                  </Badge>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      {/* Comment & Submit Controls */}
      <Card>
        <CardHeader>
          <CardTitle>Supervisor Remarks & Final Submission</CardTitle>
          <CardDescription>
            Save your evaluation as a draft anytime, or submit to lock the final
            score ({previewTotalPercentage.toFixed(2)}%).
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <label
            htmlFor="supervisor-evaluation-comment"
            className="block text-sm font-medium text-foreground"
          >
            Overall Supervisor Comment (optional)
          </label>
          <textarea
            id="supervisor-evaluation-comment"
            rows={4}
            maxLength={2000}
            disabled={isLocked || isMutating}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Summarize the student's project contribution, daily discipline, and technical growth..."
            className="w-full rounded-md border border-input bg-card px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-60"
          />
          {!canSubmitWithDraftInputs && !isLocked && (
            <p className="text-xs text-destructive">
              {!isWeightSumValid
                ? `Component weights must sum to 100 (currently ${weightSum}).`
                : !areDirectScoresValid
                  ? (scoreValidationError ??
                    'Component scores cannot exceed their configured volumes.')
                  : detail.submitBlockedReason}
            </p>
          )}
        </CardContent>
        {!isLocked && (
          <CardFooter className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
            <Button
              variant="outline"
              disabled={
                !detail.canSaveDraft ||
                !isWeightSumValid ||
                !areDirectScoresValid ||
                isMutating
              }
              onClick={() => void handleSaveDraft()}
            >
              {isMutating ? 'Saving...' : 'Save Draft'}
            </Button>

            {confirmingSubmit ? (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-medium text-muted-foreground">
                  Confirm lock at {previewTotalPercentage.toFixed(2)}%?
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={isMutating}
                  onClick={() => setConfirmingSubmit(false)}
                >
                  Cancel
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  disabled={!canSubmitWithDraftInputs || isMutating}
                  onClick={() => void handleConfirmSubmit()}
                >
                  {isMutating ? 'Submitting...' : 'Confirm Final Submit'}
                </Button>
              </div>
            ) : (
              <Button
                variant="primary"
                disabled={!canSubmitWithDraftInputs || isMutating}
                onClick={() => setConfirmingSubmit(true)}
              >
                Submit &amp; Lock Evaluation
              </Button>
            )}
          </CardFooter>
        )}
      </Card>
    </div>
  );
}

export function SupervisorEvaluationDetailClient({
  studentId,
}: Readonly<{
  studentId: string;
}>) {
  const { detail, isLoading, error, refresh, saveDraft, submitFinal } =
    useSupervisorEvaluationDetail(studentId);

  return (
    <RoleGuard
      allowedRoles={['SUPERVISOR']}
      fallback={
        <Card>
          <CardContent className="p-6 text-sm text-destructive">
            Access restricted. Workplace Supervisor (SUPERVISOR) privileges are required.
          </CardContent>
        </Card>
      }
    >
      {error && (
        <Alert
          variant="error"
          title="Unable to load student evaluation"
          className="mb-4"
        >
          <div className="mt-1 flex items-center justify-between gap-3">
            <span>{error}</span>
            <Button variant="outline" size="sm" onClick={() => void refresh()}>
              Retry
            </Button>
          </div>
        </Alert>
      )}

      {isLoading ? (
        <PageLoader message="Loading evaluation breakdown..." />
      ) : !detail ? (
        <Card>
          <CardContent className="p-6">
            <EmptyState
              title="Evaluation not found"
              description="This student is either not assigned to you or does not exist."
            />
          </CardContent>
        </Card>
      ) : (
        <EvaluationDetailContent
          key={`${detail.placementId}-${detail.status}-${detail.submittedAt ?? 'draft'}`}
          detail={detail}
          onSaveDraft={async (payload) => {
            await saveDraft(payload);
          }}
          onSubmitFinal={async (payload) => {
            await submitFinal(payload);
          }}
        />
      )}
    </RoleGuard>
  );
}
