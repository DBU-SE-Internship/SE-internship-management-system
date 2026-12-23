'use client';

import { useEffect, useRef, useState } from 'react';
import { EmptyState } from '@/components/feedback/empty-state';
import { PageLoader } from '@/components/feedback/loading-spinner';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { cn } from '@/lib/utils';
import {
  SUPERVISOR_INPUT_LIMITS,
  validateIsoDateField,
  validateTextLength,
} from '../constants/supervisor-input-limits';
import type {
  AttendanceStatus,
  MonthlyAttendanceMatrix,
  MonthlyMatrixCell,
  MonthlyMatrixDay,
  MonthlyMatrixStudentRow,
  StudentAttendanceSummary,
  UpdateAttendancePayload,
} from '../types/supervisor.types';

interface AttendanceHistoryMatrixCardProps {
  matrix: MonthlyAttendanceMatrix | null;
  summaries: StudentAttendanceSummary[];
  historyDate: string;
  studentFilter: string;
  statusFilter: AttendanceStatus | '';
  isLoading: boolean;
  onHistoryDateChange: (date: string) => void;
  onStudentFilterChange: (studentId: string) => void;
  onStatusFilterChange: (status: AttendanceStatus | '') => void;
  onUpdateRecord: (
    attendanceId: string,
    payload: UpdateAttendancePayload
  ) => Promise<void>;
  onJumpToDate?: (date: string) => void;
}

interface SelectedCellEditState {
  attendanceId: string;
  studentName: string;
  displayDate: string;
  status: AttendanceStatus;
  remark: string;
}

const STATUS_LETTERS: Record<AttendanceStatus, string> = {
  PRESENT: 'P',
  ABSENT: 'A',
  LATE: 'L',
  EXCUSED: 'E',
};

const STATUS_LETTER_STYLES: Record<AttendanceStatus, string> = {
  PRESENT: 'text-emerald-600',
  ABSENT: 'text-destructive',
  LATE: 'text-amber-600',
  EXCUSED: 'text-primary',
};

const ATTENDANCE_STATUS_OPTIONS: Array<{
  value: AttendanceStatus;
  label: string;
}> = [
  { value: 'PRESENT', label: 'Present' },
  { value: 'ABSENT', label: 'Absent' },
  { value: 'LATE', label: 'Late' },
  { value: 'EXCUSED', label: 'Excused' },
];

