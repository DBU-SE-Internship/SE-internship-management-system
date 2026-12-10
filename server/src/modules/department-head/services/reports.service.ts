import {
  Prisma,
  type AttendanceStatus,
  type DefenseScheduleStatus,
  type InternshipApplicationStatus,
  type PartnershipStatus,
  type PlacementStatus,
  type UserStatus,
} from '@prisma/client';
import { prisma } from '../../../config/prisma';
import { PORTAL_TYPES, ROLES } from '../../../shared/constants/roles';
import type { PaginationMeta } from '../../../shared/types/common.types';
import type {
  DepartmentHeadReportDataset,
  DepartmentHeadReportRow,
  DepartmentHeadReportSummaryItem,
  DepartmentHeadReportsOverview,
} from '../types/reports.types';
import type { DepartmentHeadReportQueryDTO } from '../validations/reports.validation';

const STUDENT_ROLES = {
  role: ROLES.STUDENT,
  portalType: PORTAL_TYPES.INSIDER,
  studentProfile: { isNot: null },
} satisfies Prisma.UserWhereInput;

const CURRENT_PLACEMENT_STATUSES = ['ASSIGNED', 'ACTIVE'] as const;

function getPagination(page: number, limit: number, totalItems: number): PaginationMeta {
  const totalPages = Math.max(1, Math.ceil(totalItems / limit));
  return {
    page,
    limit,
    totalItems,
    totalPages,
    hasNextPage: page < totalPages,
    hasPrevPage: page > 1,
  };
}

function toIsoDate(value: Date | null | undefined): string | null {
  return value ? value.toISOString() : null;
}

function statusFilter<T extends string>(
  value: string | undefined,
  allowed: readonly T[]
): T | undefined {
  return allowed.find((status) => status === value);
}

function aggregateCount(value: true | { _all?: number } | undefined): number {
  return typeof value === 'object' && value !== null ? value._all ?? 0 : 0;
}

function buildUserSearch(search?: string): Prisma.UserWhereInput {
  const value = search?.trim();
  if (!value) return STUDENT_ROLES;

  return {
    ...STUDENT_ROLES,
    OR: [
      { id: value },
      { identifier: { contains: value, mode: 'insensitive' } },
      { name: { contains: value, mode: 'insensitive' } },
      {
        studentProfile: {
          is: {
            OR: [
              { studentId: { contains: value, mode: 'insensitive' } },
              { firstName: { contains: value, mode: 'insensitive' } },
              { middleName: { contains: value, mode: 'insensitive' } },
              { lastName: { contains: value, mode: 'insensitive' } },
            ],
          },
        },
      },
    ],
  };
}

function buildCompanySearch(search?: string): Prisma.CompanyWhereInput {
  const value = search?.trim();
  return value
    ? {
        OR: [
          { id: value },
          { name: { contains: value, mode: 'insensitive' } },
        ],
      }
    : {};
}

function buildMentorSearch(search?: string): Prisma.UserWhereInput {
  const value = search?.trim();
  return value
    ? {
        OR: [
          { id: value },
          { identifier: { contains: value, mode: 'insensitive' } },
          { name: { contains: value, mode: 'insensitive' } },
          {
            mentorProfile: {
              is: {
                OR: [
                  { firstName: { contains: value, mode: 'insensitive' } },
                  { middleName: { contains: value, mode: 'insensitive' } },
                  { lastName: { contains: value, mode: 'insensitive' } },
                ],
              },
            },
          },
        ],
      }
    : {};
}

function dateRange(from?: string, to?: string): Prisma.DateTimeFilter {
  return {
    ...(from ? { gte: new Date(`${from}T00:00:00.000Z`) } : {}),
    ...(to ? { lte: new Date(`${to}T23:59:59.999Z`) } : {}),
  };
}

function placementFilters(
  query: DepartmentHeadReportQueryDTO,
  status?: PlacementStatus
): Prisma.PlacementWhereInput {
  return {
    ...(query.academicYear ? { academicYear: query.academicYear } : {}),
    ...(status ? { status } : {}),
    student: { is: buildUserSearch(query.student) },
    ...(query.company
      ? { company: { is: buildCompanySearch(query.company) } }
      : {}),
    ...(query.mentor
      ? { mentor: { is: { ...buildMentorSearch(query.mentor), role: ROLES.MENTOR } } }
      : {}),
    ...(query.from || query.to ? { startDate: dateRange(query.from, query.to) } : {}),
  };
}

