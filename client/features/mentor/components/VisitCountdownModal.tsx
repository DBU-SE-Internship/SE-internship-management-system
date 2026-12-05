'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import type { NextSupervisionVisit } from '../types/mentor.types';

interface VisitCountdownModalProps {
  visit: NextSupervisionVisit | null;
  upcomingCount: number;
  isOpen: boolean;
  onClose: () => void;
}

interface RemainingTime {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  isPast: boolean;
}

function getRemainingTime(scheduledAt: string): RemainingTime {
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

export function VisitCountdownModal({
  visit,
  upcomingCount,
  isOpen,
  onClose,
}: VisitCountdownModalProps) {
  const [remaining, setRemaining] = useState<RemainingTime | null>(() =>
    visit ? getRemainingTime(visit.scheduledAt) : null
  );

  useEffect(() => {
    if (!isOpen || !visit) return;

    const timer = setInterval(() => {
      setRemaining(getRemainingTime(visit.scheduledAt));
    }, 1000);

    return () => clearInterval(timer);
  }, [isOpen, visit]);

  if (!isOpen) return null;

  const current = visit ? remaining ?? getRemainingTime(visit.scheduledAt) : null;
  const formattedDateTime = visit
    ? new Date(visit.scheduledAt).toLocaleString('en-US', {
        dateStyle: 'medium',
        timeStyle: 'short',
      })
    : '';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Next supervision visit countdown"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl overflow-hidden border border-border bg-card shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {visit && current ? (
          <div className="grid grid-cols-1 md:grid-cols-2">
            {/* Left Split: Minimal Light Countdown */}
            <div className="flex min-h-[340px] flex-col justify-between bg-card p-8 text-card-foreground">
              <div className="flex items-center gap-3">
                <span className="h-px w-8 bg-border" />
                <span className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">
                  Time Remaining
                </span>
              </div>

              <div className="my-auto py-8 text-center">
                {visit.status === 'CANCELLED' ? (
                  <Badge variant="destructive">Visit Cancelled</Badge>
                ) : current.isPast ? (
                  <Badge variant="outline">Scheduled Time Passed</Badge>
                ) : (
                  <>
                    <p className="font-mono text-5xl font-bold tracking-tight tabular-nums text-foreground">
                      {current.days} {current.days === 1 ? 'Day' : 'Days'}
                    </p>
                    <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-muted-foreground">
                      {String(current.hours).padStart(2, '0')}h{' '}
                      {String(current.minutes).padStart(2, '0')}m{' '}
                      {String(current.seconds).padStart(2, '0')}s
                    </p>
                  </>
                )}
                <p className="mt-4 text-sm text-muted-foreground">
                  ...before{' '}
                  <span className="font-semibold text-primary">
                    {visit.companyName}
                  </span>{' '}
                  visit
                </p>
              </div>

              <p className="text-[11px] text-muted-foreground">
                Scheduled: {formattedDateTime}
              </p>
            </div>

            {/* Right Split: Solid DBU Blue Visit Details & Actions */}
            <div className="flex min-h-[340px] flex-col justify-between bg-primary p-8 text-primary-foreground">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-widest text-secondary">
                  Next Supervision Visit
                </span>
                <span className="border border-primary-foreground/30 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider">
                  {visit.status}
                </span>
              </div>

              <div className="my-auto space-y-3 py-6">
                <div>
                  <h3 className="text-2xl font-bold tracking-tight">
                    {visit.studentName}
                  </h3>
                  <p className="text-xs text-primary-foreground/80">
                    ID: {visit.studentIdentifier}
                  </p>
                </div>

                <div className="space-y-1 border-t border-primary-foreground/20 pt-3 text-sm text-primary-foreground/90">
                  <p>{visit.location}</p>
                  <p>Supervisor: {visit.supervisorName}</p>
                </div>

                {upcomingCount > 1 && (
                  <p className="text-xs font-semibold text-secondary">
                    +{upcomingCount - 1} more upcoming{' '}
                    {upcomingCount - 1 === 1 ? 'visit' : 'visits'} in queue
                  </p>
                )}
              </div>

              <div className="flex items-center gap-3">
                <Link
                  href="/mentor/visits"
                  onClick={onClose}
                  className={buttonVariants({
                    variant: 'secondary',
                    size: 'sm',
                    className: 'rounded-none font-bold uppercase tracking-wider',
                  })}
                >
                  View All Visits
                </Link>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={onClose}
                  className="rounded-none border border-primary-foreground/30 text-primary-foreground hover:bg-primary-hover hover:text-primary-foreground"
                >
                  Close
                </Button>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-4 p-10 text-center">
            <p className="text-lg font-bold uppercase tracking-wide text-foreground">
              No Upcoming Supervision Visits
            </p>
            <p className="text-sm text-muted-foreground">
              You have no upcoming company supervision visits scheduled right now.
            </p>
            <div className="flex items-center justify-center gap-3 pt-2">
              <Link
                href="/mentor/visits"
                onClick={onClose}
                className={buttonVariants({
                  variant: 'primary',
                  size: 'sm',
                  className: 'rounded-none',
                })}
              >
                View All Visits
              </Link>
              <Button
                variant="outline"
                size="sm"
                onClick={onClose}
                className="rounded-none"
              >
                Close
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
