'use client';

import Link from 'next/link';
import { RoleGuard } from '@/components/auth/role-guard';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { useStudentProgressList } from '../hooks/useStudentProgressList';
import type { ProgressFilterStatus, ProgressHealthStatus } from '../types/mentor.types';

const STATUS_BADGE: Record<
  ProgressHealthStatus,
  { label: string; variant: 'success' | 'warning' | 'destructive' }
> = {
  ON_TRACK: { label: 'On Track', variant: 'success' },
  DELAYED: { label: 'Delayed', variant: 'warning' },
  INSUFFICIENT: { label: 'Insufficient', variant: 'destructive' },
};

const FILTER_OPTIONS: { value: ProgressFilterStatus; label: string }[] = [
  { value: 'ALL', label: 'All' },
  { value: 'ON_TRACK', label: 'On Track' },
  { value: 'DELAYED', label: 'Delayed' },
  { value: 'INSUFFICIENT', label: 'Insufficient' },
];

export function StudentProgressListView() {
  const {
    students,
    statusFilter,
    setStatusFilter,
    searchQuery,
    setSearchQuery,
    isLoading,
    error,
    refresh,
  } = useStudentProgressList();

  return (
    <RoleGuard allowedRoles={['MENTOR']}>
      <div className="space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Assigned Students
          </h1>
          <Link
            href="/mentor"
            className={buttonVariants({ variant: 'outline', size: 'sm' })}
          >
            Dashboard
          </Link>
        </div>

        {/* Search & Status Filters */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="w-full sm:max-w-xs">
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search name, ID, or company..."
              aria-label="Search assigned students"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {FILTER_OPTIONS.map((opt) => (
              <Button
                key={opt.value}
                variant={statusFilter === opt.value ? 'primary' : 'outline'}
                size="sm"
                onClick={() => setStatusFilter(opt.value)}
              >
                {opt.label}
              </Button>
            ))}
          </div>
        </div>

        {error && (
          <Card className="border-destructive/40">
            <CardContent className="flex items-center justify-between p-4 text-sm text-destructive">
              <span>{error}</span>
              <Button variant="outline" size="sm" onClick={() => void refresh()}>
                Retry
              </Button>
            </CardContent>
          </Card>
        )}

        {isLoading && (
          <Card>
            <CardContent className="space-y-3 p-6">
              {[0, 1, 2, 3].map((row) => (
                <div key={row} className="h-12 w-full animate-pulse rounded bg-muted" />
              ))}
            </CardContent>
          </Card>
        )}

        {!isLoading && !error && students.length === 0 && (
          <Card>
            <CardContent className="p-8 text-center text-sm text-muted-foreground">
              No students match your filter.
            </CardContent>
          </Card>
        )}

        {!isLoading && !error && students.length > 0 && (
          <div className="overflow-x-auto rounded-lg border border-border bg-card shadow-sm">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border bg-muted/50 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                <tr>
                  <th className="px-4 py-3">Student</th>
                  <th className="px-4 py-3">Company</th>
                  <th className="px-4 py-3 text-center">Activities</th>
                  <th className="px-4 py-3 text-center">Reports</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {students.map((student) => {
                  const badge = STATUS_BADGE[student.progressStatus];
                  return (
                    <tr
                      key={student.studentId}
                      className="transition-colors hover:bg-muted/30"
                    >
                      <td className="px-4 py-3.5">
                        <p className="font-semibold text-foreground">
                          {student.studentName}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {student.studentIdentifier}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 text-foreground">
                        {student.companyName}
                      </td>
                      <td className="px-4 py-3.5 text-center font-mono tabular-nums text-foreground">
                        {student.completedActivitiesCount}
                      </td>
                      <td className="px-4 py-3.5 text-center font-mono tabular-nums text-foreground">
                        {student.submittedReportsCount}
                      </td>
                      <td className="px-4 py-3.5">
                        <Badge variant={badge.variant}>{badge.label}</Badge>
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <Link
                          href={`/mentor/students/${student.studentId}`}
                          className={buttonVariants({
                            variant: 'outline',
                            size: 'sm',
                            className: 'whitespace-nowrap',
                          })}
                        >
                          View
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </RoleGuard>
  );
}
