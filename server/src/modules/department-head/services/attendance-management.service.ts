import { Prisma, type AttendanceStatus } from '@prisma/client';
import { prisma } from '../../../config/prisma';
import { PORTAL_TYPES, ROLES } from '../../../shared/constants/roles';
import { AppError } from '../../../shared/utils/AppError';
import type {
  DepartmentHeadAttendanceFilters,
  DepartmentHeadAttendanceListResultDTO,
  DepartmentHeadAttendancePeriodSummaryDTO,
  DepartmentHeadAttendanceRecordDTO,
  DepartmentHeadAttendanceReportSummaryDTO,
  DepartmentHeadAttendanceSummaryRecord,
  DepartmentHeadAttendanceStatus,
  DepartmentHeadAttendanceTotalsDTO,
  DepartmentHeadMonthlyAttendanceRosterDTO,
  DepartmentHeadStudentAttendanceSummaryDTO,
} from '../types/attendance-management.types';
import type {
  AttendanceMonthlyRosterQueryDTO,
  StudentAttendanceSummaryQueryDTO,
} from '../validations/attendance-management.validation';

const attendanceRecordSelect = {
  id: true,
  placementId: true,
  date: true,
  status: true,
  remark: true,
  createdAt: true,
  updatedAt: true,
  student: {
    select: {
      id: true,
      name: true,
      studentProfile: {
        select: {
          studentId: true,
          firstName: true,
          middleName: true,
          lastName: true,
        },
      },
    },
  },
  supervisor: {
    select: {
      id: true,
      name: true,
    },
  },
  placement: {
    select: {
      academicYear: true,
      status: true,
      company: {
        select: {
          id: true,
          name: true,
        },
      },
    },
  },
} satisfies Prisma.AttendanceSelect;

type AttendanceRecord = Prisma.AttendanceGetPayload<{
  select: typeof attendanceRecordSelect;
}>;

function dateToUtcDate(value: string): Date {
  return new Date(`${value}T00:00:00.000Z`);
}

function buildAttendanceWhere(
  filters: Partial<DepartmentHeadAttendanceFilters>,
  studentUserId?: string
): Prisma.AttendanceWhereInput {
  const studentSearch = filters.student?.trim();
  const companySearch = filters.company?.trim();
  const studentWhere: Prisma.UserWhereInput = {
    role: ROLES.STUDENT,
    portalType: PORTAL_TYPES.INSIDER,
    ...(studentUserId ? { id: studentUserId } : {}),
    ...(filters.studentId ? { id: filters.studentId } : {}),
    ...(studentSearch
      ? {
          OR: [
            { name: { contains: studentSearch, mode: 'insensitive' } },
            { identifier: { contains: studentSearch, mode: 'insensitive' } },
            {
              studentProfile: {
                is: {
                  OR: [
                    {
                      studentId: {
                        contains: studentSearch,
                        mode: 'insensitive',
                      },
                    },
                    {
                      firstName: {
                        contains: studentSearch,
                        mode: 'insensitive',
                      },
                    },
                    {
                      middleName: {
                        contains: studentSearch,
                        mode: 'insensitive',
                      },
                    },
                    {
                      lastName: {
                        contains: studentSearch,
                        mode: 'insensitive',
                      },
                    },
                  ],
                },
              },
            },
          ],
        }
      : {}),
  };

  const dateFilter: Prisma.DateTimeFilter<'Attendance'> | undefined =
    filters.date
      ? { equals: dateToUtcDate(filters.date) }
      : filters.from || filters.to
        ? {
            ...(filters.from ? { gte: dateToUtcDate(filters.from) } : {}),
            ...(filters.to ? { lte: dateToUtcDate(filters.to) } : {}),
          }
        : undefined;

  return {
    student: { is: studentWhere },
    ...(filters.status ? { status: filters.status as AttendanceStatus } : {}),
    ...(dateFilter ? { date: dateFilter } : {}),
    ...(companySearch
      ? {
          placement: {
            is: {
              company: {
                is: {
                  OR: [
                    { id: companySearch },
                    { name: { contains: companySearch, mode: 'insensitive' } },
                  ],
                },
              },
            },
          },
        }
      : {}),
  };
}