function buildDataset(
  query: DepartmentHeadReportQueryDTO,
  title: string,
  columns: DepartmentHeadReportDataset['columns'],
  rows: DepartmentHeadReportRow[],
  totalItems: number,
  summary: DepartmentHeadReportSummaryItem[] = []
): DepartmentHeadReportDataset {
  return {
    reportType: query.reportType,
    title,
    generatedAt: new Date().toISOString(),
    filters: {
      academicYear: query.academicYear ?? null,
      student: query.student ?? null,
      company: query.company ?? null,
      mentor: query.mentor ?? null,
      status: query.status ?? null,
      from: query.from ?? null,
      to: query.to ?? null,
    },
    summary,
    columns,
    rows,
    pagination: getPagination(query.page, query.limit, totalItems),
  };
}

function fullName(profile: {
  firstName: string;
  middleName: string | null;
  lastName: string;
} | null, fallback: string): string {
  if (!profile) return fallback;
  return [profile.firstName, profile.middleName, profile.lastName]
    .filter((name): name is string => Boolean(name))
    .join(' ') || fallback;
}

export async function getDepartmentHeadReportsOverview(
  academicYear?: string
): Promise<DepartmentHeadReportsOverview> {
  return prisma.$transaction(
    async (transaction) => {
      const studentWhere: Prisma.UserWhereInput = {
        ...STUDENT_ROLES,
        ...(academicYear
          ? { studentProfile: { is: { batch: academicYear } } }
          : {}),
      };
      const placementYear = academicYear ? { academicYear } : {};
      const activePlacementWhere: Prisma.PlacementWhereInput = {
        ...placementYear,
        status: { in: [...CURRENT_PLACEMENT_STATUSES] },
        student: { is: studentWhere },
      };
      const capacityWhere: Prisma.CompanyCapacityWhereInput = {
        status: 'APPROVED',
        company: { is: { partnershipStatus: 'ACTIVE' } },
        ...(academicYear ? { academicYear } : {}),
      };

      const [
        registeredStudents,
        placedStudentGroups,
        notStartedStudentGroups,
        undertakingStudentGroups,
        completedInternships,
        terminatedInternships,
        activeCompanies,
        internshipOpportunities,
        activeMentors,
        capacities,
      ] = await Promise.all([
        transaction.user.count({ where: studentWhere }),
        transaction.placement.groupBy({
          by: ['studentId'],
          where: activePlacementWhere,
        }),
        transaction.placement.groupBy({
          by: ['studentId'],
          where: { ...activePlacementWhere, status: 'ASSIGNED' },
        }),
        transaction.placement.groupBy({
          by: ['studentId'],
          where: { ...activePlacementWhere, status: 'ACTIVE' },
        }),
        transaction.placement.count({
          where: {
            ...placementYear,
            status: 'COMPLETED',
            student: { is: studentWhere },
          },
        }),
        transaction.placement.count({
          where: {
            ...placementYear,
            status: 'TERMINATED',
            student: { is: studentWhere },
          },
        }),
        transaction.company.count({ where: { partnershipStatus: 'ACTIVE' } }),
        transaction.companyCapacity.count({ where: capacityWhere }),
        transaction.user.count({
          where: {
            role: ROLES.MENTOR,
            portalType: PORTAL_TYPES.INSIDER,
            status: 'ACTIVE',
            mentorProfile: { isNot: null },
          },
        }),
        transaction.companyCapacity.findMany({
          where: capacityWhere,
          select: {
            totalSlots: true,
            _count: {
              select: {
                placements: {
                  where: { status: { in: [...CURRENT_PLACEMENT_STATUSES] } },
                },
              },
            },
          },
        }),
      ]);

      const placedStudents = placedStudentGroups.length;
      const totalPositions = capacities.reduce(
        (total, capacity) => total + capacity.totalSlots,
        0
      );
      const occupiedPositions = capacities.reduce(
        (total, capacity) => total + capacity._count.placements,
        0
      );
      const endedInternships = completedInternships + terminatedInternships;

      return {
        academicYear: academicYear ?? null,
        registeredStudents,
        placedStudents,
        unplacedStudents: Math.max(0, registeredStudents - placedStudents),
        studentsNotStarted: notStartedStudentGroups.length,
        studentsUndertakingInternships: undertakingStudentGroups.length,
        completedInternships,
        activeCompanies,
        internshipOpportunities,
        activeMentors,
        totalPositions,
        occupiedPositions,
        availablePositions: Math.max(0, totalPositions - occupiedPositions),
        placementRate:
          registeredStudents > 0
            ? Math.round((placedStudents / registeredStudents) * 10000) / 100
            : 0,
        completionRate:
          endedInternships > 0
            ? Math.round((completedInternships / endedInternships) * 10000) / 100
            : null,
      };
    },
    { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead }
  );
}

