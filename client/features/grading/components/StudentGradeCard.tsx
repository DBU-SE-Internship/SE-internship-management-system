'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Alert } from '@/components/feedback/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { formatDate } from '@/lib/utils';
import {
  calculateDepartmentalGrade,
  fetchDepartmentalConsolidation,
  publishDepartmentalGrade,
  unpublishDepartmentalGrade,
} from '../api/grading.api';
import type { DepartmentalConsolidationItem } from '../types/grading.types';

interface StudentGradeCardProps {
  studentId: string;
}

export function StudentGradeCard({ studentId }: StudentGradeCardProps) {
  const [item, setItem] = useState<DepartmentalConsolidationItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const reload = useCallback(async () => {
    try {
      const rows = await fetchDepartmentalConsolidation();
      setItem(rows.find((r) => r.student.id === studentId) ?? null);
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : 'Failed to load student grade.'
      );
    } finally {
      setLoading(false);
    }
  }, [studentId]);

  useEffect(() => {
    let active = true;
    fetchDepartmentalConsolidation()
      .then((rows) => {
        if (!active) return;
        setItem(rows.find((r) => r.student.id === studentId) ?? null);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(
          err instanceof Error ? err.message : 'Failed to load student grade.'
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [studentId]);

  async function handleCalculate() {
    if (!item) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await calculateDepartmentalGrade(item.placementId);
      setNotice('Departmental grade calculated.');
      await reload();
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : 'Failed to calculate grade.'
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleTogglePublish() {
    if (!item?.departmentalGrade) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      if (item.departmentalGrade.isPublished) {
        await unpublishDepartmentalGrade(item.departmentalGrade.id);
        setNotice('Departmental grade unpublished.');
      } else {
        await publishDepartmentalGrade(item.departmentalGrade.id);
        setNotice('Departmental grade published to student.');
      }
      await reload();
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : 'Failed to update publish status.'
      );
    } finally {
      setBusy(false);
    }
  }

  const grade = item?.departmentalGrade ?? null;

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <CardTitle className="text-base">
              Internship Grade &amp; Evaluation Summary
            </CardTitle>
            <CardDescription>
              Component scores from Industry Supervisor, Academic Mentor, and
              Defense Committee.
            </CardDescription>
          </div>

          {grade ? (
            <Badge variant={grade.isPublished ? 'success' : 'primary'}>
              {grade.isPublished ? 'Published' : 'Calculated (Draft)'}
            </Badge>
          ) : (
            <Badge variant="outline">Not Calculated</Badge>
          )}
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {error && (
          <Alert variant="error" title="Error">
            {error}
          </Alert>
        )}
        {notice && (
          <Alert variant="success" title="Updated">
            {notice}
          </Alert>
        )}

        {loading ? (
          <p className="text-sm text-muted-foreground">
            Loading evaluation scores...
          </p>
        ) : !item ? (
          <p className="text-sm text-muted-foreground">
            No internship placement record is linked to this student yet.
          </p>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-lg border border-border bg-muted/30 p-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-muted-foreground">
                    Industry Supervisor
                  </span>
                  <Badge
                    variant={
                      item.readiness.supervisorReady ? 'success' : 'outline'
                    }
                  >
                    {item.readiness.supervisorReady ? 'Submitted' : 'Pending'}
                  </Badge>
                </div>
                <p className="mt-2 text-base font-bold text-foreground">
                  {grade
                    ? `${grade.supervisorScore} / ${grade.supervisorMaxScore}`
                    : item.rawScores.supervisorAwarded !== null
                      ? `${item.rawScores.supervisorAwarded} / ${item.rawScores.supervisorMax}`
                      : '—'}
                </p>
              </div>

              <div className="rounded-lg border border-border bg-muted/30 p-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-muted-foreground">
                    Academic Mentor
                  </span>
                  <Badge
                    variant={item.readiness.mentorReady ? 'success' : 'outline'}
                  >
                    {item.readiness.mentorReady ? 'Submitted' : 'Pending'}
                  </Badge>
                </div>
                <p className="mt-2 text-base font-bold text-foreground">
                  {grade
                    ? `${grade.mentorScore} / ${grade.mentorMaxScore}`
                    : item.rawScores.mentorAwarded !== null
                      ? `${item.rawScores.mentorAwarded} / ${item.rawScores.mentorMax}`
                      : '—'}
                </p>
              </div>

              <div className="rounded-lg border border-border bg-muted/30 p-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-muted-foreground">
                    Defense Committee
                  </span>
                  <Badge
                    variant={
                      item.readiness.defenseReady ? 'success' : 'outline'
                    }
                  >
                    {item.readiness.defenseReady ? 'Finalized' : 'Pending'}
                  </Badge>
                </div>
                <p className="mt-2 text-base font-bold text-foreground">
                  {grade
                    ? `${grade.defenseScore} / ${grade.defenseMaxScore}`
                    : item.rawScores.defenseAverage !== null
                      ? `${item.rawScores.defenseAverage} / ${item.rawScores.defenseMax}`
                      : '—'}
                </p>
              </div>
            </div>

            <div className="flex flex-col gap-3 rounded-lg border border-border bg-primary-light/30 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Consolidated Final Grade
                </p>
                {grade ? (
                  <p className="mt-0.5 text-lg font-bold text-foreground">
                    {grade.totalScore} / {grade.totalMaxScore}{' '}
                    {grade.letterGrade && (
                      <span className="text-primary">({grade.letterGrade})</span>
                    )}
                    {grade.isPublished && grade.publishedAt && (
                      <span className="ml-2 text-xs font-normal text-muted-foreground">
                        Published {formatDate(grade.publishedAt)}
                      </span>
                    )}
                  </p>
                ) : (
                  <p className="mt-0.5 text-sm text-muted-foreground">
                    {item.readiness.allReady
                      ? 'All three evaluations are complete — ready to calculate.'
                      : 'Waiting for all three evaluations to be submitted.'}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap gap-2">
                {(!grade || !grade.isPublished) && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    isLoading={busy}
                    disabled={!item.readiness.allReady}
                    onClick={handleCalculate}
                  >
                    {grade ? 'Recalculate' : 'Calculate Grade'}
                  </Button>
                )}
                {grade && (
                  <Button
                    type="button"
                    variant={grade.isPublished ? 'outline' : 'primary'}
                    size="sm"
                    isLoading={busy}
                    onClick={handleTogglePublish}
                  >
                    {grade.isPublished ? 'Unpublish' : 'Publish Grade'}
                  </Button>
                )}
              </div>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
