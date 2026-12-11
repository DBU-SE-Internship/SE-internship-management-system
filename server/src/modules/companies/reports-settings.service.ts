import type { Prisma } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { ROLES, USER_STATUSES } from '../../shared/constants/roles';
import type { AuthenticatedUser } from '../../shared/types/express';
import { AppError } from '../../shared/utils/AppError';
import type {
  CompanyAuditTrailItem,
  CompanyCapacityReportItem,
  CompanyRepSettingsResult,
  CompanyReportsResult,
  CompanyStudentReportItem,
} from './reports-settings.types';
import type {
  GetCompanyReportsQueryDTO,
  UpdateCompanyRepSettingsDTO,
} from './reports-settings.validation';

const ABSENCE_RISK_THRESHOLD = 5;

function requireCompanyRepContext(actor: AuthenticatedUser): string {
  if (!actor.companyId) {
    throw new AppError(
      'Your account is not associated with any company.',
      403,
      'FORBIDDEN'
    );
  }
  return actor.companyId;
}

function formatPersonName(
  firstName?: string | null,
  middleName?: string | null,
  lastName?: string | null,
  fallback?: string | null
): string {
  const joined = [firstName, middleName, lastName]
    .map((part) => part?.trim())
    .filter((part): part is string => Boolean(part))
    .join(' ');
  return joined || fallback || 'Unknown';
}

