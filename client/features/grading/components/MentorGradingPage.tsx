'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Alert } from '@/components/feedback/alert';
import { EmptyState } from '@/components/feedback/empty-state';
import { PageLoader } from '@/components/feedback/loading-spinner';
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
import { formatDate } from '@/lib/utils';
import {
  fetchGradingWeights,
  fetchMentorEvaluations,
  upsertMentorEvaluation,
} from '../api/grading.api';
import type { MentorEvaluationPlacement } from '../types/grading.types';

interface DraftState {
  score: string;
  comment: string;
}

export function MentorGradingPage() {
  const [items, setItems] = useState<MentorEvaluationPlacement[]>([]);
  const [mentorWeight, setMentorWeight] = useState<number>(25);
  const [drafts, setDrafts] = useState<Record<string, DraftState>>({});
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const hydrateDrafts = useCallback((rows: MentorEvaluationPlacement[]) => {
    const next: Record<string, DraftState> = {};
    for (const row of rows) {
      next[row.placementId] = {
        score:
          row.evaluation !== null ? String(row.evaluation.awardedScore) : '',
        comment: row.evaluation?.comment ?? '',
      };
    }
    setDrafts(next);
  }, []);

  const reloadAll = useCallback(async () => {
    try {
      const [rows, weights] = await Promise.all([
        fetchMentorEvaluations(),
        fetchGradingWeights(),
      ]);
      setItems(rows);
      setMentorWeight(weights.mentorWeight);
      hydrateDrafts(rows);
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : 'Failed to load mentor evaluations.'
      );
    } finally {
      setLoading(false);
    }
  }, [hydrateDrafts]);

  useEffect(() => {
    let active = true;
    Promise.all([fetchMentorEvaluations(), fetchGradingWeights()])
      .then(([rows, weights]) => {
        if (!active) return;
        setItems(rows);
        setMentorWeight(weights.mentorWeight);
        hydrateDrafts(rows);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(
          err instanceof Error
            ? err.message
            : 'Failed to load mentor evaluations.'
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [hydrateDrafts]);

  async function handleSave(placementId: string, submit: boolean) {
    setError(null);
    setFeedback(null);
    const draft = drafts[placementId] ?? { score: '', comment: '' };
    const parsed = Number(draft.score);

    if (!draft.score.trim() || Number.isNaN(parsed) || parsed < 0 || parsed > 100) {
      setError('Enter a valid score between 0 and 100.');
      return;
    }

    setBusyId(placementId);
    try {
      await upsertMentorEvaluation(placementId, {
        awardedScore: parsed,
        maxScore: 100,
        comment: draft.comment.trim() || undefined,
        submit,
      });
      setFeedback(
        submit
          ? 'Mentor evaluation submitted and locked.'
          : 'Mentor evaluation draft saved.'
      );
      await reloadAll();
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : 'Failed to save mentor evaluation.'
      );
    } finally {
      setBusyId(null);
    }
  }

  if (loading) {
    return <PageLoader message="Loading student grading queue..." />;
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-foreground">
            Academic Mentor Evaluations
          </h1>
          <p className="text-sm text-muted-foreground">
            Submit your academic mentorship score (0–100), weighted at{' '}
            <strong>{mentorWeight}%</strong> of the student&apos;s final
            internship grade.
          </p>
        </div>
        <Badge variant="primary">Weight: {mentorWeight}%</Badge>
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

      {items.length === 0 ? (
        <EmptyState
          title="No assigned placements"
          description="You will be able to score students once they are placed under your mentorship."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {items.map((item) => {
            const isSubmitted = item.evaluation?.status === 'SUBMITTED';
            const draft = drafts[item.placementId] ?? { score: '', comment: '' };
            const isBusy = busyId === item.placementId;

            return (
              <Card key={item.placementId}>
                <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <CardTitle className="text-base">
                      {item.student.name} ({item.student.identifier})
                    </CardTitle>
                    <CardDescription>
                      {item.companyName} · AY {item.academicYear}
                    </CardDescription>
                  </div>

                  <Badge
                    variant={
                      isSubmitted
                        ? 'success'
                        : item.evaluation
                          ? 'primary'
                          : 'outline'
                    }
                  >
                    {isSubmitted
                      ? `Submitted${
                          item.evaluation?.submittedAt
                            ? ` (${formatDate(item.evaluation.submittedAt)})`
                            : ''
                        }`
                      : item.evaluation
                        ? 'Draft'
                        : 'Not Started'}
                  </Badge>
                </CardHeader>

                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <Input
                      label="Mentor Score (out of 100)"
                      type="number"
                      min={0}
                      max={100}
                      step="0.5"
                      disabled={isSubmitted}
                      placeholder="0 - 100"
                      value={draft.score}
                      onChange={(e) =>
                        setDrafts((prev) => ({
                          ...prev,
                          [item.placementId]: {
                            ...draft,
                            score: e.target.value,
                          },
                        }))
                      }
                    />
                    <div className="sm:col-span-2 flex flex-col gap-1.5">
                      <label
                        htmlFor={`comment-${item.placementId}`}
                        className="text-sm font-medium text-foreground"
                      >
                        Evaluation Remarks
                      </label>
                      <input
                        id={`comment-${item.placementId}`}
                        type="text"
                        disabled={isSubmitted}
                        placeholder="Report quality, consistency, and mentorship engagement..."
                        value={draft.comment}
                        onChange={(e) =>
                          setDrafts((prev) => ({
                            ...prev,
                            [item.placementId]: {
                              ...draft,
                              comment: e.target.value,
                            },
                          }))
                        }
                        className="h-10 w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:border-transparent focus:outline-none focus:ring-2 focus:ring-ring disabled:opacity-50"
                      />
                    </div>
                  </div>

                  {!isSubmitted && (
                    <div className="flex justify-end gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={isBusy}
                        onClick={() => handleSave(item.placementId, false)}
                      >
                        Save Draft
                      </Button>
                      <Button
                        type="button"
                        variant="primary"
                        size="sm"
                        isLoading={isBusy}
                        onClick={() => handleSave(item.placementId, true)}
                      >
                        Submit Final Score
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
