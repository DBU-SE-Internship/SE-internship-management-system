'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Alert } from '@/components/feedback/alert';
import { PageLoader } from '@/components/feedback/loading-spinner';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { formatDate } from '@/lib/utils';
import {
  fetchActiveDefenseRubric,
  fetchDefenseSchedules,
  fetchScheduleDeliverables,
  submitDefenseEvaluation,
  updateCandidateAttendance,
} from '../api/defense-committee.api';
import type {
  CandidateDeliverablesSummary,
  DefenseAttendanceStatus,
  DefenseCandidateSchedule,
  DefenseRubricCriterion,
} from '../types/defense-committee.types';

interface DefenseEvaluationDetailPageProps {
  scheduleId: string;
}

export function DefenseEvaluationDetailPage({
  scheduleId,
}: DefenseEvaluationDetailPageProps) {
  const [deliverables, setDeliverables] =
    useState<CandidateDeliverablesSummary | null>(null);
  const [schedule, setSchedule] = useState<DefenseCandidateSchedule | null>(
    null
  );
  const [rubric, setRubric] = useState<DefenseRubricCriterion[]>([]);
  const [scoresMap, setScoresMap] = useState<Record<string, string>>({});
  const [remarks, setRemarks] = useState('');

  const [loading, setLoading] = useState(true);
  const [savingAttendance, setSavingAttendance] = useState(false);
  const [submittingEval, setSubmittingEval] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadWorkspace = useCallback(async () => {
    try {
      const [delivData, schedulesData, rubricData] = await Promise.all([
        fetchScheduleDeliverables(scheduleId),
        fetchDefenseSchedules(),
        fetchActiveDefenseRubric(),
      ]);

      const currentSchedule =
        schedulesData.find((s) => s.id === scheduleId) ?? null;

      setDeliverables(delivData);
      setSchedule(currentSchedule);
      setRubric(rubricData);

      const initialScores: Record<string, string> = {};
      for (const criterion of rubricData) {
        const existing = currentSchedule?.myEvaluation?.scores.find(
          (s) => s.criterionId === criterion.id
        );
        initialScores[criterion.id] =
          existing !== undefined ? String(existing.score) : '';
      }
      setScoresMap(initialScores);
      setRemarks(currentSchedule?.myEvaluation?.remarks ?? '');
      setError(null);
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : 'Failed to load candidate evaluation details.'
      );
    } finally {
      setLoading(false);
    }
  }, [scheduleId]);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetchScheduleDeliverables(scheduleId),
      fetchDefenseSchedules(),
      fetchActiveDefenseRubric(),
    ])
      .then(([delivData, schedulesData, rubricData]) => {
        if (!active) return;
        const currentSchedule =
          schedulesData.find((s) => s.id === scheduleId) ?? null;

        setDeliverables(delivData);
        setSchedule(currentSchedule);
        setRubric(rubricData);

        const initialScores: Record<string, string> = {};
        for (const criterion of rubricData) {
          const existing = currentSchedule?.myEvaluation?.scores.find(
            (s) => s.criterionId === criterion.id
          );
          initialScores[criterion.id] =
            existing !== undefined ? String(existing.score) : '';
        }
        setScoresMap(initialScores);
        setRemarks(currentSchedule?.myEvaluation?.remarks ?? '');
        setError(null);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(
          err instanceof Error
            ? err.message
            : 'Failed to load candidate evaluation details.'
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [scheduleId]);

  const totalScore = useMemo(() => {
    return rubric.reduce((sum, c) => {
      const val = Number.parseFloat(scoresMap[c.id] ?? '');
      return Number.isNaN(val) ? sum : sum + val;
    }, 0);
  }, [rubric, scoresMap]);

  const maxPossibleScore = useMemo(() => {
    return rubric.reduce((sum, c) => sum + c.maxScore, 0);
  }, [rubric]);

  async function handleAttendance(status: DefenseAttendanceStatus) {
    setSavingAttendance(true);
    setError(null);
    setFeedback(null);
    try {
      await updateCandidateAttendance(scheduleId, status);
      setFeedback(`Candidate attendance marked as ${status}.`);
      await loadWorkspace();
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : 'Failed to update attendance.'
      );
    } finally {
      setSavingAttendance(false);
    }
  }

  async function handleSaveEvaluation(isFinalized: boolean) {
    setError(null);
    setFeedback(null);

    const parsedScores: Array<{ criterionId: string; score: number }> = [];
    for (const c of rubric) {
      const raw = (scoresMap[c.id] ?? '').trim();
      if (!raw) {
        if (isFinalized) {
          setError(`Please enter a score for "${c.name}" before finalizing.`);
          return;
        }
        continue;
      }
      const num = Number(raw);
      if (Number.isNaN(num) || num < 0 || num > c.maxScore) {
        setError(
          `Score for "${c.name}" must be between 0 and ${c.maxScore}.`
        );
        return;
      }
      parsedScores.push({ criterionId: c.id, score: num });
    }

    if (parsedScores.length === 0) {
      setError('Enter at least one criterion score.');
      return;
    }

    setSubmittingEval(true);
    try {
      await submitDefenseEvaluation(scheduleId, {
        scores: parsedScores,
        remarks: remarks.trim() || undefined,
        isFinalized,
      });
      setFeedback(
        isFinalized
          ? 'Final evaluation submitted and locked.'
          : 'Draft evaluation saved.'
      );
      await loadWorkspace();
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : 'Failed to submit evaluation.'
      );
    } finally {
      setSubmittingEval(false);
    }
  }

  if (loading) {
    return <PageLoader message="Loading candidate deliverables and rubric..." />;
  }

  if (!deliverables) {
    return (
      <div className="space-y-4">
        <Alert variant="error" title="Unable to load candidate">
          {error ?? 'Defense schedule not found or access denied.'}
        </Alert>
        <Link
          href="/defense-committee/schedule"
          className={buttonVariants({ variant: 'outline', size: 'sm' })}
        >
          ← Back to Timetable
        </Link>
      </div>
    );
  }

  const isLocked = Boolean(schedule?.myEvaluation?.isFinalized);
  const canScore =
    deliverables.status === 'IN_PROGRESS' || deliverables.status === 'EVALUATED';

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Link
            href="/defense-committee/schedule"
            className="text-xs font-medium text-primary hover:underline"
          >
            ← Back to Timetable
          </Link>
          <h1 className="mt-1 text-xl font-bold text-foreground">
            {deliverables.student.name} ({deliverables.student.identifier})
          </h1>
          <p className="text-sm text-muted-foreground">
            {deliverables.projectTitle}
          </p>
        </div>

        <Badge
          variant={
            deliverables.status === 'EVALUATED'
              ? 'success'
              : deliverables.status === 'ABSENT'
                ? 'destructive'
                : deliverables.status === 'IN_PROGRESS'
                  ? 'primary'
                  : 'outline'
          }
        >
          {deliverables.status}
        </Badge>
      </div>

      {error && (
        <Alert variant="error" title="Error">
          {error}
        </Alert>
      )}
      {feedback && (
        <Alert variant="success" title="Saved">
          {feedback}
        </Alert>
      )}

      {/* Attendance & Deliverables Summary */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              Deliverables &amp; Placement Context
            </CardTitle>
            <CardDescription>
              Company, supervisor, and final report submission status.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="flex items-center justify-between border-b border-border pb-2">
              <span className="text-muted-foreground">Hosting Company</span>
              <span className="font-medium">
                {deliverables.companyName ?? 'Not linked'}
              </span>
            </div>
            <div className="flex items-center justify-between border-b border-border pb-2">
              <span className="text-muted-foreground">Academic Mentor</span>
              <span className="font-medium">
                {deliverables.mentorName ?? 'Not assigned'}
              </span>
            </div>
            <div className="flex items-center justify-between border-b border-border pb-2">
              <span className="text-muted-foreground">Industry Supervisor</span>
              <span className="font-medium">
                {deliverables.supervisorName ?? 'Not assigned'}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Final Report Status</span>
              <Badge
                variant={
                  deliverables.deliverablesComplete ? 'success' : 'warning'
                }
              >
                {deliverables.deliverablesComplete
                  ? 'Deliverables Submitted'
                  : 'Deliverables Incomplete'}
              </Badge>
            </div>

            {deliverables.supervisorFinalReport && (
              <div className="mt-3 rounded-lg border border-border bg-muted/30 p-3 text-xs">
                <p className="font-semibold text-foreground">
                  Supervisor Completion Summary
                  {deliverables.supervisorFinalReport.submittedAt &&
                    ` (${formatDate(deliverables.supervisorFinalReport.submittedAt)})`}
                </p>
                <p className="mt-1 text-muted-foreground">
                  {deliverables.supervisorFinalReport.completionSummary}
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Session Attendance</CardTitle>
            <CardDescription>
              Mark candidate attendance before entering rubric marks.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-3">
            <Button
              type="button"
              variant={
                deliverables.status === 'IN_PROGRESS' ? 'primary' : 'outline'
              }
              disabled={isLocked || savingAttendance}
              onClick={() => handleAttendance('PRESENT')}
            >
              Mark Present
            </Button>
            <Button
              type="button"
              variant={
                deliverables.status === 'ABSENT' ? 'destructive' : 'outline'
              }
              disabled={isLocked || savingAttendance}
              onClick={() => handleAttendance('ABSENT')}
            >
              Mark Absent
            </Button>
            <Button
              type="button"
              variant={
                deliverables.status === 'RESCHEDULED' ? 'secondary' : 'outline'
              }
              disabled={isLocked || savingAttendance}
              onClick={() => handleAttendance('RESCHEDULED')}
            >
              Mark Rescheduled
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Rubric Evaluation Form */}
      <Card>
        <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="text-base">
              Department Rubric Evaluation
            </CardTitle>
            <CardDescription>
              {isLocked
                ? 'This evaluation has been finalized and is read-only.'
                : 'Score each criterion within its allowed maximum. Final submission locks the score sheet.'}
            </CardDescription>
          </div>
          <div className="rounded-lg bg-primary-light px-4 py-2 text-right">
            <p className="text-xs font-medium text-primary">Total Score</p>
            <p className="text-lg font-bold text-primary">
              {totalScore.toFixed(2)} / {maxPossibleScore}
            </p>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          {!canScore && !isLocked && (
            <Alert variant="info" title="Attendance required">
              Mark the candidate as <strong>Present</strong> above to unlock
              rubric scoring.
            </Alert>
          )}

          {rubric.length === 0 ? (
            <Alert variant="warning" title="No rubric configured">
              The Department Head has not configured active rubric criteria yet.
            </Alert>
          ) : (
            <div className="divide-y divide-border">
              {rubric.map((criterion) => (
                <div
                  key={criterion.id}
                  className="grid grid-cols-1 gap-3 py-4 first:pt-0 sm:grid-cols-3 sm:items-center"
                >
                  <div className="sm:col-span-2">
                    <p className="text-sm font-semibold text-foreground">
                      {criterion.name}{' '}
                      <span className="text-xs font-normal text-muted-foreground">
                        (Max {criterion.maxScore} pts)
                      </span>
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {criterion.description}
                    </p>
                  </div>
                  <Input
                    type="number"
                    step="0.5"
                    min={0}
                    max={criterion.maxScore}
                    disabled={isLocked || !canScore}
                    placeholder={`0 - ${criterion.maxScore}`}
                    value={scoresMap[criterion.id] ?? ''}
                    onChange={(e) =>
                      setScoresMap((prev) => ({
                        ...prev,
                        [criterion.id]: e.target.value,
                      }))
                    }
                  />
                </div>
              ))}
            </div>
          )}

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="evaluator-remarks"
              className="text-sm font-medium text-foreground"
            >
              Evaluator Remarks
            </label>
            <textarea
              id="evaluator-remarks"
              rows={3}
              disabled={isLocked || !canScore}
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="Strengths, technical observations, and recommendations..."
              className="w-full rounded-md border border-border bg-background p-3 text-sm text-foreground placeholder:text-muted-foreground focus:border-transparent focus:outline-none focus:ring-2 focus:ring-ring disabled:opacity-50"
            />
          </div>

          {!isLocked && rubric.length > 0 && (
            <div className="flex flex-wrap justify-end gap-3 border-t border-border pt-4">
              <Button
                type="button"
                variant="outline"
                disabled={!canScore || submittingEval}
                onClick={() => handleSaveEvaluation(false)}
              >
                Save as Draft
              </Button>
              <Button
                type="button"
                variant="primary"
                isLoading={submittingEval}
                disabled={!canScore}
                onClick={() => handleSaveEvaluation(true)}
              >
                Submit Final Evaluation
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
