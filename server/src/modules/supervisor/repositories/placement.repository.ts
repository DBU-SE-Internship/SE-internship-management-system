import { prisma } from '../../../config/prisma';
import type {
  AttendanceRecord,
  EvaluationSummaryRecord,
  FinalReportSummaryRecord,
  SupervisorPlacementRecord,
  SupervisorTaskRecord,
} from '../types/supervisor.records';
import {
  mapPrismaPlacementRecord,
  mapPrismaTaskRecord,
  PLACEMENT_WITH_RELATIONS_INCLUDE,
  TASK_WITH_RELATIONS_INCLUDE,
} from './placement.mapper';

export interface ISupervisorPlacementRepository {
  findPlacementsBySupervisor(
    supervisorId: string
  ): Promise<SupervisorPlacementRecord[]>;
  findPlacementBySupervisorAndStudent(
    supervisorId: string,
    studentId: string
  ): Promise<SupervisorPlacementRecord | null>;
  findTasksByPlacementIds(
    placementIds: string[]
  ): Promise<SupervisorTaskRecord[]>;
  findAttendanceByPlacementIds(
    placementIds: string[]
  ): Promise<AttendanceRecord[]>;
  findEvaluationsByPlacementIds(
    placementIds: string[]
  ): Promise<EvaluationSummaryRecord[]>;
  findFinalReportsByPlacementIds(
    placementIds: string[]
  ): Promise<FinalReportSummaryRecord[]>;
}

class PrismaSupervisorPlacementRepository
  implements ISupervisorPlacementRepository
{
  async findPlacementsBySupervisor(
    supervisorId: string
  ): Promise<SupervisorPlacementRecord[]> {
    const placements = await prisma.placement.findMany({
      where: { supervisorId },
      include: PLACEMENT_WITH_RELATIONS_INCLUDE,
      orderBy: { createdAt: 'desc' },
    });
    return placements.map(mapPrismaPlacementRecord);
  }

  async findPlacementBySupervisorAndStudent(
    supervisorId: string,
    studentId: string
  ): Promise<SupervisorPlacementRecord | null> {
    const placement = await prisma.placement.findFirst({
      where: { supervisorId, studentId },
      include: PLACEMENT_WITH_RELATIONS_INCLUDE,
      orderBy: { createdAt: 'desc' },
    });
    return placement ? mapPrismaPlacementRecord(placement) : null;
  }

  async findTasksByPlacementIds(
    placementIds: string[]
  ): Promise<SupervisorTaskRecord[]> {
    if (placementIds.length === 0) return [];
    const tasks = await prisma.supervisorTask.findMany({
      where: { placementId: { in: placementIds } },
      include: TASK_WITH_RELATIONS_INCLUDE,
      orderBy: { updatedAt: 'desc' },
    });
    return tasks.map(mapPrismaTaskRecord);
  }

  async findAttendanceByPlacementIds(
    placementIds: string[]
  ): Promise<AttendanceRecord[]> {
    if (placementIds.length === 0) return [];
    const records = await prisma.attendance.findMany({
      where: { placementId: { in: placementIds } },
      orderBy: { date: 'desc' },
    });
    return records.map((record) => ({
      id: record.id,
      placementId: record.placementId,
      supervisorId: record.supervisorId,
      date: record.date.toISOString().slice(0, 10),
      status: record.status,
      remark: record.remark,
    }));
  }

  async findEvaluationsByPlacementIds(
    placementIds: string[]
  ): Promise<EvaluationSummaryRecord[]> {
    if (placementIds.length === 0) return [];
    const evaluations = await prisma.supervisorEvaluation.findMany({
      where: { placementId: { in: placementIds } },
    });
    return evaluations.map((evaluation) => ({
      placementId: evaluation.placementId,
      status: evaluation.status,
      percentage: evaluation.percentage,
      submittedAt: evaluation.submittedAt
        ? evaluation.submittedAt.toISOString()
        : null,
    }));
  }

  async findFinalReportsByPlacementIds(
    placementIds: string[]
  ): Promise<FinalReportSummaryRecord[]> {
    if (placementIds.length === 0) return [];
    const reports = await prisma.supervisorFinalReport.findMany({
      where: { placementId: { in: placementIds } },
      select: {
        placementId: true,
        status: true,
        submittedAt: true,
      },
    });
    return reports.map((report) => ({
      placementId: report.placementId,
      status: report.status,
      submittedAt: report.submittedAt
        ? report.submittedAt.toISOString()
        : null,
    }));
  }
}

export const supervisorPlacementRepository: ISupervisorPlacementRepository =
  new PrismaSupervisorPlacementRepository();