async function getPlacementReport(
  query: DepartmentHeadReportQueryDTO
): Promise<DepartmentHeadReportDataset> {
  const status = statusFilter<PlacementStatus>(query.status, [
    'ASSIGNED',
    'ACTIVE',
    'COMPLETED',
    'TERMINATED',
  ]);
  const where = placementFilters(query, status);
  const [placements, total, statusGroups] = await prisma.$transaction([
    prisma.placement.findMany({
      where,
      select: {
        id: true,
        academicYear: true,
        status: true,
        startDate: true,
        endDate: true,
        student: {
          select: {
            name: true,
            identifier: true,
            studentProfile: {
              select: {
                studentId: true,
                firstName: true,
                middleName: true,
                lastName: true,
                batch: true,
              },
            },
          },
        },
        company: { select: { id: true, name: true } },
        capacity: { select: { id: true, title: true } },
        mentor: { select: { id: true, name: true } },
        supervisor: { select: { id: true, name: true } },
      },
      orderBy: [{ startDate: 'desc' }, { id: 'asc' }],
      skip: (query.page - 1) * query.limit,
      take: query.limit,
    }),
    prisma.placement.count({ where }),
    prisma.placement.groupBy({
      by: ['status'],
      where,
      orderBy: { status: 'asc' },
      _count: { _all: true },
    }),
  ]);

  return buildDataset(
    query,
    'Student Placement Report',
    [
      { key: 'student', label: 'Student' },
      { key: 'studentId', label: 'Student ID' },
      { key: 'batch', label: 'Batch' },
      { key: 'academicYear', label: 'Academic Year' },
      { key: 'company', label: 'Company' },
      { key: 'opportunity', label: 'Internship Opportunity' },
      { key: 'status', label: 'Placement Status' },
      { key: 'startDate', label: 'Start Date' },
      { key: 'endDate', label: 'End Date' },
      { key: 'mentor', label: 'Mentor' },
      { key: 'supervisor', label: 'Company Supervisor' },
    ],
    placements.map((placement) => ({
      student: fullName(
        placement.student.studentProfile,
        placement.student.name
      ),
      studentId:
        placement.student.studentProfile?.studentId ??
        placement.student.identifier,
      batch: placement.student.studentProfile?.batch ?? null,
      academicYear: placement.academicYear,
      company: placement.company.name,
      opportunity: placement.capacity?.title ?? null,
      status: placement.status,
      startDate: placement.startDate.toISOString().slice(0, 10),
      endDate: placement.endDate.toISOString().slice(0, 10),
      mentor: placement.mentor?.name ?? null,
      supervisor: placement.supervisor?.name ?? null,
    })),
    total,
    statusGroups.map((group) => ({
      label: `Placement status · ${group.status}`,
      value: aggregateCount(group._count),
    }))
  );
}