export async function getCompanyReports(
  actor: AuthenticatedUser,
  query: GetCompanyReportsQueryDTO
): Promise<CompanyReportsResult> {
  const companyId = requireCompanyRepContext(actor);

  const company = await prisma.company.findUnique({
    where: { id: companyId },
    select: { id: true, name: true, industrySector: true },
  });

  if (!company) {
    throw new AppError('Company record not found.', 404, 'NOT_FOUND');
  }

  const placementWhere: Prisma.PlacementWhereInput = {
    companyId,
    ...(query.academicYear ? { academicYear: query.academicYear } : {}),
    ...(query.placementStatus ? { status: query.placementStatus } : {}),
    ...(query.supervisorId === 'UNASSIGNED'
      ? { supervisorId: null }
      : query.supervisorId
        ? { supervisorId: query.supervisorId }
        : {}),
  };

  if (query.search) {
    placementWhere.OR = [
      { student: { name: { contains: query.search, mode: 'insensitive' } } },
      {
        student: {
          studentProfile: {
            studentId: { contains: query.search, mode: 'insensitive' },
          },
        },
      },
      {
        supervisor: {
          name: { contains: query.search, mode: 'insensitive' },
        },
      },
      {
        supervisor: {
          industrySupervisorProfile: {
            fullName: { contains: query.search, mode: 'insensitive' },
          },
        },
      },
    ];
  }

  const [
    placements,
    allPlacementYears,
    capacities,
    supervisors,
    companyAuditLogs,
    placementHistories,
  ] = await Promise.all([
    prisma.placement.findMany({
      where: placementWhere,
      orderBy: [{ academicYear: 'desc' }, { createdAt: 'desc' }],
      include: {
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
                department: true,
              },
            },
          },
        },
        supervisor: {
          select: {
            id: true,
            name: true,
            industrySupervisorProfile: {
              select: {
                fullName: true,
                technicalPosition: true,
                department: true,
              },
            },
          },
        },
        attendances: {
          select: { status: true },
        },
        supervisorTasks: {
          where: { status: { not: 'CANCELLED' } },
          select: {
            id: true,
            evaluation: { select: { id: true } },
          },
        },
        supervisorEvaluations: {
          orderBy: { updatedAt: 'desc' },
          take: 1,
          select: {
            status: true,
            percentage: true,
            totalAwardedScore: true,
            totalMaxScore: true,
            submittedAt: true,
          },
        },
        supervisorFinalReport: {
          select: {
            status: true,
            completionSummary: true,
            tasksOverview: true,
            attendanceOverview: true,
            strengths: true,
            areasForImprovement: true,
            recommendation: true,
            submittedAt: true,
          },
        },
      },
    }),
    prisma.placement.findMany({
      where: { companyId },
      select: { academicYear: true },
      distinct: ['academicYear'],
    }),
    prisma.companyCapacity.findMany({
      where: {
        companyId,
        ...(query.academicYear ? { academicYear: query.academicYear } : {}),
      },
      orderBy: [{ academicYear: 'desc' }, { createdAt: 'desc' }],
      select: {
        id: true,
        academicYear: true,
        semester: true,
        status: true,
        totalSlots: true,
        remainingSlots: true,
        submittedAt: true,
        approvedAt: true,
      },
    }),
    prisma.industrySupervisorProfile.findMany({
      where: { companyId },
      orderBy: [{ serviceStatus: 'asc' }, { fullName: 'asc' }],
      select: {
        userId: true,
        fullName: true,
        department: true,
        serviceStatus: true,
      },
    }),
    prisma.companyAuditLog.findMany({
      where: { companyId },
      orderBy: { createdAt: 'desc' },
      take: 30,
      include: { actor: { select: { name: true } } },
    }),
    prisma.placementHistory.findMany({
      where: { companyId },
      orderBy: { createdAt: 'desc' },
      take: 30,
      include: { actor: { select: { name: true } } },
    }),
  ]);

  let totalPresentDays = 0;
  let totalLateDays = 0;
  let totalExcusedDays = 0;
  let totalAbsentDays = 0;
  let highAbsenceRiskCount = 0;
  let assignedSupervisorCount = 0;
  let unassignedSupervisorCount = 0;
  let activePlacements = 0;
  let completedPlacements = 0;
  let submittedEvaluationsCount = 0;
  let submittedFinalReportsCount = 0;

  const studentReports: CompanyStudentReportItem[] = placements.map((p) => {
    if (p.status === 'ACTIVE' || p.status === 'ASSIGNED') {
      activePlacements += 1;
    } else if (p.status === 'COMPLETED') {
      completedPlacements += 1;
    }

    if (p.supervisor) {
      assignedSupervisorCount += 1;
    } else {
      unassignedSupervisorCount += 1;
    }

    let present = 0;
    let late = 0;
    let excused = 0;
    let absent = 0;
    for (const att of p.attendances) {
      if (att.status === 'PRESENT') present += 1;
      else if (att.status === 'LATE') late += 1;
      else if (att.status === 'EXCUSED') excused += 1;
      else if (att.status === 'ABSENT') absent += 1;
    }

    totalPresentDays += present;
    totalLateDays += late;
    totalExcusedDays += excused;
    totalAbsentDays += absent;

    const highAbsenceRisk = absent >= ABSENCE_RISK_THRESHOLD;
    if (highAbsenceRisk) {
      highAbsenceRiskCount += 1;
    }

    const totalActiveTasks = p.supervisorTasks.length;
    const evaluatedCount = p.supervisorTasks.filter((t) =>
      Boolean(t.evaluation)
    ).length;

    const latestEval = p.supervisorEvaluations[0] ?? null;
    if (latestEval?.status === 'SUBMITTED') {
      submittedEvaluationsCount += 1;
    }

    if (p.supervisorFinalReport?.status === 'SUBMITTED') {
      submittedFinalReportsCount += 1;
    }

    return {
      placementId: p.id,
      studentId: p.student.id,
      studentIdentifier: p.student.studentProfile?.studentId ?? null,
      studentName: formatPersonName(
        p.student.studentProfile?.firstName,
        p.student.studentProfile?.middleName,
        p.student.studentProfile?.lastName,
        p.student.name
      ),
      department: p.student.studentProfile?.department ?? null,
      academicYear: p.academicYear,
      status: p.status,
      startDate: p.startDate.toISOString(),
      endDate: p.endDate.toISOString(),
      supervisor: p.supervisor
        ? {
            userId: p.supervisor.id,
            fullName:
              p.supervisor.industrySupervisorProfile?.fullName ??
              p.supervisor.name,
            technicalPosition:
              p.supervisor.industrySupervisorProfile?.technicalPosition ?? null,
            department:
              p.supervisor.industrySupervisorProfile?.department ?? null,
          }
        : null,
      attendance: {
        present,
        late,
        excused,
        absent,
        totalRecorded: p.attendances.length,
        highAbsenceRisk,
      },
      tasks: {
        totalActive: totalActiveTasks,
        evaluatedCount,
      },
      evaluation: latestEval
        ? {
            status: latestEval.status,
            percentage: latestEval.percentage,
            totalAwardedScore: latestEval.totalAwardedScore,
            totalMaxScore: latestEval.totalMaxScore,
            submittedAt: latestEval.submittedAt?.toISOString() ?? null,
          }
        : null,
      finalReport: p.supervisorFinalReport
        ? {
            status: p.supervisorFinalReport.status,
            completionSummary: p.supervisorFinalReport.completionSummary,
            tasksOverview: p.supervisorFinalReport.tasksOverview,
            attendanceOverview: p.supervisorFinalReport.attendanceOverview,
            strengths: p.supervisorFinalReport.strengths,
            areasForImprovement: p.supervisorFinalReport.areasForImprovement,
            recommendation: p.supervisorFinalReport.recommendation,
            submittedAt:
              p.supervisorFinalReport.submittedAt?.toISOString() ?? null,
          }
        : null,
    };
  });

  const capacityReports: CompanyCapacityReportItem[] = capacities.map((cap) => {
    const utilizedSlots = Math.max(0, cap.totalSlots - cap.remainingSlots);
    const utilizationPercent =
      cap.totalSlots > 0
        ? Math.round((utilizedSlots / cap.totalSlots) * 100)
        : 0;
    return {
      id: cap.id,
      academicYear: cap.academicYear,
      semester: cap.semester,
      status: cap.status,
      totalSlots: cap.totalSlots,
      remainingSlots: cap.remainingSlots,
      utilizedSlots,
      utilizationPercent,
      submittedAt: cap.submittedAt?.toISOString() ?? null,
      approvedAt: cap.approvedAt?.toISOString() ?? null,
    };
  });

  const approvedCapacities = capacityReports.filter(
    (c) => c.status === 'APPROVED'
  );
  const approvedTotalSlots = approvedCapacities.reduce(
    (acc, c) => acc + c.totalSlots,
    0
  );
  const remainingTotalSlots = approvedCapacities.reduce(
    (acc, c) => acc + c.remainingSlots,
    0
  );

  const totalAttendanceRecords =
    totalPresentDays + totalLateDays + totalExcusedDays + totalAbsentDays;
  const attendanceRatePercent =
    totalAttendanceRecords > 0
      ? Math.round(
          ((totalPresentDays + totalLateDays + totalExcusedDays) /
            totalAttendanceRecords) *
            100
        )
      : null;

  const yearSet = new Set<string>();
  for (const row of allPlacementYears) yearSet.add(row.academicYear);
  for (const row of capacities) yearSet.add(row.academicYear);

  const combinedAudit: CompanyAuditTrailItem[] = [
    ...companyAuditLogs.map((log) => ({
      id: `audit-${log.id}`,
      source: 'COMPANY_AUDIT' as const,
      action: log.action,
      actorName: log.actor?.name ?? null,
      summary:
        log.note?.trim() ||
        (log.changedFields.length > 0
          ? `Updated fields: ${log.changedFields.join(', ')}`
          : log.action),
      createdAt: log.createdAt.toISOString(),
    })),
    ...placementHistories.map((h) => ({
      id: `placement-${h.id}`,
      source: 'PLACEMENT_HISTORY' as const,
      action: h.eventType,
      actorName: h.actor?.name ?? null,
      summary:
        h.note?.trim() ||
        `Placement status: ${h.newStatus}${h.assignedTechnicalArea ? ` (${h.assignedTechnicalArea})` : ''}`,
      createdAt: h.createdAt.toISOString(),
    })),
  ]
    .sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    )
    .slice(0, 40);

  return {
    company,
    summary: {
      totalPlacements: placements.length,
      activePlacements,
      completedPlacements,
      assignedSupervisorCount,
      unassignedSupervisorCount,
      approvedTotalSlots,
      remainingTotalSlots,
      totalPresentDays,
      totalLateDays,
      totalExcusedDays,
      totalAbsentDays,
      attendanceRatePercent,
      highAbsenceRiskCount,
      submittedEvaluationsCount,
      submittedFinalReportsCount,
    },
    filterOptions: {
      academicYears: Array.from(yearSet).sort((a, b) => b.localeCompare(a)),
      supervisors: supervisors.map((sup) => ({
        userId: sup.userId,
        fullName: sup.fullName,
        department: sup.department,
        serviceStatus: sup.serviceStatus,
      })),
    },
    studentReports,
    capacityReports,
    auditTrail: combinedAudit,
  };
}

