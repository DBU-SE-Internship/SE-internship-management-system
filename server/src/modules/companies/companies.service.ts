import { hashPassword } from 'better-auth/crypto';
import { randomUUID } from 'node:crypto';
import type { Prisma } from '@prisma/client';
import { env } from '../../config/env';
import { prisma } from '../../config/prisma';
import {
  PORTAL_TYPES,
  ROLES,
  USER_STATUSES,
  type PortalType,
  type Role,
  type UserStatus,
} from '../../shared/constants/roles';
import type { PaginationMeta } from '../../shared/types/common.types';
import type { AuthenticatedUser } from '../../shared/types/express';
import { AppError } from '../../shared/utils/AppError';
import type {
  CompanyInvitationPayload,
  CompanyOnboardingStatus,
  CompanySummary,
  CompanyVerificationStatus,
  CreateCompanyRepProfileAndAuditInput,
  PartnershipStatus,
  PartnershipValidationResult,
  ProvisionedCompanyRepResult,
  TxClient,
} from './companies.types';
import type {
  ListCompaniesQueryDTO,
  RegisterExistingCompanyRepDTO,
  UpdatePartnershipVerificationDTO,
} from './companies.validation';

const DEFAULT_COMPANY_REP_PASSWORD = 'Company@1234';

/**
 * Builds the standardized Company Representative invitation payload (#349).
 * Exported via `modules/companies/index.ts` so `users` and `companies` share one format.
 */
export function buildCompanyRepInvitationPayload(input: {
  recipientEmail: string;
  recipientName: string;
  companyName: string;
  invitedAt: Date;
}): CompanyInvitationPayload {
  const loginUrl = `${env.CLIENT_URL.replace(/\/$/, '')}/partner/login`;
  return {
    loginUrl,
    invitedAt: input.invitedAt.toISOString(),
    status: 'SENT',
    deliveryMethod: 'PORTAL_CREDENTIALS',
    recipientEmail: input.recipientEmail,
    recipientName: input.recipientName,
    companyName: input.companyName,
    instructions: `Sign in at ${loginUrl} using your corporate email and temporary password, then set a new password to activate your account.`,
  };
}

/**
 * Public transactional helper exported via `modules/companies/index.ts`.
 * Creates the CompanyRepProfile record and logs REP_INVITED in CompanyAuditLog.
 */
export async function createCompanyRepProfileAndAuditInTx(
  tx: TxClient,
  input: CreateCompanyRepProfileAndAuditInput
): Promise<{ invitedAt: Date }> {
  const invitedAt = new Date();

  await tx.companyRepProfile.create({
    data: {
      userId: input.userId,
      firstName: input.firstName,
      middleName: input.middleName,
      lastName: input.lastName,
      jobTitle: input.jobTitle,
      department: input.department,
      invitedAt,
    },
  });

  await tx.companyAuditLog.create({
    data: {
      companyId: input.companyId,
      actorId: input.actorId,
      action: 'REP_INVITED',
      changedFields: ['companyRep', 'invitedAt'],
      newValues: {
        userId: input.userId,
        email: input.email,
        firstName: input.firstName,
        middleName: input.middleName ?? null,
        lastName: input.lastName,
        jobTitle: input.jobTitle ?? null,
        department: input.department ?? null,
        ...(input.companyName ? { companyName: input.companyName } : {}),
        ...(input.tinNumber ? { tinNumber: input.tinNumber } : {}),
        invitedAt: invitedAt.toISOString(),
      },
      note: 'Company Representative provisioned and invited by Department Head.',
    },
  });

  return { invitedAt };
}

/**
 * Pure validator evaluating whether a company's partnership is approved, active,
 * and within its MoU validity window (#348).
 */
export function evaluatePartnershipValidity(company: {
  id: string;
  name: string;
  partnershipStatus: string;
  verificationStatus: string;
  mouStartDate: Date | null;
  mouEndDate: Date | null;
}): PartnershipValidationResult {
  const now = Date.now();
  const reasons: string[] = [];

  if (company.partnershipStatus !== 'ACTIVE') {
    reasons.push(
      `Partnership status is ${company.partnershipStatus}; an ACTIVE partnership is required.`
    );
  }

  const isMouNotStarted = Boolean(
    company.mouStartDate && company.mouStartDate.getTime() > now
  );
  if (isMouNotStarted && company.mouStartDate) {
    reasons.push(
      `Partnership MoU is not active until ${company.mouStartDate.toISOString().split('T')[0]}.`
    );
  }

  const isMouExpired = Boolean(
    company.mouEndDate && company.mouEndDate.getTime() < now
  );
  if (isMouExpired && company.mouEndDate) {
    reasons.push(
      `Partnership MoU expired on ${company.mouEndDate.toISOString().split('T')[0]}.`
    );
  }

  return {
    isValid: reasons.length === 0,
    companyId: company.id,
    companyName: company.name,
    partnershipStatus: company.partnershipStatus as PartnershipStatus,
    verificationStatus: company.verificationStatus as CompanyVerificationStatus,
    isMouExpired,
    isMouNotStarted,
    reasons,
  };
}

