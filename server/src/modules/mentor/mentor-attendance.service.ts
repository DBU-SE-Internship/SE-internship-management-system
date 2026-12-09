import { prisma } from '../../config/prisma';
import { AppError } from '../../shared/utils/AppError';
import type {
  AttendancePeriodSummaryDTO,
  AttendanceRecordDTO,
  AttendanceStatus,
  MentorAttendanceOverviewDTO,
  StudentAttendanceSummaryDTO,
} from './mentor.types';
import type { AttendanceQueryDTO } from './mentor.validation';

const ABSENCE_WARNING_THRESHOLD = 3;
const LATE_WARNING_THRESHOLD = 4;
const MIN_ATTENDANCE_RATE_PERCENT = 75;

function parseDateBoundary(input: string, endOfDay: boolean): Date {
  const parsed = new Date(input);
  if (Number.isNaN(parsed.getTime())) {
    throw new AppError('Invalid date filter.', 400, 'VALIDATION_ERROR');
  }
  if (endOfDay) {
    parsed.setUTCHours(23, 59, 59, 999);
  } else {
    parsed.setUTCHours(0, 0, 0, 0);
  }
  return parsed;
}

function summarizePeriod(statuses: AttendanceStatus[]): AttendancePeriodSummaryDTO {
  let present = 0;
  let absent = 0;
  let late = 0;
  let excused = 0;

  for (const s of statuses) {
    if (s === 'PRESENT') present += 1;
    else if (s === 'ABSENT') absent += 1;
    else if (s === 'LATE') late += 1;
    else if (s === 'EXCUSED') excused += 1;
  }

  const total = statuses.length;
  const attended = present + late + excused;
  const attendanceRate = total > 0 ? Math.round((attended / total) * 100) : 100;

  return { present, absent, late, excused, total, attendanceRate };
}

function evaluateAttendanceWarnings(monthly: AttendancePeriodSummaryDTO): string[] {
  const warnings: string[] = [];
  if (monthly.absent >= ABSENCE_WARNING_THRESHOLD) {
    warnings.push(`Repeated absences (${monthly.absent} in 30d)`);
  }
  if (monthly.late >= LATE_WARNING_THRESHOLD) {
    warnings.push(`Repeated lateness (${monthly.late} in 30d)`);
  }
  if (monthly.total >= 4 && monthly.attendanceRate < MIN_ATTENDANCE_RATE_PERCENT) {
    warnings.push(`Low attendance (${monthly.attendanceRate}%)`);
  }
  return warnings;
}

/**
 * FR-5.1 - FR-5.5: Returns daily attendance records, weekly/monthly summaries, and warnings for assigned students.
 */
export async function getMentorAttendanceOverview(
  mentorId: string,
  query: AttendanceQueryDTO = {}
): Promise<MentorAttendanceOverviewDTO> {
  const dateFrom = query.dateFrom ? parseDateBoundary(query.dateFrom, false) : undefined;
  const dateTo = query.dateTo ? parseDateBoundary(query.dateTo, true) : undefined;

  if (dateFrom && dateTo && dateFrom.getTime() > dateTo.getTime()) {
    throw new AppError(
      'Start date cannot be after end date.',
      400,
      'VALIDATION_ERROR'
    );
  }

  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

  const [placements, filteredRows, recentRows] = await Promise.all([
    prisma.placement.findMany({
      where: { mentorId },
      include: {
        student: { select: { id: true, name: true, identifier: true } },
        company: { select: { name: true } },
        supervisor: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.attendance.findMany({
      where: {
        placement: { mentorId },
        ...(query.studentId ? { studentId: query.studentId } : {}),
        ...(query.status && query.status !== 'ALL' ? { status: query.status } : {}),
        ...(dateFrom || dateTo
          ? {
              date: {
                ...(dateFrom ? { gte: dateFrom } : {}),
                ...(dateTo ? { lte: dateTo } : {}),
              },
            }
          : {}),
      },
      include: {
        student: { select: { id: true, name: true, identifier: true } },
        placement: { include: { company: { select: { name: true } } } },
        supervisor: { select: { id: true, name: true } },
      },
      orderBy: { date: 'desc' },
    }),
    prisma.attendance.findMany({
      where: {
        placement: { mentorId },
        ...(query.studentId ? { studentId: query.studentId } : {}),
        date: { gte: thirtyDaysAgo },
      },
      select: {
        studentId: true,
        date: true,
        status: true,
      },
    }),
  ]);

  const records: AttendanceRecordDTO[] = filteredRows.map((r) => ({
    id: r.id,
    placementId: r.placementId,
    studentId: r.student.id,
    studentName: r.student.name,
    studentIdentifier: r.student.identifier,
    companyName: r.placement.company.name,
    supervisorId: r.supervisor.id,
    supervisorName: r.supervisor.name,
    date: r.date.toISOString(),
    status: r.status as AttendanceStatus,
    remark: r.remark,
  }));

  const recentByStudent = new Map<string, typeof recentRows>();
  for (const row of recentRows) {
    const list = recentByStudent.get(row.studentId) ?? [];
    list.push(row);
    recentByStudent.set(row.studentId, list);
  }

  const summaries: StudentAttendanceSummaryDTO[] = placements.map((p) => {
    const studentRecent = recentByStudent.get(p.student.id) ?? [];
    const monthlyStatuses = studentRecent.map((r) => r.status as AttendanceStatus);
    const weeklyStatuses = studentRecent
      .filter((r) => r.date.getTime() >= sevenDaysAgo.getTime())
      .map((r) => r.status as AttendanceStatus);

    const weekly = summarizePeriod(weeklyStatuses);
    const monthly = summarizePeriod(monthlyStatuses);
    const warningReasons = evaluateAttendanceWarnings(monthly);

    return {
      studentId: p.student.id,
      studentName: p.student.name,
      studentIdentifier: p.student.identifier,
      companyName: p.company.name,
      supervisorId: p.supervisor?.id ?? null,
      supervisorName: p.supervisor?.name ?? 'Unassigned',
      weekly,
      monthly,
      warningReasons,
    };
  });

  const warningsCount = summaries.filter((s) => s.warningReasons.length > 0).length;

  return {
    records,
    summaries,
    warningsCount,
  };
}
