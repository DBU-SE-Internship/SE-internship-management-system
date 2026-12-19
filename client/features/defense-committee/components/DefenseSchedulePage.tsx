'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Alert } from '@/components/feedback/alert';
import { EmptyState } from '@/components/feedback/empty-state';
import { PageLoader } from '@/components/feedback/loading-spinner';
import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { formatDate } from '@/lib/utils';
import { fetchDefenseSchedules } from '../api/defense-committee.api';
import type { DefenseCandidateSchedule } from '../types/defense-committee.types';

const STATUS_FILTER_OPTIONS = [
  { value: '', label: 'All Statuses' },
  { value: 'SCHEDULED', label: 'Scheduled' },
  { value: 'IN_PROGRESS', label: 'In Progress (Present)' },
  { value: 'EVALUATED', label: 'Evaluated' },
  { value: 'ABSENT', label: 'Absent' },
  { value: 'RESCHEDULED', label: 'Rescheduled' },
];

export function DefenseSchedulePage() {
  const [schedules, setSchedules] = useState<DefenseCandidateSchedule[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [dateFilter, setDateFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [searchFilter, setSearchFilter] = useState('');

  useEffect(() => {
    let active = true;
    fetchDefenseSchedules({
      date: dateFilter || undefined,
      status: statusFilter || undefined,
      search: searchFilter.trim() || undefined,
    })
      .then((data) => {
        if (!active) return;
        setSchedules(data);
        setError(null);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(
          err instanceof Error
            ? err.message
            : 'Failed to load defense timetable.'
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [dateFilter, statusFilter, searchFilter]);

  if (loading) {
    return <PageLoader message="Loading defense timetable..." />;
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-bold text-foreground">
          Candidate Defense Timetable
        </h1>
        <p className="text-sm text-muted-foreground">
          Review candidates scheduled in your assigned rooms, inspect
          deliverables, and open evaluation sheets.
        </p>
      </div>

      {error && (
        <Alert variant="error" title="Error">
          {error}
        </Alert>
      )}

      <Card>
        <CardContent className="grid grid-cols-1 gap-4 pt-6 sm:grid-cols-3">
          <Input
            label="Search Candidate"
            placeholder="Name or DBU ID..."
            value={searchFilter}
            onChange={(e) => setSearchFilter(e.target.value)}
          />
          <Input
            label="Filter by Date"
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
          />
          <Select
            label="Status"
            options={STATUS_FILTER_OPTIONS}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          />
        </CardContent>
      </Card>

      {schedules.length === 0 ? (
        <EmptyState
          title="No scheduled candidates found"
          description="Try clearing your filters or check back once the Department Head schedules candidates."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {schedules.map((s) => (
            <Card key={s.id}>
              <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <CardTitle className="text-base">
                    {s.student.name} ({s.student.identifier})
                  </CardTitle>
                  <CardDescription>
                    {s.projectTitle} · {s.roomName} ({s.buildingLocation})
                  </CardDescription>
                </div>
                <div className="flex items-center gap-2">
                  <Badge
                    variant={
                      s.status === 'EVALUATED'
                        ? 'success'
                        : s.status === 'ABSENT'
                          ? 'destructive'
                          : s.status === 'IN_PROGRESS'
                            ? 'primary'
                            : 'outline'
                    }
                  >
                    {s.status}
                  </Badge>
                  {s.myEvaluation?.isFinalized && (
                    <Badge variant="secondary">
                      Scored: {s.myEvaluation.totalScore}
                    </Badge>
                  )}
                </div>
              </CardHeader>

              <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="text-xs text-muted-foreground space-y-1">
                  <p>
                    <strong>Slot:</strong> {formatDate(s.scheduledStartTime)}{' '}
                    {new Date(s.scheduledStartTime).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}{' '}
                    –{' '}
                    {new Date(s.scheduledEndTime).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </p>
                  <p>
                    <strong>Company:</strong> {s.companyName ?? 'Not linked'} ·{' '}
                    <strong>Mentor:</strong> {s.mentorName ?? 'Not assigned'}
                  </p>
                </div>

                <Link
                  href={`/defense-committee/evaluations/${s.id}`}
                  className={buttonVariants({ variant: 'primary', size: 'sm' })}
                >
                  {s.myEvaluation?.isFinalized
                    ? 'View Evaluation'
                    : 'Review & Evaluate'}
                </Link>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
