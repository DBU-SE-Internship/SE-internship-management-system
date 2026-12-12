'use client';

import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import { Alert } from '@/components/feedback/alert';
import { EmptyState } from '@/components/feedback/empty-state';
import { PageLoader } from '@/components/feedback/loading-spinner';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { cn, formatEnum } from '@/lib/utils';
import type {
  AttendanceFilters,
  AttendanceStatus,
} from '../types/attendance-management.types';
import { useDepartmentHeadAttendance } from '../hooks/useAttendanceManagement';
import { DepartmentHeadBackLink } from './DepartmentHeadBackLink';
import { MonthlyAttendanceStudentTable } from './MonthlyAttendanceStudentTable';

const PAGE_SIZE = 20;

const STATUS_OPTIONS = [
  { value: 'ALL', label: 'All statuses' },
  { value: 'PRESENT', label: 'Present' },
  { value: 'ABSENT', label: 'Absent' },
  { value: 'LATE', label: 'Late' },
  { value: 'EXCUSED', label: 'Excused' },
];

function statusVariant(status: AttendanceStatus) {
  if (status === 'PRESENT') return 'success';
  if (status === 'ABSENT') return 'destructive';
  if (status === 'LATE') return 'warning';
  return 'secondary';
}

function SummaryCard({
  title,
  value,
}: {
  title: string;
  value: string | number | undefined;
}) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-3xl font-semibold text-foreground">{value ?? '—'}</p>
      </CardContent>
    </Card>
  );
}

