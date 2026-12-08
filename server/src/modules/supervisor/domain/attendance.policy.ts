import { AppError } from '../../../shared/utils/AppError';
import { ABSENCE_WARNING_THRESHOLD } from '../shared/supervisor.constants';
import type {
  AttendancePeriodSummaryDTO,
  AttendanceStatusDTO,
  StoredAttendanceEntry,
} from '../types/attendance.types';
import type { PlacementStatus } from '../types/dashboard.types';
import type { StudentEvaluationStatus } from '../types/students.types';

const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function roundTwo(value: number): number {
  return Math.round(value * 100) / 100;
}

function getIsoWeekStart(isoDate: string): string {
  const [year, month, day] = isoDate.split('-').map(Number);
  const utc = new Date(Date.UTC(year, month - 1, day));
  const dayOfWeek = utc.getUTCDay(); // 0 = Sun, 1 = Mon ... 6 = Sat
  const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  utc.setUTCDate(utc.getUTCDate() + diffToMonday);
  return utc.toISOString().slice(0, 10);
}

function addDaysIso(isoDate: string, days: number): string {
  const [year, month, day] = isoDate.split('-').map(Number);
  const utc = new Date(Date.UTC(year, month - 1, day + days));
  return utc.toISOString().slice(0, 10);
}

interface CountTotals {
  totalDays: number;
  presentDays: number;
  absentDays: number;
  lateDays: number;
  excusedDays: number;
  effectiveAttendedDays: number;
  attendanceRate: number;
}

function computeTotals(statuses: AttendanceStatusDTO[]): CountTotals {
  let presentDays = 0;
  let absentDays = 0;
  let lateDays = 0;
  let excusedDays = 0;

  for (const status of statuses) {
    if (status === 'PRESENT') presentDays += 1;
    else if (status === 'ABSENT') absentDays += 1;
    else if (status === 'LATE') lateDays += 1;
    else if (status === 'EXCUSED') excusedDays += 1;
  }

  const totalDays = statuses.length;
  const effectiveAttendedDays = roundTwo(presentDays + excusedDays + lateDays * 0.5);
  const attendanceRate =
    totalDays > 0 ? roundTwo((effectiveAttendedDays / totalDays) * 100) : 0;

  return {
    totalDays,
    presentDays,
    absentDays,
    lateDays,
    excusedDays,
    effectiveAttendedDays,
    attendanceRate,
  };
}

function buildPeriodSummaries(
  records: ReadonlyArray<Pick<StoredAttendanceEntry, 'date' | 'status'>>,
  mode: 'weekly' | 'monthly'
): AttendancePeriodSummaryDTO[] {
  const grouped = new Map<string, AttendanceStatusDTO[]>();

  for (const record of records) {
    const key =
      mode === 'weekly' ? getIsoWeekStart(record.date) : record.date.slice(0, 7);
    const list = grouped.get(key) ?? [];
    list.push(record.status);
    grouped.set(key, list);
  }

  return Array.from(grouped.entries())
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([key, statuses]) => {
      const totals = computeTotals(statuses);
      const startDate = mode === 'weekly' ? key : `${key}-01`;
      const endDate =
        mode === 'weekly'
          ? addDaysIso(key, 6)
          : (() => {
              const [y, m] = key.split('-').map(Number);
              return new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10);
            })();

      return {
        periodKey: key,
        periodLabel:
          mode === 'weekly' ? `Week of ${startDate}` : key,
        startDate,
        endDate,
        totalDays: totals.totalDays,
        presentDays: totals.presentDays,
        absentDays: totals.absentDays,
        lateDays: totals.lateDays,
        excusedDays: totals.excusedDays,
        attendanceRate: totals.attendanceRate,
      };
    });
}