async function getCompanyReport(
  query: DepartmentHeadReportQueryDTO
): Promise<DepartmentHeadReportDataset> {
  const status = statusFilter<PartnershipStatus>(query.status, [
    'PENDING',
    'ACTIVE',
    'SUSPENDED',
    'EXPIRED',
  ]);
  const where: Prisma.CompanyWhereInput = {
    ...buildCompanySearch(query.company),
    ...(status ? { partnershipStatus: status } : {}),
  };
  const [companies, total] = await prisma.$transaction([
    prisma.company.findMany({
      where,
      select: {
        id: true,
        name: true,
        industrySector: true,
        partnershipStatus: true,
        capacities: {
          where: {
            status: 'APPROVED',
            company: { is: { partnershipStatus: 'ACTIVE' } },
            ...(query.academicYear ? { academicYear: query.academicYear } : {}),
          },
          select: {
            totalSlots: true,
            _count: {
              select: {
                placements: {
                  where: { status: { in: [...CURRENT_PLACEMENT_STATUSES] } },
                },
              },
            },
          },
        },
      },
      orderBy: [{ name: 'asc' }, { id: 'asc' }],
      skip: (query.page - 1) * query.limit,
      take: query.limit,
    }),
    prisma.company.count({ where }),
  ]);

  return buildDataset(
    query,
    'Company Partnership Report',
    [
      { key: 'company', label: 'Company' },
      { key: 'industry', label: 'Industry' },
      { key: 'partnershipStatus', label: 'Partnership Status' },
      { key: 'opportunities', label: 'Approved Opportunities' },
      { key: 'totalPositions', label: 'Total Positions' },
      { key: 'occupiedPositions', label: 'Occupied Positions' },
      { key: 'availablePositions', label: 'Available Positions' },
    ],
    companies.map((company) => {
      const totalPositions = company.capacities.reduce(
        (totalSlots, capacity) => totalSlots + capacity.totalSlots,
        0
      );
      const occupiedPositions = company.capacities.reduce(
        (count, capacity) => count + capacity._count.placements,
        0
      );
      return {
        company: company.name,
        industry: company.industrySector,
        partnershipStatus: company.partnershipStatus,
        opportunities: company.capacities.length,
        totalPositions,
        occupiedPositions,
        availablePositions: Math.max(0, totalPositions - occupiedPositions),
      };
    }),
    total
  );
}

async function getMentorWorkloadReport(
  query: DepartmentHeadReportQueryDTO
): Promise<DepartmentHeadReportDataset> {
  const accountStatus = statusFilter<UserStatus>(query.status, [
    'ACTIVE',
    'INACTIVE',
    'PENDING_PASSWORD_CHANGE',
  ]);
  const studentWhere = {
    ...buildUserSearch(query.student),
    ...(query.academicYear
      ? { studentProfile: { is: { batch: query.academicYear } } }
      : {}),
  } satisfies Prisma.UserWhereInput;
  const where: Prisma.UserWhereInput = {
    role: ROLES.MENTOR,
    portalType: PORTAL_TYPES.INSIDER,
    mentorProfile: { isNot: null },
    ...(accountStatus ? { status: accountStatus } : {}),
    ...buildMentorSearch(query.mentor),
    ...(query.student
      ? {
          mentorStudentAssignments: {
            some: { status: 'ACTIVE', student: { is: studentWhere } },
          },
        }
      : {}),
  };
  const [mentors, total] = await prisma.$transaction([
    prisma.user.findMany({
      where,
      select: {
        id: true,
        name: true,
        identifier: true,
        status: true,
        mentorProfile: {
          select: {
            capacityEnabled: true,
            maximumStudents: true,
          },
        },
        mentorStudentAssignments: {
          where: {
            status: 'ACTIVE',
            student: { is: studentWhere },
          },
          select: {
            student: {
              select: {
                name: true,
                identifier: true,
                studentProfile: {
                  select: { studentId: true, firstName: true, middleName: true, lastName: true },
                },
              },
            },
          },
          orderBy: { assignedAt: 'asc' },
        },
      },
      orderBy: [{ name: 'asc' }, { id: 'asc' }],
      skip: (query.page - 1) * query.limit,
      take: query.limit,
    }),
    prisma.user.count({ where }),
  ]);

  return buildDataset(
    query,
    'Mentor Workload Report',
    [
      { key: 'mentor', label: 'Mentor' },
      { key: 'staffId', label: 'Staff ID' },
      { key: 'accountStatus', label: 'Account Status' },
      { key: 'assignedStudents', label: 'Assigned Students' },
      { key: 'capacity', label: 'Maximum Students' },
      { key: 'availability', label: 'Availability' },
      { key: 'studentList', label: 'Assigned Student List' },
    ],
    mentors.map((mentor) => {
      const capacity = mentor.mentorProfile?.capacityEnabled
        ? mentor.mentorProfile.maximumStudents
        : null;
      const assigned = mentor.mentorStudentAssignments.length;
      return {
        mentor: mentor.name,
        staffId: mentor.identifier,
        accountStatus: mentor.status,
        assignedStudents: assigned,
        capacity,
        availability:
          capacity === null
            ? 'No limit configured'
            : assigned > capacity
              ? 'Over capacity'
              : assigned === capacity
              ? 'At capacity'
              : `${capacity - assigned} available`,
        studentList: mentor.mentorStudentAssignments
          .map(({ student }) =>
            `${fullName(student.studentProfile, student.name)} (${student.studentProfile?.studentId ?? student.identifier})`
          )
          .join('; '),
      };
    }),
    total
  );
}