export function AttendanceHistoryMatrixCard({
  matrix,
  summaries,
  historyDate,
  studentFilter,
  statusFilter,
  isLoading,
  onHistoryDateChange,
  onStudentFilterChange,
  onStatusFilterChange,
  onUpdateRecord,
  onJumpToDate,
}: Readonly<AttendanceHistoryMatrixCardProps>) {
  const todayIso = new Date().toISOString().slice(0, 10);
  const selectedColumnRef = useRef<HTMLTableCellElement | null>(null);
  const [selectedCell, setSelectedCell] =
    useState<SelectedCellEditState | null>(null);
  const [dateInput, setDateInput] = useState(historyDate);
  const [syncedHistoryDate, setSyncedHistoryDate] = useState(historyDate);
  const [historyDateError, setHistoryDateError] = useState<string | null>(null);
  const [remarkError, setRemarkError] = useState<string | null>(null);
  const [isUpdating, setIsUpdating] = useState(false);

  if (historyDate !== syncedHistoryDate) {
    setSyncedHistoryDate(historyDate);
    setDateInput(historyDate);
    setHistoryDateError(null);
  }

  const days = matrix?.days ?? [];
  const rows = matrix?.rows ?? [];

  useEffect(() => {
    if (selectedColumnRef.current) {
      selectedColumnRef.current.scrollIntoView({
        behavior: 'smooth',
        inline: 'center',
        block: 'nearest',
      });
    }
  }, [historyDate, matrix?.month]);

  const studentOptions = [
    { value: '', label: 'All Students' },
    ...summaries.map((s) => ({
      value: s.studentId,
      label: `${s.studentName} (${s.studentIdentifier})`,
    })),
  ];

  const statusOptions = [
    { value: '', label: 'All Statuses' },
    ...ATTENDANCE_STATUS_OPTIONS,
  ];

  function handleSelectCell(
    row: MonthlyMatrixStudentRow,
    day: MonthlyMatrixDay,
    cell: MonthlyMatrixCell | undefined
  ) {
    if (!cell) {
      if (row.isEditable && onJumpToDate) {
        onJumpToDate(day.date);
      }
      return;
    }

    if (!cell.isEditable) return;

    setRemarkError(null);
    setSelectedCell({
      attendanceId: cell.attendanceId,
      studentName: row.studentName,
      displayDate: day.displayDate,
      status: cell.status,
      remark: cell.remark ?? '',
    });
  }

  async function handleSaveSelectedCell() {
    if (!selectedCell) return;
    const nextRemarkErr = validateTextLength(selectedCell.remark, {
      label: 'Remark',
      max: SUPERVISOR_INPUT_LIMITS.attendanceRemarkMax,
    });
    if (nextRemarkErr) {
      setRemarkError(nextRemarkErr);
      return;
    }
    setRemarkError(null);
    setIsUpdating(true);
    try {
      await onUpdateRecord(selectedCell.attendanceId, {
        status: selectedCell.status,
        remark: selectedCell.remark.trim() || null,
      });
      setSelectedCell(null);
    } finally {
      setIsUpdating(false);
    }
  }

  return (
    <Card>
      <CardHeader className="gap-4 border-b border-border pb-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <CardTitle>
              Attendance History
              {matrix?.monthLabel ? ` — ${matrix.monthLabel}` : ''}
            </CardTitle>
            <CardDescription>
              Pick any date (month, day, year) to inspect that month&apos;s
              attendance grid. Scroll horizontally to view all weekdays, or
              click a cell to update.
            </CardDescription>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
            <span>
              <strong className="text-emerald-600">P</strong> Present
            </span>
            <span>
              <strong className="text-destructive">A</strong> Absent
            </span>
            <span>
              <strong className="text-amber-600">L</strong> Late
            </span>
            <span>
              <strong className="text-primary">E</strong> Excused
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Input
            label="Attendance Date"
            type="date"
            max={todayIso}
            value={dateInput}
            error={historyDateError ?? undefined}
            onChange={(e) => {
              const next = e.target.value;
              setDateInput(next);
              const err = validateIsoDateField(next, {
                required: true,
                maxDateIso: todayIso,
                label: 'Attendance date',
              });
              setHistoryDateError(err);
              if (!err) {
                setSelectedCell(null);
                onHistoryDateChange(next);
              }
            }}
          />
          <Select
            label="Student"
            options={studentOptions}
            value={studentFilter}
            onChange={(e) => {
              setSelectedCell(null);
              onStudentFilterChange(e.target.value);
            }}
          />
          <Select
            label="Status Filter"
            options={statusOptions}
            value={statusFilter}
            onChange={(e) => {
              setSelectedCell(null);
              onStatusFilterChange(e.target.value as AttendanceStatus | '');
            }}
          />
        </div>
      </CardHeader>

      <CardContent className="p-0">
        {isLoading && !matrix ? (
          <PageLoader message="Loading monthly attendance history..." />
        ) : rows.length === 0 ? (
          <div className="p-6">
            <EmptyState
              title="No attendance records found"
              description={
                studentFilter || statusFilter
                  ? 'Try adjusting or clearing your student or status filters.'
                  : 'Once interns are assigned, their monthly attendance grid will appear here.'
              }
            />
          </div>
        ) : (
          <div className="w-full overflow-x-auto">
            <table className="w-max min-w-full border-collapse text-sm">
              <thead>
                <tr className="border-b border-border bg-card">
                  <th className="sticky left-0 z-20 min-w-[190px] border-r border-border bg-card px-5 py-3.5 text-left text-xs font-semibold text-foreground">
                    Student
                  </th>
                  {days.map((day) => {
                    const isSelectedDate = day.date === historyDate;
                    return (
                      <th
                        key={day.date}
                        ref={isSelectedDate ? selectedColumnRef : null}
                        className={cn(
                          'min-w-[92px] px-2 py-3 text-center transition-colors',
                          isSelectedDate && 'bg-primary/10'
                        )}
                      >
                        <div className="text-xs font-semibold text-foreground">
                          {day.dayLabel}
                        </div>
                        <div className="mt-0.5 text-[11px] font-medium tabular-nums text-muted-foreground">
                          {day.displayDate}
                        </div>
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {rows.map((row) => (
                  <tr key={row.placementId} className="group hover:bg-muted/20">
                    <td className="sticky left-0 z-10 min-w-[190px] border-r border-border bg-card px-5 py-3.5 text-sm font-medium text-foreground group-hover:bg-muted/20">
                      <p className="truncate">{row.studentName}</p>
                      <p className="text-[11px] font-normal text-muted-foreground">
                        {row.studentIdentifier}
                      </p>
                    </td>

                    {days.map((day) => {
                      const cell = row.cells[day.date];
                      const isSelectedDate = day.date === historyDate;
                      const isSelectedEdit =
                        cell && selectedCell?.attendanceId === cell.attendanceId;

                      return (
                        <td
                          key={`${row.placementId}-${day.date}`}
                          className={cn(
                            'px-2 py-3 text-center',
                            isSelectedDate && 'bg-primary/5'
                          )}
                        >
                          {cell ? (
                            <button
                              type="button"
                              disabled={!cell.isEditable}
                              onClick={() => handleSelectCell(row, day, cell)}
                              title={
                                cell.remark
                                  ? `${cell.status} — ${cell.remark}`
                                  : cell.isEditable
                                    ? `${cell.status} (click to edit)`
                                    : `${cell.status} (${cell.lockReason ?? 'Locked'})`
                              }
                              className={cn(
                                'mx-auto flex h-9 w-9 items-center justify-center rounded-md border bg-background text-sm font-semibold transition-colors',
                                STATUS_LETTER_STYLES[cell.status],
                                isSelectedEdit
                                  ? 'border-primary ring-2 ring-primary/30'
                                  : 'border-border',
                                cell.isEditable
                                  ? 'cursor-pointer hover:border-primary/60 hover:bg-muted/40'
                                  : 'cursor-default opacity-80'
                              )}
                            >
                              {STATUS_LETTERS[cell.status]}
                            </button>
                          ) : (
                            <button
                              type="button"
                              disabled={!row.isEditable || !onJumpToDate}
                              onClick={() => handleSelectCell(row, day, cell)}
                              title={
                                row.isEditable && onJumpToDate
                                  ? `No record on ${day.displayDate} — click to log in Daily Roll Call`
                                  : 'No record'
                              }
                              className={cn(
                                'mx-auto flex h-9 w-9 items-center justify-center rounded-md border border-dashed border-border/60 text-xs text-muted-foreground/50',
                                row.isEditable && onJumpToDate
                                  ? 'cursor-pointer hover:border-border hover:text-muted-foreground'
                                  : 'cursor-default'
                              )}
                            >
                              &mdash;
                            </button>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>

      {selectedCell && (
        <CardFooter className="flex flex-col gap-3 border-t border-border bg-muted/20 p-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="grid w-full flex-1 grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="flex flex-col justify-center">
              <span className="text-xs font-medium text-muted-foreground">
                Editing Attendance
              </span>
              <span className="text-sm font-semibold text-foreground">
                {selectedCell.studentName} &bull; {selectedCell.displayDate}
              </span>
            </div>
            <Select
              label="Status"
              options={ATTENDANCE_STATUS_OPTIONS}
              value={selectedCell.status}
              disabled={isUpdating}
              onChange={(e) =>
                setSelectedCell((prev) =>
                  prev
                    ? {
                        ...prev,
                        status: e.target.value as AttendanceStatus,
                      }
                    : null
                )
              }
            />
            <Input
              label="Remark"
              maxLength={SUPERVISOR_INPUT_LIMITS.attendanceRemarkMax}
              placeholder="Optional remark..."
              disabled={isUpdating}
              error={remarkError ?? undefined}
              value={selectedCell.remark}
              onChange={(e) => {
                const next = e.target.value;
                setSelectedCell((prev) =>
                  prev ? { ...prev, remark: next } : null
                );
                setRemarkError(
                  validateTextLength(next, {
                    label: 'Remark',
                    max: SUPERVISOR_INPUT_LIMITS.attendanceRemarkMax,
                  })
                );
              }}
            />
          </div>
          <div className="flex shrink-0 gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isUpdating}
              onClick={() => setSelectedCell(null)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="primary"
              size="sm"
              isLoading={isUpdating}
              onClick={() => void handleSaveSelectedCell()}
            >
              Save Change
            </Button>
          </div>
        </CardFooter>
      )}
    </Card>
  );
}
