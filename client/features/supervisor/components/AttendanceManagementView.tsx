'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { RoleGuard } from '@/components/auth/role-guard';
import { Alert } from '@/components/feedback/alert';
import { EmptyState } from '@/components/feedback/empty-state';
import { PageLoader } from '@/components/feedback/loading-spinner';
import { Badge } from '@/components/ui/badge';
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
import { cn, formatDate } from '@/lib/utils';
import { getSupervisorErrorMessage } from '../api/supervisor.api';
import {
  SUPERVISOR_INPUT_LIMITS,
  validateIsoDateField,
  validateTextLength,
} from '../constants/supervisor-input-limits';
import { useSupervisorAttendance } from '../hooks/useSupervisorAttendance';
import { AttendanceHistoryMatrixCard } from './AttendanceHistoryMatrixCard';
import { DbuMonthlyAttendanceCard } from './DbuMonthlyAttendanceCard';
import type {
  AttendanceStatus,
  AttendanceWarningAlert,
  DailyAttendanceSheetRow,
  StudentAttendanceSummary,
  UpdateAttendancePayload,
} from '../types/supervisor.types';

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
  const [dateInput, setDateInput] = useState(sheetDate);
  const [syncedSheetDate, setSyncedSheetDate] = useState(sheetDate);
  const [dateError, setDateError] = useState<string | null>(null);
  const [remarkErrors, setRemarkErrors] = useState<Record<string, string>>({});
  const [isSaving, setIsSaving] = useState(false);

  if (sheetDate !== syncedSheetDate) {
    setSyncedSheetDate(sheetDate);
    setDateInput(sheetDate);
    setDateError(null);
  }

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
    const nextDraft = { ...current, ...patch };
    setDrafts((prev) => ({
      ...prev,
      [row.studentId]: nextDraft,
    }));
    if (patch.remark !== undefined) {
      const remarkErr = validateTextLength(patch.remark, {
        label: 'Remark',
        max: SUPERVISOR_INPUT_LIMITS.attendanceRemarkMax,
      });
      setRemarkErrors((prev) => {
        if (!remarkErr) {
          if (!(row.studentId in prev)) return prev;
          const next = { ...prev };
          delete next[row.studentId];
          return next;
        }
        return { ...prev, [row.studentId]: remarkErr };
      });
    }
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
    const nextDateError = validateIsoDateField(dateInput, {
      required: true,
      maxDateIso: todayIso,
      label: 'Attendance date',
    });
    if (nextDateError) {
      setDateError(nextDateError);
      return;
    }

    const nextRemarkErrors: Record<string, string> = {};
    for (const row of editableRows) {
      const draft = getRowDraft(row);
      const remarkErr = validateTextLength(draft.remark, {
        label: 'Remark',
        max: SUPERVISOR_INPUT_LIMITS.attendanceRemarkMax,
      });
      if (remarkErr) {
        nextRemarkErrors[row.studentId] = remarkErr;
      }
    }
    if (Object.keys(nextRemarkErrors).length > 0) {
      setRemarkErrors(nextRemarkErrors);
      return;
    }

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
      setRemarkErrors({});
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
              Log daily presence for assigned interns on company working days
              (Monday–Friday) within their placement dates. Re-saving a date
              updates the existing record cleanly.
            </CardDescription>
          </div>
          <div className="flex flex-wrap items-end gap-2">
            <Input
              label="Attendance Date"
              type="date"
              max={todayIso}
              value={dateInput}
              error={dateError ?? undefined}
              onChange={(e) => {
                const next = e.target.value;
                setDateInput(next);
                const err = validateIsoDateField(next, {
                  required: true,
                  maxDateIso: todayIso,
                  label: 'Attendance date',
                });
                setDateError(err);
                if (!err) {
                  setDrafts({});
                  setRemarkErrors({});
                  onChangeDate(next);
                }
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
        {(() => {
          const parsed = new Date(`${sheetDate}T00:00:00.000Z`);
          const dow = Number.isNaN(parsed.getTime()) ? -1 : parsed.getUTCDay();
          if (dow === 0 || dow === 6) {
            return (
              <Alert variant="warning" title="Non-Working Day (Weekend)">
                Attendance is recorded only on company working days
                (Monday–Friday). Select a weekday to log attendance.
              </Alert>
            );
          }
          return null;
        })()}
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
                          row.absentDaysTotal > 5
                            ? 'destructive'
                            : row.absentDaysTotal === 5
                              ? 'warning'
                              : 'outline'
                        }
                      >
                        {row.absentDaysTotal > 5
                          ? `${row.absentDaysTotal} Absent (> 5 Fail Flag)`
                          : row.absentDaysTotal === 5
                            ? '5 / 5 Absent (Final Warning)'
                            : `${row.absentDaysTotal} / 5 Absent`}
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

                    <div className="flex flex-col gap-1 sm:w-56">
                      <input
                        type="text"
                        maxLength={SUPERVISOR_INPUT_LIMITS.attendanceRemarkMax}
                        disabled={!row.isEditable || isSaving}
                        placeholder="Optional remark..."
                        aria-label={`Remark for ${row.studentName}`}
                        aria-invalid={Boolean(remarkErrors[row.studentId])}
                        value={draft.remark}
                        onChange={(e) =>
                          updateRowDraft(row, { remark: e.target.value })
                        }
                        className={cn(
                          'h-8 w-full rounded-md border bg-card px-2.5 text-xs text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 disabled:cursor-not-allowed disabled:opacity-50',
                          remarkErrors[row.studentId]
                            ? 'border-destructive focus-visible:ring-destructive'
                            : 'border-input focus-visible:ring-ring'
                        )}
                      />
                      {remarkErrors[row.studentId] && (
                        <p className="text-[11px] text-destructive">
                          {remarkErrors[row.studentId]}
                        </p>
                      )}
                    </div>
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
            Only <strong>ABSENT</strong> days count: 5 days = final warning; &gt; 5 days = fail decision by Department Head.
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
    historyDate,
    setHistoryDate,
    matrix,
    summariesData,
    isLoadingHistory,
    historyError,
    refreshHistory,
    studentFilter,
    setStudentFilter,
    statusFilter,
    setStatusFilter,
    submitDailySheet,
    editAttendanceEntry,
  } = useSupervisorAttendance(initialStudentId);

  const [activeTab, setActiveTab] = useState<'daily' | 'monthly' | 'history'>(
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
        <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              Workplace Attendance Management
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Record daily attendance, review weekly/monthly summaries, and monitor
              the 5-day warning and &gt; 5-day absence fail rules.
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
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 print:hidden">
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
              <CardDescription>Absence Rule</CardDescription>
              <CardTitle className="text-sm font-semibold">
                5 = Warning &bull; &gt; 5 = Fail 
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
            variant={
              triggeredAlerts.some((a) => a.totalAbsentDays > a.threshold)
                ? 'error'
                : 'warning'
            }
            title={
              triggeredAlerts.some((a) => a.totalAbsentDays > a.threshold)
                ? 'Absence Limit Exceeded (> 5 Days — Department Head Fail Review)'
                : '5-Day Absence Final Warning (FR-5.4)'
            }
          >
            <ul className="mt-1 list-disc space-y-1 pl-4 text-xs">
              {triggeredAlerts.map((alert) => (
                <li key={`${alert.placementId}-${alert.date}`}>
                  <strong>
                    {alert.studentName} ({alert.studentIdentifier})
                  </strong>{' '}
                  now has <strong>{alert.totalAbsentDays}</strong> total{' '}
                  <code>ABSENT</code> day(s).{' '}
                  {alert.totalAbsentDays > alert.threshold
                    ? 'Exceeded the 5-day limit (> 5) — flagged for Department Head fail decision (not Mentor).'
                    : 'Final warning only (5 / 5): student must not be absent above 5 days (> 5 triggers failure by Department Head).'}
                </li>
              ))}
            </ul>
          </Alert>
        )}

        {/* Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-border pb-3 print:hidden">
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
            variant={activeTab === 'monthly' ? 'primary' : 'outline'}
            size="sm"
            onClick={() => setActiveTab('monthly')}
          >
            Monthly DBU Sheet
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
        ) : activeTab === 'monthly' ? (
          <DbuMonthlyAttendanceCard
            students={summaries.map((s) => ({
              studentId: s.studentId,
              studentName: s.studentName,
              studentIdentifier: s.studentIdentifier,
            }))}
            initialStudentId={initialStudentId || undefined}
            onJumpToDate={(date) => {
              setSheetDate(date);
              setActiveTab('daily');
            }}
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
                                  s.absentDays > s.threshold
                                    ? 'destructive'
                                    : s.absentDays === s.threshold
                                      ? 'warning'
                                      : 'success'
                                }
                              >
                                {s.absentDays > s.threshold
                                  ? `Fail Flag (${s.absentDays} > ${s.threshold} Absent)`
                                  : s.absentDays === s.threshold
                                    ? `Final Warning (${s.absentDays} / ${s.threshold})`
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

            <AttendanceHistoryMatrixCard
              matrix={matrix}
              summaries={summaries}
              historyDate={historyDate}
              studentFilter={studentFilter}
              statusFilter={statusFilter}
              isLoading={isLoadingHistory}
              onHistoryDateChange={setHistoryDate}
              onStudentFilterChange={setStudentFilter}
              onStatusFilterChange={setStatusFilter}
              onUpdateRecord={handleUpdateEntry}
              onJumpToDate={(date) => {
                setSheetDate(date);
                setActiveTab('daily');
              }}
            />
          </div>
        )}
      </div>
    </RoleGuard>
  );
}
