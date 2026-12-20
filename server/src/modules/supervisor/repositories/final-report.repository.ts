import type { Prisma } from '@prisma/client';
import { prisma } from '../../../config/prisma';
import { ROLES, USER_STATUSES } from '../../../shared/constants/roles';
import type {
  DbuFinalReportAssessmentDTO,
  DepartmentHeadSubmittedReportDTO,
  ListSubmittedReportsQueryInput,
  StoredFinalReportRecord,
} from '../types/final-reports.types';
import type { SupervisorPlacementRecord } from '../types/supervisor.records';
import {
  EMPTY_DBU_FINAL_REPORT_ASSESSMENT,
  finalReportAssessmentStore,
} from './final-report-assessment.store';
import {
  PLACEMENT_WITH_RELATIONS_INCLUDE,
  formatStudentDisplayName,
  mapPrismaPlacementRecord,
} from './placement.mapper';

interface UpsertFinalReportData {
  placementId: string;
  supervisorId: string;
  studentId: string;
  completionSummary: string;
  tasksOverview: string | null;
  attendanceOverview: string | null;
  strengths: string | null;
  areasForImprovement: string | null;
  recommendation: string | null;
  dbuAssessment?: DbuFinalReportAssessmentDTO | null;
  status: 'DRAFT' | 'SUBMITTED';
  submittedAt: Date | null;
}

const REPORT_SELECT = {
  id: true,
  placementId: true,
  supervisorId: true,
  studentId: true,
  completionSummary: true,
  tasksOverview: true,
  attendanceOverview: true,
  strengths: true,
  areasForImprovement: true,
  recommendation: true,
  dbuAssessment: true,
  status: true,
  submittedAt: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.SupervisorFinalReportSelect;

type RawFinalReport = Prisma.SupervisorFinalReportGetPayload<{
  select: typeof REPORT_SELECT;
}>;

function parseStoredAssessment(
  raw: Prisma.JsonValue | null | undefined
): DbuFinalReportAssessmentDTO | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return null;
  }
  return {
    ...EMPTY_DBU_FINAL_REPORT_ASSESSMENT,
    ...(raw as Partial<DbuFinalReportAssessmentDTO>),
  };
}