function getMaxAllowedTodayIso(referenceNow = new Date()): string {
  // Allow up to UTC+14 so supervisors in eastern timezones can log "today" safely.
  const easternAdjusted = new Date(referenceNow.getTime() + 14 * 3600_000);
  return easternAdjusted.toISOString().slice(0, 10);
}

function getAttendanceLockReason(
  placementStatus: PlacementStatus,
  evaluationStatus: StudentEvaluationStatus
): string | null {
  if (evaluationStatus === 'SUBMITTED') {
    return 'Attendance is locked because the final Supervisor evaluation has been submitted.';
  }
  if (placementStatus === 'COMPLETED' || placementStatus === 'TERMINATED') {
    return `Attendance cannot be modified because the placement is ${placementStatus.toLowerCase()}.`;
  }
  return null;
}

/**
 * GoF Strategy / Policy for Workplace Attendance Management (FR-5.1 - FR-5.5):
 * - Validates attendance calendar dates and blocks future dates.
 * - Blocks attendance changes once evaluation is SUBMITTED or placement is COMPLETED/TERMINATED.
 * - Strictly counts status === 'ABSENT' (excluding LATE and EXCUSED) against ABSENCE_WARNING_THRESHOLD (5).
 */
export const ATTENDANCE_POLICY = {
  getMaxAllowedTodayIso,

  getLocalTodayIso(referenceNow = new Date()): string {
    return referenceNow.toISOString().slice(0, 10);
  },

  assertValidAttendanceDate(
    dateStr: string,
    maxAllowedDateIso = getMaxAllowedTodayIso()
  ): void {
    if (!ISO_DATE_PATTERN.test(dateStr)) {
      throw new AppError(
        'Attendance date must use YYYY-MM-DD format.',
        422,
        'VALIDATION_ERROR'
      );
    }

    const [year, month, day] = dateStr.split('-').map(Number);
    const parsed = new Date(Date.UTC(year, month - 1, day));
    if (
      parsed.getUTCFullYear() !== year ||
      parsed.getUTCMonth() !== month - 1 ||
      parsed.getUTCDate() !== day
    ) {
      throw new AppError('Invalid calendar date provided.', 422, 'VALIDATION_ERROR');
    }

    if (dateStr > maxAllowedDateIso) {
      throw new AppError(
        'Cannot record attendance for a future date.',
        422,
        'VALIDATION_ERROR'
      );
    }
  },

  getLockReason: getAttendanceLockReason,

  assertMutable(
    placementStatus: PlacementStatus,
    evaluationStatus: StudentEvaluationStatus
  ): void {
    const lockReason = getAttendanceLockReason(
      placementStatus,
      evaluationStatus
    );
    if (lockReason) {
      throw new AppError(lockReason, 409, 'CONFLICT');
    }
  },

  countStrictAbsentDays(
    records: ReadonlyArray<Pick<StoredAttendanceEntry, 'status'>>
  ): number {
    return records.filter((r) => r.status === 'ABSENT').length;
  },

  summarize(
    records: ReadonlyArray<Pick<StoredAttendanceEntry, 'date' | 'status'>>
  ) {
    const totals = computeTotals(records.map((r) => r.status));
    const absenceThresholdReached =
      totals.absentDays >= ABSENCE_WARNING_THRESHOLD;

    return {
      totalDaysRecorded: totals.totalDays,
      presentDays: totals.presentDays,
      absentDays: totals.absentDays,
      lateDays: totals.lateDays,
      excusedDays: totals.excusedDays,
      effectiveAttendedDays: totals.effectiveAttendedDays,
      attendanceRate: totals.attendanceRate,
      threshold: ABSENCE_WARNING_THRESHOLD,
      absenceThresholdReached,
      remainingBeforeThreshold: Math.max(
        0,
        ABSENCE_WARNING_THRESHOLD - totals.absentDays
      ),
      weeklySummaries: buildPeriodSummaries(records, 'weekly'),
      monthlySummaries: buildPeriodSummaries(records, 'monthly'),
    };
  },
};