/**
 * Public partnership verification check exported via `modules/companies/index.ts` (#348).
 */
export async function validateVerifiedCompanyPartnership(
  companyId: string
): Promise<PartnershipValidationResult> {
  const company = await prisma.company.findUnique({
    where: { id: companyId },
    select: {
      id: true,
      name: true,
      partnershipStatus: true,
      verificationStatus: true,
      mouStartDate: true,
      mouEndDate: true,
    },
  });

  if (!company) {
    throw new AppError('Partner company not found.', 404, 'NOT_FOUND');
  }

  return evaluatePartnershipValidity(company);
}

/**
 * Enforces that a company has an approved, active, non-expired partnership (#348).
 */
export async function assertVerifiedCompanyPartnership(
  companyId: string
): Promise<PartnershipValidationResult> {
  const result = await validateVerifiedCompanyPartnership(companyId);
  if (!result.isValid) {
    throw new AppError(
      `Company "${result.companyName}" does not have an active verified partnership: ${result.reasons.join(' ')}`,
      403,
      'FORBIDDEN'
    );
  }
  return result;
}

/**
 * Records first-time activation timestamp & audit entry when a COMPANY_REP
 * completes first-time password setup (#350). Exported via `companies/index.ts`.
 */
export async function markCompanyRepActivatedIfApplicable(
  userId: string
): Promise<void> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      role: true,
      companyId: true,
      companyRepProfile: {
        select: { id: true, activatedAt: true },
      },
    },
  });

  if (!user || user.role !== ROLES.COMPANY_REP || !user.companyId) {
    return;
  }

  if (user.companyRepProfile?.activatedAt) {
    return;
  }

  const activatedAt = new Date();

  await prisma.$transaction(async (tx: TxClient) => {
    if (user.companyRepProfile) {
      await tx.companyRepProfile.update({
        where: { id: user.companyRepProfile.id },
        data: { activatedAt },
      });
    }

    await tx.companyAuditLog.create({
      data: {
        companyId: user.companyId!,
        actorId: user.id,
        action: 'REP_ACTIVATED',
        changedFields: ['status', 'activatedAt'],
        previousValues: { status: USER_STATUSES.PENDING_PASSWORD_CHANGE },
        newValues: {
          status: USER_STATUSES.ACTIVE,
          activatedAt: activatedAt.toISOString(),
        },
        note: 'Company Representative activated account via first-time password setup.',
      },
    });
  });
}

export async function listCompaniesForDepartmentHead(
  query: ListCompaniesQueryDTO
): Promise<{ items: CompanySummary[]; pagination: PaginationMeta }> {
  const where: Prisma.CompanyWhereInput = {
    ...(query.partnershipStatus ? { partnershipStatus: query.partnershipStatus } : {}),
    ...(query.verificationStatus ? { verificationStatus: query.verificationStatus } : {}),
    ...(query.search
      ? {
          OR: [
            { name: { contains: query.search, mode: 'insensitive' } },
            { tinNumber: { contains: query.search, mode: 'insensitive' } },
            { industrySector: { contains: query.search, mode: 'insensitive' } },
            { city: { contains: query.search, mode: 'insensitive' } },
          ],
        }
      : {}),
  };

  const skip = (query.page - 1) * query.limit;

  const [companies, totalItems] = await prisma.$transaction([
    prisma.company.findMany({
      where,
      skip,
      take: query.limit,
      orderBy: { createdAt: 'desc' },
      include: {
        _count: {
          select: { members: true },
        },
      },
    }),
    prisma.company.count({ where }),
  ]);

  const totalPages = Math.max(1, Math.ceil(totalItems / query.limit));

  return {
    items: companies.map((company) => ({
      id: company.id,
      name: company.name,
      industrySector: company.industrySector,
      tinNumber: company.tinNumber,
      city: company.city,
      region: company.region,
      address: company.address,
      website: company.website,
      contactEmail: company.contactEmail,
      contactPhone: company.contactPhone,
      partnershipStatus: company.partnershipStatus as PartnershipStatus,
      verificationStatus: company.verificationStatus as CompanyVerificationStatus,
      isProfileCompleted: company.isProfileCompleted,
      mouReferenceNumber: company.mouReferenceNumber,
      mouStartDate: company.mouStartDate?.toISOString() ?? null,
      mouEndDate: company.mouEndDate?.toISOString() ?? null,
      createdAt: company.createdAt.toISOString(),
      _count: company._count,
    })),
    pagination: {
      page: query.page,
      limit: query.limit,
      totalItems,
      totalPages,
      hasNextPage: query.page < totalPages,
      hasPrevPage: query.page > 1,
    },
  };
}