function mapReportRecord(row: RawFinalReport): StoredFinalReportRecord {
  return {
    id: row.id,
    placementId: row.placementId,
    supervisorId: row.supervisorId,
    studentId: row.studentId,
    completionSummary: row.completionSummary,
    tasksOverview: row.tasksOverview,
    attendanceOverview: row.attendanceOverview,
    strengths: row.strengths,
    areasForImprovement: row.areasForImprovement,
    recommendation: row.recommendation,
    dbuAssessment: parseStoredAssessment(row.dbuAssessment),
    status: row.status,
    submittedAt: row.submittedAt ? row.submittedAt.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export interface ISupervisorFinalReportRepository {
  findBySupervisor(supervisorId: string): Promise<StoredFinalReportRecord[]>;
  findByPlacementId(
    placementId: string
  ): Promise<StoredFinalReportRecord | null>;
  upsertReport(data: UpsertFinalReportData): Promise<StoredFinalReportRecord>;
  findSubmittedReports(
    query: ListSubmittedReportsQueryInput
  ): Promise<{ items: DepartmentHeadSubmittedReportDTO[]; totalItems: number }>;
  findSubmittedByStudentIdForDepartmentHead(studentId: string): Promise<{
    report: StoredFinalReportRecord;
    placement: SupervisorPlacementRecord;
    supervisorName: string;
  } | null>;
  notifyDepartmentHeadFinalReport(params: {
    reportId: string;
    studentName: string;
    studentIdentifier: string;
    supervisorName: string;
    overallPercentage: number;
  }): Promise<void>;
}

class PrismaSupervisorFinalReportRepository
  implements ISupervisorFinalReportRepository
{
  async findBySupervisor(
    supervisorId: string
  ): Promise<StoredFinalReportRecord[]> {
    const rows = await prisma.supervisorFinalReport.findMany({
      where: { supervisorId },
      select: REPORT_SELECT,
      orderBy: { updatedAt: 'desc' },
    });

    return rows.map(mapReportRecord);
  }

  async findByPlacementId(
    placementId: string
  ): Promise<StoredFinalReportRecord | null> {
    const row = await prisma.supervisorFinalReport.findUnique({
      where: { placementId },
      select: REPORT_SELECT,
    });

    return row ? mapReportRecord(row) : null;
  }

  async upsertReport(
    data: UpsertFinalReportData
  ): Promise<StoredFinalReportRecord> {
    const assessmentJson = data.dbuAssessment
      ? (data.dbuAssessment as unknown as Prisma.InputJsonValue)
      : undefined;

    const saved = await prisma.supervisorFinalReport.upsert({
      where: { placementId: data.placementId },
      create: {
        placementId: data.placementId,
        supervisorId: data.supervisorId,
        studentId: data.studentId,
        completionSummary: data.completionSummary,
        tasksOverview: data.tasksOverview,
        attendanceOverview: data.attendanceOverview,
        strengths: data.strengths,
        areasForImprovement: data.areasForImprovement,
        recommendation: data.recommendation,
        ...(assessmentJson !== undefined ? { dbuAssessment: assessmentJson } : {}),
        status: data.status,
        submittedAt: data.submittedAt,
      },
      update: {
        completionSummary: data.completionSummary,
        tasksOverview: data.tasksOverview,
        attendanceOverview: data.attendanceOverview,
        strengths: data.strengths,
        areasForImprovement: data.areasForImprovement,
        recommendation: data.recommendation,
        ...(assessmentJson !== undefined ? { dbuAssessment: assessmentJson } : {}),
        status: data.status,
        submittedAt: data.submittedAt,
      },
      select: REPORT_SELECT,
    });

    return mapReportRecord(saved);
  }

  async findSubmittedReports(
    query: ListSubmittedReportsQueryInput
  ): Promise<{ items: DepartmentHeadSubmittedReportDTO[]; totalItems: number }> {
    const search = query.search?.trim();
    const where: Prisma.SupervisorFinalReportWhereInput = {
      status: 'SUBMITTED',
      ...(search
        ? {
            OR: [
              { student: { name: { contains: search, mode: 'insensitive' } } },
              {
                student: {
                  identifier: { contains: search, mode: 'insensitive' },
                },
              },
              {
                placement: {
                  company: {
                    name: { contains: search, mode: 'insensitive' },
                  },
                },
              },
            ],
          }
        : {}),
    };

    const skip = (query.page - 1) * query.limit;

    const [totalItems, rows] = await prisma.$transaction([
      prisma.supervisorFinalReport.count({ where }),
      prisma.supervisorFinalReport.findMany({
        where,
        orderBy: [{ submittedAt: 'desc' }, { updatedAt: 'desc' }],
        skip,
        take: query.limit,
        select: {
          ...REPORT_SELECT,
          supervisor: {
            select: { name: true },
          },
          placement: {
            select: {
              company: { select: { name: true } },
            },
          },
          student: {
            select: {
              id: true,
              name: true,
              identifier: true,
              email: true,
              phoneNumber: true,
              studentProfile: {
                select: {
                  firstName: true,
                  middleName: true,
                  lastName: true,
                  gender: true,
                  department: true,
                  batch: true,
                  studentId: true,
                },
              },
            },
          },
        },
      }),
    ]);

    const items: DepartmentHeadSubmittedReportDTO[] = await Promise.all(
      rows.map(async (row) => {
        const dbAssessment = parseStoredAssessment(row.dbuAssessment);
        const assessment =
          dbAssessment ??
          (await finalReportAssessmentStore.findByPlacementId(row.placementId));

        return {
          reportId: row.id,
          placementId: row.placementId,
          studentId: row.studentId,
          studentName: formatStudentDisplayName(row.student),
          studentIdentifier:
            row.student.studentProfile?.studentId ?? row.student.identifier,
          studentDepartment:
            row.student.studentProfile?.department ?? 'Software Engineering',
          companyName: row.placement.company.name,
          supervisorId: row.supervisorId,
          supervisorName: row.supervisor.name,
          completionSummary: row.completionSummary,
          tasksOverview: row.tasksOverview,
          attendanceOverview: row.attendanceOverview,
          strengths: row.strengths,
          areasForImprovement: row.areasForImprovement,
          recommendation: row.recommendation,
          dbuAssessment: assessment,
          pdfUrl: `/api/supervisor/department-head/final-reports/${encodeURIComponent(row.studentId)}/pdf`,
          submittedAt: (row.submittedAt ?? row.updatedAt).toISOString(),
        };
      })
    );

    return { items, totalItems };
  }

  async findSubmittedByStudentIdForDepartmentHead(studentId: string): Promise<{
    report: StoredFinalReportRecord;
    placement: SupervisorPlacementRecord;
    supervisorName: string;
  } | null> {
    const row = await prisma.supervisorFinalReport.findFirst({
      where: {
        studentId,
        status: 'SUBMITTED',
      },
      orderBy: [{ submittedAt: 'desc' }, { updatedAt: 'desc' }],
      include: {
        supervisor: { select: { name: true } },
        placement: {
          include: PLACEMENT_WITH_RELATIONS_INCLUDE,
        },
      },
    });

    if (!row) {
      return null;
    }

    const legacyAssessment = await finalReportAssessmentStore.findByPlacementId(
      row.placementId
    );
    const mapped = mapReportRecord(row);

    return {
      report: {
        ...mapped,
        dbuAssessment: mapped.dbuAssessment ?? legacyAssessment,
      },
      placement: mapPrismaPlacementRecord(row.placement),
      supervisorName: row.supervisor.name,
    };
  }

  async notifyDepartmentHeadFinalReport(params: {
    reportId: string;
    studentName: string;
    studentIdentifier: string;
    supervisorName: string;
    overallPercentage: number;
  }): Promise<void> {
    const heads = await prisma.user.findMany({
      where: {
        role: ROLES.DEPARTMENT_HEAD,
        status: USER_STATUSES.ACTIVE,
      },
      select: { id: true },
    });
    if (heads.length === 0) return;

    await prisma.notification.createMany({
      data: heads.map((head) => ({
        recipientId: head.id,
        title: 'Supervisor Final Internship Report Submitted',
        message: `${params.supervisorName} submitted the 2-page Final Internship Report & Evaluation PDF for ${params.studentName} (${params.studentIdentifier}, Overall Score: ${params.overallPercentage.toFixed(2)}%).`,
        type: 'REPORT',
        entityType: 'SUPERVISOR_FINAL_REPORT',
        entityId: params.reportId,
      })),
    });
  }
}

export const supervisorFinalReportRepository: ISupervisorFinalReportRepository =
  new PrismaSupervisorFinalReportRepository();
