import type { Prisma } from '@prisma/client';
import { prisma } from '../../config/prisma';
import {
  USER_STATUSES,
  type PortalType,
  type Role,
  type UserStatus,
} from '../../shared/constants/roles';
import type { PaginationMeta } from '../../shared/types/common.types';
import type { AuthenticatedUser } from '../../shared/types/express';
import { AppError } from '../../shared/utils/AppError';
import {
  getPendingSupervisorTemporaryPassword,
  provisionSupervisorAccountInTx,
  resetSupervisorPasswordInTx,
  setSupervisorAccountStatusInTx,
  syncSupervisorIdentityInTx,
} from '../users';
import type {
  CompanySupervisorDetail,
  CompanySupervisorsListResult,
  CompanySupervisorSummary,
  ProvisionedSupervisorResult,
  SupervisorAssignedPlacementSummary,
  SupervisorServiceStatus,
} from './supervisors.types';
import type {
  ListSupervisorsQueryDTO,
  RegisterSupervisorDTO,
  UpdateSupervisorDTO,
} from './supervisors.validation';

type TxClient = Prisma.TransactionClient;

const SUPERVISOR_INCLUDE = {
  user: {
    select: {
      id: true,
      name: true,
      email: true,
      phoneNumber: true,
      role: true,
      portalType: true,
      status: true,
      supervisedPlacements: {
        orderBy: { createdAt: 'desc' as const },
        select: {
          id: true,
          companyId: true,
          academicYear: true,
          status: true,
          startDate: true,
          endDate: true,
          student: {
            select: {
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
        },
      },
    },
  },
} satisfies Prisma.IndustrySupervisorProfileInclude;

type SupervisorProfileRecord = Prisma.IndustrySupervisorProfileGetPayload<{
  include: typeof SUPERVISOR_INCLUDE;
}>;

function requireRepCompanyId(user: AuthenticatedUser): string {
  if (!user.companyId) {
    throw new AppError(
      'Your account is not associated with a partner company.',
      403,
      'FORBIDDEN'
    );
  }
  return user.companyId;
}

function buildPagination(
  page: number,
  limit: number,
  totalItems: number
): PaginationMeta {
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

function formatStudentName(student: {
  name: string;
  studentProfile: {
    studentId: string;
    firstName: string;
    middleName: string | null;
    lastName: string;
  } | null;
}): string {
  if (!student.studentProfile) {
    return student.name;
  }
  return [
    student.studentProfile.firstName,
    student.studentProfile.middleName,
    student.studentProfile.lastName,
  ]
    .filter(Boolean)
    .join(' ');
}

function mapCompanyPlacements(
  record: SupervisorProfileRecord
): SupervisorAssignedPlacementSummary[] {
  return record.user.supervisedPlacements
    .filter((p) => p.companyId === record.companyId)
    .map((p) => ({
      placementId: p.id,
      studentName: formatStudentName(p.student),
      studentId: p.student.studentProfile?.studentId ?? null,
      academicYear: p.academicYear,
      status: p.status,
      startDate: p.startDate.toISOString(),
      endDate: p.endDate.toISOString(),
    }));
}

function mapSupervisorSummary(
  record: SupervisorProfileRecord
): CompanySupervisorSummary {
  const companyPlacements = record.user.supervisedPlacements.filter(
    (p) => p.companyId === record.companyId
  );
  const activePlacementsCount = companyPlacements.filter(
    (p) => p.status === 'ASSIGNED' || p.status === 'ACTIVE'
  ).length;

  return {
    id: record.id,
    userId: record.userId,
    companyId: record.companyId,
    fullName: record.fullName,
    corporateEmail: record.corporateEmail,
    phoneNumber: record.user.phoneNumber,
    technicalPosition: record.technicalPosition,
    department: record.department,
    serviceStatus: record.serviceStatus as SupervisorServiceStatus,
    accountStatus: record.user.status as UserStatus,
    activePlacementsCount,
    historicalPlacementsCount: companyPlacements.length,
    deactivatedAt: record.deactivatedAt?.toISOString() ?? null,
    reactivatedAt: record.reactivatedAt?.toISOString() ?? null,
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
  };
}

function mapSupervisorDetail(
  record: SupervisorProfileRecord,
  pendingTemporaryPassword: string | null = null
): CompanySupervisorDetail {
  return {
    ...mapSupervisorSummary(record),
    role: record.user.role as Role,
    portalType: record.user.portalType as PortalType,
    pendingTemporaryPassword,
    assignedPlacements: mapCompanyPlacements(record),
  };
}

async function toSupervisorDetailWithPendingCredential(
  record: SupervisorProfileRecord
): Promise<CompanySupervisorDetail> {
  const pendingTemporaryPassword =
    record.user.status === USER_STATUSES.PENDING_PASSWORD_CHANGE
      ? await getPendingSupervisorTemporaryPassword(record.userId)
      : null;

  return mapSupervisorDetail(record, pendingTemporaryPassword);
}

async function assertOwnedSupervisor(
  user: AuthenticatedUser,
  supervisorId: string
): Promise<SupervisorProfileRecord> {
  const companyId = requireRepCompanyId(user);
  const record = await prisma.industrySupervisorProfile.findUnique({
    where: { id: supervisorId },
    include: SUPERVISOR_INCLUDE,
  });

  if (!record) {
    throw new AppError('Industry supervisor not found.', 404, 'NOT_FOUND');
  }

  if (record.companyId !== companyId) {
    throw new AppError(
      'You do not have permission to manage supervisors belonging to another company.',
      403,
      'FORBIDDEN'
    );
  }

  return record;
}

/**
 * FR-05.1 & FR-05.5 (#406, #412): Registers an industry supervisor under the
 * representative's company and delegates account provisioning to the Users/Auth module.
 */
export async function registerMyCompanySupervisor(
  user: AuthenticatedUser,
  dto: RegisterSupervisorDTO
): Promise<ProvisionedSupervisorResult> {
  const companyId = requireRepCompanyId(user);

  const created = await prisma.$transaction(async (tx: TxClient) => {
    const provisioned = await provisionSupervisorAccountInTx(tx, {
      fullName: dto.fullName,
      corporateEmail: dto.corporateEmail,
      phoneNumber: dto.phoneNumber ?? null,
      companyId,
      createdById: user.id,
    });

    const profile = await tx.industrySupervisorProfile.create({
      data: {
        userId: provisioned.user.id,
        companyId,
        fullName: dto.fullName.trim(),
        corporateEmail: provisioned.user.email,
        technicalPosition: dto.technicalPosition.trim(),
        department: dto.department.trim(),
        serviceStatus: 'ACTIVE',
      },
      include: SUPERVISOR_INCLUDE,
    });

    await tx.companyAuditLog.create({
      data: {
        companyId,
        actorId: user.id,
        action: 'PROFILE_UPDATED',
        changedFields: ['industrySupervisors'],
        newValues: {
          supervisorProfileId: profile.id,
          supervisorUserId: provisioned.user.id,
          fullName: profile.fullName,
          corporateEmail: profile.corporateEmail,
          technicalPosition: profile.technicalPosition,
          department: profile.department,
        },
        note: `Registered industry supervisor ${profile.fullName} (${profile.corporateEmail}).`,
      },
    });

    return {
      profile,
      temporaryPassword: provisioned.temporaryPassword,
    };
  });

  return {
    supervisor: mapSupervisorSummary(created.profile),
    provisioning: {
      temporaryPassword: created.temporaryPassword,
      activationRequired: true,
      loginPath: '/login',
    },
  };
}

/**
 * FR-05.2 (#407, #413): Lists supervisors registered under the representative's company
 * with distinct service status and account activation status summaries.
 */
export async function listMyCompanySupervisors(
  user: AuthenticatedUser,
  query: ListSupervisorsQueryDTO
): Promise<CompanySupervisorsListResult> {
  const companyId = requireRepCompanyId(user);
  const search = query.search?.trim();

  const where: Prisma.IndustrySupervisorProfileWhereInput = {
    companyId,
    ...(query.serviceStatus ? { serviceStatus: query.serviceStatus } : {}),
    ...(query.accountStatus ? { user: { status: query.accountStatus } } : {}),
    ...(search
      ? {
          OR: [
            { fullName: { contains: search, mode: 'insensitive' } },
            { corporateEmail: { contains: search, mode: 'insensitive' } },
            { technicalPosition: { contains: search, mode: 'insensitive' } },
            { department: { contains: search, mode: 'insensitive' } },
          ],
        }
      : {}),
  };

  const skip = (query.page - 1) * query.limit;
  const [
    records,
    totalItems,
    totalSupervisors,
    activeServiceCount,
    inactiveServiceCount,
    pendingActivationCount,
  ] = await prisma.$transaction([
    prisma.industrySupervisorProfile.findMany({
      where,
      skip,
      take: query.limit,
      orderBy: [{ createdAt: 'desc' }],
      include: SUPERVISOR_INCLUDE,
    }),
    prisma.industrySupervisorProfile.count({ where }),
    prisma.industrySupervisorProfile.count({ where: { companyId } }),
    prisma.industrySupervisorProfile.count({
      where: { companyId, serviceStatus: 'ACTIVE' },
    }),
    prisma.industrySupervisorProfile.count({
      where: { companyId, serviceStatus: 'INACTIVE' },
    }),
    prisma.industrySupervisorProfile.count({
      where: {
        companyId,
        user: { status: USER_STATUSES.PENDING_PASSWORD_CHANGE },
      },
    }),
  ]);

  return {
    items: records.map(mapSupervisorSummary),
    summary: {
      totalSupervisors,
      activeServiceCount,
      inactiveServiceCount,
      pendingActivationCount,
    },
    pagination: buildPagination(query.page, query.limit, totalItems),
  };
}

/**
 * FR-05.2 (#408, #413, #414): Retrieves a single supervisor belonging to the company.
 */
export async function getMyCompanySupervisorById(
  user: AuthenticatedUser,
  supervisorId: string
): Promise<CompanySupervisorDetail> {
  const record = await assertOwnedSupervisor(user, supervisorId);
  return toSupervisorDetailWithPendingCredential(record);
}

/**
 * FR-05.3 (#409): Updates permitted supervisor profile fields while syncing shared
 * User identity safely and preserving historical student assignments.
 */
export async function updateMyCompanySupervisor(
  user: AuthenticatedUser,
  supervisorId: string,
  dto: UpdateSupervisorDTO
): Promise<CompanySupervisorDetail> {
  const existing = await assertOwnedSupervisor(user, supervisorId);

  const profileUpdates: Prisma.IndustrySupervisorProfileUpdateInput = {};
  const changedFields: string[] = [];
  const previousValues: Record<string, string | null> = {};
  const newValues: Record<string, string | null> = {};

  if (dto.fullName !== undefined && dto.fullName.trim() !== existing.fullName) {
    changedFields.push('fullName');
    previousValues.fullName = existing.fullName;
    newValues.fullName = dto.fullName.trim();
    profileUpdates.fullName = dto.fullName.trim();
  }

  if (
    dto.corporateEmail !== undefined &&
    dto.corporateEmail !== existing.corporateEmail
  ) {
    changedFields.push('corporateEmail');
    previousValues.corporateEmail = existing.corporateEmail;
    newValues.corporateEmail = dto.corporateEmail;
    profileUpdates.corporateEmail = dto.corporateEmail;
  }

  if (
    dto.technicalPosition !== undefined &&
    dto.technicalPosition.trim() !== existing.technicalPosition
  ) {
    changedFields.push('technicalPosition');
    previousValues.technicalPosition = existing.technicalPosition;
    newValues.technicalPosition = dto.technicalPosition.trim();
    profileUpdates.technicalPosition = dto.technicalPosition.trim();
  }

  if (
    dto.department !== undefined &&
    dto.department.trim() !== existing.department
  ) {
    changedFields.push('department');
    previousValues.department = existing.department;
    newValues.department = dto.department.trim();
    profileUpdates.department = dto.department.trim();
  }

  if (
    dto.phoneNumber !== undefined &&
    (dto.phoneNumber ?? null) !== existing.user.phoneNumber
  ) {
    changedFields.push('phoneNumber');
    previousValues.phoneNumber = existing.user.phoneNumber;
    newValues.phoneNumber = dto.phoneNumber ?? null;
  }

  if (changedFields.length === 0) {
    return toSupervisorDetailWithPendingCredential(existing);
  }

  const updated = await prisma.$transaction(async (tx: TxClient) => {
    await syncSupervisorIdentityInTx(tx, {
      userId: existing.userId,
      companyId: existing.companyId,
      ...(dto.fullName !== undefined ? { fullName: dto.fullName } : {}),
      ...(dto.corporateEmail !== undefined
        ? { corporateEmail: dto.corporateEmail }
        : {}),
      ...(dto.phoneNumber !== undefined ? { phoneNumber: dto.phoneNumber } : {}),
    });

    const record = await tx.industrySupervisorProfile.update({
      where: { id: existing.id },
      data: profileUpdates,
      include: SUPERVISOR_INCLUDE,
    });

    await tx.companyAuditLog.create({
      data: {
        companyId: existing.companyId,
        actorId: user.id,
        action: 'PROFILE_UPDATED',
        changedFields,
        previousValues,
        newValues,
        note: `Updated industry supervisor ${record.fullName}.`,
      },
    });

    return record;
  });

  return toSupervisorDetailWithPendingCredential(updated);
}

/**
 * FR-05.4 (#410): Deactivates an industry supervisor from active service and suspends
 * their Auth session/access while preserving all historical placement & supervision records.
 */
export async function deactivateMyCompanySupervisor(
  user: AuthenticatedUser,
  supervisorId: string
): Promise<CompanySupervisorDetail> {
  const existing = await assertOwnedSupervisor(user, supervisorId);

  if (existing.serviceStatus === 'INACTIVE') {
    throw new AppError(
      'This industry supervisor is already deactivated.',
      400,
      'BAD_REQUEST'
    );
  }

  const deactivatedAt = new Date();
  const updated = await prisma.$transaction(async (tx: TxClient) => {
    await setSupervisorAccountStatusInTx(tx, {
      userId: existing.userId,
      companyId: existing.companyId,
      active: false,
    });

    const record = await tx.industrySupervisorProfile.update({
      where: { id: existing.id },
      data: {
        serviceStatus: 'INACTIVE',
        deactivatedAt,
      },
      include: SUPERVISOR_INCLUDE,
    });

    await tx.companyAuditLog.create({
      data: {
        companyId: existing.companyId,
        actorId: user.id,
        action: 'PROFILE_UPDATED',
        changedFields: ['supervisorServiceStatus'],
        previousValues: { serviceStatus: existing.serviceStatus },
        newValues: {
          serviceStatus: 'INACTIVE',
          supervisorProfileId: existing.id,
        },
        note: `Deactivated industry supervisor ${record.fullName}; historical assignments preserved.`,
      },
    });

    return record;
  });

  return toSupervisorDetailWithPendingCredential(updated);
}

/**
 * FR-05.4 (#411): Reactivates a deactivated industry supervisor and restores authorized
 * Auth account status so they can resume active supervision.
 */
export async function reactivateMyCompanySupervisor(
  user: AuthenticatedUser,
  supervisorId: string
): Promise<CompanySupervisorDetail> {
  const existing = await assertOwnedSupervisor(user, supervisorId);

  if (existing.serviceStatus === 'ACTIVE') {
    throw new AppError(
      'This industry supervisor is already active.',
      400,
      'BAD_REQUEST'
    );
  }

  const reactivatedAt = new Date();
  const updated = await prisma.$transaction(async (tx: TxClient) => {
    await setSupervisorAccountStatusInTx(tx, {
      userId: existing.userId,
      companyId: existing.companyId,
      active: true,
    });

    const record = await tx.industrySupervisorProfile.update({
      where: { id: existing.id },
      data: {
        serviceStatus: 'ACTIVE',
        reactivatedAt,
      },
      include: SUPERVISOR_INCLUDE,
    });

    await tx.companyAuditLog.create({
      data: {
        companyId: existing.companyId,
        actorId: user.id,
        action: 'PROFILE_UPDATED',
        changedFields: ['supervisorServiceStatus'],
        previousValues: { serviceStatus: existing.serviceStatus },
        newValues: {
          serviceStatus: 'ACTIVE',
          supervisorProfileId: existing.id,
        },
        note: `Reactivated industry supervisor ${record.fullName}.`,
      },
    });

    return record;
  });

  return toSupervisorDetailWithPendingCredential(updated);
}

/**
 * FR-05: Generates a fresh random temporary password for an active industry supervisor
 * owned by the representative's company and marks the account as PENDING_PASSWORD_CHANGE.
 */
export async function resetMyCompanySupervisorPassword(
  user: AuthenticatedUser,
  supervisorId: string
): Promise<CompanySupervisorDetail> {
  const existing = await assertOwnedSupervisor(user, supervisorId);

  if (existing.serviceStatus !== 'ACTIVE') {
    throw new AppError(
      'Deactivated supervisors must be reactivated before resetting their password.',
      400,
      'BAD_REQUEST'
    );
  }

  const result = await prisma.$transaction(async (tx: TxClient) => {
    const resetInfo = await resetSupervisorPasswordInTx(tx, {
      userId: existing.userId,
      companyId: existing.companyId,
    });

    const record = await tx.industrySupervisorProfile.findUniqueOrThrow({
      where: { id: existing.id },
      include: SUPERVISOR_INCLUDE,
    });

    await tx.companyAuditLog.create({
      data: {
        companyId: existing.companyId,
        actorId: user.id,
        action: 'PROFILE_UPDATED',
        changedFields: ['supervisorPassword'],
        note: `Reset temporary password for industry supervisor ${record.fullName} (${record.corporateEmail}).`,
      },
    });

    return { record, temporaryPassword: resetInfo.temporaryPassword };
  });

  return mapSupervisorDetail(result.record, result.temporaryPassword);
}

/**
 * FR-05 -> FR-06 Boundary Helper: Lists only ACTIVE supervisors eligible to receive
 * new student placements for a given company.
 */
export async function listEligibleActiveSupervisorsForCompany(
  companyId: string
): Promise<CompanySupervisorSummary[]> {
  const records = await prisma.industrySupervisorProfile.findMany({
    where: {
      companyId,
      serviceStatus: 'ACTIVE',
      user: {
        status: { not: USER_STATUSES.INACTIVE },
      },
    },
    orderBy: [{ fullName: 'asc' }],
    include: SUPERVISOR_INCLUDE,
  });

  return records.map(mapSupervisorSummary);
}

/**
 * FR-05 -> FR-06 Boundary Guard: Rejects student assignment to a supervisor who is
 * deactivated, inactive, or belongs to a different company.
 */
export async function assertSupervisorEligibleForAssignment(
  companyId: string,
  supervisorUserId: string
): Promise<CompanySupervisorSummary> {
  const record = await prisma.industrySupervisorProfile.findUnique({
    where: { userId: supervisorUserId },
    include: SUPERVISOR_INCLUDE,
  });

  if (!record || record.companyId !== companyId) {
    throw new AppError(
      'Selected supervisor does not belong to this partner company.',
      403,
      'FORBIDDEN'
    );
  }

  if (
    record.serviceStatus !== 'ACTIVE' ||
    record.user.status === USER_STATUSES.INACTIVE
  ) {
    throw new AppError(
      'Deactivated or inactive supervisors cannot receive new student assignments.',
      400,
      'BAD_REQUEST'
    );
  }

  return mapSupervisorSummary(record);
}