export async function getCompanyRepSettings(
  actor: AuthenticatedUser
): Promise<CompanyRepSettingsResult> {
  const companyId = requireCompanyRepContext(actor);

  const [user, company, teamMembers] = await Promise.all([
    prisma.user.findUnique({
      where: { id: actor.id },
      include: { companyRepProfile: true },
    }),
    prisma.company.findUnique({
      where: { id: companyId },
      select: {
        id: true,
        name: true,
        industrySector: true,
        partnershipStatus: true,
        verificationStatus: true,
        isProfileCompleted: true,
        verifiedAt: true,
        mouReferenceNumber: true,
        mouStartDate: true,
        mouEndDate: true,
      },
    }),
    prisma.user.findMany({
      where: {
        companyId,
        role: ROLES.COMPANY_REP,
      },
      orderBy: [{ createdAt: 'asc' }],
      include: {
        companyRepProfile: {
          select: {
            jobTitle: true,
            department: true,
            activatedAt: true,
          },
        },
      },
    }),
  ]);

  if (!user || !company) {
    throw new AppError(
      'Company representative account or company record not found.',
      404,
      'NOT_FOUND'
    );
  }

  return {
    account: {
      userId: user.id,
      name: user.name,
      email: user.email,
      identifier: user.identifier,
      role: user.role,
      portalType: user.portalType,
      status: user.status,
      phoneNumber: user.phoneNumber ?? null,
      jobTitle: user.companyRepProfile?.jobTitle ?? null,
      department: user.companyRepProfile?.department ?? null,
      invitedAt: user.companyRepProfile?.invitedAt?.toISOString() ?? null,
      activatedAt: user.companyRepProfile?.activatedAt?.toISOString() ?? null,
      accessExpiresAt: user.accessExpiresAt?.toISOString() ?? null,
    },
    company: {
      id: company.id,
      name: company.name,
      industrySector: company.industrySector,
      partnershipStatus: company.partnershipStatus,
      verificationStatus: company.verificationStatus,
      isProfileCompleted: company.isProfileCompleted,
      verifiedAt: company.verifiedAt?.toISOString() ?? null,
      mouReferenceNumber: company.mouReferenceNumber,
      mouStartDate: company.mouStartDate?.toISOString() ?? null,
      mouEndDate: company.mouEndDate?.toISOString() ?? null,
    },
    teamRepresentatives: teamMembers.map((member) => ({
      userId: member.id,
      name: member.name,
      email: member.email,
      status: member.status,
      phoneNumber: member.phoneNumber ?? null,
      jobTitle: member.companyRepProfile?.jobTitle ?? null,
      department: member.companyRepProfile?.department ?? null,
      activatedAt:
        member.companyRepProfile?.activatedAt?.toISOString() ?? null,
    })),
    security: {
      requiresPasswordChange:
        user.status === USER_STATUSES.PENDING_PASSWORD_CHANGE,
    },
  };
}

