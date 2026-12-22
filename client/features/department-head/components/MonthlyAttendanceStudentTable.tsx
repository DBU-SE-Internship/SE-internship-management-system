'use client';

import { Fragment, useState } from 'react';
import { Alert } from '@/components/feedback/alert';
import { EmptyState } from '@/components/feedback/empty-state';
import { PageLoader } from '@/components/feedback/loading-spinner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { formatEnum } from '@/lib/utils';
import { useDepartmentHeadMonthlyAttendanceRoster } from '../hooks/useAttendanceManagement';
import type {
  AttendanceStatus,
  MonthlyAttendanceCalendarRecord,
} from '../types/attendance-management.types';

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const STATUS_LETTERS: Record<AttendanceStatus, string> = {
  PRESENT: 'P',
  ABSENT: 'A',
  LATE: 'L',
  EXCUSED: 'E',
};

function getStatusVariant(
  status: AttendanceStatus
): 'success' | 'destructive' | 'warning' | 'secondary' {
  if (status === 'PRESENT') return 'success';
  if (status === 'ABSENT') return 'destructive';
  if (status === 'LATE') return 'warning';
  return 'secondary';
}

function getCalendarWeeks(month: string): Array<Array<string | null>> {
  const [year, monthNumber] = month.split('-').map(Number);
  const daysInMonth = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate();
  const firstDayOffset =
    (new Date(Date.UTC(year, monthNumber - 1, 1)).getUTCDay() + 6) % 7;
  const weekCount = Math.ceil((firstDayOffset + daysInMonth) / 7);

  return Array.from({ length: weekCount }, (_, weekIndex) =>
    Array.from({ length: 7 }, (_, weekdayIndex) => {
      const dayNumber = weekIndex * 7 + weekdayIndex - firstDayOffset + 1;
      if (dayNumber < 1 || dayNumber > daysInMonth) return null;
      return `${year}-${String(monthNumber).padStart(2, '0')}-${String(
        dayNumber
      ).padStart(2, '0')}`;
    })
  );
}

function AttendanceDayCell({
  date,
  record,
}: {
  date: string | null;
  record: MonthlyAttendanceCalendarRecord | undefined;
}) {
  if (!date) {
    return <td className="border border-border bg-muted/20 px-2 py-2" />;
  }

  const dayNumber = Number(date.slice(-2));
  const statusLabel = record ? formatEnum(record.status) : 'No record';
  const title = record?.remark
    ? `${statusLabel}: ${record.remark}`
    : statusLabel;

  return (
    <td className="min-w-[82px] border border-border px-2 py-2 text-center">
      <span className="mb-1 block text-[11px] tabular-nums text-muted-foreground">
        {dayNumber}
      </span>
      {record ? (
        <span
          title={title}
          aria-label={`${date}: ${statusLabel}${record.remark ? `, ${record.remark}` : ''}`}
        >
          <Badge variant={getStatusVariant(record.status)}>
            {STATUS_LETTERS[record.status]}
          </Badge>
        </span>
      ) : (
        <span
          className="text-sm text-muted-foreground"
          title="No attendance record"
          aria-label={`${date}: no attendance record`}
        >
          —
        </span>
      )}
    </td>
  );
}

