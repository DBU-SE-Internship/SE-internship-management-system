import { prisma } from '../../../config/prisma';
import {
  mapPrismaTaskRecord,
  TASK_WITH_RELATIONS_INCLUDE,
} from './placement.mapper';
import type {
  AttendanceRecord,
  SupervisorTaskRecord,
} from '../types/supervisor.records';
import type { EvaluationRecordDetails } from '../types/evaluations.types';

interface UpsertEvaluationPayload {
  placementId: string;
  supervisorId: string;
  studentId: string;
  finalProjectWeight: number;
  dailyContributionsWeight: number;
  attendanceWeight: number;
  finalProjectScore: number | null;
  dailyContributionsScore: number | null;
  attendanceScore: number | null;
  totalMaxScore: number;
  totalAwardedScore: number;
  percentage: number;
  comment: string | null;
  status: 'DRAFT' | 'SUBMITTED';
  submittedAt: Date | null;
}

interface StudentPlacementEvaluationSnapshot {
  placementId: string;
  evaluation: EvaluationRecordDetails | undefined;
  tasks: SupervisorTaskRecord[];
  attendances: AttendanceRecord[];
}

export interface ISupervisorEvaluationRepository {
  findEvaluationRecordsByPlacementIds(
    placementIds: string[]
  ): Promise<EvaluationRecordDetails[]>;
  findEvaluationRecordByPlacementAndSupervisor(
    placementId: string,
    supervisorId: string
  ): Promise<EvaluationRecordDetails | undefined>;
  upsertDraftEvaluation(
    data: UpsertEvaluationPayload
  ): Promise<EvaluationRecordDetails>;
  runSubmitTransaction<T>(
    placementId: string,
    supervisorId: string,
    callback: (txData: {
      existingEvaluation: EvaluationRecordDetails | undefined;
      tasks: SupervisorTaskRecord[];
      attendances: AttendanceRecord[];
      upsertSubmitted: (
        payload: UpsertEvaluationPayload
      ) => Promise<EvaluationRecordDetails>;
    }) => Promise<T>
  ): Promise<T>;
  findSubmittedStudentEvaluationSnapshot(
    studentId: string
  ): Promise<StudentPlacementEvaluationSnapshot | null>;
}

function mapEvaluationRow(row: {
  placementId: string;
  status: 'DRAFT' | 'SUBMITTED';
  percentage: number | null;
  comment: string | null;
  submittedAt: Date | null;
  finalProjectWeight: number;
  dailyContributionsWeight: number;
  attendanceWeight: number;
  finalProjectScore: number | null;
  dailyContributionsScore: number | null;
  attendanceScore: number | null;
}): EvaluationRecordDetails {
  return {
    placementId: row.placementId,
    status: row.status,
    percentage: row.percentage,
    comment: row.comment,
    submittedAt: row.submittedAt ? row.submittedAt.toISOString() : null,
    finalProjectWeight: row.finalProjectWeight,
    dailyContributionsWeight: row.dailyContributionsWeight,
    attendanceWeight: row.attendanceWeight,
    finalProjectScore: row.finalProjectScore,
    dailyContributionsScore: row.dailyContributionsScore,
    attendanceScore: row.attendanceScore,
  };
}