async function getAttendanceReport(
  query: DepartmentHeadReportQueryDTO
): Promise<DepartmentHeadReportDataset> {
  const status = statusFilter<AttendanceStatus>(query.status, [
    'PRESENT',
    'ABSENT',
    'LATE',
    'EXCUSED',
  ]);
  const dateFilter =
    query.from || query.to ? dateRange(query.from, query.to) : undefined;
  const where: Prisma.AttendanceWhereInput = {
    ...(status ? { status } : {}),
    ...(dateFilter ? { date: dateFilter } : {}),
    student: { is: buildUserSearch(query.student) },
    placement: {
      is: {
        ...(query.academicYear ? { academicYear: query.academicYear } : {}),
        ...(query.company
          ? { company: { is: buildCompanySearch(query.company) } }
          : {}),
      },
    },
  };
  const [records, total, statusGroups] = await prisma.$transaction([
    prisma.attendance.findMany({
      where,
      select: {
        date: true,
        status: true,
        remark: true,
        student: {
          select: {
            name: true,
            identifier: true,
            studentProfile: {
              select: {
                studentId: true,
                firstName: true,
                middleName: true,
                lastName: true,
                batch: true,
              },
            },
          },
        },
        placement: {
          select: {
            academicYear: true,
            company: { select: { name: true } },
          },
        },
        supervisor: { select: { name: true } },
      },
      orderBy: [{ date: 'desc' }, { id: 'asc' }],
      skip: (query.page - 1) * query.limit,
      take: query.limit,
    }),
    prisma.attendance.count({ where }),
    prisma.attendance.groupBy({
      by: ['status'],
      where,
      orderBy: { status: 'asc' },
      _count: { _all: true },
    }),
  ]);

  return buildDataset(
    query,
    'Student Attendance Report',
    [
      { key: 'student', label: 'Student' },
      { key: 'studentId', label: 'Student ID' },
      { key: 'batch', label: 'Batch' },
      { key: 'company', label: 'Company' },
      { key: 'academicYear', label: 'Academic Year' },
      { key: 'date', label: 'Date' },
      { key: 'status', label: 'Attendance Status' },
      { key: 'supervisor', label: 'Company Supervisor' },
      { key: 'remark', label: 'Remark' },
    ],
    records.map((record) => ({
      student: fullName(record.student.studentProfile, record.student.name),
      studentId:
        record.student.studentProfile?.studentId ?? record.student.identifier,
      batch: record.student.studentProfile?.batch ?? null,
      company: record.placement.company.name,
      academicYear: record.placement.academicYear,
      date: record.date.toISOString().slice(0, 10),
      status: record.status,
      supervisor: record.supervisor.name,
      remark: record.remark,
    })),
    total,
    statusGroups.map((group) => ({
      label: `Attendance status · ${group.status}`,
      value: aggregateCount(group._count),
    }))
  );
}