function getStudentFullName(record: AttendanceRecord): string {
  const profile = record.student.studentProfile;
  if (!profile) return record.student.name;
  return (
    [profile.firstName, profile.middleName, profile.lastName]
      .filter((name): name is string => Boolean(name))
      .join(' ') || record.student.name
  );
}

function mapAttendanceRecord(
  record: AttendanceRecord
): DepartmentHeadAttendanceRecordDTO {
  return {
    id: record.id,
    placementId: record.placementId,
    date: record.date.toISOString().slice(0, 10),
    status: record.status,
    remark: record.remark,
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
    student: {
      userId: record.student.id,
      studentId:
        record.student.studentProfile?.studentId ?? record.student.id,
      fullName: getStudentFullName(record),
    },
    company: record.placement.company,
    supervisor: record.supervisor,
    placement: {
      academicYear: record.placement.academicYear,
      status: record.placement.status,
    },
  };
}

function roundTwo(value: number): number {
  return Math.round(value * 100) / 100;
}

function summarizeStatuses(
  statuses: readonly DepartmentHeadAttendanceStatus[]
): DepartmentHeadAttendanceTotalsDTO {
  const counts: Record<DepartmentHeadAttendanceStatus, number> = {
    PRESENT: 0,
    ABSENT: 0,
    LATE: 0,
    EXCUSED: 0,
  };
  for (const status of statuses) counts[status] += 1;

  return summarizeStatusCounts(counts, statuses.length);
}

function summarizeStatusCounts(
  counts: Record<DepartmentHeadAttendanceStatus, number>,
  totalRecords: number
): DepartmentHeadAttendanceTotalsDTO {
  const effectiveAttendedDays =
    counts.PRESENT + counts.EXCUSED + counts.LATE * 0.5;

  return {
    totalRecords,
    presentDays: counts.PRESENT,
    absentDays: counts.ABSENT,
    lateDays: counts.LATE,
    excusedDays: counts.EXCUSED,
    effectiveAttendedDays: roundTwo(effectiveAttendedDays),
    attendanceRate:
      totalRecords > 0
        ? roundTwo((effectiveAttendedDays / totalRecords) * 100)
        : 0,
  };
}

function isoWeekStart(date: string): string {
  const [year, month, day] = date.split('-').map(Number);
  const utcDate = new Date(Date.UTC(year, month - 1, day));
  const dayOfWeek = utcDate.getUTCDay();
  utcDate.setUTCDate(utcDate.getUTCDate() + (dayOfWeek === 0 ? -6 : 1 - dayOfWeek));
  return utcDate.toISOString().slice(0, 10);
}

function summarizeByPeriod(
  records: readonly DepartmentHeadAttendanceSummaryRecord[],
  period: 'weekly' | 'monthly'
): DepartmentHeadAttendancePeriodSummaryDTO[] {
  const grouped = new Map<string, DepartmentHeadAttendanceStatus[]>();
  for (const record of records) {
    const date = record.date.toISOString().slice(0, 10);
    const key = period === 'weekly' ? isoWeekStart(date) : date.slice(0, 7);
    const statuses = grouped.get(key) ?? [];
    statuses.push(record.status);
    grouped.set(key, statuses);
  }

  return Array.from(grouped.entries())
    .sort(([left], [right]) => right.localeCompare(left))
    .map(([periodKey, statuses]) => ({
      periodKey,
      periodLabel:
        period === 'weekly' ? `Week of ${periodKey}` : periodKey,
      ...summarizeStatuses(statuses),
    }));
}

export function summarizeDepartmentHeadAttendance(
  records: readonly DepartmentHeadAttendanceSummaryRecord[]
): DepartmentHeadAttendanceTotalsDTO {
  return summarizeStatuses(records.map((record) => record.status));
}

