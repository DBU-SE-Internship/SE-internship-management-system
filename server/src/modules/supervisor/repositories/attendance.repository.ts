import { prisma } from '../../../config/prisma';
import {
  mapPrismaTaskRecord,
  TASK_WITH_RELATIONS_INCLUDE,
} from './placement.mapper';
import type {
  AttendancePlacementContext,
  AttendanceStatusDTO,
  StoredAttendanceEntry,
} from '../types/attendance.types';
import type { PlacementStatus } from '../types/dashboard.types';
import type { SupervisorTaskRecord } from '../types/supervisor.records';

interface UpsertAttendanceEntryData {
  placementId: string;
  supervisorId: string;
  studentId: string;
  date: Date;
  status: AttendanceStatusDTO;
  remark: string | null;
}

export interface IAttendanceRepository {
  findSupervisorPlacementsWithEvalStatus(
    supervisorId: string
  ): Promise<AttendancePlacementContext[]>;
  findPlacementContextForSupervisorStudent(
    supervisorId: string,
    studentId: string
  ): Promise<AttendancePlacementContext | null>;
  findAttendanceByPlacementIds(
    placementIds: string[]
  ): Promise<StoredAttendanceEntry[]>;
  findAttendanceById(attendanceId: string): Promise<StoredAttendanceEntry | null>;
  findPlacementContextById(
    placementId: string
  ): Promise<AttendancePlacementContext | null>;
  upsertAttendanceBatch(
    entries: UpsertAttendanceEntryData[]
  ): Promise<StoredAttendanceEntry[]>;
  updateAttendanceById(
    attendanceId: string,
    data: { status?: AttendanceStatusDTO; remark?: string | null }
  ): Promise<StoredAttendanceEntry>;
  findLatestPlacementForStudent(
    studentId: string
  ): Promise<AttendancePlacementContext | null>;
  findPlacementForMentorAndStudent(
    mentorId: string,
    studentId: string
  ): Promise<AttendancePlacementContext | null>;
  findTasksByPlacementId(placementId: string): Promise<SupervisorTaskRecord[]>;
  findAllActiveOrAssignedPlacementsWithAbsentRecords(): Promise<
    Array<{
      placement: AttendancePlacementContext;
      attendances: StoredAttendanceEntry[];
    }>
  >;
}

const PLACEMENT_CONTEXT_SELECT = {
  id: true,
  supervisorId: true,
  studentId: true,
  companyId: true,
  mentorId: true,
  startDate: true,
  endDate: true,
  status: true,
  company: {
    select: { name: true },
  },
  student: {
    select: {
      id: true,
      name: true,
      identifier: true,
      email: true,
      studentProfile: {
        select: {
          firstName: true,
          middleName: true,
          lastName: true,
          studentId: true,
        },
      },
    },
  },
  supervisorEvaluations: {
    select: {
      supervisorId: true,
      status: true,
    },
  },
} as const;

function mapPlacementContext(row: {
  id: string;
  supervisorId: string | null;
  studentId: string;
  companyId: string;
  mentorId: string | null;
  startDate: Date;
  endDate: Date;
  status: PlacementStatus;
  company: { name: string };
  student: {
    id: string;
    name: string;
    identifier: string;
    email: string;
    studentProfile: {
      firstName: string;
      middleName: string | null;
      lastName: string;
      studentId: string;
    } | null;
  };
  supervisorEvaluations: Array<{
    supervisorId: string;
    status: 'DRAFT' | 'SUBMITTED';
  }>;
}): AttendancePlacementContext {
  const matchingEval = row.supervisorEvaluations.find(
    (e) => e.supervisorId === row.supervisorId
  );

  const profile = row.student.studentProfile;
  const studentName = profile
    ? [profile.firstName, profile.middleName, profile.lastName]
        .filter(Boolean)
        .join(' ')
    : row.student.name;

  return {
    id: row.id,
    supervisorId: row.supervisorId ?? '',
    studentId: row.studentId,
    studentName,
    studentIdentifier:
      row.student.studentProfile?.studentId ?? row.student.identifier,
    studentEmail: row.student.email,
    companyId: row.companyId,
    companyName: row.company.name,
    advisorId: row.mentorId,
    startDate: row.startDate.toISOString().slice(0, 10),
    endDate: row.endDate.toISOString().slice(0, 10),
    status: row.status,
    evaluationStatus: matchingEval?.status ?? 'DRAFT',
  };
}