export function MonthlyAttendanceStudentTable() {
  const [month, setMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [search, setSearch] = useState('');
  const [expandedPlacementId, setExpandedPlacementId] = useState<string | null>(
    null
  );
  const { roster, isLoading, errorMessage, refresh } =
    useDepartmentHeadMonthlyAttendanceRoster(month, search.trim());
  const weeks = getCalendarWeeks(month);

  return (
    <Card>
      <CardHeader className="gap-4">
        <div>
          <CardTitle>Student Attendance by Week</CardTitle>
          <p className="mt-1 text-sm text-muted-foreground">
            Select a student to expand their Monday–Sunday attendance calendar.
            Dashes indicate days with no record.
          </p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <Input
            label="Month"
            type="month"
            value={month}
            onChange={(event) => {
              setMonth(event.currentTarget.value);
              setExpandedPlacementId(null);
            }}
          />
          <Input
            label="Search student"
            placeholder="Name or student ID"
            value={search}
            onChange={(event) => setSearch(event.currentTarget.value)}
          />
        </div>
      </CardHeader>

      <CardContent>
        {errorMessage ? (
          <Alert variant="error" title="Could not load student attendance">
            <p>{errorMessage}</p>
            <Button className="mt-3" size="sm" variant="outline" onClick={refresh}>
              Retry
            </Button>
          </Alert>
        ) : isLoading ? (
          <PageLoader message="Loading student attendance calendars..." />
        ) : !roster || roster.students.length === 0 ? (
          <EmptyState
            title="No students found for this month"
            description="Students with placements covering this month will appear here."
          />
        ) : (
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">
              {roster.monthLabel} · {roster.students.length} student
              {roster.students.length === 1 ? '' : 's'}
            </p>
            <div className="overflow-x-auto rounded-lg border border-border">
              <table className="w-full min-w-[760px] text-left text-sm">
                <thead className="border-b border-border bg-muted/40 text-muted-foreground">
                  <tr>
                    <th scope="col" className="px-4 py-3 font-medium">
                      Student
                    </th>
                    <th scope="col" className="px-4 py-3 font-medium">
                      Company
                    </th>
                    <th scope="col" className="px-4 py-3 font-medium">
                      Supervisor
                    </th>
                    <th scope="col" className="px-4 py-3 text-right font-medium">
                      Records
                    </th>
                    <th scope="col" className="px-4 py-3 text-right font-medium">
                      Calendar
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {roster.students.map((student) => {
                    const isExpanded =
                      expandedPlacementId === student.placementId;
                    const recordsByDate = new Map(
                      student.records.map((record) => [record.date, record])
                    );

                    return (
                      <Fragment key={student.placementId}>
                        <tr className="hover:bg-muted/20">
                          <td className="px-4 py-3">
                            <button
                              type="button"
                              aria-expanded={isExpanded}
                              aria-controls={`attendance-calendar-${student.placementId}`}
                              className="text-left"
                              onClick={() =>
                                setExpandedPlacementId((current) =>
                                  current === student.placementId
                                    ? null
                                    : student.placementId
                                )
                              }
                            >
                              <span className="block font-medium text-primary hover:underline">
                                {student.student.fullName}
                              </span>
                              <span className="text-xs text-muted-foreground">
                                {student.student.studentId}
                                {student.student.department
                                  ? ` · ${student.student.department}`
                                  : ''}
                              </span>
                            </button>
                          </td>
                          <td className="px-4 py-3">{student.company.name}</td>
                          <td className="px-4 py-3">
                            {student.supervisor?.name ?? 'Not assigned'}
                          </td>
                          <td className="px-4 py-3 text-right tabular-nums">
                            {student.records.length}
                          </td>
                          <td className="px-4 py-3 text-right">
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              aria-expanded={isExpanded}
                              onClick={() =>
                                setExpandedPlacementId((current) =>
                                  current === student.placementId
                                    ? null
                                    : student.placementId
                                )
                              }
                            >
                              {isExpanded ? 'Hide weeks' : 'Show weeks'}
                            </Button>
                          </td>
                        </tr>
                        {isExpanded && (
                          <tr
                            key={`${student.placementId}-calendar`}
                            id={`attendance-calendar-${student.placementId}`}
                          >
                            <td colSpan={5} className="bg-muted/10 p-4">
                              <div className="overflow-x-auto rounded-md border border-border">
                                <table className="w-full min-w-[700px] border-collapse text-center text-xs">
                                  <thead className="bg-muted/40 text-muted-foreground">
                                    <tr>
                                      <th
                                        scope="col"
                                        className="border border-border px-3 py-2 text-left"
                                      >
                                        Week
                                      </th>
                                      {WEEKDAYS.map((day) => (
                                        <th
                                          key={day}
                                          scope="col"
                                          className="border border-border px-2 py-2"
                                        >
                                          {day}
                                        </th>
                                      ))}
                                    </tr>
                                  </thead>
                                  <tbody>
                                    {weeks.map((week, weekIndex) => (
                                      <tr key={`${student.placementId}-week-${weekIndex + 1}`}>
                                        <th
                                          scope="row"
                                          className="border border-border bg-muted/20 px-3 py-2 text-left font-medium text-foreground"
                                        >
                                          Week {weekIndex + 1}
                                        </th>
                                        {week.map((date, dayIndex) => (
                                          <AttendanceDayCell
                                            key={
                                              date ??
                                              `empty-${weekIndex}-${dayIndex}`
                                            }
                                            date={date}
                                            record={
                                              date
                                                ? recordsByDate.get(date)
                                                : undefined
                                            }
                                          />
                                        ))}
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                              <div
                                className="mt-3 flex flex-wrap gap-3 text-xs text-muted-foreground"
                                aria-label="Attendance status legend"
                              >
                                <span><strong>P</strong> Present</span>
                                <span><strong>A</strong> Absent</span>
                                <span><strong>L</strong> Late</span>
                                <span><strong>E</strong> Excused</span>
                                <span>— No record</span>
                              </div>
                            </td>
                          </tr>
                        )}
                      </Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