export async function listDepartmentHeadAttendance(
  filters: DepartmentHeadAttendanceFilters
): Promise<DepartmentHeadAttendanceListResultDTO> {
  const where = buildAttendanceWhere(filters);
  const [records, totalItems] = await prisma.$transaction([
    prisma.attendance.findMany({
      where,
      select: attendanceRecordSelect,
      orderBy: [
        { date: filters.order },
        { updatedAt: filters.order },
        { id: 'asc' },
      ],
      skip: (filters.page - 1) * filters.limit,
      take: filters.limit,
    }),
    prisma.attendance.count({ where }),
  ]);
  const totalPages = Math.max(1, Math.ceil(totalItems / filters.limit));

  return {
    items: records.map(mapAttendanceRecord),
    pagination: {
      page: filters.page,
      limit: filters.limit,
      totalItems,
      totalPages,
      hasNextPage: filters.page < totalPages,
      hasPrevPage: filters.page > 1,
    },
  };
}

export async function getDepartmentHeadAttendanceRecord(
  attendanceId: string
): Promise<DepartmentHeadAttendanceRecordDTO> {
  const record = await prisma.attendance.findFirst({
    where: {
      id: attendanceId,
      student: {
        is: { role: ROLES.STUDENT, portalType: PORTAL_TYPES.INSIDER },
      },
    },
    select: attendanceRecordSelect,
  });
  if (!record) {
    throw new AppError('Attendance record not found.', 404, 'NOT_FOUND');
  }
  return mapAttendanceRecord(record);
}

export async function getDepartmentHeadStudentAttendanceSummary(
  studentUserId: string,
  filters: StudentAttendanceSummaryQueryDTO
): Promise<DepartmentHeadStudentAttendanceSummaryDTO> {
  const student = await prisma.user.findFirst({
    where: {
      id: studentUserId,
      role: ROLES.STUDENT,
      portalType: PORTAL_TYPES.INSIDER,
    },
    select: {
      id: true,
      name: true,
      studentProfile: {
        select: {
          studentId: true,
          firstName: true,
          middleName: true,
          lastName: true,
          department: true,
          program: true,
        },
      },
    },
  });
  if (!student) {
    throw new AppError('Student record not found.', 404, 'NOT_FOUND');
  }

  const records = await prisma.attendance.findMany({
    where: buildAttendanceWhere(filters, studentUserId),
    select: attendanceRecordSelect,
    orderBy: [{ date: 'desc' }, { updatedAt: 'desc' }, { id: 'asc' }],
  });
  const mappedRecords = records.map(mapAttendanceRecord);
  const totals = summarizeDepartmentHeadAttendance(records);
  const profile = student.studentProfile;

  return {
    student: {
      userId: student.id,
      studentId: profile?.studentId ?? student.id,
      fullName: profile
        ? [profile.firstName, profile.middleName, profile.lastName]
            .filter((name): name is string => Boolean(name))
            .join(' ') || student.name
        : student.name,
      department: profile?.department ?? null,
      program: profile?.program ?? null,
    },
    ...totals,
    weeklySummaries: summarizeByPeriod(records, 'weekly'),
    monthlySummaries: summarizeByPeriod(records, 'monthly'),
    records: mappedRecords,
  };
}

export async function getDepartmentHeadAttendanceReportSummary(
  filters: Partial<DepartmentHeadAttendanceFilters>
): Promise<DepartmentHeadAttendanceReportSummaryDTO> {
  const where = buildAttendanceWhere(filters);
  const [totalRecords, presentDays, absentDays, lateDays, excusedDays, studentGroups] =
    await prisma.$transaction([
    prisma.attendance.count({ where }),
    prisma.attendance.count({ where: { AND: [where, { status: 'PRESENT' }] } }),
    prisma.attendance.count({ where: { AND: [where, { status: 'ABSENT' }] } }),
    prisma.attendance.count({ where: { AND: [where, { status: 'LATE' }] } }),
    prisma.attendance.count({ where: { AND: [where, { status: 'EXCUSED' }] } }),
    prisma.attendance.groupBy({
      by: ['studentId'],
      where,
      orderBy: { studentId: 'asc' },
    }),
  ]);

  const byStatus: Record<DepartmentHeadAttendanceStatus, number> = {
    PRESENT: presentDays,
    ABSENT: absentDays,
    LATE: lateDays,
    EXCUSED: excusedDays,
  };
  const totals = summarizeStatusCounts(byStatus, totalRecords);

  return {
    ...totals,
    totalRecords,
    studentsWithRecords: studentGroups.length,
    byStatus,
    period: {
      from: filters.date ?? filters.from ?? null,
      to: filters.date ?? filters.to ?? null,
    },
  };
}

