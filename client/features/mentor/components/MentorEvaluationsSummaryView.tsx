'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { fetchMentorReports } from '../api/mentor.api';
import type { MentorReport } from '../types/mentor.types';

type EvalFilter = 'ALL' | 'SUBMITTED' | 'DRAFT' | 'NOT_GRADED';

export function MentorEvaluationsSummaryView() {
  const [reports, setReports] = useState<MentorReport[]>([]);
  const [filter, setFilter] = useState<EvalFilter>('ALL');
  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    try {
      setIsLoading(true);
      const data = await fetchMentorReports({ category: 'FINAL' });
      setReports(data);
      setError(null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to load evaluations.'
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return reports.filter((r) => {
      const status = r.mentorEvaluation?.status ?? 'NOT_GRADED';
      const matchesFilter = filter === 'ALL' || status === filter;
      const matchesSearch =
        !q ||
        r.studentName.toLowerCase().includes(q) ||
        r.studentIdentifier.toLowerCase().includes(q) ||
        r.companyName.toLowerCase().includes(q);
      return matchesFilter && matchesSearch;
    });
  }, [reports, filter, search]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Mentor Evaluations
          </h1>
          <p className="text-sm text-muted-foreground">
            Read-only summary of final evaluation scores (out of 25) submitted with Final Reports.
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => void loadData()}
        >
          Refresh
        </Button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: 'ALL', label: 'All' },
              { id: 'SUBMITTED', label: 'Submitted' },
              { id: 'DRAFT', label: 'Draft' },
              { id: 'NOT_GRADED', label: 'Not Graded' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                filter === tab.id
                  ? 'bg-primary text-primary-foreground shadow-xs'
                  : 'border border-border bg-card text-muted-foreground hover:bg-muted/60 hover:text-foreground'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search student or company..."
          className="h-9 w-full rounded-md border border-border bg-card px-3 text-xs text-foreground sm:w-64"
        />
      </div>

      {error && (
        <Card className="border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive">
          {error}
        </Card>
      )}

      {isLoading ? (
        <Card className="p-8 text-center text-sm text-muted-foreground">
          Loading evaluations...
        </Card>
      ) : filtered.length === 0 ? (
        <Card className="p-10 text-center">
          <p className="text-sm font-medium text-foreground">
            No evaluation records match your filter
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Scores entered on Final Reports will appear here.
          </p>
        </Card>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
          <div className="divide-y divide-border/60">
            {filtered.map((r) => {
              const ev = r.mentorEvaluation;
              return (
                <div
                  key={r.id}
                  className="flex flex-col justify-between gap-3 p-4 transition hover:bg-muted/40 sm:flex-row sm:items-center sm:px-5"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-foreground">
                        {r.studentName}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        ({r.studentIdentifier})
                      </span>
                      {ev?.status === 'SUBMITTED' ? (
                        <Badge variant="success">Submitted</Badge>
                      ) : ev?.status === 'DRAFT' ? (
                        <Badge variant="warning">Draft</Badge>
                      ) : (
                        <Badge variant="outline">Not Graded</Badge>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {r.companyName}
                      {ev?.comment ? ` · "${ev.comment}"` : ''}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-4">
                    <div className="text-right">
                      <p className="text-sm font-bold text-foreground">
                        {ev ? `${ev.awardedScore} / 25` : '— / 25'}
                      </p>
                      {ev?.submittedAt && (
                        <p className="text-[11px] text-muted-foreground">
                          {new Date(ev.submittedAt).toLocaleDateString()}
                        </p>
                      )}
                    </div>
                    <Link href={`/mentor/reports?studentId=${r.studentId}`}>
                      <Button type="button" variant="outline" size="sm">
                        View Final Report
                      </Button>
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