async function getApplicationsReport(
  query: DepartmentHeadReportQueryDTO
): Promise<DepartmentHeadReportDataset> {
  const status = statusFilter<InternshipApplicationStatus>(query.status, [
    'PENDING',
    'APPROVED',
    'REJECTED',
    'WITHDRAWN',
  ]);
  const where: Prisma.InternshipApplicationWhereInput = {
    ...(status ? { status } : {}),
    ...(query.from || query.to
      ? { createdAt: dateRange(query.from, query.to) }
      : {}),
    student: { is: buildUserSearch(query.student) },
    capacity: {
      is: {
        ...(query.academicYear ? { academicYear: query.academicYear } : {}),
        ...(query.company
          ? { company: { is: buildCompanySearch(query.company) } }
          : {}),
      },
    },
  };
  const [applications, total, statusGroups, opportunityGroups] =
    await prisma.$transaction([
    prisma.internshipApplication.findMany({
      where,
      select: {
        priority: true,
        status: true,
        createdAt: true,
        student: {
          select: {
            name: true,
            identifier: true,
            studentProfile: {
              select: {
                studentId: true,
                firstName: true,
                middleName: true,
                lastName: true,
                batch: true,
              },
            },
          },
        },
        capacity: {
          select: {
            title: true,
            academicYear: true,
            company: { select: { name: true } },
          },
        },
      },
      orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
      skip: (query.page - 1) * query.limit,
      take: query.limit,
      }),
      prisma.internshipApplication.count({ where }),
      prisma.internshipApplication.groupBy({
        by: ['status'],
        where,
        orderBy: { status: 'asc' },
        _count: { _all: true },
      }),
      prisma.internshipApplication.groupBy({
        by: ['capacityId'],
        where,
        orderBy: { capacityId: 'asc' },
        _count: { _all: true },
      }),
    ]);
  const capacities =
    opportunityGroups.length > 0
      ? await prisma.companyCapacity.findMany({
          where: { id: { in: opportunityGroups.map((group) => group.capacityId) } },
          select: {
            id: true,
            title: true,
            company: { select: { name: true } },
          },
        })
      : [];
  const capacityById = new Map(capacities.map((capacity) => [capacity.id, capacity]));
  const applicationsByCompany = new Map<string, number>();
  const applicationSummary: DepartmentHeadReportSummaryItem[] = [
    { label: 'Total applications', value: total },
    ...statusGroups.map((group) => ({
      label: `Application status · ${group.status}`,
      value: aggregateCount(group._count),
    })),
    ...opportunityGroups.flatMap((group) => {
      const capacity = capacityById.get(group.capacityId);
      if (!capacity) return [];
      applicationsByCompany.set(
        capacity.company.name,
        (applicationsByCompany.get(capacity.company.name) ?? 0) +
          aggregateCount(group._count)
      );
      return [
        {
          label: `Opportunity · ${capacity.title} (${capacity.company.name})`,
          value: aggregateCount(group._count),
        },
      ];
    }),
    ...Array.from(applicationsByCompany.entries()).map(([company, count]) => ({
      label: `Company · ${company}`,
      value: count,
    })),
  ];

  return buildDataset(
    query,
    'Student Internship Application Report',
    [
      { key: 'student', label: 'Student' },
      { key: 'studentId', label: 'Student ID' },
      { key: 'batch', label: 'Batch' },
      { key: 'company', label: 'Company' },
      { key: 'opportunity', label: 'Opportunity' },
      { key: 'academicYear', label: 'Academic Year' },
      { key: 'priority', label: 'Preference Priority' },
      { key: 'status', label: 'Application Status' },
      { key: 'createdAt', label: 'Applied At' },
    ],
    applications.map((application) => ({
      student: fullName(
        application.student.studentProfile,
        application.student.name
      ),
      studentId:
        application.student.studentProfile?.studentId ??
        application.student.identifier,
      batch: application.student.studentProfile?.batch ?? null,
      company: application.capacity.company.name,
      opportunity: application.capacity.title,
      academicYear: application.capacity.academicYear,
      priority: application.priority,
      status: application.status,
      createdAt: application.createdAt.toISOString(),
    })),
    total,
    applicationSummary
  );
}

