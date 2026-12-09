'use client';

import Link from 'next/link';
import { Alert } from '@/components/feedback/alert';
import { EmptyState } from '@/components/feedback/empty-state';
import { PageLoader } from '@/components/feedback/loading-spinner';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { cn, formatEnum } from '@/lib/utils';
import type {
  AttendancePeriodSummary,
  AttendanceStatus,
} from '../types/attendance-management.types';
import { useDepartmentHeadStudentAttendanceSummary } from '../hooks/useAttendanceManagement';
import { DepartmentHeadBackLink } from './DepartmentHeadBackLink';

function statusVariant(status: AttendanceStatus) {
  if (status === 'PRESENT') return 'success';
  if (status === 'ABSENT') return 'destructive';
  if (status === 'LATE') return 'warning';
  return 'secondary';
}

function SummaryCard({ title, value }: { title: string; value: string | number }) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-3xl font-semibold text-foreground">{value}</p>
      </CardContent>
    </Card>
  );
}

function PeriodTable({
  title,
  summaries,
}: {
  title: string;
  summaries: AttendancePeriodSummary[];
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent>
        {summaries.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No attendance periods to summarize.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[620px] text-left text-sm">
              <thead className="border-b border-border text-muted-foreground">
                <tr>
                  <th className="px-3 py-2 font-medium">Period</th>
                  <th className="px-3 py-2 font-medium">Present</th>
                  <th className="px-3 py-2 font-medium">Absent</th>
                  <th className="px-3 py-2 font-medium">Late</th>
                  <th className="px-3 py-2 font-medium">Excused</th>
                  <th className="px-3 py-2 font-medium">Rate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {summaries.map((summary) => (
                  <tr key={summary.periodKey}>
                    <td className="px-3 py-2">{summary.periodLabel}</td>
                    <td className="px-3 py-2">{summary.presentDays}</td>
                    <td className="px-3 py-2">{summary.absentDays}</td>
                    <td className="px-3 py-2">{summary.lateDays}</td>
                    <td className="px-3 py-2">{summary.excusedDays}</td>
                    <td className="px-3 py-2">{summary.attendanceRate.toFixed(2)}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export function StudentAttendanceSummaryPage({
  studentId,
}: {
  studentId: string;
}) {
  const { summary, isLoading, errorMessage, refresh } =
    useDepartmentHeadStudentAttendanceSummary(studentId);

  return (
    <div className="space-y-6">
      <div>
        <DepartmentHeadBackLink
          href="/department-head/attendance"
          label="attendance"
        />
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          Student Attendance Summary
        </h1>
        {summary && (
          <p className="mt-1 text-sm text-muted-foreground">
            {summary.student.fullName} · {summary.student.studentId}
          </p>
        )}
      </div>

      {errorMessage ? (
        <Alert variant="error" title="Could not load attendance summary">
          <p>{errorMessage}</p>
          <Button className="mt-3" size="sm" variant="outline" onClick={refresh}>
            Retry
          </Button>
        </Alert>
      ) : isLoading ? (
        <PageLoader message="Loading student attendance summary..." />
      ) : !summary ? (
        <EmptyState
          title="Student attendance summary unavailable"
          description="The student record could not be loaded."
        />
      ) : (
        <>
          <Card>
            <CardContent className="grid gap-3 py-5 text-sm sm:grid-cols-3">
              <p>
                <span className="text-muted-foreground">Department: </span>
                {summary.student.department ?? 'Not recorded'}
              </p>
              <p>
                <span className="text-muted-foreground">Program: </span>
                {summary.student.program ?? 'Not recorded'}
              </p>
              <p>
                <span className="text-muted-foreground">Student ID: </span>
                {summary.student.studentId}
              </p>
            </CardContent>
          </Card>

          <section
            aria-label="Student attendance totals"
            className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3"
          >
            <SummaryCard title="Recorded days" value={summary.totalRecords} />
            <SummaryCard title="Present" value={summary.presentDays} />
            <SummaryCard title="Absent" value={summary.absentDays} />
            <SummaryCard title="Late" value={summary.lateDays} />
            <SummaryCard title="Excused" value={summary.excusedDays} />
            <SummaryCard
              title="Attendance rate"
              value={`${summary.attendanceRate.toFixed(2)}%`}
            />
          </section>

          <div className="grid gap-4 xl:grid-cols-2">
            <PeriodTable title="Weekly summaries" summaries={summary.weeklySummaries} />
            <PeriodTable title="Monthly summaries" summaries={summary.monthlySummaries} />
          </div>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold text-foreground">
              Attendance records
            </h2>
            {summary.records.length === 0 ? (
              <Card>
                <EmptyState
                  title="No attendance records yet"
                  description="Supervisor-submitted records for this student will appear here."
                />
              </Card>
            ) : (
              <div className="overflow-x-auto rounded-xl border border-border bg-card">
                <table className="w-full min-w-[900px] text-left text-sm">
                  <thead className="border-b border-border bg-muted/40 text-muted-foreground">
                    <tr>
                      <th className="px-4 py-3 font-medium">Date</th>
                      <th className="px-4 py-3 font-medium">Company</th>
                      <th className="px-4 py-3 font-medium">Supervisor</th>
                      <th className="px-4 py-3 font-medium">Status</th>
                      <th className="px-4 py-3 font-medium">Record</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {summary.records.map((record) => (
                      <tr key={record.id}>
                        <td className="px-4 py-3">{record.date}</td>
                        <td className="px-4 py-3">{record.company.name}</td>
                        <td className="px-4 py-3">{record.supervisor.name}</td>
                        <td className="px-4 py-3">
                          <Badge variant={statusVariant(record.status)}>
                            {formatEnum(record.status)}
                          </Badge>
                        </td>
                        <td className="px-4 py-3">
                          <Link
                            className={cn(
                              buttonVariants({ variant: 'outline', size: 'sm' })
                            )}
                            href={`/department-head/attendance/records/${encodeURIComponent(record.id)}`}
                          >
                            Review
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
