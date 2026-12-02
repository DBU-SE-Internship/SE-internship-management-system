import crypto from 'node:crypto';
import { hashPassword } from 'better-auth/crypto';
import { prisma } from '../../config/prisma';
import { env } from '../../config/env';
import {
  PORTAL_TYPES,
  ROLES,
  USER_STATUSES,
  type PortalType,
  type Role,
  type UserStatus,
} from '../../shared/constants/roles';
import { AppError } from '../../shared/utils/AppError';
import type {
  ProvisionedCompanyResult,
  ProvisionedUserResult,
} from './users.types';
import type {
  RegisterCompanyDTO,
  RegisterMentorDTO,
  RegisterStudentDTO,
} from './users.validation';

function generateTemporaryPassword(): string {
  return `Seims@${crypto.randomBytes(6).toString('hex')}`;
}

async function ensureUniqueUser(email: string, identifier: string): Promise<void> {
  const existing = await prisma.user.findFirst({
    where: {
      OR: [{ email }, { identifier }],
    },
    select: { email: true, identifier: true },
  });

  if (existing) {
    if (existing.email === email) {
      throw new AppError(
        `An account with email "${email}" already exists.`,
        409,
        'CONFLICT'
      );
    }
    throw new AppError(
      `An account with identifier "${identifier}" already exists.`,
      409,
      'CONFLICT'
    );
  }
}

function toProvisionedUserResult(user: {
  id: string;
  name: string;
  email: string;
  identifier: string;
  role: string;
  status: string;
  portalType: string;
  createdAt: Date;
}): ProvisionedUserResult {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    identifier: user.identifier,
    role: user.role as Role,
    status: user.status as UserStatus,
    portalType: user.portalType as PortalType,
    createdAt: user.createdAt.toISOString(),
  };
}

export async function provisionStudent(
  dto: RegisterStudentDTO,
  createdById: string
): Promise<ProvisionedUserResult> {
  await ensureUniqueUser(dto.email, dto.identifier);

  const tempPassword = generateTemporaryPassword();
  const passwordHash = await hashPassword(tempPassword);

  const createdUser = await prisma.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: {
        name: dto.name,
        email: dto.email,
        identifier: dto.identifier,
        phoneNumber: dto.phoneNumber,
        role: ROLES.STUDENT,
        portalType: PORTAL_TYPES.INSIDER,
        status: USER_STATUSES.PENDING_PASSWORD_CHANGE,
        emailVerified: true,
        createdById,
      },
    });

    await tx.account.create({
      data: {
        accountId: user.id,
        providerId: 'credential',
        userId: user.id,
        password: passwordHash,
      },
    });

    await tx.studentProfile.create({
      data: {
        userId: user.id,
        academicYear: dto.academicYear,
        batch: dto.batch,
        cgpa: dto.cgpa,
      },
    });

    return user;
  });

  if (env.NODE_ENV === 'development') {
    console.log(`[Provisioned STUDENT] ${dto.email} | Temp Password: ${tempPassword}`);
  }

  return toProvisionedUserResult(createdUser);
}

export async function provisionMentor(
  dto: RegisterMentorDTO,
  createdById: string
): Promise<ProvisionedUserResult> {
  await ensureUniqueUser(dto.email, dto.identifier);

  const tempPassword = generateTemporaryPassword();
  const passwordHash = await hashPassword(tempPassword);

  const createdUser = await prisma.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: {
        name: dto.name,
        email: dto.email,
        identifier: dto.identifier,
        phoneNumber: dto.phoneNumber,
        role: ROLES.MENTOR,
        portalType: PORTAL_TYPES.INSIDER,
        status: USER_STATUSES.PENDING_PASSWORD_CHANGE,
        emailVerified: true,
        createdById,
      },
    });

    await tx.account.create({
      data: {
        accountId: user.id,
        providerId: 'credential',
        userId: user.id,
        password: passwordHash,
      },
    });

    return user;
  });

  if (env.NODE_ENV === 'development') {
    console.log(`[Provisioned MENTOR] ${dto.email} | Temp Password: ${tempPassword}`);
  }

  return toProvisionedUserResult(createdUser);
}

export async function provisionCompany(
  dto: RegisterCompanyDTO,
  createdById: string
): Promise<ProvisionedCompanyResult> {
  const existingCompany = await prisma.company.findUnique({
    where: { name: dto.companyName },
    select: { id: true },
  });

  if (existingCompany) {
    throw new AppError(
      `A company named "${dto.companyName}" is already registered.`,
      409,
      'CONFLICT'
    );
  }

  await ensureUniqueUser(dto.repEmail, dto.repIdentifier);

  const tempPassword = generateTemporaryPassword();
  const passwordHash = await hashPassword(tempPassword);

  const result = await prisma.$transaction(async (tx) => {
    const company = await tx.company.create({
      data: {
        name: dto.companyName,
        industrySector: dto.industrySector,
        address: dto.address,
        contactEmail: dto.repEmail,
        contactPhone: dto.repPhoneNumber,
        registeredById: createdById,
      },
    });

    const representative = await tx.user.create({
      data: {
        name: dto.repName,
        email: dto.repEmail,
        identifier: dto.repIdentifier,
        phoneNumber: dto.repPhoneNumber,
        role: ROLES.COMPANY_REP,
        portalType: PORTAL_TYPES.OUTSIDER,
        status: USER_STATUSES.PENDING_PASSWORD_CHANGE,
        emailVerified: true,
        companyId: company.id,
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

    return { company, representative };
  });

  if (env.NODE_ENV === 'development') {
    console.log(
      `[Provisioned COMPANY_REP] ${dto.repEmail} (${dto.companyName}) | Temp Password: ${tempPassword}`
    );
  }

  return {
    company: {
      id: result.company.id,
      name: result.company.name,
      industrySector: result.company.industrySector,
      address: result.company.address,
    },
    representative: toProvisionedUserResult(result.representative),
  };
}