export async function registerRepresentativeForExistingCompany(
  companyId: string,
  dto: RegisterExistingCompanyRepDTO,
  createdById: string
): Promise<ProvisionedCompanyRepResult> {
  const validation = await assertVerifiedCompanyPartnership(companyId);

  const existingUser = await prisma.user.findUnique({
    where: { email: dto.repEmail },
    select: { id: true },
  });

  if (existingUser) {
    throw new AppError(
      `An account with email "${dto.repEmail}" already exists.`,
      409,
      'CONFLICT'
    );
  }

  const passwordHash = await hashPassword(DEFAULT_COMPANY_REP_PASSWORD);
  const fullName = [dto.repFirstName, dto.repMiddleName, dto.repLastName]
    .filter(Boolean)
    .join(' ');

  const result = await prisma.$transaction(async (tx: TxClient) => {
    const representative = await tx.user.create({
      data: {
        name: fullName,
        identifier: `COMPANY_REP-${randomUUID()}`,
        email: dto.repEmail,
        phoneNumber: dto.repPhoneNumber,
        role: ROLES.COMPANY_REP,
        portalType: PORTAL_TYPES.OUTSIDER,
        status: USER_STATUSES.PENDING_PASSWORD_CHANGE,
        emailVerified: true,
        companyId: validation.companyId,
        createdById,
      },
    });

    await tx.account.create({
      data: {
        accountId: representative.id,
        providerId: 'credential',
        userId: representative.id,
        password: passwordHash,
      },
    });

    const { invitedAt } = await createCompanyRepProfileAndAuditInTx(tx, {
      companyId: validation.companyId,
      userId: representative.id,
      actorId: createdById,
      firstName: dto.repFirstName,
      middleName: dto.repMiddleName,
      lastName: dto.repLastName,
      email: dto.repEmail,
      jobTitle: dto.repJobTitle,
      department: dto.repDepartment,
      companyName: validation.companyName,
    });

    return { representative, invitedAt };
  });

  const invitation = buildCompanyRepInvitationPayload({
    recipientEmail: result.representative.email,
    recipientName: fullName,
    companyName: validation.companyName,
    invitedAt: result.invitedAt,
  });

  return {
    company: {
      id: validation.companyId,
      name: validation.companyName,
      partnershipStatus: validation.partnershipStatus,
      verificationStatus: validation.verificationStatus,
    },
    representative: {
      id: result.representative.id,
      name: fullName,
      email: result.representative.email,
      role: result.representative.role as Role,
      portalType: result.representative.portalType as PortalType,
      status: result.representative.status as UserStatus,
      jobTitle: dto.repJobTitle ?? null,
      department: dto.repDepartment ?? null,
      invitedAt: result.invitedAt.toISOString(),
      temporaryPassword: DEFAULT_COMPANY_REP_PASSWORD,
      createdAt: result.representative.createdAt.toISOString(),
    },
    invitation,
  };
}