class PrismaSupervisorEvaluationRepository
  implements ISupervisorEvaluationRepository
{
  async findEvaluationRecordsByPlacementIds(
    placementIds: string[]
  ): Promise<EvaluationRecordDetails[]> {
    if (placementIds.length === 0) return [];
    const rows = await prisma.supervisorEvaluation.findMany({
      where: { placementId: { in: placementIds } },
    });
    return rows.map(mapEvaluationRow);
  }

  async findEvaluationRecordByPlacementAndSupervisor(
    placementId: string,
    supervisorId: string
  ): Promise<EvaluationRecordDetails | undefined> {
    const row = await prisma.supervisorEvaluation.findUnique({
      where: {
        placementId_supervisorId: {
          placementId,
          supervisorId,
        },
      },
    });
    return row ? mapEvaluationRow(row) : undefined;
  }

  async upsertDraftEvaluation(
    data: UpsertEvaluationPayload
  ): Promise<EvaluationRecordDetails> {
    const row = await prisma.supervisorEvaluation.upsert({
      where: {
        placementId_supervisorId: {
          placementId: data.placementId,
          supervisorId: data.supervisorId,
        },
      },
      update: {
        finalProjectWeight: data.finalProjectWeight,
        dailyContributionsWeight: data.dailyContributionsWeight,
        attendanceWeight: data.attendanceWeight,
        finalProjectScore: data.finalProjectScore,
        dailyContributionsScore: data.dailyContributionsScore,
        attendanceScore: data.attendanceScore,
        totalMaxScore: data.totalMaxScore,
        totalAwardedScore: data.totalAwardedScore,
        percentage: data.percentage,
        comment: data.comment,
        status: 'DRAFT',
        submittedAt: null,
      },
      create: {
        placementId: data.placementId,
        supervisorId: data.supervisorId,
        studentId: data.studentId,
        finalProjectWeight: data.finalProjectWeight,
        dailyContributionsWeight: data.dailyContributionsWeight,
        attendanceWeight: data.attendanceWeight,
        finalProjectScore: data.finalProjectScore,
        dailyContributionsScore: data.dailyContributionsScore,
        attendanceScore: data.attendanceScore,
        totalMaxScore: data.totalMaxScore,
        totalAwardedScore: data.totalAwardedScore,
        percentage: data.percentage,
        comment: data.comment,
        status: 'DRAFT',
        submittedAt: null,
      },
    });
    return mapEvaluationRow(row);
  }

  async runSubmitTransaction<T>(
    placementId: string,
    supervisorId: string,
    callback: (txData: {
      existingEvaluation: EvaluationRecordDetails | undefined;
      tasks: SupervisorTaskRecord[];
      attendances: AttendanceRecord[];
      upsertSubmitted: (
        payload: UpsertEvaluationPayload
      ) => Promise<EvaluationRecordDetails>;
    }) => Promise<T>
  ): Promise<T> {
    return prisma.$transaction(async (tx) => {
      const [existingRow, taskRows, attendanceRows] = await Promise.all([
        tx.supervisorEvaluation.findUnique({
          where: {
            placementId_supervisorId: {
              placementId,
              supervisorId,
            },
          },
        }),
        tx.supervisorTask.findMany({
          where: { placementId },
          include: TASK_WITH_RELATIONS_INCLUDE,
          orderBy: { updatedAt: 'desc' },
        }),
        tx.attendance.findMany({
          where: { placementId },
          orderBy: { date: 'desc' },
        }),
      ]);

      const tasks = taskRows.map(mapPrismaTaskRecord);
      const attendances: AttendanceRecord[] = attendanceRows.map((record) => ({
        id: record.id,
        placementId: record.placementId,
        supervisorId: record.supervisorId,
        date: record.date.toISOString().slice(0, 10),
        status: record.status,
        remark: record.remark,
      }));

      return callback({
        existingEvaluation: existingRow ? mapEvaluationRow(existingRow) : undefined,
        tasks,
        attendances,
        upsertSubmitted: async (payload: UpsertEvaluationPayload) => {
          const saved = await tx.supervisorEvaluation.upsert({
            where: {
              placementId_supervisorId: {
                placementId: payload.placementId,
                supervisorId: payload.supervisorId,
              },
            },
            update: {
              finalProjectWeight: payload.finalProjectWeight,
              dailyContributionsWeight: payload.dailyContributionsWeight,
              attendanceWeight: payload.attendanceWeight,
              finalProjectScore: payload.finalProjectScore,
              dailyContributionsScore: payload.dailyContributionsScore,
              attendanceScore: payload.attendanceScore,
              totalMaxScore: payload.totalMaxScore,
              totalAwardedScore: payload.totalAwardedScore,
              percentage: payload.percentage,
              comment: payload.comment,
              status: 'SUBMITTED',
              submittedAt: payload.submittedAt,
            },
            create: {
              placementId: payload.placementId,
              supervisorId: payload.supervisorId,
              studentId: payload.studentId,
              finalProjectWeight: payload.finalProjectWeight,
              dailyContributionsWeight: payload.dailyContributionsWeight,
              attendanceWeight: payload.attendanceWeight,
              finalProjectScore: payload.finalProjectScore,
              dailyContributionsScore: payload.dailyContributionsScore,
              attendanceScore: payload.attendanceScore,
              totalMaxScore: payload.totalMaxScore,
              totalAwardedScore: payload.totalAwardedScore,
              percentage: payload.percentage,
              comment: payload.comment,
              status: 'SUBMITTED',
              submittedAt: payload.submittedAt,
            },
          });
          return mapEvaluationRow(saved);
        },
      });
    });
  }

  async findSubmittedStudentEvaluationSnapshot(
    studentId: string
  ): Promise<StudentPlacementEvaluationSnapshot | null> {
    const placement = await prisma.placement.findFirst({
      where: { studentId },
      orderBy: { createdAt: 'desc' },
      select: { id: true },
    });

    if (!placement) {
      return null;
    }

    const [evaluationRow, taskRows, attendanceRows] = await Promise.all([
      prisma.supervisorEvaluation.findFirst({
        where: { placementId: placement.id, status: 'SUBMITTED' },
        orderBy: { submittedAt: 'desc' },
      }),
      prisma.supervisorTask.findMany({
        where: { placementId: placement.id },
        include: TASK_WITH_RELATIONS_INCLUDE,
      }),
      prisma.attendance.findMany({
        where: { placementId: placement.id },
      }),
    ]);

    return {
      placementId: placement.id,
      evaluation: evaluationRow ? mapEvaluationRow(evaluationRow) : undefined,
      tasks: taskRows.map(mapPrismaTaskRecord),
      attendances: attendanceRows.map((record) => ({
        id: record.id,
        placementId: record.placementId,
        supervisorId: record.supervisorId,
        date: record.date.toISOString().slice(0, 10),
        status: record.status,
        remark: record.remark,
      })),
    };
  }
}

export const supervisorEvaluationRepository: ISupervisorEvaluationRepository =
  new PrismaSupervisorEvaluationRepository();
