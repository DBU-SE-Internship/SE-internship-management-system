'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { RoleGuard } from '@/components/auth/role-guard';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { fetchMentorAttendance } from '../api/mentor.api';
import type {
  AttendanceStatus,
  MentorAttendanceOverview,
} from '../types/mentor.types';

const STATUS_BADGE: Record<
  AttendanceStatus,
  { label: string; variant: 'success' | 'destructive' | 'warning' | 'outline' }
> = {
  PRESENT: { label: 'Present', variant: 'success' },
  ABSENT: { label: 'Absent', variant: 'destructive' },
  LATE: { label: 'Late', variant: 'warning' },
  EXCUSED: { label: 'Excused', variant: 'outline' },
};

const PAGE_SIZE = 8;

export function MentorAttendanceView() {
  const searchParams = useSearchParams();
  const initialStudentId = searchParams.get('studentId') ?? '';

  const [overview, setOverview] = useState<MentorAttendanceOverview | null>(null);
  const [activeTab, setActiveTab] = useState<'records' | 'summaries' | 'alerts'>(
    'records'
  );
  const [showFilters, setShowFilters] = useState(false);

  const [studentId, setStudentId] = useState(initialStudentId);
  const [status, setStatus] = useState<'ALL' | AttendanceStatus>('ALL');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [page, setPage] = useState(1);

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadAttendance = useCallback(async () => {
    setIsLoading(true);
    try {
      const data = await fetchMentorAttendance({
        studentId: studentId || undefined,
        status,
        dateFrom: dateFrom || undefined,
        dateTo: dateTo || undefined,
      });
      setOverview(data);
      setError(null);
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : 'Failed to load attendance records.'
      );
    } finally {
      setIsLoading(false);
    }
  }, [dateFrom, dateTo, status, studentId]);

  useEffect(() => {
    void loadAttendance();
  }, [loadAttendance]);

  const records = overview?.records ?? [];
  const allSummaries = overview?.summaries ?? [];
  const visibleSummaries = studentId
    ? allSummaries.filter((s) => s.studentId === studentId)
    : allSummaries;
  const warningStudents = allSummaries.filter((s) => s.warningReasons.length > 0);

  const activeFiltersCount =
    (studentId ? 1 : 0) +
    (status !== 'ALL' ? 1 : 0) +
    (dateFrom ? 1 : 0) +
    (dateTo ? 1 : 0);

  const totalPages = Math.max(1, Math.ceil(records.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const startIndex = (currentPage - 1) * PAGE_SIZE;
  const pagedRecords = records.slice(startIndex, startIndex + PAGE_SIZE);

  return (
    <RoleGuard allowedRoles={['MENTOR']}>
      <div className="space-y-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Attendance
          </h1>
          <div className="flex items-center gap-2">
            <Button
              variant={showFilters || activeFiltersCount > 0 ? 'secondary' : 'outline'}
              size="sm"
              onClick={() => setShowFilters((prev) => !prev)}
            >
              Filter{activeFiltersCount > 0 ? ` (${activeFiltersCount})` : ''}
            </Button>
            <Link
              href="/mentor"
              className={buttonVariants({ variant: 'outline', size: 'sm' })}
            >
              Dashboard
            </Link>
          </div>
        </div>

        {showFilters && (
          <Card>
            <CardContent className="flex flex-wrap items-center justify-between gap-3 p-3.5">
              <div className="flex flex-wrap items-center gap-2.5">
                <select
                  aria-label="Filter by student"
                  value={studentId}
                  onChange={(e) => {
                    setStudentId(e.target.value);
                    setPage(1);
                  }}
                  className="h-8 rounded-md border border-border bg-background px-2.5 text-xs text-foreground"
                >
                  <option value="">All Students</option>
                  {allSummaries.map((s) => (
                    <option key={s.studentId} value={s.studentId}>
                      {s.studentName} ({s.studentIdentifier})
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Filter by status"
                  value={status}
                  onChange={(e) => {
                    setStatus(e.target.value as 'ALL' | AttendanceStatus);
                    setPage(1);
                  }}
                  className="h-8 rounded-md border border-border bg-background px-2.5 text-xs text-foreground"
                >
                  <option value="ALL">All Statuses</option>
                  <option value="PRESENT">Present</option>
                  <option value="ABSENT">Absent</option>
                  <option value="LATE">Late</option>
                  <option value="EXCUSED">Excused</option>
                </select>

                <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <span>From</span>
                  <input
                    type="date"
                    aria-label="From date"
                    value={dateFrom}
                    onChange={(e) => {
                      setDateFrom(e.target.value);
                      setPage(1);
                    }}
                    className="h-8 rounded-md border border-border bg-background px-2 text-xs text-foreground"
                  />
                  <span>To</span>
                  <input
                    type="date"
                    aria-label="To date"
                    value={dateTo}
                    onChange={(e) => {
                      setDateTo(e.target.value);
                      setPage(1);
                    }}
                    className="h-8 rounded-md border border-border bg-background px-2 text-xs text-foreground"
                  />
                </div>
              </div>

              {activeFiltersCount > 0 && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setStudentId('');
                    setStatus('ALL');
                    setDateFrom('');
                    setDateTo('');
                    setPage(1);
                  }}
                >
                  Clear
                </Button>
              )}
            </CardContent>
          </Card>
        )}

        {error && (
          <Card className="border-destructive/40">
            <CardContent className="flex items-center justify-between p-4 text-sm text-destructive">
              <span>{error}</span>
              <Button variant="outline" size="sm" onClick={() => void loadAttendance()}>
                Retry
              </Button>
            </CardContent>
          </Card>
        )}

        <Card>
          <CardHeader className="border-b border-border pb-3">
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant={activeTab === 'records' ? 'primary' : 'ghost'}
                size="sm"
                onClick={() => setActiveTab('records')}
              >
                Daily Records ({records.length})
              </Button>
              <Button
                variant={activeTab === 'summaries' ? 'primary' : 'ghost'}
                size="sm"
                onClick={() => setActiveTab('summaries')}
              >
                Summaries ({visibleSummaries.length})
              </Button>
              <Button
                variant={activeTab === 'alerts' ? 'primary' : 'ghost'}
                size="sm"
                onClick={() => setActiveTab('alerts')}
              >
                Alerts
                {warningStudents.length > 0 && (
                  <span className="ml-1.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-bold text-white">
                    {warningStudents.length}
                  </span>
                )}
              </Button>
            </div>
          </CardHeader>

          <CardContent className="p-0">
            {isLoading ? (
              <p className="p-6 text-sm text-muted-foreground">
                Loading attendance...
              </p>
            ) : activeTab === 'records' ? (
              records.length === 0 ? (
                <p className="p-8 text-center text-sm text-muted-foreground">
                  No attendance records found.
                </p>
              ) : (
                <>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-border bg-muted/30 text-xs uppercase text-muted-foreground">
                        <tr>
                          <th className="px-4 py-3 font-medium">Student</th>
                          <th className="px-4 py-3 font-medium">Company</th>
                          <th className="px-4 py-3 font-medium">Date</th>
                          <th className="px-4 py-3 font-medium">Status</th>
                          <th className="px-4 py-3 font-medium">Remark</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {pagedRecords.map((rec) => (
                          <tr
                            key={rec.id}
                            className="border-l-4 border-l-transparent transition-colors hover:border-l-primary hover:bg-primary/5"
                          >
                            <td className="px-4 py-3">
                              <Link
                                href={`/mentor/students/${rec.studentId}`}
                                className="font-semibold text-foreground hover:text-primary hover:underline"
                              >
                                {rec.studentName}
                              </Link>
                              <p className="text-xs text-muted-foreground">
                                {rec.studentIdentifier}
                              </p>
                            </td>
                            <td className="px-4 py-3">
                              <p className="text-foreground">{rec.companyName}</p>
                              <p className="text-xs text-muted-foreground">
                                {rec.supervisorName}
                              </p>
                            </td>
                            <td className="px-4 py-3 text-xs text-foreground">
                              {new Date(rec.date).toLocaleDateString()}
                            </td>
                            <td className="px-4 py-3">
                              <Badge variant={STATUS_BADGE[rec.status].variant}>
                                {STATUS_BADGE[rec.status].label}
                              </Badge>
                            </td>
                            <td className="px-4 py-3 text-xs text-muted-foreground">
                              {rec.remark ?? '—'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {records.length > PAGE_SIZE && (
                    <div className="flex items-center justify-between border-t border-border px-4 py-3 text-xs text-muted-foreground">
                      <span>
                        Showing {startIndex + 1}&ndash;
                        {Math.min(startIndex + PAGE_SIZE, records.length)} of{' '}
                        {records.length}
                      </span>
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={currentPage <= 1}
                          onClick={() => setPage((p) => Math.max(1, p - 1))}
                        >
                          Previous
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={currentPage >= totalPages}
                          onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                        >
                          Next
                        </Button>
                      </div>
                    </div>
                  )}
                </>
              )
            ) : activeTab === 'summaries' ? (
              visibleSummaries.length === 0 ? (
                <p className="p-8 text-center text-sm text-muted-foreground">
                  No assigned students found.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-border bg-muted/30 text-xs uppercase text-muted-foreground">
                      <tr>
                        <th className="px-4 py-3 font-medium">Student</th>
                        <th className="px-4 py-3 font-medium">Last 7 Days</th>
                        <th className="px-4 py-3 font-medium">Last 30 Days</th>
                        <th className="px-4 py-3 font-medium">Standing</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {visibleSummaries.map((s) => (
                        <tr
                          key={s.studentId}
                          className="border-l-4 border-l-transparent transition-colors hover:border-l-primary hover:bg-primary/5"
                        >
                          <td className="px-4 py-3">
                            <Link
                              href={`/mentor/students/${s.studentId}`}
                              className="font-semibold text-foreground hover:text-primary hover:underline"
                            >
                              {s.studentName}
                            </Link>
                            <p className="text-xs text-muted-foreground">
                              {s.studentIdentifier} &middot; {s.companyName}
                            </p>
                          </td>
                          <td className="px-4 py-3 text-xs">
                            <p className="font-semibold text-foreground">
                              {s.weekly.attendanceRate}%
                            </p>
                            <p className="text-muted-foreground">
                              P:{s.weekly.present} &middot; A:{s.weekly.absent} &middot;
                              L:{s.weekly.late} &middot; E:{s.weekly.excused}
                            </p>
                          </td>
                          <td className="px-4 py-3 text-xs">
                            <p className="font-semibold text-foreground">
                              {s.monthly.attendanceRate}%
                            </p>
                            <p className="text-muted-foreground">
                              P:{s.monthly.present} &middot; A:{s.monthly.absent} &middot;
                              L:{s.monthly.late} &middot; E:{s.monthly.excused}
                            </p>
                          </td>
                          <td className="px-4 py-3">
                            {s.warningReasons.length > 0 ? (
                              <div className="space-y-1">
                                <Badge variant="destructive">Warning</Badge>
                                <p className="text-xs text-destructive">
                                  {s.warningReasons.join(' · ')}
                                </p>
                              </div>
                            ) : (
                              <Badge variant="success">Good Standing</Badge>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )
            ) : warningStudents.length === 0 ? (
              <p className="p-8 text-center text-sm text-muted-foreground">
                No attendance warnings right now.
              </p>
            ) : (
              <div className="divide-y divide-border">
                {warningStudents.map((s) => (
                  <div
                    key={s.studentId}
                    className="flex flex-col gap-2 border-l-4 border-l-transparent p-4 transition-colors hover:border-l-primary hover:bg-primary/5 sm:flex-row sm:items-center sm:justify-between sm:px-5"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <Link
                          href={`/mentor/students/${s.studentId}`}
                          className="text-sm font-semibold text-foreground hover:text-primary hover:underline"
                        >
                          {s.studentName}
                        </Link>
                        <Badge variant="destructive">Alert</Badge>
                      </div>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {s.companyName} &middot; Supervisor: {s.supervisorName}
                      </p>
                      <p className="mt-1 text-xs font-medium text-destructive">
                        {s.warningReasons.join(' · ')}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <Link
                        href={`/mentor/messages?studentId=${encodeURIComponent(s.studentId)}`}
                        className={buttonVariants({ variant: 'outline', size: 'sm' })}
                      >
                        Message Student
                      </Link>
                      {s.supervisorId && (
                        <Link
                          href={`/mentor/messages?studentId=${encodeURIComponent(s.studentId)}&supervisorId=${encodeURIComponent(s.supervisorId)}`}
                          className={buttonVariants({ variant: 'secondary', size: 'sm' })}
                        >
                          Message Supervisor
                        </Link>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </RoleGuard>
  );
}