export async function resendCompanyRepInvitation(
  companyId: string,
  userId: string,
  actorId: string
): Promise<{
  invitation: CompanyInvitationPayload;
  temporaryPassword: string;
}> {
  const validation = await assertVerifiedCompanyPartnership(companyId);

  const rep = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      status: true,
      companyId: true,
      companyRepProfile: { select: { id: true } },
    },
  });

  if (!rep || rep.companyId !== companyId || rep.role !== ROLES.COMPANY_REP) {
    throw new AppError(
      'Company representative not found for this company.',
      404,
      'NOT_FOUND'
    );
  }

  if (rep.status !== USER_STATUSES.PENDING_PASSWORD_CHANGE) {
    throw new AppError(
      'This representative account is already activated.',
      400,
      'BAD_REQUEST'
    );
  }

  const invitedAt = new Date();

  await prisma.$transaction(async (tx: TxClient) => {
    if (rep.companyRepProfile) {
      await tx.companyRepProfile.update({
        where: { id: rep.companyRepProfile.id },
        data: { invitedAt },
      });
    }

    await tx.companyAuditLog.create({
      data: {
        companyId,
        actorId,
        action: 'REP_INVITED',
        changedFields: ['invitedAt'],
        newValues: {
          userId: rep.id,
          email: rep.email,
          invitedAt: invitedAt.toISOString(),
          resent: true,
        },
        note: 'Company Representative account invitation re-issued by Department Head.',
      },
    });
  });

  return {
    invitation: buildCompanyRepInvitationPayload({
      recipientEmail: rep.email,
      recipientName: rep.name,
      companyName: validation.companyName,
      invitedAt,
    }),
    temporaryPassword: DEFAULT_COMPANY_REP_PASSWORD,
  };
}

export async function updateCompanyPartnershipAndVerification(
  companyId: string,
  dto: UpdatePartnershipVerificationDTO,
  actorId: string
): Promise<CompanySummary> {
  const existing = await prisma.company.findUnique({
    where: { id: companyId },
  });

  if (!existing) {
    throw new AppError('Partner company not found.', 404, 'NOT_FOUND');
  }

  const effectiveStart = dto.mouStartDate
    ? new Date(dto.mouStartDate)
    : existing.mouStartDate;
  const effectiveEnd = dto.mouEndDate
    ? new Date(dto.mouEndDate)
    : existing.mouEndDate;

  if (effectiveStart && effectiveEnd && effectiveEnd <= effectiveStart) {
    throw new AppError(
      'MoU end date must be after MoU start date.',
      400,
      'VALIDATION_ERROR'
    );
  }

  const updated = await prisma.$transaction(async (tx: TxClient) => {
    const verificationChanged =
      dto.verificationStatus !== undefined &&
      dto.verificationStatus !== existing.verificationStatus;
    const partnershipChanged =
      dto.partnershipStatus !== undefined &&
      dto.partnershipStatus !== existing.partnershipStatus;

    const company = await tx.company.update({
      where: { id: companyId },
      data: {
        ...(dto.partnershipStatus !== undefined
          ? { partnershipStatus: dto.partnershipStatus }
          : {}),
        ...(dto.verificationStatus !== undefined
          ? {
              verificationStatus: dto.verificationStatus,
              verifiedById:
                dto.verificationStatus === 'VERIFIED' ? actorId : existing.verifiedById,
              verifiedAt:
                dto.verificationStatus === 'VERIFIED'
                  ? new Date()
                  : dto.verificationStatus === 'UNVERIFIED' ||
                      dto.verificationStatus === 'REJECTED'
                    ? null
                    : existing.verifiedAt,
            }
          : {}),
        ...(dto.verificationNote !== undefined
          ? { verificationNote: dto.verificationNote }
          : {}),
        ...(dto.mouReferenceNumber !== undefined
          ? { mouReferenceNumber: dto.mouReferenceNumber }
          : {}),
        ...(dto.mouStartDate !== undefined
          ? { mouStartDate: new Date(dto.mouStartDate) }
          : {}),
        ...(dto.mouEndDate !== undefined
          ? { mouEndDate: new Date(dto.mouEndDate) }
          : {}),
        ...(dto.mouFileUrl !== undefined ? { mouFileUrl: dto.mouFileUrl } : {}),
      },
    });

    if (partnershipChanged || dto.mouReferenceNumber || dto.mouStartDate || dto.mouEndDate) {
      await tx.companyAuditLog.create({
        data: {
          companyId,
          actorId,
          action: 'PARTNERSHIP_STATUS_CHANGED',
          changedFields: [
            ...(partnershipChanged ? ['partnershipStatus'] : []),
            ...(dto.mouReferenceNumber ? ['mouReferenceNumber'] : []),
            ...(dto.mouStartDate ? ['mouStartDate'] : []),
            ...(dto.mouEndDate ? ['mouEndDate'] : []),
          ],
          previousValues: {
            partnershipStatus: existing.partnershipStatus,
            mouReferenceNumber: existing.mouReferenceNumber,
            mouStartDate: existing.mouStartDate?.toISOString() ?? null,
            mouEndDate: existing.mouEndDate?.toISOString() ?? null,
          },
          newValues: {
            partnershipStatus: company.partnershipStatus,
            mouReferenceNumber: company.mouReferenceNumber,
            mouStartDate: company.mouStartDate?.toISOString() ?? null,
            mouEndDate: company.mouEndDate?.toISOString() ?? null,
          },
          note: dto.verificationNote ?? 'Partnership record updated by Department Head.',
        },
      });
    }

    if (verificationChanged) {
      await tx.companyAuditLog.create({
        data: {
          companyId,
          actorId,
          action: 'VERIFICATION_STATUS_CHANGED',
          changedFields: ['verificationStatus', 'verificationNote'],
          previousValues: {
            verificationStatus: existing.verificationStatus,
            verificationNote: existing.verificationNote,
          },
          newValues: {
            verificationStatus: company.verificationStatus,
            verificationNote: company.verificationNote,
          },
          note: dto.verificationNote ?? 'Company verification status updated by Department Head.',
        },
      });
    }

    return company;
  });

  return {
    id: updated.id,
    name: updated.name,
    industrySector: updated.industrySector,
    tinNumber: updated.tinNumber,
    city: updated.city,
    region: updated.region,
    address: updated.address,
    website: updated.website,
    contactEmail: updated.contactEmail,
    contactPhone: updated.contactPhone,
    partnershipStatus: updated.partnershipStatus as PartnershipStatus,
    verificationStatus: updated.verificationStatus as CompanyVerificationStatus,
    isProfileCompleted: updated.isProfileCompleted,
    mouReferenceNumber: updated.mouReferenceNumber,
    mouStartDate: updated.mouStartDate?.toISOString() ?? null,
    mouEndDate: updated.mouEndDate?.toISOString() ?? null,
    createdAt: updated.createdAt.toISOString(),
  };
}