async function getDefenseReport(
  query: DepartmentHeadReportQueryDTO
): Promise<DepartmentHeadReportDataset> {
  const status = statusFilter<DefenseScheduleStatus>(query.status, [
    'SCHEDULED',
    'IN_PROGRESS',
    'EVALUATED',
    'ABSENT',
    'RESCHEDULED',
  ]);
  const studentSearch = buildUserSearch(query.student);
  const studentWhere: Prisma.UserWhereInput = {
    ...studentSearch,
    ...(query.academicYear
      ? { studentProfile: { is: { batch: query.academicYear } } }
      : {}),
    ...(query.mentor
      ? {
          studentMentorAssignments: {
            some: {
              status: 'ACTIVE',
              mentor: {
                is: {
                  role: ROLES.MENTOR,
                  ...buildMentorSearch(query.mentor),
                },
              },
            },
          },
        }
      : {}),
  };
  const where: Prisma.DefenseScheduleWhereInput = {
    ...(status ? { status } : {}),
    ...(query.from || query.to
      ? { scheduledStartTime: dateRange(query.from, query.to) }
      : {}),
    student: { is: studentWhere },
  };
  const [schedules, total, statusGroups] = await prisma.$transaction([
    prisma.defenseSchedule.findMany({
      where,
      select: {
        projectTitle: true,
        scheduledStartTime: true,
        scheduledEndTime: true,
        status: true,
        student: {
          select: {
            name: true,
            identifier: true,
            studentProfile: {
              select: {
                studentId: true,
                firstName: true,
                middleName: true,
                lastName: true,
                batch: true,
              },
            },
          },
        },
        room: {
          select: {
            name: true,
            date: true,
            panelMembers: {
              select: {
                panelRole: true,
                user: { select: { name: true } },
              },
              orderBy: { assignedAt: 'asc' },
            },
          },
        },
        evaluations: {
          select: {
            totalScore: true,
            isFinalized: true,
            evaluator: { select: { name: true } },
          },
          orderBy: { submittedAt: 'desc' },
        },
      },
      orderBy: [{ scheduledStartTime: 'desc' }, { id: 'asc' }],
      skip: (query.page - 1) * query.limit,
      take: query.limit,
    }),
    prisma.defenseSchedule.count({ where }),
    prisma.defenseSchedule.groupBy({
      by: ['status'],
      where,
      orderBy: { status: 'asc' },
      _count: { _all: true },
    }),
  ]);

  return buildDataset(
    query,
    'Internship Defense Report',
    [
      { key: 'student', label: 'Student' },
      { key: 'studentId', label: 'Student ID' },
      { key: 'batch', label: 'Batch' },
      { key: 'project', label: 'Project' },
      { key: 'scheduledAt', label: 'Scheduled Date' },
      { key: 'room', label: 'Defense Room' },
      { key: 'status', label: 'Defense Status' },
      { key: 'panel', label: 'Assigned Panel' },
      { key: 'results', label: 'Available Evaluation Results' },
    ],
    schedules.map((schedule) => ({
      student: fullName(schedule.student.studentProfile, schedule.student.name),
      studentId:
        schedule.student.studentProfile?.studentId ?? schedule.student.identifier,
      batch: schedule.student.studentProfile?.batch ?? null,
      project: schedule.projectTitle,
      scheduledAt: schedule.scheduledStartTime.toISOString(),
      room: schedule.room.name,
      status: schedule.status,
      panel: schedule.room.panelMembers
        .map(({ user, panelRole }) => `${user.name} (${panelRole})`)
        .join('; '),
      results: schedule.evaluations
        .map(
          ({ evaluator, totalScore, isFinalized }) =>
            `${evaluator.name}: ${totalScore}${isFinalized ? ' (finalized)' : ''}`
        )
        .join('; '),
    })),
    total,
    statusGroups.map((group) => ({
      label: `Defense status · ${group.status}`,
      value: aggregateCount(group._count),
    }))
  );
}