export function AttendanceManagementPage() {
  const [activeView, setActiveView] = useState<'students' | 'records'>(
    'students'
  );
  const [studentInput, setStudentInput] = useState('');
  const [companyInput, setCompanyInput] = useState('');
  const [fromInput, setFromInput] = useState('');
  const [toInput, setToInput] = useState('');
  const [statusInput, setStatusInput] = useState('ALL');
  const [appliedFilters, setAppliedFilters] = useState<
    Omit<AttendanceFilters, 'page' | 'limit'>
  >({ order: 'desc' });
  const [page, setPage] = useState(1);
  const filters: AttendanceFilters = {
    page,
    limit: PAGE_SIZE,
    ...appliedFilters,
  };
  const {
    attendance,
    pagination,
    reportSummary,
    isLoading,
    errorMessage,
    refresh,
  } = useDepartmentHeadAttendance(filters);

  function applyFilters(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const status =
      statusInput === 'ALL' ? undefined : (statusInput as AttendanceStatus);
    setPage(1);
    setAppliedFilters({
      order: 'desc',
      ...(studentInput.trim() ? { student: studentInput.trim() } : {}),
      ...(companyInput.trim() ? { company: companyInput.trim() } : {}),
      ...(fromInput ? { from: fromInput } : {}),
      ...(toInput ? { to: toInput } : {}),
      ...(status ? { status } : {}),
    });
  }

  function clearFilters() {
    setStudentInput('');
    setCompanyInput('');
    setFromInput('');
    setToInput('');
    setStatusInput('ALL');
    setAppliedFilters({ order: 'desc' });
    setPage(1);
  }

  const hasFilters =
    Boolean(appliedFilters.student) ||
    Boolean(appliedFilters.company) ||
    Boolean(appliedFilters.from) ||
    Boolean(appliedFilters.to) ||
    Boolean(appliedFilters.status);

  return (
    <div className="space-y-6">
      <div>
        <DepartmentHeadBackLink href="/department-head" label="dashboard" />
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          Student Attendance
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Review supervisor-recorded attendance and student attendance summaries.
        </p>
      </div>

      <section
        aria-label="Attendance overview"
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        <SummaryCard title="Attendance records" value={reportSummary?.totalRecords} />
        <SummaryCard title="Students tracked" value={reportSummary?.studentsWithRecords} />
        <SummaryCard
          title="Attendance rate"
          value={
            reportSummary
              ? `${reportSummary.attendanceRate.toFixed(2)}%`
              : undefined
          }
        />
        <SummaryCard title="Absent records" value={reportSummary?.absentDays} />
      </section>

      <div
        className="flex flex-wrap gap-2 border-b border-border pb-3"
        role="group"
        aria-label="Attendance views"
      >
        <Button
          type="button"
          aria-pressed={activeView === 'students'}
          variant={activeView === 'students' ? 'primary' : 'outline'}
          onClick={() => setActiveView('students')}
        >
          Students by week
        </Button>
        <Button
          type="button"
          aria-pressed={activeView === 'records'}
          variant={activeView === 'records' ? 'primary' : 'outline'}
          onClick={() => setActiveView('records')}
        >
          Attendance records
        </Button>
      </div>

      {activeView === 'students' ? (
        <MonthlyAttendanceStudentTable />
      ) : (
        <>
          <form
            onSubmit={applyFilters}
            className="grid items-end gap-4 rounded-xl border border-border bg-card p-4 sm:grid-cols-2 xl:grid-cols-6"
          >
            <Input
              label="Student"
              placeholder="Search name or student ID"
              value={studentInput}
              onChange={(event) => setStudentInput(event.target.value)}
            />
            <Input
              label="Company"
              placeholder="Search company name"
              value={companyInput}
              onChange={(event) => setCompanyInput(event.target.value)}
            />
            <Input
              label="From"
              type="date"
              value={fromInput}
              onChange={(event) => setFromInput(event.target.value)}
            />
            <Input
              label="To"
              type="date"
              value={toInput}
              onChange={(event) => setToInput(event.target.value)}
            />
            <Select
              label="Status"
              options={STATUS_OPTIONS}
              value={statusInput}
              onChange={(event) => setStatusInput(event.target.value)}
            />
            <div className="flex gap-2">
              <Button type="submit" variant="outline">
                Apply
              </Button>
              <Button type="button" variant="ghost" onClick={clearFilters}>
                Clear
              </Button>
            </div>
          </form>

          {errorMessage ? (
            <Alert variant="error" title="Could not load attendance records">
              <p>{errorMessage}</p>
              <Button className="mt-3" size="sm" variant="outline" onClick={refresh}>
                Retry
              </Button>
            </Alert>
          ) : isLoading ? (
            <PageLoader message="Loading attendance records..." />
          ) : attendance.length === 0 ? (
            <Card>
              <EmptyState
                title="No attendance records found"
                description={
                  hasFilters
                    ? 'Try changing or clearing the filters.'
                    : 'Attendance records submitted by supervisors will appear here.'
                }
                action={
                  hasFilters ? (
                    <Button variant="outline" onClick={clearFilters}>
                      Clear filters
                    </Button>
                  ) : undefined
                }
              />
            </Card>
          ) : (
            <>
              <div className="overflow-x-auto rounded-xl border border-border bg-card">
                <table className="w-full min-w-[980px] text-left text-sm">
                  <thead className="border-b border-border bg-muted/40 text-muted-foreground">
                    <tr>
                      <th className="px-4 py-3 font-medium">Date</th>
                      <th className="px-4 py-3 font-medium">Student</th>
                      <th className="px-4 py-3 font-medium">Company</th>
                      <th className="px-4 py-3 font-medium">Supervisor</th>
                      <th className="px-4 py-3 font-medium">Status</th>
                      <th className="px-4 py-3 font-medium">Details</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {attendance.map((record) => (
                      <tr key={record.id} className="align-top">
                        <td className="whitespace-nowrap px-4 py-3">{record.date}</td>
                        <td className="px-4 py-3">
                          <Link
                            className="font-medium text-primary hover:underline"
                            href={`/department-head/attendance/students/${encodeURIComponent(record.student.userId)}`}
                          >
                            {record.student.fullName}
                          </Link>
                          <p className="mt-1 text-xs text-muted-foreground">
                            {record.student.studentId}
                          </p>
                        </td>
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

              {pagination && (
                <div className="flex items-center justify-between gap-3">
                  <p className="text-sm text-muted-foreground">
                    {pagination.totalItems} record
                    {pagination.totalItems === 1 ? '' : 's'}
                    {' · '}Page {pagination.page} of {pagination.totalPages}
                  </p>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      disabled={!pagination.hasPrevPage}
                      onClick={() =>
                        setPage((current) => Math.max(1, current - 1))
                      }
                    >
                      Previous
                    </Button>
                    <Button
                      variant="outline"
                      disabled={!pagination.hasNextPage}
                      onClick={() => setPage((current) => current + 1)}
                    >
                      Next
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
        </>
      )}
    </div>
  );
}