function mapAttendanceRow(row: {
  id: string;
  placementId: string;
  supervisorId: string;
  studentId: string;
  date: Date;
  status: AttendanceStatusDTO;
  remark: string | null;
  createdAt: Date;
  updatedAt: Date;
}): StoredAttendanceEntry {
  return {
    id: row.id,
    placementId: row.placementId,
    supervisorId: row.supervisorId,
    studentId: row.studentId,
    date: row.date.toISOString().slice(0, 10),
    status: row.status,
    remark: row.remark,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

class PrismaAttendanceRepository implements IAttendanceRepository {
  async findSupervisorPlacementsWithEvalStatus(
    supervisorId: string
  ): Promise<AttendancePlacementContext[]> {
    const rows = await prisma.placement.findMany({
      where: { supervisorId },
      select: PLACEMENT_CONTEXT_SELECT,
      orderBy: { createdAt: 'desc' },
    });
    return rows.map(mapPlacementContext);
  }

  async findPlacementContextForSupervisorStudent(
    supervisorId: string,
    studentId: string
  ): Promise<AttendancePlacementContext | null> {
    const row = await prisma.placement.findFirst({
      where: { supervisorId, studentId },
      select: PLACEMENT_CONTEXT_SELECT,
      orderBy: { createdAt: 'desc' },
    });
    return row ? mapPlacementContext(row) : null;
  }

  async findAttendanceByPlacementIds(
    placementIds: string[]
  ): Promise<StoredAttendanceEntry[]> {
    if (placementIds.length === 0) return [];
    const rows = await prisma.attendance.findMany({
      where: { placementId: { in: placementIds } },
      orderBy: [{ date: 'desc' }, { updatedAt: 'desc' }],
    });
    return rows.map(mapAttendanceRow);
  }

  async findAttendanceById(
    attendanceId: string
  ): Promise<StoredAttendanceEntry | null> {
    const row = await prisma.attendance.findUnique({
      where: { id: attendanceId },
    });
    return row ? mapAttendanceRow(row) : null;
  }

  async findPlacementContextById(
    placementId: string
  ): Promise<AttendancePlacementContext | null> {
    const row = await prisma.placement.findUnique({
      where: { id: placementId },
      select: PLACEMENT_CONTEXT_SELECT,
    });
    return row ? mapPlacementContext(row) : null;
  }

  async upsertAttendanceBatch(
    entries: UpsertAttendanceEntryData[]
  ): Promise<StoredAttendanceEntry[]> {
    if (entries.length === 0) return [];
    const savedRows = await prisma.$transaction(
      entries.map((entry) =>
        prisma.attendance.upsert({
          where: {
            placementId_date: {
              placementId: entry.placementId,
              date: entry.date,
            },
          },
          update: {
            supervisorId: entry.supervisorId,
            status: entry.status,
            remark: entry.remark,
          },
          create: {
            placementId: entry.placementId,
            supervisorId: entry.supervisorId,
            studentId: entry.studentId,
            date: entry.date,
            status: entry.status,
            remark: entry.remark,
          },
        })
      )
    );
    return savedRows.map(mapAttendanceRow);
  }

  async updateAttendanceById(
    attendanceId: string,
    data: { status?: AttendanceStatusDTO; remark?: string | null }
  ): Promise<StoredAttendanceEntry> {
    const row = await prisma.attendance.update({
      where: { id: attendanceId },
      data: {
        ...(data.status !== undefined ? { status: data.status } : {}),
        ...(data.remark !== undefined ? { remark: data.remark } : {}),
      },
    });
    return mapAttendanceRow(row);
  }

  async findLatestPlacementForStudent(
    studentId: string
  ): Promise<AttendancePlacementContext | null> {
    const row = await prisma.placement.findFirst({
      where: { studentId },
      select: PLACEMENT_CONTEXT_SELECT,
      orderBy: { createdAt: 'desc' },
    });
    return row ? mapPlacementContext(row) : null;
  }

  async findPlacementForMentorAndStudent(
    mentorId: string,
    studentId: string
  ): Promise<AttendancePlacementContext | null> {
    const row = await prisma.placement.findFirst({
      where: { mentorId, studentId },
      select: PLACEMENT_CONTEXT_SELECT,
      orderBy: { createdAt: 'desc' },
    });
    return row ? mapPlacementContext(row) : null;
  }

  async findTasksByPlacementId(
    placementId: string
  ): Promise<SupervisorTaskRecord[]> {
    const rows = await prisma.supervisorTask.findMany({
      where: { placementId },
      include: TASK_WITH_RELATIONS_INCLUDE,
      orderBy: { updatedAt: 'desc' },
    });
    return rows.map(mapPrismaTaskRecord);
  }

  async findAllActiveOrAssignedPlacementsWithAbsentRecords(): Promise<
    Array<{
      placement: AttendancePlacementContext;
      attendances: StoredAttendanceEntry[];
    }>
  > {
    const placements = await prisma.placement.findMany({
      where: {
        supervisorId: { not: null },
        status: { in: ['ASSIGNED', 'ACTIVE'] },
      },
      select: {
        ...PLACEMENT_CONTEXT_SELECT,
        attendances: {
          orderBy: { date: 'desc' },
        },
      },
    });

    return placements.map((row) => ({
      placement: mapPlacementContext(row),
      attendances: row.attendances.map(mapAttendanceRow),
    }));
  }
}

export const supervisorAttendanceRepository: IAttendanceRepository =
  new PrismaAttendanceRepository();