async function getAcademicResultsReport(
  query: DepartmentHeadReportQueryDTO
): Promise<DepartmentHeadReportDataset> {
  const studentWhere = buildUserSearch(query.student);
  const where: Prisma.DepartmentalGradeWhereInput = {
    isPublished: true,
    student: { is: studentWhere },
    placement: {
      is: {
        ...(query.academicYear ? { academicYear: query.academicYear } : {}),
        ...(query.company
          ? { company: { is: buildCompanySearch(query.company) } }
          : {}),
      },
    },
    ...(query.from || query.to
      ? { publishedAt: dateRange(query.from, query.to) }
      : {}),
  };
  const [grades, total] = await prisma.$transaction([
    prisma.departmentalGrade.findMany({
      where,
      select: {
        supervisorScore: true,
        supervisorMaxScore: true,
        mentorScore: true,
        mentorMaxScore: true,
        defenseScore: true,
        defenseMaxScore: true,
        totalScore: true,
        totalMaxScore: true,
        letterGrade: true,
        remarks: true,
        publishedAt: true,
        student: {
          select: {
            name: true,
            identifier: true,
            studentProfile: {
              select: {
                studentId: true,
                firstName: true,
                middleName: true,
                lastName: true,
                batch: true,
              },
            },
          },
        },
        placement: {
          select: {
            academicYear: true,
            company: { select: { name: true } },
            capacity: { select: { title: true } },
          },
        },
      },
      orderBy: [{ publishedAt: 'desc' }, { id: 'asc' }],
      skip: (query.page - 1) * query.limit,
      take: query.limit,
    }),
    prisma.departmentalGrade.count({ where }),
  ]);

  return buildDataset(
    query,
    'Published Internship Academic Results',
    [
      { key: 'student', label: 'Student' },
      { key: 'studentId', label: 'Student ID' },
      { key: 'batch', label: 'Batch' },
      { key: 'company', label: 'Company' },
      { key: 'opportunity', label: 'Opportunity' },
      { key: 'academicYear', label: 'Academic Year' },
      { key: 'supervisorScore', label: 'Supervisor Score' },
      { key: 'mentorScore', label: 'Mentor Score' },
      { key: 'defenseScore', label: 'Defense Score' },
      { key: 'totalScore', label: 'Total Score' },
      { key: 'letterGrade', label: 'Letter Grade' },
      { key: 'publishedAt', label: 'Published At' },
    ],
    grades.map((grade) => ({
      student: fullName(grade.student.studentProfile, grade.student.name),
      studentId:
        grade.student.studentProfile?.studentId ?? grade.student.identifier,
      batch: grade.student.studentProfile?.batch ?? null,
      company: grade.placement.company.name,
      opportunity: grade.placement.capacity?.title ?? null,
      academicYear: grade.placement.academicYear,
      supervisorScore:
        grade.supervisorScore === null
          ? null
          : `${grade.supervisorScore}/${grade.supervisorMaxScore ?? ''}`,
      mentorScore:
        grade.mentorScore === null
          ? null
          : `${grade.mentorScore}/${grade.mentorMaxScore ?? ''}`,
      defenseScore:
        grade.defenseScore === null
          ? null
          : `${grade.defenseScore}/${grade.defenseMaxScore ?? ''}`,
      totalScore: `${grade.totalScore}/${grade.totalMaxScore}`,
      letterGrade: grade.letterGrade,
      publishedAt: toIsoDate(grade.publishedAt),
    })),
    total
  );
}

export async function getDepartmentHeadReport(
  query: DepartmentHeadReportQueryDTO
): Promise<DepartmentHeadReportDataset> {
  switch (query.reportType) {
    case 'PLACEMENTS':
      return getPlacementReport(query);
    case 'COMPANIES':
      return getCompanyReport(query);
    case 'MENTOR_WORKLOAD':
      return getMentorWorkloadReport(query);
    case 'ATTENDANCE':
      return getAttendanceReport(query);
    case 'APPLICATIONS':
      return getApplicationsReport(query);
    case 'DEFENSES':
      return getDefenseReport(query);
    case 'ACADEMIC_RESULTS':
      return getAcademicResultsReport(query);
    default: {
      const exhaustive: never = query.reportType;
      throw new Error(`Unsupported Department Head report: ${exhaustive}`);
    }
  }
}
