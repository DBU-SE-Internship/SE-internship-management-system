'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import type { PaginationMeta } from '@/types/api.types';
import { RoleGuard } from '@/components/auth/role-guard';
import { Alert } from '@/components/feedback/alert';
import { EmptyState } from '@/components/feedback/empty-state';
import { PageLoader } from '@/components/feedback/loading-spinner';
import { Badge, type BadgeVariant } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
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
import { cn, formatDate, formatEnum } from '@/lib/utils';
import { getSupervisorErrorMessage } from '../api/supervisor.api';
import { useSupervisorAttendance } from '../hooks/useSupervisorAttendance';
import type {
  AttendanceHistoryItem,
  AttendanceStatus,
  AttendanceWarningAlert,
  DailyAttendanceSheetRow,
  StudentAttendanceSummary,
  UpdateAttendancePayload,
} from '../types/supervisor.types';

const STATUS_BADGE: Record<AttendanceStatus, BadgeVariant> = {
  PRESENT: 'success',
  ABSENT: 'destructive',
  LATE: 'warning',
  EXCUSED: 'secondary',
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

interface DraftRowInput {
  status: AttendanceStatus;
  remark: string;
}

function DailyRollCallSection({
  sheetDate,
  rows,
  isLoading,
  error,
  onChangeDate,
  onRetry,
  onSaveBatch,
}: Readonly<{
  sheetDate: string;
  rows: DailyAttendanceSheetRow[];
  isLoading: boolean;
  error: string | null;
  onChangeDate: (next: string) => void;
  onRetry: () => Promise<void>;
  onSaveBatch: (entries: Array<{
    studentId: string;
    status: AttendanceStatus;
    remark?: string | null;
  }>) => Promise<void>;
}>) {
  const [drafts, setDrafts] = useState<Record<string, DraftRowInput>>({});
  const [isSaving, setIsSaving] = useState(false);

  const todayIso = new Date().toISOString().slice(0, 10);
  const editableRows = rows.filter((r) => r.isEditable);

  function getRowDraft(row: DailyAttendanceSheetRow): DraftRowInput {
    const local = drafts[row.studentId];
    if (local) return local;
    return {
      status: row.status ?? 'PRESENT',
      remark: row.remark ?? '',
    };
  }

  function updateRowDraft(
    row: DailyAttendanceSheetRow,
    patch: Partial<DraftRowInput>
  ) {
    const current = getRowDraft(row);
    setDrafts((prev) => ({
      ...prev,
      [row.studentId]: { ...current, ...patch },
    }));
  }

  function handleMarkAllPresent() {
    const next: Record<string, DraftRowInput> = {};
    for (const row of editableRows) {
      const current = getRowDraft(row);
      next[row.studentId] = { ...current, status: 'PRESENT' };
    }
    setDrafts((prev) => ({ ...prev, ...next }));
  }

  async function handleSubmit() {
    if (editableRows.length === 0) return;
    setIsSaving(true);
    try {
      await onSaveBatch(
        editableRows.map((row) => {
          const draft = getRowDraft(row);
          return {
            studentId: row.studentId,
            status: draft.status,
            remark: draft.remark.trim() || null,
          };
        })
      );
      setDrafts({});
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <Card>
      <CardHeader className="gap-4 border-b border-border pb-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <CardTitle>Daily Attendance Sheet</CardTitle>
            <CardDescription>
              Log daily presence for assigned interns. Re-saving a date updates the
              existing record cleanly (one entry per student per date).
            </CardDescription>
          </div>
          <div className="flex flex-wrap items-end gap-2">
            <Input
              label="Attendance Date"
              type="date"
              max={todayIso}
              value={sheetDate}
              onChange={(e) => {
                setDrafts({});
                onChangeDate(e.target.value);
              }}
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={editableRows.length === 0 || isSaving}
              onClick={handleMarkAllPresent}
            >
              Mark All Present
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-0">
        {error && (
          <div className="p-4">
            <Alert variant="error" title="Unable to load attendance sheet">
              <div className="mt-1 flex items-center justify-between gap-2">
                <span>{error}</span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => void onRetry()}
                >
                  Retry
                </Button>
              </div>
            </Alert>
          </div>
        )}

        {isLoading ? (
          <PageLoader message="Loading daily attendance roster..." />
        ) : rows.length === 0 ? (
          <div className="p-6">
            <EmptyState
              title="No assigned interns found"
              description="Once interns are assigned to your supervision, they will appear on your daily roll-call sheet."
            />
          </div>
        ) : (
          <div className="divide-y divide-border">
            {rows.map((row) => {
              const draft = getRowDraft(row);
              return (
                <div
                  key={row.placementId}
                  className="flex flex-col gap-3 p-4 lg:flex-row lg:items-center lg:justify-between"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/supervisor/students/${encodeURIComponent(row.studentId)}`}
                        className="font-semibold text-foreground hover:text-primary hover:underline"
                      >
                        {row.studentName}
                      </Link>
                      <span className="text-xs text-muted-foreground">
                        {row.studentIdentifier}
                      </span>
                      <Badge
                        variant={
                          row.absenceThresholdReached ? 'destructive' : 'outline'
                        }
                      >
                        {row.absentDaysTotal} / 5 Absent
                      </Badge>
                      {row.attendanceId ? (
                        <Badge variant="primary">Recorded</Badge>
                      ) : (
                        <Badge variant="outline">Not logged</Badge>
                      )}
                      {!row.isEditable && (
                        <Badge variant="secondary">Locked</Badge>
                      )}
                    </div>
                    {row.lockReason && (
                      <p className="text-xs text-muted-foreground">
                        {row.lockReason}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                    <div
                      className="flex flex-wrap gap-1.5"
                      role="group"
                      aria-label={`Attendance status for ${row.studentName}`}
                    >
                      {ATTENDANCE_STATUS_OPTIONS.map((opt) => {
                        const selected = draft.status === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            disabled={!row.isEditable || isSaving}
                            onClick={() =>
                              updateRowDraft(row, { status: opt.value })
                            }
                            className={cn(
                              'rounded-md border px-2.5 py-1 text-xs font-medium transition-colors',
                              selected
                                ? 'border-primary bg-primary text-primary-foreground'
                                : 'border-border bg-background text-foreground hover:bg-muted',
                              'disabled:cursor-not-allowed disabled:opacity-50'
                            )}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>

                    <input
                      type="text"
                      maxLength={500}
                      disabled={!row.isEditable || isSaving}
                      placeholder="Optional remark..."
                      aria-label={`Remark for ${row.studentName}`}
                      value={draft.remark}
                      onChange={(e) =>
                        updateRowDraft(row, { remark: e.target.value })
                      }
                      className="h-8 w-full rounded-md border border-input bg-card px-2.5 text-xs text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 sm:w-56"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>

      {rows.length > 0 && (
        <CardFooter className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
          <p className="text-xs text-muted-foreground">
            {editableRows.length} editable student(s) on {formatDate(sheetDate)}.
            Only <strong>ABSENT</strong> days count toward the 5-day alert.
          </p>
          <Button
            type="button"
            variant="primary"
            disabled={editableRows.length === 0 || isSaving}
            isLoading={isSaving}
            onClick={() => void handleSubmit()}
          >
            Save Daily Attendance
          </Button>
        </CardFooter>
      )}
    </Card>
  );
}

function PeriodSummaryTable({
  heading,
  emptyText,
  periodHeader,
  rows,
}: Readonly<{
  heading: string;
  emptyText: string;
  periodHeader: string;
  rows: StudentAttendanceSummary['weeklySummaries'];
}>) {
  return (
    <div className="space-y-2">
      <h3 className="text-sm font-semibold text-foreground">{heading}</h3>
      {rows.length === 0 ? (
        <p className="text-xs text-muted-foreground">{emptyText}</p>
      ) : (
        <div className="overflow-x-auto rounded-md border border-border">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-border bg-muted/40 text-muted-foreground">
                <th className="px-2.5 py-2">{periodHeader}</th>
                <th className="px-2 py-2 text-right">P</th>
                <th className="px-2 py-2 text-right">A</th>
                <th className="px-2 py-2 text-right">L</th>
                <th className="px-2 py-2 text-right">E</th>
                <th className="px-2.5 py-2 text-right">Rate</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rows.map((row) => (
                <tr key={row.periodKey}>
                  <td className="px-2.5 py-2 font-medium text-foreground">
                    {periodHeader === 'Week'
                      ? `${row.startDate} – ${row.endDate}`
                      : row.periodLabel}
                  </td>
                  <td className="px-2 py-2 text-right tabular-nums">
                    {row.presentDays}
                  </td>
                  <td className="px-2 py-2 text-right font-semibold tabular-nums text-destructive">
                    {row.absentDays}
                  </td>
                  <td className="px-2 py-2 text-right tabular-nums">
                    {row.lateDays}
                  </td>
                  <td className="px-2 py-2 text-right tabular-nums">
                    {row.excusedDays}
                  </td>
                  <td className="px-2.5 py-2 text-right font-semibold tabular-nums">
                    {row.attendanceRate.toFixed(1)}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function StudentSummaryBreakdownPanel({
  summary,
  onClose,
}: Readonly<{
  summary: StudentAttendanceSummary;
  onClose: () => void;
}>) {
  return (
    <Card className="border-primary/40">
      <CardHeader>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <CardTitle>
              Weekly &amp; Monthly Breakdown — {summary.studentName}
            </CardTitle>
            <CardDescription>
              {summary.studentIdentifier} &bull; Rate: {summary.attendanceRate.toFixed(1)}%
              &bull; Strict Absences: {summary.absentDays} / {summary.threshold}
            </CardDescription>
          </div>
          <Button variant="outline" size="sm" onClick={onClose}>
            Close
          </Button>
        </div>
      </CardHeader>
      <CardContent className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <PeriodSummaryTable
          heading="Weekly Summary"
          emptyText="No attendance weeks recorded yet."
          periodHeader="Week"
          rows={summary.weeklySummaries}
        />
        <PeriodSummaryTable
          heading="Monthly Summary"
          emptyText="No attendance months recorded yet."
          periodHeader="Month"
          rows={summary.monthlySummaries}
        />
      </CardContent>
    </Card>
  );
}

function AttendanceHistorySection({
  items,
  pagination,
  summaries,
  studentFilter,
  statusFilter,
  fromDate,
  toDate,
  isLoading,
  onStudentFilterChange,
  onStatusFilterChange,
  onFromDateChange,
  onToDateChange,
  onPageChange,
  onUpdateRecord,
}: Readonly<{
  items: AttendanceHistoryItem[];
  pagination: PaginationMeta | null;
  summaries: StudentAttendanceSummary[];
  studentFilter: string;
  statusFilter: AttendanceStatus | '';
  fromDate: string;
  toDate: string;
  isLoading: boolean;
  onStudentFilterChange: (val: string) => void;
  onStatusFilterChange: (val: AttendanceStatus | '') => void;
  onFromDateChange: (val: string) => void;
  onToDateChange: (val: string) => void;
  onPageChange: (page: number) => void;
  onUpdateRecord: (
    attendanceId: string,
    payload: UpdateAttendancePayload
  ) => Promise<void>;
}>) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editStatus, setEditStatus] = useState<AttendanceStatus>('PRESENT');
  const [editRemark, setEditRemark] = useState('');
  const [isUpdating, setIsUpdating] = useState(false);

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

  function startEdit(item: AttendanceHistoryItem) {
    setEditingId(item.id);
    setEditStatus(item.status);
    setEditRemark(item.remark ?? '');
  }

  async function saveEdit(attendanceId: string) {
    setIsUpdating(true);
    try {
      await onUpdateRecord(attendanceId, {
        status: editStatus,
        remark: editRemark.trim() || null,
      });
      setEditingId(null);
    } finally {
      setIsUpdating(false);
    }
  }

  return (
    <Card>
      <CardHeader className="gap-4 border-b border-border pb-4">
        <div>
          <CardTitle>Attendance History</CardTitle>
          <CardDescription>
            Filter recorded attendance by student, status, or date range and update
            previous entries while placements remain unlocked.
          </CardDescription>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Select
            label="Student"
            options={studentOptions}
            value={studentFilter}
            onChange={(e) => onStudentFilterChange(e.target.value)}
          />
          <Select
            label="Status"
            options={statusOptions}
            value={statusFilter}
            onChange={(e) =>
              onStatusFilterChange(e.target.value as AttendanceStatus | '')
            }
          />
          <Input
            label="From Date"
            type="date"
            value={fromDate}
            onChange={(e) => onFromDateChange(e.target.value)}
          />
          <Input
            label="To Date"
            type="date"
            value={toDate}
            onChange={(e) => onToDateChange(e.target.value)}
          />
        </div>
      </CardHeader>

      <CardContent className="p-0">
        {isLoading && items.length === 0 ? (
          <PageLoader message="Loading attendance history..." />
        ) : items.length === 0 ? (
          <div className="p-6">
            <EmptyState
              title="No attendance records found"
              description={
                studentFilter || statusFilter || fromDate || toDate
                  ? 'Try adjusting or clearing your filters.'
                  : 'Recorded daily attendance entries will appear here.'
              }
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-border text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Student</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Remark</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {items.map((item) => {
                  const isEditing = editingId === item.id;
                  return (
                    <tr key={item.id} className="hover:bg-muted/30">
                      <td className="whitespace-nowrap px-4 py-3 font-medium text-foreground">
                        {formatDate(item.date)}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-foreground">
                          {item.studentName}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {item.studentIdentifier}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        {isEditing ? (
                          <select
                            aria-label="Edit attendance status"
                            value={editStatus}
                            disabled={isUpdating}
                            onChange={(e) =>
                              setEditStatus(e.target.value as AttendanceStatus)
                            }
                            className="h-8 rounded-md border border-input bg-card px-2 text-xs text-foreground"
                          >
                            {ATTENDANCE_STATUS_OPTIONS.map((opt) => (
                              <option key={opt.value} value={opt.value}>
                                {opt.label}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <Badge variant={STATUS_BADGE[item.status]}>
                            {formatEnum(item.status)}
                          </Badge>
                        )}
                      </td>
                      <td className="px-4 py-3 text-xs text-muted-foreground">
                        {isEditing ? (
                          <input
                            type="text"
                            maxLength={500}
                            disabled={isUpdating}
                            value={editRemark}
                            onChange={(e) => setEditRemark(e.target.value)}
                            placeholder="Remark..."
                            className="h-8 w-full rounded-md border border-input bg-card px-2 text-xs text-foreground"
                          />
                        ) : (
                          item.remark ?? '—'
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {isEditing ? (
                          <div className="flex justify-end gap-1.5">
                            <Button
                              variant="primary"
                              size="sm"
                              disabled={isUpdating}
                              onClick={() => void saveEdit(item.id)}
                            >
                              Save
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              disabled={isUpdating}
                              onClick={() => setEditingId(null)}
                            >
                              Cancel
                            </Button>
                          </div>
                        ) : item.isEditable ? (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => startEdit(item)}
                          >
                            Edit
                          </Button>
                        ) : (
                          <Badge variant="outline">Locked</Badge>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>

      {pagination && pagination.totalPages > 1 && (
        <CardFooter className="flex items-center justify-between border-t border-border pt-4">
          <p className="text-xs text-muted-foreground">
            Page {pagination.page} of {pagination.totalPages} (
            {pagination.totalItems} records)
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={!pagination.hasPrevPage}
              onClick={() => onPageChange(pagination.page - 1)}
            >
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={!pagination.hasNextPage}
              onClick={() => onPageChange(pagination.page + 1)}
            >
              Next
            </Button>
          </div>
        </CardFooter>
      )}
    </Card>
  );
}

export function SupervisorAttendanceClient() {
  const searchParams = useSearchParams();
  const initialStudentId = searchParams.get('studentId') ?? '';

  const {
    sheetDate,
    setSheetDate,
    sheet,
    isLoadingSheet,
    sheetError,
    refreshSheet,
    historyItems,
    pagination,
    summariesData,
    isLoadingHistory,
    historyError,
    refreshHistory,
    studentFilter,
    setStudentFilter,
    statusFilter,
    setStatusFilter,
    fromDate,
    setFromDate,
    toDate,
    setToDate,
    setPage,
    submitDailySheet,
    editAttendanceEntry,
  } = useSupervisorAttendance(initialStudentId);

  const [activeTab, setActiveTab] = useState<'daily' | 'history'>(
    initialStudentId ? 'history' : 'daily'
  );
  const [selectedSummaryId, setSelectedSummaryId] = useState<string | null>(
    initialStudentId || null
  );
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [triggeredAlerts, setTriggeredAlerts] = useState<
    AttendanceWarningAlert[]
  >([]);

  const summaries = summariesData?.summaries ?? [];
  const selectedSummary =
    summaries.find((s) => s.studentId === selectedSummaryId) ?? null;

  async function handleSaveBatch(
    entries: Array<{
      studentId: string;
      status: AttendanceStatus;
      remark?: string | null;
    }>
  ) {
    setActionError(null);
    setActionSuccess(null);
    setTriggeredAlerts([]);
    try {
      const result = await submitDailySheet({ date: sheetDate, entries });
      setActionSuccess(
        `Saved attendance for ${result.recordedCount} student(s) on ${formatDate(result.date)}.`
      );
      if (result.triggeredWarnings.length > 0) {
        setTriggeredAlerts(result.triggeredWarnings);
      }
    } catch (err: unknown) {
      setActionError(
        getSupervisorErrorMessage(err, 'Failed to save daily attendance.')
      );
    }
  }

  async function handleUpdateEntry(
    attendanceId: string,
    payload: UpdateAttendancePayload
  ) {
    setActionError(null);
    setActionSuccess(null);
    setTriggeredAlerts([]);
    try {
      const result = await editAttendanceEntry(attendanceId, payload);
      setActionSuccess(
        `Updated attendance for ${result.record.studentName} (${formatDate(result.record.date)}).`
      );
      if (result.triggeredWarning) {
        setTriggeredAlerts([result.triggeredWarning]);
      }
    } catch (err: unknown) {
      setActionError(
        getSupervisorErrorMessage(err, 'Failed to update attendance record.')
      );
    }
  }

  return (
    <RoleGuard
      allowedRoles={['SUPERVISOR']}
      fallback={
        <Card>
          <CardContent className="p-6 text-sm text-destructive">
            Access restricted. Workplace Supervisor (SUPERVISOR) privileges are
            required.
          </CardContent>
        </Card>
      }
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              Workplace Attendance Management
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Record daily attendance, review weekly/monthly summaries, and monitor
              the 5-day strict absence warning threshold.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                void refreshSheet();
                void refreshHistory();
              }}
            >
              Refresh
            </Button>
            <Link
              href="/supervisor"
              className={buttonVariants({ variant: 'outline', size: 'sm' })}
            >
              Dashboard
            </Link>
          </div>
        </div>

        {/* Summary KPI Strip */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Tracked Students</CardDescription>
              <CardTitle className="text-2xl font-bold tabular-nums">
                {summaries.length}
              </CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>5-Day Absence Alerts</CardDescription>
              <CardTitle
                className={cn(
                  'text-2xl font-bold tabular-nums',
                  (summariesData?.flaggedCount ?? 0) > 0
                    ? 'text-destructive'
                    : 'text-foreground'
                )}
              >
                {summariesData?.flaggedCount ?? 0}
              </CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Alert Rule</CardDescription>
              <CardTitle className="text-base font-semibold">
                &ge; {summariesData?.threshold ?? 5} Strict ABSENT Days
              </CardTitle>
            </CardHeader>
          </Card>
        </div>

        {actionSuccess && (
          <Alert variant="success" title="Attendance Saved">
            {actionSuccess}
          </Alert>
        )}

        {actionError && (
          <Alert variant="error" title="Attendance Action Failed">
            {actionError}
          </Alert>
        )}

        {triggeredAlerts.length > 0 && (
          <Alert
            variant="warning"
            title="5-Day Absence Threshold Reached (FR-5.4)"
          >
            <ul className="mt-1 list-disc space-y-1 pl-4 text-xs">
              {triggeredAlerts.map((alert) => (
                <li key={`${alert.placementId}-${alert.date}`}>
                  <strong>
                    {alert.studentName} ({alert.studentIdentifier})
                  </strong>{' '}
                  now has <strong>{alert.totalAbsentDays}</strong> total{' '}
                  <code>ABSENT</code> day(s) (threshold: {alert.threshold}) and is
                  flagged for Department Head review.
                </li>
              ))}
            </ul>
          </Alert>
        )}

        {/* Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-border pb-3">
          <Button
            type="button"
            variant={activeTab === 'daily' ? 'primary' : 'outline'}
            size="sm"
            onClick={() => setActiveTab('daily')}
          >
            Daily Roll Call
          </Button>
          <Button
            type="button"
            variant={activeTab === 'history' ? 'primary' : 'outline'}
            size="sm"
            onClick={() => setActiveTab('history')}
          >
            History, Summaries &amp; Alerts
          </Button>
        </div>

        {activeTab === 'daily' ? (
          <DailyRollCallSection
            sheetDate={sheetDate}
            rows={sheet?.rows ?? []}
            isLoading={isLoadingSheet}
            error={sheetError}
            onChangeDate={setSheetDate}
            onRetry={refreshSheet}
            onSaveBatch={handleSaveBatch}
          />
        ) : (
          <div className="space-y-6">
            {historyError && (
              <Alert variant="error" title="Unable to load attendance history">
                {historyError}
              </Alert>
            )}

            {/* Per-Student Cumulative Summaries & Threshold Status */}
            <Card>
              <CardHeader>
                <CardTitle>Student Attendance Summaries &amp; Alerts</CardTitle>
                <CardDescription>
                  Click <strong>Weekly / Monthly</strong> on any intern to inspect
                  period breakdowns. Strict absences exclude Late and Excused days.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {isLoadingHistory && summaries.length === 0 ? (
                  <PageLoader message="Calculating student attendance summaries..." />
                ) : summaries.length === 0 ? (
                  <EmptyState
                    title="No assigned interns"
                    description="Student attendance summaries appear here once interns are assigned."
                  />
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead>
                        <tr className="border-b border-border text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                          <th className="px-3 py-2.5">Student</th>
                          <th className="px-3 py-2.5 text-right">Present</th>
                          <th className="px-3 py-2.5 text-right">Absent</th>
                          <th className="px-3 py-2.5 text-right">Late</th>
                          <th className="px-3 py-2.5 text-right">Excused</th>
                          <th className="px-3 py-2.5 text-right">Rate</th>
                          <th className="px-3 py-2.5">Alert Status</th>
                          <th className="px-3 py-2.5 text-right">Breakdown</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {summaries.map((s) => (
                          <tr key={s.placementId} className="hover:bg-muted/30">
                            <td className="px-3 py-2.5">
                              <Link
                                href={`/supervisor/students/${encodeURIComponent(s.studentId)}`}
                                className="font-medium text-foreground hover:text-primary hover:underline"
                              >
                                {s.studentName}
                              </Link>
                              <p className="text-xs text-muted-foreground">
                                {s.studentIdentifier}
                              </p>
                            </td>
                            <td className="px-3 py-2.5 text-right tabular-nums">
                              {s.presentDays}
                            </td>
                            <td className="px-3 py-2.5 text-right font-semibold tabular-nums text-destructive">
                              {s.absentDays}
                            </td>
                            <td className="px-3 py-2.5 text-right tabular-nums">
                              {s.lateDays}
                            </td>
                            <td className="px-3 py-2.5 text-right tabular-nums">
                              {s.excusedDays}
                            </td>
                            <td className="px-3 py-2.5 text-right font-semibold tabular-nums">
                              {s.attendanceRate.toFixed(1)}%
                            </td>
                            <td className="px-3 py-2.5">
                              <Badge
                                variant={
                                  s.absenceThresholdReached
                                    ? 'destructive'
                                    : 'success'
                                }
                              >
                                {s.absenceThresholdReached
                                  ? `Flagged (${s.absentDays} Absent)`
                                  : `${s.absentDays} / ${s.threshold} Absent`}
                              </Badge>
                            </td>
                            <td className="px-3 py-2.5 text-right">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() =>
                                  setSelectedSummaryId((prev) =>
                                    prev === s.studentId ? null : s.studentId
                                  )
                                }
                              >
                                {selectedSummaryId === s.studentId
                                  ? 'Hide'
                                  : 'Weekly / Monthly'}
                              </Button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>

            {selectedSummary && (
              <StudentSummaryBreakdownPanel
                summary={selectedSummary}
                onClose={() => setSelectedSummaryId(null)}
              />
            )}

            <AttendanceHistorySection
              items={historyItems}
              pagination={pagination}
              summaries={summaries}
              studentFilter={studentFilter}
              statusFilter={statusFilter}
              fromDate={fromDate}
              toDate={toDate}
              isLoading={isLoadingHistory}
              onStudentFilterChange={setStudentFilter}
              onStatusFilterChange={setStatusFilter}
              onFromDateChange={setFromDate}
              onToDateChange={setToDate}
              onPageChange={setPage}
              onUpdateRecord={handleUpdateEntry}
            />
          </div>
        )}
      </div>
    </RoleGuard>
  );
}