export async function updateCompanyRepSettings(
  actor: AuthenticatedUser,
  dto: UpdateCompanyRepSettingsDTO
): Promise<CompanyRepSettingsResult> {
  const companyId = requireCompanyRepContext(actor);

  const existingUser = await prisma.user.findUnique({
    where: { id: actor.id },
    include: { companyRepProfile: true },
  });

  if (!existingUser) {
    throw new AppError(
      'Company representative account not found.',
      404,
      'NOT_FOUND'
    );
  }

  const changedFields: string[] = [];
  if (
    dto.phoneNumber !== undefined &&
    dto.phoneNumber !== existingUser.phoneNumber
  ) {
    changedFields.push('repPhoneNumber');
  }
  if (
    dto.jobTitle !== undefined &&
    dto.jobTitle !== existingUser.companyRepProfile?.jobTitle
  ) {
    changedFields.push('repJobTitle');
  }
  if (
    dto.department !== undefined &&
    dto.department !== existingUser.companyRepProfile?.department
  ) {
    changedFields.push('repDepartment');
  }

  await prisma.$transaction(async (tx) => {
    if (dto.phoneNumber !== undefined) {
      await tx.user.update({
        where: { id: actor.id },
        data: { phoneNumber: dto.phoneNumber },
      });
    }

    if (
      existingUser.companyRepProfile &&
      (dto.jobTitle !== undefined || dto.department !== undefined)
    ) {
      await tx.companyRepProfile.update({
        where: { userId: actor.id },
        data: {
          ...(dto.jobTitle !== undefined ? { jobTitle: dto.jobTitle } : {}),
          ...(dto.department !== undefined
            ? { department: dto.department }
            : {}),
        },
      });
    }

    if (changedFields.length > 0) {
      await tx.companyAuditLog.create({
        data: {
          companyId,
          actorId: actor.id,
          action: 'PROFILE_UPDATED',
          changedFields,
          note: 'Company representative updated contact settings.',
        },
      });
    }
  });

  return getCompanyRepSettings(actor);
}
