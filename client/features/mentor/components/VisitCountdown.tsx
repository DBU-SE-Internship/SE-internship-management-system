'use client';

import { useEffect, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import type { SupervisionVisitStatus } from '../types/mentor.types';

interface VisitCountdownProps {
  scheduledAt: string;
  status: SupervisionVisitStatus;
}

interface CountdownParts {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  isPast: boolean;
}

function calculateRemaining(scheduledAt: string): CountdownParts {
  const diffMs = new Date(scheduledAt).getTime() - Date.now();
  if (Number.isNaN(diffMs) || diffMs <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, isPast: true };
  }

  const totalSeconds = Math.floor(diffMs / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return { days, hours, minutes, seconds, isPast: false };
}

export function VisitCountdown({ scheduledAt, status }: VisitCountdownProps) {
  const [remaining, setRemaining] = useState<CountdownParts>(() =>
    calculateRemaining(scheduledAt)
  );

  useEffect(() => {
    const timer = setInterval(() => {
      setRemaining(calculateRemaining(scheduledAt));
    }, 1000);

    return () => clearInterval(timer);
  }, [scheduledAt]);

  if (status === 'CANCELLED') {
    return <Badge variant="destructive">Visit Cancelled</Badge>;
  }

  if (status === 'COMPLETED' || remaining.isPast) {
    return <Badge variant="outline">Scheduled time passed</Badge>;
  }

  return (
    <div
      className="rounded-md border border-border bg-muted/50 px-3 py-2 text-xs"
      aria-label="Time remaining until supervision visit"
    >
      <span className="block text-muted-foreground">Starts in</span>
      <span className="font-mono text-sm font-semibold tabular-nums text-primary">
        {remaining.days}d {String(remaining.hours).padStart(2, '0')}h{' '}
        {String(remaining.minutes).padStart(2, '0')}m{' '}
        {String(remaining.seconds).padStart(2, '0')}s
      </span>
    </div>
  );
}