export async function getDepartmentHeadMonthlyAttendanceRoster(
  query: AttendanceMonthlyRosterQueryDTO
): Promise<DepartmentHeadMonthlyAttendanceRosterDTO> {
  const [year, monthNumber] = query.month.split('-').map(Number);
  const monthStart = new Date(Date.UTC(year, monthNumber - 1, 1));
  const nextMonthStart = new Date(Date.UTC(year, monthNumber, 1));
  const monthEnd = new Date(nextMonthStart.getTime() - 24 * 60 * 60 * 1000);
  const search = query.search?.trim();
  const studentWhere: Prisma.UserWhereInput = {
    role: ROLES.STUDENT,
    portalType: PORTAL_TYPES.INSIDER,
    ...(search
      ? {
          OR: [
            { name: { contains: search, mode: 'insensitive' } },
            { identifier: { contains: search, mode: 'insensitive' } },
            {
              studentProfile: {
                is: {
                  OR: [
                    {
                      studentId: {
                        contains: search,
                        mode: 'insensitive',
                      },
                    },
                    {
                      firstName: {
                        contains: search,
                        mode: 'insensitive',
                      },
                    },
                    {
                      middleName: {
                        contains: search,
                        mode: 'insensitive',
                      },
                    },
                    {
                      lastName: {
                        contains: search,
                        mode: 'insensitive',
                      },
                    },
                  ],
                },
              },
            },
          ],
        }
      : {}),
  };

  const placements = await prisma.placement.findMany({
    where: {
      startDate: { lte: monthEnd },
      endDate: { gte: monthStart },
      student: { is: studentWhere },
    },
    select: {
      id: true,
      student: {
        select: {
          id: true,
          name: true,
          identifier: true,
          studentProfile: {
            select: {
              studentId: true,
              firstName: true,
              middleName: true,
              lastName: true,
              department: true,
              program: true,
            },
          },
        },
      },
      company: { select: { id: true, name: true } },
      supervisor: {
        select: { id: true, name: true },
      },
      attendances: {
        where: {
          date: { gte: monthStart, lt: nextMonthStart },
        },
        select: {
          id: true,
          date: true,
          status: true,
          remark: true,
        },
        orderBy: { date: 'asc' },
      },
    },
    orderBy: [{ student: { name: 'asc' } }, { id: 'asc' }],
  });

  const students = placements.map((placement) => {
    const profile = placement.student.studentProfile;
    return {
      placementId: placement.id,
      student: {
        userId: placement.student.id,
        studentId: profile?.studentId ?? placement.student.identifier,
        fullName: profile
          ? [profile.firstName, profile.middleName, profile.lastName]
              .filter((name): name is string => Boolean(name))
              .join(' ') || placement.student.name
          : placement.student.name,
        department: profile?.department ?? null,
        program: profile?.program ?? null,
      },
      company: placement.company,
      supervisor: placement.supervisor,
      records: placement.attendances.map((record) => ({
        id: record.id,
        date: record.date.toISOString().slice(0, 10),
        status: record.status,
        remark: record.remark,
      })),
    };
  });

  return {
    month: query.month,
    monthLabel: new Intl.DateTimeFormat('en-US', {
      month: 'long',
      year: 'numeric',
      timeZone: 'UTC',
    }).format(monthStart),
    students,
  };
}
