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
import { formatDate } from '@/lib/utils';
import {
  fetchAssignedDefenseRooms,
  fetchDefenseSchedules,
} from '../api/defense-committee.api';
import type {
  AssignedDefenseRoom,
  DefenseCandidateSchedule,
} from '../types/defense-committee.types';

export function DefenseOverviewPage() {
  const [rooms, setRooms] = useState<AssignedDefenseRoom[]>([]);
  const [schedules, setSchedules] = useState<DefenseCandidateSchedule[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([fetchAssignedDefenseRooms(), fetchDefenseSchedules()])
      .then(([roomsData, schedulesData]) => {
        if (!active) return;
        setRooms(roomsData);
        setSchedules(schedulesData);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(
          err instanceof Error
            ? err.message
            : 'Failed to load defense workspace.'
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return <PageLoader message="Loading defense committee overview..." />;
  }

  const evaluatedCount = schedules.filter(
    (s) => s.myEvaluation?.isFinalized
  ).length;
  const pendingCount = schedules.length - evaluatedCount;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-foreground">
            Defense Committee Overview
          </h1>
          <p className="text-sm text-muted-foreground">
            Your assigned defense rooms, panel members, and evaluation queue.
          </p>
        </div>

        <Link
          href="/defense-committee/schedule"
          className={buttonVariants({ variant: 'primary', size: 'sm' })}
        >
          View Full Timetable
        </Link>
      </div>

      {error && (
        <Alert variant="error" title="Error">
          {error}
        </Alert>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Assigned Rooms</CardDescription>
            <CardTitle className="text-2xl">{rooms.length}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Scheduled Candidates</CardDescription>
            <CardTitle className="text-2xl">{schedules.length}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Evaluations Pending</CardDescription>
            <CardTitle className="text-2xl">{pendingCount}</CardTitle>
          </CardHeader>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Assigned Defense Rooms</CardTitle>
          <CardDescription>
            Rooms and fellow panel members you are currently assigned to.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {rooms.length === 0 ? (
            <EmptyState
              title="No assigned defense rooms"
              description="You have not been assigned to any active defense room yet."
            />
          ) : (
            <div className="divide-y divide-border">
              {rooms.map((room) => (
                <div
                  key={room.id}
                  className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0"
                >
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="text-sm font-semibold text-foreground">
                        {room.name} · {room.buildingLocation}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {formatDate(room.date)} · {room.sessionWindow} ·{' '}
                        {room.candidateCount} candidate(s)
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="primary">{room.myPanelRole}</Badge>
                      {room.myAccessExpiresAt && (
                        <Badge variant="outline">
                          Until {formatDate(room.myAccessExpiresAt)}
                        </Badge>
                      )}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {room.panelMembers.map((pm) => (
                      <Badge key={pm.userId} variant="outline">
                        {pm.name} ({pm.panelRole})
                      </Badge>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
