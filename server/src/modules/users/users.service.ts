import { hashPassword } from 'better-auth/crypto';
import { randomUUID } from 'node:crypto';
import { prisma } from '../../config/prisma';

type TxClient = Parameters<Parameters<typeof prisma.$transaction>[0]>[0];
import {
  PORTAL_TYPES,
  ROLES,
  USER_STATUSES,
  type PortalType,
  type Role,
  type UserStatus,
} from '../../shared/constants/roles';
import { AppError } from '../../shared/utils/AppError';
import {
  buildCompanyRepInvitationPayload,
  createCompanyRepProfileAndAuditInTx,
} from '../companies';
import type {
  ProvisionedCompanyResult,
  ProvisionedUserResult,
} from './users.types';
import type {
  RegisterCompanyDTO,
  RegisterMentorDTO,
  RegisterStudentDTO,
} from './users.validation';

const DEFAULT_ROLE_PASSWORDS: Record<Role, string> = {
  [ROLES.DEPARTMENT_HEAD]: 'DeptHead@1234',
  [ROLES.STUDENT]: 'Student@1234',
  [ROLES.MENTOR]: 'Mentor@1234',
  [ROLES.COMPANY_REP]: 'Company@1234',
  [ROLES.SUPERVISOR]: 'Supervisor@1234',
  [ROLES.DEFENSE_COMMITTEE]: 'Committee@1234',
};

function getDefaultPasswordForRole(role: Role): string {
  return DEFAULT_ROLE_PASSWORDS[role];
}

async function ensureUniqueUser(email: string, identifier?: string): Promise<void> {
  const whereConditions: Array<{ email: string } | { identifier: string }> = [{ email }];
  if (identifier) whereConditions.push({ identifier });

  const existing = await prisma.user.findFirst({
    where: { OR: whereConditions },
    select: { email: true, identifier: true },
  });

  if (existing) {
    if (existing.email === email) {
      throw new AppError(`An account with email "${email}" already exists.`, 409, 'CONFLICT');
    }
    throw new AppError(`An account with ID "${identifier}" already exists.`, 409, 'CONFLICT');
  }
}

function toProvisionedUserResult(
  user: {
    id: string;
    email: string;
    role: string;
    status: string;
    portalType: string;
    createdAt: Date;
  },
  displayName: string,
  temporaryPassword?: string
): ProvisionedUserResult {
  return {
    id: user.id,
    name: displayName,
    email: user.email,
    role: user.role as Role,
    status: user.status as UserStatus,
    portalType: user.portalType as PortalType,
    ...(temporaryPassword ? { temporaryPassword } : {}),
    createdAt: user.createdAt.toISOString(),
  };
}

export async function provisionStudent(
  dto: RegisterStudentDTO,
  createdById: string
): Promise<ProvisionedUserResult> {
  const displayName = `${dto.firstName}${dto.middleName ? ' ' + dto.middleName : ''} ${dto.lastName}`.trim();
  await ensureUniqueUser(dto.email, dto.studentId);

  const tempPassword = getDefaultPasswordForRole(ROLES.STUDENT);
  const passwordHash = await hashPassword(tempPassword);

  const createdUser = await prisma.$transaction(async (tx: TxClient) => {
    const user = await tx.user.create({
      data: {
        name: displayName,           // Better Auth display name
        identifier: dto.studentId,   // Better Auth additionalField — unique student ID
        email: dto.email,
        phoneNumber: dto.phoneNumber,
        role: ROLES.STUDENT,
        portalType: PORTAL_TYPES.INSIDER,
        status: USER_STATUSES.PENDING_PASSWORD_CHANGE,
        emailVerified: true,
        createdById,
      },
    });

    await tx.account.create({
      data: { accountId: user.id, providerId: 'credential', userId: user.id, password: passwordHash },
    });

    await tx.studentProfile.create({
      data: {
        userId: user.id,
        studentId: dto.studentId,
        firstName: dto.firstName,
        middleName: dto.middleName,
        lastName: dto.lastName,
        gender: dto.gender,
        department: dto.department,
        program: dto.program,
        batch: dto.batch,
        enrollmentStatus: dto.enrollmentStatus,
        cgpa: dto.cgpa,
      },
    });

    return user;
  });

  return toProvisionedUserResult(createdUser, displayName, tempPassword);
}

