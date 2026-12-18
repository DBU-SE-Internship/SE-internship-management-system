'use client';

import React from 'react';
import { RoleGuard } from '@/components/auth/role-guard';
import { Alert } from '@/components/feedback/alert';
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
import { useStudentGrades } from '../hooks/useStudentGrades';
import type { DepartmentalMarkComponent } from '../types/student.types';

export function StudentGradesView() {
  const { overview, isLoading, errorMessage, refresh } = useStudentGrades();

  const departmentalGrade = overview?.departmentalGrade ?? null;
  const liveProgress = overview?.liveProgress ?? null;

  const componentsToShow: DepartmentalMarkComponent[] =
    departmentalGrade?.components ?? liveProgress?.components ?? [];
  const submittedCount =
    departmentalGrade !== null
      ? departmentalGrade.components.filter((c) => c.score !== null).length
      : (liveProgress?.submittedComponentsCount ?? 0);

  return (
    <RoleGuard
      allowedRoles={['STUDENT']}
      fallback={
        <Alert variant="error" title="Access restricted">
          Only authenticated students can access grades.
        </Alert>
      }
    >
      <div className="space-y-6">
        <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              My Grades
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Evaluation scores from Industry Supervisor, Academic Mentor, and
              Defense Committee with automatic final grade calculation.
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={refresh}
            disabled={isLoading}
          >
            Refresh
          </Button>
        </header>

        {errorMessage && (
          <Alert variant="error" title="Could not load grades">
            <p>{errorMessage}</p>
          </Alert>
        )}

        {isLoading ? (
          <PageLoader message="Loading grades..." />
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {componentsToShow.map((component) => {
              const hasScore = component.score !== null;
              const componentMax = component.maxScore;
              const ratio =
                hasScore && componentMax !== null && componentMax > 0
                  ? Math.min(
                      100,
                      Math.round(((component.score ?? 0) / componentMax) * 100)
                    )
                  : null;

              return (
                <Card key={component.key}>
                  <CardHeader className="pb-2">
                    <div className="flex items-start justify-between gap-2">
                      <CardDescription className="text-xs font-medium uppercase tracking-wide">
                        {component.label}
                      </CardDescription>
                      <Badge variant={hasScore ? 'success' : 'outline'}>
                        {hasScore ? 'Submitted' : 'Pending'}
                      </Badge>
                    </div>
                    <CardTitle className="pt-1 text-2xl font-bold text-foreground">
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
                        <span className="text-base font-medium text-muted-foreground">
                          Pending
                        </span>
                      )}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="pt-1">
                    {ratio !== null ? (
                      <div className="space-y-1">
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
                    ) : (
                      <p className="text-xs text-muted-foreground">
                        Weight: {componentMax ?? 0}%
                      </p>
                    )}
                  </CardContent>
                </Card>
              );
            })}

            <Card className="border-primary/30 bg-primary-light/20">
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between gap-2">
                  <CardDescription className="text-xs font-medium uppercase tracking-wide">
                    Final Grade
                  </CardDescription>
                  <Badge
                    variant={
                      departmentalGrade
                        ? 'success'
                        : submittedCount > 0
                          ? 'warning'
                          : 'outline'
                    }
                  >
                    {departmentalGrade
                      ? 'Finalized'
                      : submittedCount > 0
                        ? `${submittedCount}/3 Ready`
                        : 'Pending'}
                  </Badge>
                </div>
                <CardTitle className="pt-1 text-2xl font-bold text-primary">
                  {departmentalGrade ? (
                    <div className="flex flex-wrap items-baseline gap-2">
                      <span>
                        {departmentalGrade.totalScore} /{' '}
                        {departmentalGrade.totalMaxScore}
                      </span>
                      {departmentalGrade.letterGrade && (
                        <Badge variant="secondary">
                          {departmentalGrade.letterGrade}
                        </Badge>
                      )}
                    </div>
                  ) : submittedCount > 0 && liveProgress ? (
                    <span className="text-foreground">
                      {liveProgress.partialScore} /{' '}
                      {liveProgress.partialMaxScore}
                    </span>
                  ) : (
                    <span className="text-base font-medium text-muted-foreground">
                      Pending
                    </span>
                  )}
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-1">
                <p className="text-xs text-muted-foreground">
                  {departmentalGrade
                    ? `${departmentalGrade.percentage}% overall final mark`
                    : submittedCount > 0
                      ? 'Final grade unlocks automatically when all 3 submit'
                      : 'Calculated automatically from all 3 scores'}
                </p>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </RoleGuard>
  );
}
