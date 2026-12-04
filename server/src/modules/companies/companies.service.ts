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
  CompanyProfileDetail,
  CompanySummary,
  CompanyVerificationStatus,
  CompanyVerificationStatusDetail,
  CreateCompanyRepProfileAndAuditInput,
  PartnershipStatus,
  PartnershipValidationResult,
  ProvisionedCompanyRepResult,
  TxClient,
} from './companies.types';
import type {
  CompleteCompanyProfileDTO,
  ListCompaniesQueryDTO,
  RegisterExistingCompanyRepDTO,
  UpdateCompanyProfileDTO,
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

function evaluateCompanyAccessEligibility(
  userStatus: UserStatus,
  company: {
    id: string;
    name: string;
    isProfileCompleted: boolean;
    partnershipStatus: string;
    verificationStatus: string;
    mouStartDate: Date | null;
    mouEndDate: Date | null;
  }
): {
  partnershipValidation: PartnershipValidationResult;
  blockingReasons: string[];
  canAccessInternshipFeatures: boolean;
} {
  const partnershipValidation = evaluatePartnershipValidity(company);
  const blockingReasons: string[] = [];

  if (userStatus !== USER_STATUSES.ACTIVE) {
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

  return {
    partnershipValidation,
    blockingReasons,
    canAccessInternshipFeatures: blockingReasons.length === 0,
  };
}

function mapCompanyToProfileDetail(
  company: {
    id: string;
    name: string;
    industrySector: string;
    tinNumber: string | null;
    city: string | null;
    region: string | null;
    address: string;
    website: string | null;
    contactEmail: string | null;
    contactPhone: string | null;
    description: string | null;
    companySize: string | null;
    isProfileCompleted: boolean;
    profileCompletedAt: Date | null;
    partnershipStatus: string;
    verificationStatus: string;
    verifiedAt: Date | null;
    verificationNote: string | null;
    mouReferenceNumber: string | null;
    mouStartDate: Date | null;
    mouEndDate: Date | null;
    mouFileUrl: string | null;
    createdAt: Date;
    updatedAt: Date;
  },
  repUser?: {
    id: string;
    name: string;
    email: string;
    phoneNumber: string | null;
    status: string;
    companyRepProfile: {
      firstName: string;
      middleName: string | null;
      lastName: string;
      jobTitle: string | null;
      department: string | null;
      invitedAt: Date | null;
      activatedAt: Date | null;
    } | null;
  } | null
): CompanyProfileDetail {
  return {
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
    description: company.description,
    companySize: company.companySize,
    isProfileCompleted: company.isProfileCompleted,
    profileCompletedAt: company.profileCompletedAt?.toISOString() ?? null,
    partnershipStatus: company.partnershipStatus as PartnershipStatus,
    verificationStatus: company.verificationStatus as CompanyVerificationStatus,
    verifiedAt: company.verifiedAt?.toISOString() ?? null,
    verificationNote: company.verificationNote,
    mouReferenceNumber: company.mouReferenceNumber,
    mouStartDate: company.mouStartDate?.toISOString() ?? null,
    mouEndDate: company.mouEndDate?.toISOString() ?? null,
    mouFileUrl: company.mouFileUrl,
    createdAt: company.createdAt.toISOString(),
    updatedAt: company.updatedAt.toISOString(),
    ...(repUser
      ? {
          representative: {
            id: repUser.id,
            name: repUser.name,
            email: repUser.email,
            phoneNumber: repUser.phoneNumber,
            status: repUser.status as UserStatus,
            firstName: repUser.companyRepProfile?.firstName ?? null,
            middleName: repUser.companyRepProfile?.middleName ?? null,
            lastName: repUser.companyRepProfile?.lastName ?? null,
            jobTitle: repUser.companyRepProfile?.jobTitle ?? null,
            department: repUser.companyRepProfile?.department ?? null,
            invitedAt: repUser.companyRepProfile?.invitedAt?.toISOString() ?? null,
            activatedAt: repUser.companyRepProfile?.activatedAt?.toISOString() ?? null,
          },
        }
      : {}),
  };
}

function assertRepUserHasActiveCompanyMembership(user: AuthenticatedUser): string {
  if (!user.companyId) {
    throw new AppError(
      'Your account is not associated with a partner company.',
      403,
      'FORBIDDEN'
    );
  }
  if (user.status !== USER_STATUSES.ACTIVE) {
    throw new AppError(
      'First-time account activation (password setup) is required before managing company profiles.',
      403,
      'FORBIDDEN'
    );
  }
  return user.companyId;
}

async function assertUniqueCompanyIdentity(
  excludeCompanyId: string,
  name?: string,
  tinNumber?: string
): Promise<void> {
  const orConditions: Prisma.CompanyWhereInput[] = [];
  if (name) orConditions.push({ name });
  if (tinNumber) orConditions.push({ tinNumber });

  if (orConditions.length === 0) return;

  const conflict = await prisma.company.findFirst({
    where: {
      id: { not: excludeCompanyId },
      OR: orConditions,
    },
    select: { name: true, tinNumber: true },
  });

  if (conflict) {
    const duplicateField =
      tinNumber && conflict.tinNumber === tinNumber
        ? 'TIN / business registration number'
        : 'company name';
    throw new AppError(
      `Another company with this ${duplicateField} is already registered.`,
      409,
      'CONFLICT'
    );
  }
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

  const { partnershipValidation, blockingReasons, canAccessInternshipFeatures } =
    evaluateCompanyAccessEligibility(user.status, company);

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
    canAccessInternshipFeatures,
    blockingReasons,
    nextRequiredStep,
  };
}

/**
 * Retrieves the authenticated Company Representative's own company profile (#352).
 */
export async function getMyCompanyProfile(
  user: AuthenticatedUser
): Promise<CompanyProfileDetail> {
  if (!user.companyId) {
    throw new AppError(
      'Your account is not associated with a partner company.',
      403,
      'FORBIDDEN'
    );
  }

  const [company, repUser] = await Promise.all([
    prisma.company.findUnique({ where: { id: user.companyId } }),
    prisma.user.findUnique({
      where: { id: user.id },
      select: {
        id: true,
        name: true,
        email: true,
        phoneNumber: true,
        status: true,
        companyRepProfile: {
          select: {
            firstName: true,
            middleName: true,
            lastName: true,
            jobTitle: true,
            department: true,
            invitedAt: true,
            activatedAt: true,
          },
        },
      },
    }),
  ]);

  if (!company) {
    throw new AppError('Associated partner company not found.', 404, 'NOT_FOUND');
  }

  return mapCompanyToProfileDetail(company, repUser);
}

/**
 * Retrieves a company profile by ID with strict tenant isolation (#352, #355).
 * Department Head may view any company; Company Rep may only view their own company.
 */
export async function getCompanyProfileById(
  companyId: string,
  user: AuthenticatedUser
): Promise<CompanyProfileDetail> {
  if (user.role === ROLES.COMPANY_REP && user.companyId !== companyId) {
    throw new AppError(
      "You do not have permission to access another company's profile.",
      403,
      'FORBIDDEN'
    );
  }

  const company = await prisma.company.findUnique({
    where: { id: companyId },
  });

  if (!company) {
    throw new AppError('Partner company not found.', 404, 'NOT_FOUND');
  }

  return mapCompanyToProfileDetail(company);
}

/**
 * Completes the company profile for the first time (#351).
 * Distinguishes profile completion from verification (never auto-verifies).
 */
export async function completeMyCompanyProfile(
  user: AuthenticatedUser,
  dto: CompleteCompanyProfileDTO
): Promise<CompanyProfileDetail> {
  const companyId = assertRepUserHasActiveCompanyMembership(user);

  const existing = await prisma.company.findUnique({
    where: { id: companyId },
  });

  if (!existing) {
    throw new AppError('Associated partner company not found.', 404, 'NOT_FOUND');
  }

  if (existing.isProfileCompleted) {
    throw new AppError(
      'Company profile has already been completed. Use the profile update endpoint to edit details.',
      409,
      'CONFLICT'
    );
  }

  await assertUniqueCompanyIdentity(companyId, dto.name, dto.tinNumber);

  const completedAt = new Date();
  const nextVerificationStatus: CompanyVerificationStatus =
    existing.verificationStatus === 'VERIFIED'
      ? 'VERIFIED'
      : 'PENDING_VERIFICATION';

  const result = await prisma.$transaction(async (tx: TxClient) => {
    const updatedCompany = await tx.company.update({
      where: { id: companyId },
      data: {
        name: dto.name,
        tinNumber: dto.tinNumber,
        industrySector: dto.industrySector,
        city: dto.city,
        region: dto.region,
        address: dto.address,
        website: dto.website,
        contactEmail: dto.contactEmail,
        contactPhone: dto.contactPhone,
        ...(dto.description !== undefined ? { description: dto.description } : {}),
        ...(dto.companySize !== undefined ? { companySize: dto.companySize } : {}),
        isProfileCompleted: true,
        profileCompletedAt: completedAt,
        verificationStatus: nextVerificationStatus,
      },
    });

    if (dto.repPhoneNumber !== undefined) {
      await tx.user.update({
        where: { id: user.id },
        data: { phoneNumber: dto.repPhoneNumber },
      });
    }

    const existingRepProfile = await tx.companyRepProfile.findUnique({
      where: { userId: user.id },
      select: { id: true },
    });

    if (existingRepProfile) {
      await tx.companyRepProfile.update({
        where: { id: existingRepProfile.id },
        data: {
          ...(dto.repJobTitle !== undefined ? { jobTitle: dto.repJobTitle } : {}),
          ...(dto.repDepartment !== undefined
            ? { department: dto.repDepartment }
            : {}),
        },
      });
    }

    await tx.companyAuditLog.create({
      data: {
        companyId,
        actorId: user.id,
        action: 'PROFILE_COMPLETED',
        changedFields: [
          'name',
          'tinNumber',
          'industrySector',
          'city',
          'region',
          'address',
          'website',
          'contactEmail',
          'contactPhone',
          'isProfileCompleted',
          'verificationStatus',
        ],
        previousValues: {
          name: existing.name,
          tinNumber: existing.tinNumber,
          isProfileCompleted: existing.isProfileCompleted,
          verificationStatus: existing.verificationStatus,
        },
        newValues: {
          name: updatedCompany.name,
          tinNumber: updatedCompany.tinNumber,
          industrySector: updatedCompany.industrySector,
          city: updatedCompany.city,
          region: updatedCompany.region,
          address: updatedCompany.address,
          website: updatedCompany.website,
          contactEmail: updatedCompany.contactEmail,
          contactPhone: updatedCompany.contactPhone,
          isProfileCompleted: true,
          verificationStatus: updatedCompany.verificationStatus,
          profileCompletedAt: completedAt.toISOString(),
        },
        note: 'Company profile completed by Company Representative and queued for verification.',
      },
    });

    const updatedRepUser = await tx.user.findUnique({
      where: { id: user.id },
      select: {
        id: true,
        name: true,
        email: true,
        phoneNumber: true,
        status: true,
        companyRepProfile: {
          select: {
            firstName: true,
            middleName: true,
            lastName: true,
            jobTitle: true,
            department: true,
            invitedAt: true,
            activatedAt: true,
          },
        },
      },
    });

    return { updatedCompany, updatedRepUser };
  });

  return mapCompanyToProfileDetail(result.updatedCompany, result.updatedRepUser);
}

const SENSITIVE_COMPANY_FIELDS = ['name', 'tinNumber', 'industrySector'] as const;

/**
 * Updates permitted company profile fields (#353).
 * Enforces ownership, audit logging, and re-verification when core legal fields change.
 */
export async function updateMyCompanyProfile(
  user: AuthenticatedUser,
  dto: UpdateCompanyProfileDTO
): Promise<CompanyProfileDetail> {
  const companyId = assertRepUserHasActiveCompanyMembership(user);

  const [existing, existingRep] = await Promise.all([
    prisma.company.findUnique({ where: { id: companyId } }),
    prisma.user.findUnique({
      where: { id: user.id },
      select: {
        phoneNumber: true,
        companyRepProfile: {
          select: { id: true, jobTitle: true, department: true },
        },
      },
    }),
  ]);

  if (!existing) {
    throw new AppError('Associated partner company not found.', 404, 'NOT_FOUND');
  }

  if (!existing.isProfileCompleted) {
    throw new AppError(
      'Please complete your company profile before making updates.',
      400,
      'BAD_REQUEST'
    );
  }

  await assertUniqueCompanyIdentity(companyId, dto.name, dto.tinNumber);

  const companyFieldUpdates: Prisma.CompanyUpdateInput = {};
  const changedFields: string[] = [];
  const previousValues: Record<string, string | null> = {};
  const newValues: Record<string, string | null> = {};

  const trackCompanyChange = <K extends keyof typeof existing>(
    field: K,
    nextVal: string | undefined
  ): void => {
    if (nextVal !== undefined && existing[field] !== nextVal) {
      changedFields.push(String(field));
      previousValues[String(field)] = (existing[field] as string | null) ?? null;
      newValues[String(field)] = nextVal;
      (companyFieldUpdates as Record<string, unknown>)[String(field)] = nextVal;
    }
  };

  trackCompanyChange('name', dto.name);
  trackCompanyChange('tinNumber', dto.tinNumber);
  trackCompanyChange('industrySector', dto.industrySector);
  trackCompanyChange('city', dto.city);
  trackCompanyChange('region', dto.region);
  trackCompanyChange('address', dto.address);
  trackCompanyChange('website', dto.website);
  trackCompanyChange('contactEmail', dto.contactEmail);
  trackCompanyChange('contactPhone', dto.contactPhone);
  trackCompanyChange('description', dto.description);
  trackCompanyChange('companySize', dto.companySize);

  if (
    dto.repPhoneNumber !== undefined &&
    existingRep?.phoneNumber !== dto.repPhoneNumber
  ) {
    changedFields.push('repPhoneNumber');
    previousValues.repPhoneNumber = existingRep?.phoneNumber ?? null;
    newValues.repPhoneNumber = dto.repPhoneNumber;
  }

  if (
    dto.repJobTitle !== undefined &&
    existingRep?.companyRepProfile?.jobTitle !== dto.repJobTitle
  ) {
    changedFields.push('repJobTitle');
    previousValues.repJobTitle = existingRep?.companyRepProfile?.jobTitle ?? null;
    newValues.repJobTitle = dto.repJobTitle;
  }

  if (
    dto.repDepartment !== undefined &&
    existingRep?.companyRepProfile?.department !== dto.repDepartment
  ) {
    changedFields.push('repDepartment');
    previousValues.repDepartment = existingRep?.companyRepProfile?.department ?? null;
    newValues.repDepartment = dto.repDepartment;
  }

  const sensitiveChanged = SENSITIVE_COMPANY_FIELDS.some((field) =>
    changedFields.includes(field)
  );
  const requiresReverification =
    sensitiveChanged && existing.verificationStatus === 'VERIFIED';

  if (requiresReverification) {
    companyFieldUpdates.verificationStatus = 'PENDING_VERIFICATION';
    companyFieldUpdates.verifiedAt = null;
    companyFieldUpdates.verifiedBy = { disconnect: true };
    companyFieldUpdates.verificationNote =
      'Re-verification required after update to core company details.';
  }

  const result = await prisma.$transaction(async (tx: TxClient) => {
    const updatedCompany =
      Object.keys(companyFieldUpdates).length > 0
        ? await tx.company.update({
            where: { id: companyId },
            data: companyFieldUpdates,
          })
        : existing;

    if (
      dto.repPhoneNumber !== undefined &&
      existingRep?.phoneNumber !== dto.repPhoneNumber
    ) {
      await tx.user.update({
        where: { id: user.id },
        data: { phoneNumber: dto.repPhoneNumber },
      });
    }

    if (
      existingRep?.companyRepProfile &&
      (dto.repJobTitle !== undefined || dto.repDepartment !== undefined)
    ) {
      await tx.companyRepProfile.update({
        where: { id: existingRep.companyRepProfile.id },
        data: {
          ...(dto.repJobTitle !== undefined ? { jobTitle: dto.repJobTitle } : {}),
          ...(dto.repDepartment !== undefined
            ? { department: dto.repDepartment }
            : {}),
        },
      });
    }

    if (changedFields.length > 0) {
      await tx.companyAuditLog.create({
        data: {
          companyId,
          actorId: user.id,
          action: 'PROFILE_UPDATED',
          changedFields,
          previousValues,
          newValues,
          note: 'Company profile updated by Company Representative.',
        },
      });
    }

    if (requiresReverification) {
      await tx.companyAuditLog.create({
        data: {
          companyId,
          actorId: user.id,
          action: 'VERIFICATION_STATUS_CHANGED',
          changedFields: ['verificationStatus', 'verificationNote'],
          previousValues: { verificationStatus: existing.verificationStatus },
          newValues: {
            verificationStatus: 'PENDING_VERIFICATION',
            verificationNote:
              'Re-verification required after update to core company details.',
          },
          note: 'Verification reset to PENDING_VERIFICATION due to changes in core company identity fields.',
        },
      });
    }

    const updatedRepUser = await tx.user.findUnique({
      where: { id: user.id },
      select: {
        id: true,
        name: true,
        email: true,
        phoneNumber: true,
        status: true,
        companyRepProfile: {
          select: {
            firstName: true,
            middleName: true,
            lastName: true,
            jobTitle: true,
            department: true,
            invitedAt: true,
            activatedAt: true,
          },
        },
      },
    });

    return { updatedCompany, updatedRepUser };
  });

  return mapCompanyToProfileDetail(result.updatedCompany, result.updatedRepUser);
}

/**
 * Retrieves detailed verification & partnership status + recent audit trail (#354).
 */
export async function getMyCompanyVerificationStatus(
  user: AuthenticatedUser
): Promise<CompanyVerificationStatusDetail> {
  if (!user.companyId) {
    throw new AppError(
      'Your account is not associated with a partner company.',
      403,
      'FORBIDDEN'
    );
  }

  const [company, auditLogs] = await Promise.all([
    prisma.company.findUnique({
      where: { id: user.companyId },
      select: {
        id: true,
        name: true,
        isProfileCompleted: true,
        profileCompletedAt: true,
        verificationStatus: true,
        verifiedAt: true,
        verificationNote: true,
        partnershipStatus: true,
        mouReferenceNumber: true,
        mouStartDate: true,
        mouEndDate: true,
      },
    }),
    prisma.companyAuditLog.findMany({
      where: { companyId: user.companyId },
      orderBy: { createdAt: 'desc' },
      take: 10,
      select: {
        id: true,
        action: true,
        changedFields: true,
        note: true,
        actorId: true,
        createdAt: true,
      },
    }),
  ]);

  if (!company) {
    throw new AppError('Associated partner company not found.', 404, 'NOT_FOUND');
  }

  const { partnershipValidation, blockingReasons, canAccessInternshipFeatures } =
    evaluateCompanyAccessEligibility(user.status, company);

  return {
    companyId: company.id,
    companyName: company.name,
    isProfileCompleted: company.isProfileCompleted,
    profileCompletedAt: company.profileCompletedAt?.toISOString() ?? null,
    verificationStatus: company.verificationStatus as CompanyVerificationStatus,
    verifiedAt: company.verifiedAt?.toISOString() ?? null,
    verificationNote: company.verificationNote,
    partnershipStatus: company.partnershipStatus as PartnershipStatus,
    mouReferenceNumber: company.mouReferenceNumber,
    mouStartDate: company.mouStartDate?.toISOString() ?? null,
    mouEndDate: company.mouEndDate?.toISOString() ?? null,
    isMouExpired: partnershipValidation.isMouExpired,
    isMouNotStarted: partnershipValidation.isMouNotStarted,
    canAccessInternshipFeatures,
    blockingReasons,
    recentAuditLogs: auditLogs.map((log) => ({
      id: log.id,
      action: log.action,
      changedFields: log.changedFields,
      note: log.note,
      actorId: log.actorId,
      createdAt: log.createdAt.toISOString(),
    })),
  };
}

/**
 * Backend access gate used by `requireVerifiedCompanyAccess` middleware (#355).
 * Throws 403 FORBIDDEN if any activation, completion, partnership, or verification condition fails.
 */
export async function assertCompanyInternshipAccess(
  user: AuthenticatedUser
): Promise<{ companyId: string; companyName: string }> {
  if (!user.companyId) {
    throw new AppError(
      'Your account is not associated with a partner company.',
      403,
      'FORBIDDEN'
    );
  }

  const company = await prisma.company.findUnique({
    where: { id: user.companyId },
    select: {
      id: true,
      name: true,
      isProfileCompleted: true,
      partnershipStatus: true,
      verificationStatus: true,
      mouStartDate: true,
      mouEndDate: true,
    },
  });

  if (!company) {
    throw new AppError('Associated partner company not found.', 404, 'NOT_FOUND');
  }

  const { canAccessInternshipFeatures, blockingReasons } =
    evaluateCompanyAccessEligibility(user.status, company);

  if (!canAccessInternshipFeatures) {
    throw new AppError(
      `Internship management access is restricted: ${blockingReasons.join(' ')}`,
      403,
      'FORBIDDEN'
    );
  }

  return { companyId: company.id, companyName: company.name };
}