export async function provisionMentor(
  dto: RegisterMentorDTO,
  createdById: string
): Promise<ProvisionedUserResult> {
  // Generate a staff identifier from name + timestamp so Better Auth has a unique identifier
  const staffIdentifier = `STAFF-${dto.lastName.toUpperCase()}-${Date.now()}`;
  const displayName = `${dto.title}. ${dto.firstName}${dto.middleName ? ' ' + dto.middleName : ''} ${dto.lastName}`.trim();
  await ensureUniqueUser(dto.email);

  const tempPassword = getDefaultPasswordForRole(ROLES.MENTOR);
  const passwordHash = await hashPassword(tempPassword);

  const createdUser = await prisma.$transaction(async (tx: TxClient) => {
    const user = await tx.user.create({
      data: {
        name: displayName,             // Better Auth display name
        identifier: staffIdentifier,   // Better Auth additionalField — auto-generated staff ID
        email: dto.email,
        phoneNumber: dto.phoneNumber,
        role: ROLES.MENTOR,
        portalType: PORTAL_TYPES.INSIDER,
        status: USER_STATUSES.PENDING_PASSWORD_CHANGE,
        emailVerified: true,
        createdById,
      },
    });

    await tx.account.create({
      data: { accountId: user.id, providerId: 'credential', userId: user.id, password: passwordHash },
    });

    await tx.mentorProfile.create({
      data: {
        userId: user.id,
        title: dto.title,
        firstName: dto.firstName,
        middleName: dto.middleName,
        lastName: dto.lastName,
      },
    });

    return user;
  });

  return toProvisionedUserResult(createdUser, displayName, tempPassword);
}

export async function provisionCompany(
  dto: RegisterCompanyDTO,
  createdById: string
): Promise<ProvisionedCompanyResult> {
  const existingCompany = await prisma.company.findFirst({
    where: {
      OR: [{ name: dto.companyName }, { tinNumber: dto.tinNumber }],
    },
    select: { name: true, tinNumber: true },
  });

  if (existingCompany) {
    const duplicateField =
      existingCompany.tinNumber === dto.tinNumber
        ? 'TIN / business registration number'
        : 'company name';
    throw new AppError(
      `A company with this ${duplicateField} is already registered.`,
      409,
      'CONFLICT'
    );
  }

  await ensureUniqueUser(dto.repEmail);

  const tempPassword = getDefaultPasswordForRole(ROLES.COMPANY_REP);
  const passwordHash = await hashPassword(tempPassword);
  const representativeName = [
    dto.repFirstName,
    dto.repMiddleName,
    dto.repLastName,
  ]
    .filter(Boolean)
    .join(' ');

  if (dto.mouStartDate && dto.mouEndDate) {
    const start = new Date(dto.mouStartDate);
    const end = new Date(dto.mouEndDate);
    if (end <= start) {
      throw new AppError(
        'MoU end date must be after MoU start date.',
        400,
        'VALIDATION_ERROR'
      );
    }
  }

  const result = await prisma.$transaction(async (tx: TxClient) => {
    const company = await tx.company.create({
      data: {
        name: dto.companyName,
        industrySector: dto.industrySector,
        tinNumber: dto.tinNumber,
        city: dto.city,
        region: dto.region,
        address: dto.specificAddress,
        website: dto.website,
        contactEmail: dto.companyEmail,
        contactPhone: dto.repPhoneNumber,
        mouReferenceNumber: dto.mouReferenceNumber,
        ...(dto.partnershipStatus ? { partnershipStatus: dto.partnershipStatus } : {}),
        ...(dto.mouStartDate ? { mouStartDate: new Date(dto.mouStartDate) } : {}),
        ...(dto.mouEndDate ? { mouEndDate: new Date(dto.mouEndDate) } : {}),
        registeredById: createdById,
      },
    });

    const representative = await tx.user.create({
      data: {
        name: representativeName,
        identifier: `COMPANY_REP-${randomUUID()}`,
        email: dto.repEmail,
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

    const { invitedAt } = await createCompanyRepProfileAndAuditInTx(tx, {
      companyId: company.id,
      userId: representative.id,
      actorId: createdById,
      firstName: dto.repFirstName,
      middleName: dto.repMiddleName,
      lastName: dto.repLastName,
      email: dto.repEmail,
      jobTitle: dto.repJobTitle,
      department: dto.repDepartment,
      companyName: dto.companyName,
      tinNumber: dto.tinNumber,
    });

    return { company, representative, invitedAt };
  });

  const invitation = buildCompanyRepInvitationPayload({
    recipientEmail: result.representative.email,
    recipientName: representativeName,
    companyName: result.company.name,
    invitedAt: result.invitedAt,
  });

  return {
    company: {
      id: result.company.id,
      name: result.company.name,
      industrySector: result.company.industrySector,
      tinNumber: result.company.tinNumber,
      city: result.company.city,
      region: result.company.region,
      address: result.company.address,
      website: result.company.website,
      companyEmail: result.company.contactEmail,
      partnershipStatus: result.company.partnershipStatus as
        | 'PENDING'
        | 'ACTIVE'
        | 'SUSPENDED'
        | 'EXPIRED',
    },
    representative: toProvisionedUserResult(result.representative, representativeName, tempPassword),
    invitation,
  };
}
