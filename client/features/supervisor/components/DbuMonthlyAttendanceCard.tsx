'use client';

import { useCallback, useEffect, useState } from 'react';
import { Alert } from '@/components/feedback/alert';
import { EmptyState } from '@/components/feedback/empty-state';
import { PageLoader } from '@/components/feedback/loading-spinner';
import { Badge, type BadgeVariant } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select } from '@/components/ui/select';
import {
  fetchSupervisorMonthlyAttendanceSheet,
  getSupervisorErrorMessage,
} from '../api/supervisor.api';
import type {
  AttendanceStatus,
  DbuMonthlyAttendanceSheet,
  MonthlySheetDayCell,
} from '../types/supervisor.types';

const STATUS_SHORT: Record<
  AttendanceStatus,
  { code: string; label: string; variant: BadgeVariant }
> = {
  PRESENT: { code: 'P', label: 'Present', variant: 'success' },
  ABSENT: { code: 'A', label: 'Absent', variant: 'destructive' },
  LATE: { code: 'L', label: 'Late', variant: 'warning' },
  EXCUSED: { code: 'E', label: 'Excused', variant: 'secondary' },
};

function DayCellBox({
  cell,
  onJumpToDate,
}: Readonly<{
  cell: MonthlySheetDayCell;
  onJumpToDate: (date: string) => void;
}>) {
  if (!cell.date || cell.dayOfMonth === null) {
    return (
      <td className="border border-border bg-muted/20 px-2 py-2.5 text-center text-xs text-muted-foreground">
        &mdash;
      </td>
    );
  }

  const badgeInfo = cell.status ? STATUS_SHORT[cell.status] : null;
  const targetDate = cell.date;

  return (
    <td className="border border-border px-2 py-2 text-center align-top">
      <button
        type="button"
        onClick={() => onJumpToDate(targetDate)}
        title={
          cell.remark
            ? `${cell.date}: ${badgeInfo?.label ?? 'Not marked'} — ${cell.remark} (Click to edit in Daily Roll Call)`
            : `${cell.date}: ${badgeInfo?.label ?? 'Not marked'} (Click to edit in Daily Roll Call)`
        }
        className="flex w-full flex-col items-center gap-1 rounded p-1 transition hover:bg-muted/50"
      >
        <span className="text-[11px] font-medium tabular-nums text-muted-foreground">
          {cell.displayDate ?? cell.dayOfMonth}
        </span>
        {badgeInfo ? (
          <Badge variant={badgeInfo.variant}>{badgeInfo.label}</Badge>
        ) : (
          <span className="text-xs text-muted-foreground/70">&mdash;</span>
        )}
        {cell.remark && (
          <span className="max-w-[90px] truncate text-[10px] text-muted-foreground">
            {cell.remark}
          </span>
        )}
      </button>
    </td>
  );
}

interface DbuMonthlyAttendanceCardProps {
  students: Array<{
    studentId: string;
    studentName: string;
    studentIdentifier: string;
  }>;
  initialStudentId?: string;
  onJumpToDate: (date: string) => void;
}

