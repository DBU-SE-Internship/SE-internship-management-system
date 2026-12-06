'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { RoleGuard } from '@/components/auth/role-guard';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { fetchUpcomingSupervisionVisits } from '../api/mentor.api';
import type { NextSupervisionVisit } from '../types/mentor.types';

interface CountdownUnits {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  isPast: boolean;
}

function getCountdownUnits(scheduledAt: string): CountdownUnits {
  const diffMs = new Date(scheduledAt).getTime() - Date.now();
  if (Number.isNaN(diffMs) || diffMs <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, isPast: true };
  }
  const totalSeconds = Math.floor(diffMs / 1000);
  return {
    days: Math.floor(totalSeconds / 86400),
    hours: Math.floor((totalSeconds % 86400) / 3600),
    minutes: Math.floor((totalSeconds % 3600) / 60),
    seconds: totalSeconds % 60,
    isPast: false,
  };
}

export function UpcomingVisitsView() {
  const [visits, setVisits] = useState<NextSupervisionVisit[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [, setTick] = useState(0);

  useEffect(() => {
    let active = true;

    fetchUpcomingSupervisionVisits()
      .then((data) => {
        if (active) {
          setVisits(data);
          setError(null);
        }
      })
      .catch((err: unknown) => {
        if (active) {
          setError(
            err instanceof Error ? err.message : 'Failed to load upcoming visits.'
          );
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (visits.length === 0) return;
    const timer = setInterval(() => setTick((t) => t + 1), 1000);
    return () => clearInterval(timer);
  }, [visits.length]);

  return (
    <RoleGuard allowedRoles={['MENTOR']}>
      <div className="space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              Upcoming Supervision Visits
            </h1>

          </div>
          <Link
            href="/mentor"
            className={buttonVariants({ variant: 'outline', size: 'sm' })}
          >
            Back to Dashboard
          </Link>
        </div>

        {error && (
          <Card className="border-destructive/40">
            <CardContent className="flex items-center justify-between p-4 text-sm text-destructive">
              <span>{error}</span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => window.location.reload()}
              >
                Retry
              </Button>
            </CardContent>
          </Card>
        )}

        {isLoading && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {[0, 1].map((i) => (
              <div
                key={i}
                className="min-h-[260px] border border-border bg-card p-8"
              >
                <div className="h-5 w-36 animate-pulse rounded bg-muted" />
                <div className="mt-4 h-7 w-56 animate-pulse rounded bg-muted" />
                <div className="mt-6 grid grid-cols-4 gap-3">
                  {[0, 1, 2, 3].map((box) => (
                    <div key={box} className="h-20 animate-pulse rounded bg-muted" />
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {!isLoading && !error && visits.length === 0 && (
          <div className="flex min-h-[260px] flex-col items-center justify-center border border-border bg-card p-10 text-center">
            <p className="text-lg font-bold uppercase tracking-wide text-foreground">
              No Upcoming Supervision Visits
            </p>
            <p className="mt-2 text-sm text-muted-foreground">
              Scheduled company supervision visits will appear here automatically.
            </p>
          </div>
        )}

        {!isLoading && visits.length > 0 && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {visits.map((visit) => {
              const units = getCountdownUnits(visit.scheduledAt);
              const timeBlocks = [
                { label: 'Days', value: String(units.days) },
                { label: 'Hours', value: String(units.hours).padStart(2, '0') },
                { label: 'Minutes', value: String(units.minutes).padStart(2, '0') },
                { label: 'Seconds', value: String(units.seconds).padStart(2, '0') },
              ];

              return (
                <div
                  key={visit.id}
                  className="flex flex-col justify-between bg-primary p-8 text-primary-foreground shadow-sm"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="h-px w-5 bg-secondary" />
                        <span className="text-[11px] font-bold uppercase tracking-widest text-secondary">
                          Supervision Visit
                        </span>
                      </div>
                      <span className="border border-primary-foreground/30 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider">
                        {visit.status}
                      </span>
                    </div>

                    <h2 className="mt-4 text-2xl font-bold tracking-tight">
                      {visit.studentName}
                    </h2>
                    <p className="mt-1 text-sm font-medium text-primary-foreground/90">
                      {visit.companyName}
                    </p>
                    <p className="mt-2 text-xs text-primary-foreground/80">
                      {new Date(visit.scheduledAt).toLocaleString('en-US', {
                        dateStyle: 'medium',
                        timeStyle: 'short',
                      })}{' '}
                      &middot; {visit.location} &middot; Supervisor: {visit.supervisorName}
                    </p>
                  </div>

                  {/* 4 Crisp White Countdown Tiles */}
                  <div className="mt-6 grid grid-cols-4 gap-3">
                    {timeBlocks.map((block) => (
                      <div
                        key={block.label}
                        className="flex flex-col items-center justify-center rounded-md bg-card px-2 py-3 text-card-foreground shadow-sm"
                      >
                        <span className="font-mono text-2xl font-bold tabular-nums text-foreground">
                          {block.value}
                        </span>
                        <span className="mt-1 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                          {block.label}
                        </span>
                      </div>
                    ))}
                  </div>

                  <p className="mt-4 text-[11px] text-primary-foreground/75">
                    Student ID: {visit.studentIdentifier}
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </RoleGuard>
  );
}