export async function getCompanyOnboardingStatus(
  user: AuthenticatedUser
): Promise<CompanyOnboardingStatus> {
  if (!user.companyId) {
    throw new AppError(
      'Your account is not associated with a partner company.',
      403,
      'FORBIDDEN'
    );
  }

  const [company, repProfile] = await Promise.all([
    prisma.company.findUnique({
      where: { id: user.companyId },
      select: {
        id: true,
        name: true,
        isProfileCompleted: true,
        profileCompletedAt: true,
        partnershipStatus: true,
        verificationStatus: true,
        mouStartDate: true,
        mouEndDate: true,
      },
    }),
    prisma.companyRepProfile.findUnique({
      where: { userId: user.id },
      select: { invitedAt: true, activatedAt: true },
    }),
  ]);

  if (!company) {
    throw new AppError('Associated partner company not found.', 404, 'NOT_FOUND');
  }

  const partnershipValidation = evaluatePartnershipValidity(company);
  const blockingReasons: string[] = [];

  if (user.status !== USER_STATUSES.ACTIVE) {
    blockingReasons.push('First-time account activation (password setup) is required.');
  }
  if (!company.isProfileCompleted) {
    blockingReasons.push('Company profile completion is required.');
  }
  if (!partnershipValidation.isValid) {
    blockingReasons.push(...partnershipValidation.reasons);
  }
  if (company.verificationStatus !== 'VERIFIED') {
    blockingReasons.push(
      `Company profile verification status is ${company.verificationStatus}; Department Head verification is required.`
    );
  }

  let nextRequiredStep: CompanyOnboardingStatus['nextRequiredStep'] = 'READY';
  if (user.status !== USER_STATUSES.ACTIVE) {
    nextRequiredStep = 'ACTIVATE_ACCOUNT';
  } else if (!company.isProfileCompleted) {
    nextRequiredStep = 'COMPLETE_PROFILE';
  } else if (
    !partnershipValidation.isValid ||
    company.verificationStatus !== 'VERIFIED'
  ) {
    nextRequiredStep = 'AWAIT_VERIFICATION';
  }

  return {
    userStatus: user.status,
    activatedAt: repProfile?.activatedAt?.toISOString() ?? null,
    invitedAt: repProfile?.invitedAt?.toISOString() ?? null,
    companyId: company.id,
    companyName: company.name,
    isProfileCompleted: company.isProfileCompleted,
    profileCompletedAt: company.profileCompletedAt?.toISOString() ?? null,
    partnershipStatus: company.partnershipStatus as PartnershipStatus,
    verificationStatus: company.verificationStatus as CompanyVerificationStatus,
    canAccessInternshipFeatures: blockingReasons.length === 0,
    blockingReasons,
    nextRequiredStep,
  };
}