export function DbuMonthlyAttendanceCard({
  students,
  initialStudentId,
  onJumpToDate,
}: Readonly<DbuMonthlyAttendanceCardProps>) {
  const [selectedStudentId, setSelectedStudentId] = useState(
    () => initialStudentId || students[0]?.studentId || ''
  );
  const [selectedPeriod, setSelectedPeriod] = useState<number | undefined>(
    undefined
  );
  const [sheet, setSheet] = useState<DbuMonthlyAttendanceSheet | null>(null);
  const [isLoading, setIsLoading] = useState(Boolean(selectedStudentId));
  const [error, setError] = useState<string | null>(null);

  const effectiveStudentId = selectedStudentId || students[0]?.studentId || '';

  const loadSheet = useCallback(async () => {
    if (!effectiveStudentId) return;
    setIsLoading(true);
    setError(null);
    try {
      const data = await fetchSupervisorMonthlyAttendanceSheet(
        effectiveStudentId,
        selectedPeriod
      );
      setSheet(data);
    } catch (err: unknown) {
      setError(
        getSupervisorErrorMessage(
          err,
          'Failed to load monthly DBU attendance sheet.'
        )
      );
    } finally {
      setIsLoading(false);
    }
  }, [effectiveStudentId, selectedPeriod]);

  useEffect(() => {
    if (!effectiveStudentId) return;
    let active = true;

    fetchSupervisorMonthlyAttendanceSheet(effectiveStudentId, selectedPeriod)
      .then((data) => {
        if (active) {
          setSheet(data);
          setError(null);
        }
      })
      .catch((err: unknown) => {
        if (active) {
          setError(
            getSupervisorErrorMessage(
              err,
              'Failed to load monthly DBU attendance sheet.'
            )
          );
        }
      })
      .finally(() => {
        if (active) {
          setIsLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [effectiveStudentId, selectedPeriod]);

  if (students.length === 0) {
    return (
      <EmptyState
        title="No assigned interns found"
        description="Assigned students will appear here so you can review and print monthly DBU attendance sheets."
      />
    );
  }

  return (
    <Card className="print:border-0 print:shadow-none">
      <CardHeader className="space-y-4 print:hidden">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <CardTitle className="text-base">
              Official DBU Monthly Attendance Sheet (4 Weeks — Pages 4–5)
            </CardTitle>
            <p className="mt-1 text-xs text-muted-foreground">
              Each reporting month covers 4 weekly sections of 7 days starting
              from the student&apos;s placement start date (Monday–Friday working
              days only). Click any working day cell to log or edit attendance.
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={!sheet}
            onClick={() => window.print()}
          >
            Print Attendance Sheet
          </Button>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <Select
            label="Intern"
            value={effectiveStudentId}
            onChange={(e) => {
              setIsLoading(true);
              setSelectedStudentId(e.target.value);
              setSelectedPeriod(undefined);
            }}
            options={students.map((s) => ({
              value: s.studentId,
              label: `${s.studentName} (${s.studentIdentifier})`,
            }))}
          />
          <Select
            label="Reporting Period (4 Weeks)"
            value={String(selectedPeriod ?? sheet?.periodNumber ?? 1)}
            disabled={!sheet || sheet.availablePeriods.length === 0}
            onChange={(e) => {
              const nextPeriod = Number(e.target.value);
              if (Number.isFinite(nextPeriod)) {
                setIsLoading(true);
                setSelectedPeriod(nextPeriod);
              }
            }}
            options={
              sheet?.availablePeriods.map((p) => ({
                value: String(p.periodNumber),
                label: p.isPeriodComplete
                  ? `${p.label} — Complete`
                  : `${p.label} — In Progress`,
              })) ?? [{ value: '1', label: 'Month 1' }]
            }
          />
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {error && (
          <Alert variant="error">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span>{error}</span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void loadSheet()}
              >
                Retry
              </Button>
            </div>
          </Alert>
        )}

        {isLoading ? (
          <PageLoader message="Loading monthly DBU attendance sheet..." />
        ) : !sheet ? null : (
          <div className="space-y-4">
            <div className="text-center">
              <h2 className="text-sm font-bold uppercase tracking-wide text-foreground">
                Internship Attendance Sheet to Be Filled by Company Supervisor
              </h2>
            </div>

            <div className="grid gap-2 rounded-lg border border-border bg-muted/20 p-3 text-sm sm:grid-cols-3">
              <div>
                <span className="text-xs text-muted-foreground">
                  Intern full name:{' '}
                </span>
                <span className="font-semibold text-foreground">
                  {sheet.studentName} ({sheet.studentIdentifier})
                </span>
              </div>
              <div>
                <span className="text-xs text-muted-foreground">
                  Company Name:{' '}
                </span>
                <span className="font-semibold text-foreground">
                  {sheet.companyName}
                </span>
              </div>
              <div>
                <span className="text-xs text-muted-foreground">
                  Reporting Period:{' '}
                </span>
                <span className="font-semibold text-foreground">
                  {sheet.monthLabel}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-card px-3 py-2 text-xs print:hidden">
              <div className="flex flex-wrap items-center gap-2 text-muted-foreground">
                <span>
                  Placement:{' '}
                  <strong className="text-foreground">
                    {sheet.placementStartDate}
                  </strong>{' '}
                  to{' '}
                  <strong className="text-foreground">
                    {sheet.placementEndDate}
                  </strong>
                </span>
                <span>&bull;</span>
                <span>Working Days: Mon–Fri</span>
                {sheet.nextPeriodStartDate && (
                  <>
                    <span>&bull;</span>
                    <span>
                      Next period starts:{' '}
                      <strong className="text-foreground">
                        {sheet.nextPeriodStartDate}
                      </strong>
                    </span>
                  </>
                )}
              </div>
              <Badge variant={sheet.isPeriodComplete ? 'success' : 'warning'}>
                {sheet.isPeriodComplete
                  ? 'Period Complete — Report Ready'
                  : `In Progress (Ends ${sheet.periodEndDate})`}
              </Badge>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr className="bg-muted/50 text-xs font-semibold uppercase tracking-wide text-foreground">
                    <th className="border border-border px-3 py-2 text-left">
                      Week
                    </th>
                    <th className="border border-border px-3 py-2 text-center">
                      Monday
                    </th>
                    <th className="border border-border px-3 py-2 text-center">
                      Tuesday
                    </th>
                    <th className="border border-border px-3 py-2 text-center">
                      Wednesday
                    </th>
                    <th className="border border-border px-3 py-2 text-center">
                      Thursday
                    </th>
                    <th className="border border-border px-3 py-2 text-center">
                      Friday
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {sheet.weeks.map((week) => (
                    <tr key={week.weekNumber}>
                      <td className="border border-border bg-muted/20 px-3 py-2 font-semibold text-foreground">
                        <div>{week.weekLabel}</div>
                        <div className="text-[11px] font-normal text-muted-foreground">
                          {week.dateRangeLabel}
                        </div>
                      </td>
                      <DayCellBox
                        cell={week.monday}
                        onJumpToDate={onJumpToDate}
                      />
                      <DayCellBox
                        cell={week.tuesday}
                        onJumpToDate={onJumpToDate}
                      />
                      <DayCellBox
                        cell={week.wednesday}
                        onJumpToDate={onJumpToDate}
                      />
                      <DayCellBox
                        cell={week.thursday}
                        onJumpToDate={onJumpToDate}
                      />
                      <DayCellBox
                        cell={week.friday}
                        onJumpToDate={onJumpToDate}
                      />
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-muted/20 p-3 text-sm">
              <div>
                <span className="font-medium text-foreground">
                  Total absent day in the month:{' '}
                </span>
                <span className="font-bold tabular-nums text-destructive">
                  {sheet.totalAbsentInMonth}
                </span>
                <span className="ml-3 text-xs text-muted-foreground">
                  (Present: {sheet.totalPresentInMonth}, Late:{' '}
                  {sheet.totalLateInMonth}, Excused:{' '}
                  {sheet.totalExcusedInMonth})
                </span>
              </div>
              <Badge
                variant={
                  sheet.totalAbsentOverall > 5
                    ? 'destructive'
                    : sheet.totalAbsentOverall === 5
                      ? 'warning'
                      : 'success'
                }
              >
                {sheet.totalAbsentOverall > 5
                  ? `Overall Absences: ${sheet.totalAbsentOverall} (> 5 Dept. Head Fail Flag)`
                  : sheet.totalAbsentOverall === 5
                    ? 'Overall Absences: 5 / 5 (Final Warning)'
                    : `Overall Absences: ${sheet.totalAbsentOverall} / 5`}
              </Badge>
            </div>

            <div className="flex flex-wrap justify-between gap-6 border-t border-border pt-4 text-sm text-foreground">
              <div>
                <p>
                  Supervisor name and signature:{' '}
                  <span className="font-medium">{sheet.supervisorName}</span>{' '}
                  _______________________
                </p>
              </div>
              <div>
                <p>Company stamp: _______________________</p>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
