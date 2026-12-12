'use client';

import Link from 'next/link';
import { EmptyState } from '@/components/feedback/empty-state';
import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { formatDate } from '@/lib/utils';
import type { AbsenceWarningItem } from '../types/supervisor.types';

interface AbsenceWarningsCardProps {
  warnings: AbsenceWarningItem[];
}

export function AbsenceWarningsCard({ warnings }: AbsenceWarningsCardProps) {
  return (
    <Card className="flex flex-col justify-between">
      <CardHeader>
        <div className="flex items-center justify-between gap-2">
          <div>
            <CardTitle>Absence Warnings &amp; Limit Flags</CardTitle>
            <CardDescription>
              5 ABSENT days issues a final warning (must not exceed 5); more than
              5 ABSENT days (&gt; 5) flags the student for a Department Head fail decision.
            </CardDescription>
          </div>
          <Badge variant={warnings.length > 0 ? 'destructive' : 'success'}>
            {warnings.length} Flagged
          </Badge>
        </div>
      </CardHeader>

      <CardContent>
        {warnings.length === 0 ? (
          <EmptyState
            title="No absence threshold alerts"
            description="None of your assigned students have reached 5 total ABSENT days."
          />
        ) : (
          <ul className="divide-y divide-border">
            {warnings.map((item) => (
              <li
                key={item.placementId}
                className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-foreground">
                    {item.studentName}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {item.studentIdentifier} &bull; {item.companyName}
                  </p>
                  {item.lastAbsentDate && (
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      Latest absence: {formatDate(item.lastAbsentDate)}
                    </p>
                  )}
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <Badge
                    variant={
                      item.totalAbsentDays > item.threshold
                        ? 'destructive'
                        : 'warning'
                    }
                  >
                    {item.totalAbsentDays > item.threshold
                      ? `${item.totalAbsentDays} Absent (> 5 Dept. Head Fail Flag)`
                      : `5 / ${item.threshold} Absent (Final Warning)`}
                  </Badge>
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardContent>

      <CardFooter className="justify-between gap-2 border-t border-border pt-4">
        <span className="text-xs text-muted-foreground">
          Only strict ABSENT records count: 5 = warning only; &gt; 5 = fail decision by Department Head.
        </span>
        <Link
          href="/supervisor/attendance"
          className={buttonVariants({ variant: 'outline', size: 'sm' })}
        >
          Manage Attendance
        </Link>
      </CardFooter>
    </Card>
  );
}
