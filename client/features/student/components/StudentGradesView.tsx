'use client';

import Link from 'next/link';
import React, { useState } from 'react';
import { RoleGuard } from '@/components/auth/role-guard';
import { Alert } from '@/components/feedback/alert';
import { EmptyState } from '@/components/feedback/empty-state';
import { PageLoader } from '@/components/feedback/loading-spinner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { cn, formatDate, formatEnum } from '@/lib/utils';
import { useStudentGrades } from '../hooks/useStudentGrades';
import type { StudentDefenseEvaluationItem } from '../types/student.types';

type GradesTab = 'ALL' | 'DEPARTMENTAL' | 'DEFENSE';

function computeAverageDefenseScore(
  evaluations: StudentDefenseEvaluationItem[]
): { averageScore: number; averageMaxScore: number } | null {
  if (evaluations.length === 0) {
    return null;
  }
  const totalAwarded = evaluations.reduce(
    (sum, item) => sum + item.totalScore,
    0
  );
  const totalMax = evaluations.reduce(
    (sum, item) => sum + item.totalMaxScore,
    0
  );
  return {
    averageScore: Number((totalAwarded / evaluations.length).toFixed(2)),
    averageMaxScore: Number((totalMax / evaluations.length).toFixed(2)),
  };
}

export function StudentGradesView() {
  const { overview, isLoading, errorMessage, refresh } = useStudentGrades();
  const [activeTab, setActiveTab] = useState<GradesTab>('ALL');

  const finalizedEvaluations = overview?.finalizedEvaluations ?? [];
  const departmentalGrade = overview?.departmentalGrade ?? null;
  const defenseAverages = computeAverageDefenseScore(finalizedEvaluations);

  return (
    <RoleGuard allowedRoles={['STUDENT']}>
      <div className="space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              Evaluation Results &amp; Final Grades
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              View your official internship evaluation results and final grades.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={refresh}
              disabled={isLoading}
            >
              Refresh Results
            </Button>
            <Link href="/student/appeals">
              <Button type="button" variant="outline" size="sm">
                Submit Grade Appeal
              </Button>
            </Link>
          </div>
        </div>

        {errorMessage && (
          <Alert variant="error" title="Could not load grades">
            <p>{errorMessage}</p>
          </Alert>
        )}

        {isLoading ? (
          <PageLoader message="Loading evaluation results..." />
        ) : (
          <>
            <div className="grid gap-4 sm:grid-cols-3">
              <Card>
                <CardHeader className="pb-2">
                  <CardDescription>Departmental Result</CardDescription>
                  <CardTitle className="text-xl">
                    {departmentalGrade ? (
                      <Badge variant="success">Available</Badge>
                    ) : (
                      <Badge variant="outline">Pending</Badge>
                    )}
                  </CardTitle>
                </CardHeader>
                <CardContent className="text-xs text-muted-foreground">
                  {departmentalGrade?.publishedAt
                    ? `Published ${formatDate(departmentalGrade.publishedAt)}`
                    : 'Not available yet'}
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardDescription>Consolidated Final Mark</CardDescription>
                  <CardTitle className="text-2xl text-primary">
                    {departmentalGrade ? (
                      <>
                        {departmentalGrade.totalScore} /{' '}
                        {departmentalGrade.totalMaxScore}
                        {departmentalGrade.letterGrade && (
                          <span className="ml-2 text-base font-semibold text-foreground">
                            ({departmentalGrade.letterGrade})
                          </span>
                        )}
                      </>
                    ) : (
                      <span className="text-base font-medium text-muted-foreground">
                        Not Available
                      </span>
                    )}
                  </CardTitle>
                </CardHeader>
                <CardContent className="text-xs text-muted-foreground">
                  {departmentalGrade
                    ? `${departmentalGrade.percentage}% overall score`
                    : 'Not available yet'}
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardDescription>Defense Evaluations</CardDescription>
                  <CardTitle className="text-2xl">
                    {finalizedEvaluations.length}
                  </CardTitle>
                </CardHeader>
                <CardContent className="text-xs text-muted-foreground">
                  {defenseAverages
                    ? `Avg score: ${defenseAverages.averageScore}${
                        defenseAverages.averageMaxScore > 0
                          ? ` / ${defenseAverages.averageMaxScore}`
                          : ''
                      }`
                    : 'None available yet'}
                </CardContent>
              </Card>
            </div>

            <div className="flex flex-wrap gap-2 border-b border-border pb-3">
              <button
                type="button"
                onClick={() => setActiveTab('ALL')}
                className={cn(
                  'rounded-md px-3.5 py-2 text-sm font-medium transition-colors',
                  activeTab === 'ALL'
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-muted/50 text-muted-foreground hover:bg-muted hover:text-foreground'
                )}
              >
                All Results
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('DEPARTMENTAL')}
                className={cn(
                  'rounded-md px-3.5 py-2 text-sm font-medium transition-colors',
                  activeTab === 'DEPARTMENTAL'
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-muted/50 text-muted-foreground hover:bg-muted hover:text-foreground'
                )}
              >
                Consolidated Marks
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('DEFENSE')}
                className={cn(
                  'rounded-md px-3.5 py-2 text-sm font-medium transition-colors',
                  activeTab === 'DEFENSE'
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-muted/50 text-muted-foreground hover:bg-muted hover:text-foreground'
                )}
              >
                Defense Evaluations ({finalizedEvaluations.length})
              </button>
            </div>

            {(activeTab === 'ALL' || activeTab === 'DEPARTMENTAL') && (
              <Card>
                <CardHeader className="border-b border-border pb-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <CardTitle>Consolidated Departmental Marks</CardTitle>
                      <CardDescription>
                        Official departmental component breakdown and final
                        grade.
                      </CardDescription>
                    </div>
                    {departmentalGrade ? (
                      <Badge variant="success">Available</Badge>
                    ) : (
                      <Badge variant="outline">Pending</Badge>
                    )}
                  </div>
                </CardHeader>

                <CardContent className="pt-5">
                  {departmentalGrade ? (
                    <div className="space-y-5">
                      <div className="grid gap-4 rounded-lg border border-border bg-primary-light/30 p-4 sm:grid-cols-2 lg:grid-cols-4">
                        <div>
                          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                            Company &amp; Year
                          </p>
                          <p className="mt-1 text-sm font-semibold text-foreground">
                            {departmentalGrade.companyName}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            Academic Year {departmentalGrade.academicYear}
                          </p>
                        </div>

                        <div>
                          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                            Total Consolidated Score
                          </p>
                          <p className="mt-1 text-2xl font-bold text-primary">
                            {departmentalGrade.totalScore} /{' '}
                            {departmentalGrade.totalMaxScore}
                          </p>
                        </div>

                        <div>
                          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                            Percentage &amp; Grade
                          </p>
                          <p className="mt-1 text-xl font-bold text-foreground">
                            {departmentalGrade.percentage}%
                            {departmentalGrade.letterGrade && (
                              <span className="ml-2 rounded bg-secondary-light px-2 py-0.5 text-sm font-semibold text-secondary-foreground">
                                {departmentalGrade.letterGrade}
                              </span>
                            )}
                          </p>
                        </div>

                        <div>
                          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                            Published By
                          </p>
                          <p className="mt-1 text-sm font-semibold text-foreground">
                            {departmentalGrade.publisherName ??
                              'Department Head'}
                          </p>
                          {departmentalGrade.publishedAt && (
                            <p className="text-xs text-muted-foreground">
                              {formatDate(departmentalGrade.publishedAt)}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="grid gap-4 md:grid-cols-3">
                        {departmentalGrade.components.map((component) => {
                          const hasScore = component.score !== null;
                          const componentMax = component.maxScore;
                          const ratio =
                            hasScore &&
                            componentMax !== null &&
                            componentMax > 0
                              ? Math.min(
                                  100,
                                  Math.round(
                                    ((component.score ?? 0) / componentMax) * 100
                                  )
                                )
                              : null;

                          return (
                            <div
                              key={component.key}
                              className="rounded-lg border border-border bg-background p-4"
                            >
                              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                                {component.label}
                              </p>
                              <p className="mt-2 text-xl font-bold text-foreground">
                                {hasScore ? (
                                  <>
                                    {component.score}
                                    {componentMax !== null && (
                                      <span className="text-sm font-normal text-muted-foreground">
                                        {' '}
                                        / {componentMax}
                                      </span>
                                    )}
                                  </>
                                ) : (
                                  <span className="text-sm font-normal text-muted-foreground">
                                    Not Included
                                  </span>
                                )}
                              </p>
                              {ratio !== null && (
                                <div className="mt-3 space-y-1">
                                  <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                                    <div
                                      className="h-full rounded-full bg-primary"
                                      style={{ width: `${ratio}%` }}
                                    />
                                  </div>
                                  <p className="text-right text-xs text-muted-foreground">
                                    {ratio}%
                                  </p>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>

                      {departmentalGrade.remarks && (
                        <div className="rounded-md border border-border bg-muted/30 p-3.5 text-sm">
                          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                            Departmental Remarks
                          </p>
                          <p className="mt-1 whitespace-pre-wrap leading-relaxed text-foreground">
                            {departmentalGrade.remarks}
                          </p>
                        </div>
                      )}
                    </div>
                  ) : (
                    <EmptyState title="No Departmental Results Available" />
                  )}
                </CardContent>
              </Card>
            )}

            {(activeTab === 'ALL' || activeTab === 'DEFENSE') && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-lg font-semibold text-foreground">
                      Defense Committee Evaluations
                    </h2>
                    <p className="text-xs text-muted-foreground">
                      Evaluation scores and remarks from your defense committee.
                    </p>
                  </div>
                </div>

                {finalizedEvaluations.length === 0 ? (
                  <EmptyState
                    title="No Defense Evaluations Available"
                    action={
                      <Link href="/student/schedule">
                        <Button size="sm" variant="outline">
                          View Defense Schedule
                        </Button>
                      </Link>
                    }
                  />
                ) : (
                  <div className="space-y-4">
                    {finalizedEvaluations.map((evaluation) => (
                      <Card key={evaluation.id}>
                        <CardHeader className="border-b border-border pb-4">
                          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                            <div className="space-y-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <Badge variant="success">Finalized</Badge>
                                <Badge variant="primary">
                                  {evaluation.evaluatorRoleLabel}
                                </Badge>
                                <Badge variant="outline">
                                  {formatEnum(evaluation.defenseStatus)}
                                </Badge>
                              </div>
                              <CardTitle className="text-lg">
                                {evaluation.projectTitle}
                              </CardTitle>
                              <CardDescription>
                                Evaluated by {evaluation.evaluatorName} ·{' '}
                                {evaluation.roomName} · Defense Date{' '}
                                {formatDate(evaluation.defenseDate)}
                              </CardDescription>
                            </div>

                            <div className="rounded-md border border-border bg-primary-light/40 px-4 py-2 text-right">
                              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                                Total Defense Score
                              </p>
                              <p className="text-xl font-bold text-primary">
                                {evaluation.totalScore}
                                {evaluation.totalMaxScore > 0 && (
                                  <span className="text-sm font-normal text-muted-foreground">
                                    {' '}
                                    / {evaluation.totalMaxScore}
                                  </span>
                                )}
                              </p>
                            </div>
                          </div>
                        </CardHeader>

                        <CardContent className="space-y-4 pt-4">
                          {evaluation.criterionScores.length > 0 && (
                            <div className="overflow-x-auto rounded-md border border-border">
                              <table className="w-full text-left text-sm">
                                <thead className="border-b border-border bg-muted/40 text-xs uppercase text-muted-foreground">
                                  <tr>
                                    <th className="px-3.5 py-2.5 font-medium">
                                      Rubric Criterion
                                    </th>
                                    <th className="px-3.5 py-2.5 font-medium">
                                      Description
                                    </th>
                                    <th className="px-3.5 py-2.5 text-right font-medium">
                                      Awarded
                                    </th>
                                    <th className="px-3.5 py-2.5 text-right font-medium">
                                      Max
                                    </th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-border">
                                  {evaluation.criterionScores.map((criterion) => (
                                    <tr key={criterion.criterionId}>
                                      <td className="px-3.5 py-2.5 font-medium text-foreground">
                                        {criterion.criterionName}
                                      </td>
                                      <td className="px-3.5 py-2.5 text-xs text-muted-foreground">
                                        {criterion.description}
                                      </td>
                                      <td className="px-3.5 py-2.5 text-right font-semibold text-foreground">
                                        {criterion.score}
                                      </td>
                                      <td className="px-3.5 py-2.5 text-right text-muted-foreground">
                                        {criterion.maxScore}
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          )}

                          <div className="rounded-md border border-border bg-muted/30 p-3.5 text-sm">
                            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                              Committee Remarks
                            </p>
                            <p className="mt-1 whitespace-pre-wrap leading-relaxed text-foreground">
                              {evaluation.remarks?.trim()
                                ? evaluation.remarks
                                : 'No written remarks recorded by this evaluator.'}
                            </p>
                          </div>
                        </CardContent>

                        <CardFooter className="border-t border-border pt-3 text-xs text-muted-foreground">
                          {evaluation.submittedAt
                            ? `Finalized and submitted on ${formatDate(evaluation.submittedAt)}`
                            : 'Finalized by defense committee'}
                        </CardFooter>
                      </Card>
                    ))}
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </RoleGuard>
  );
}
