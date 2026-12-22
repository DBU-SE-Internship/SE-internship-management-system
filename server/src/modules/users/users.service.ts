import { hashPassword } from 'better-auth/crypto';
import {
  createCipheriv,
  createDecipheriv,
  createHash,
  randomBytes,
  randomInt,
  randomUUID,
} from 'node:crypto';
import { env } from '../../config/env';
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
  [ROLES.SYSTEM_ADMIN]: 'SysAdmin@1234',
};

function getDefaultPasswordForRole(role: Role): string {
  return DEFAULT_ROLE_PASSWORDS[role];
}

const SUPERVISOR_TEMP_CREDENTIAL_PREFIX = 'supervisor-temp-credential:';
const TEMP_CREDENTIAL_TTL_MS = 30 * 24 * 60 * 60 * 1000;

function supervisorTempCredentialIdentifier(userId: string): string {
  return `${SUPERVISOR_TEMP_CREDENTIAL_PREFIX}${userId}`;
}

function generateSupervisorTemporaryPassword(): string {
  const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const lower = 'abcdefghijkmnopqrstuvwxyz';
  const digits = '23456789';
  const symbols = '@#$%&*!';
  const all = `${upper}${lower}${digits}${symbols}`;

  const chars = [
    upper[randomInt(upper.length)],
    lower[randomInt(lower.length)],
    digits[randomInt(digits.length)],
    symbols[randomInt(symbols.length)],
  ];

  while (chars.length < 12) {
    chars.push(all[randomInt(all.length)]);
  }

  for (let i = chars.length - 1; i > 0; i -= 1) {
    const j = randomInt(i + 1);
    const tmp = chars[i];
    chars[i] = chars[j];
    chars[j] = tmp;
  }

  return chars.join('');
}

function deriveTempCredentialKey(): Buffer {
  return createHash('sha256')
    .update(`${env.BETTER_AUTH_SECRET}:supervisor-temp-credential`)
    .digest();
}

function encryptTemporaryPassword(plainText: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', deriveTempCredentialKey(), iv);
  const encrypted = Buffer.concat([
    cipher.update(plainText, 'utf8'),
    cipher.final(),
  ]);
  const authTag = cipher.getAuthTag();
  return `${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted.toString('hex')}`;
}

function decryptTemporaryPassword(payload: string): string | null {
  const parts = payload.split(':');
  if (parts.length !== 3) return null;

  try {
    const iv = Buffer.from(parts[0], 'hex');
    const authTag = Buffer.from(parts[1], 'hex');
    const encrypted = Buffer.from(parts[2], 'hex');
    if (iv.length !== 12 || authTag.length !== 16) return null;

    const decipher = createDecipheriv(
      'aes-256-gcm',
      deriveTempCredentialKey(),
      iv
    );
    decipher.setAuthTag(authTag);
    return Buffer.concat([
      decipher.update(encrypted),
      decipher.final(),
    ]).toString('utf8');
  } catch {
    return null;
  }
}

async function storePendingSupervisorTempPasswordInTx(
  tx: TxClient,
  userId: string,
  temporaryPassword: string
): Promise<void> {
  const identifier = supervisorTempCredentialIdentifier(userId);
  await tx.verification.deleteMany({ where: { identifier } });
  await tx.verification.create({
    data: {
      identifier,
      value: encryptTemporaryPassword(temporaryPassword),
      expiresAt: new Date(Date.now() + TEMP_CREDENTIAL_TTL_MS),
    },
  });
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

/**
 * FR-05 (#412): Provisions a Better Auth SUPERVISOR account inside an active
 * transaction on behalf of an authorized Company Representative.
 */
export async function provisionSupervisorAccountInTx(
  tx: TxClient,
  params: {
    fullName: string;
    corporateEmail: string;
    phoneNumber?: string | null;
    companyId: string;
    createdById: string;
  }
): Promise<{
  user: {
    id: string;
    name: string;
    email: string;
    phoneNumber: string | null;
    role: Role;
    portalType: PortalType;
    status: UserStatus;
    companyId: string | null;
    createdAt: Date;
  };
  temporaryPassword: string;
}> {
  const email = params.corporateEmail.trim().toLowerCase();
  const existing = await tx.user.findFirst({
    where: { email },
    select: { id: true },
  });

  if (existing) {
    throw new AppError(
      `An account with email "${email}" already exists.`,
      409,
      'CONFLICT'
    );
  }

  const temporaryPassword = generateSupervisorTemporaryPassword();
  const passwordHash = await hashPassword(temporaryPassword);

  const user = await tx.user.create({
    data: {
      name: params.fullName.trim(),
      identifier: `SUP-${randomUUID()}`,
      email,
      phoneNumber: params.phoneNumber?.trim() || null,
      role: ROLES.SUPERVISOR,
      portalType: PORTAL_TYPES.OUTSIDER,
      status: USER_STATUSES.PENDING_PASSWORD_CHANGE,
      emailVerified: true,
      companyId: params.companyId,
      createdById: params.createdById,
    },
    select: {
      id: true,
      name: true,
      email: true,
      phoneNumber: true,
      role: true,
      portalType: true,
      status: true,
      companyId: true,
      createdAt: true,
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

  await storePendingSupervisorTempPasswordInTx(tx, user.id, temporaryPassword);

  return {
    user: {
      ...user,
      role: user.role as Role,
      portalType: user.portalType as PortalType,
      status: user.status as UserStatus,
    },
    temporaryPassword,
  };
}

/**
 * FR-05 (#410, #411, #412): Synchronizes a supervisor's Auth User.status during
 * deactivation/reactivation and revokes active Better Auth sessions on deactivation.
 */
export async function setSupervisorAccountStatusInTx(
  tx: TxClient,
  params: {
    userId: string;
    companyId: string;
    active: boolean;
  }
): Promise<UserStatus> {
  const user = await tx.user.findUnique({
    where: { id: params.userId },
    select: {
      id: true,
      role: true,
      companyId: true,
      status: true,
      accounts: {
        where: { providerId: 'credential' },
        select: { createdAt: true, updatedAt: true },
        take: 1,
      },
    },
  });

  if (!user || user.role !== ROLES.SUPERVISOR || user.companyId !== params.companyId) {
    throw new AppError(
      'Associated supervisor account was not found for this company.',
      404,
      'NOT_FOUND'
    );
  }

  let nextStatus: UserStatus;
  if (!params.active) {
    nextStatus = USER_STATUSES.INACTIVE;
    await tx.session.deleteMany({ where: { userId: user.id } });
  } else {
    const pendingTempCredential = await tx.verification.findFirst({
      where: { identifier: supervisorTempCredentialIdentifier(user.id) },
      select: { id: true },
    });
    const credential = user.accounts[0];
    const hasCompletedPasswordSetup = Boolean(
      !pendingTempCredential &&
        credential &&
        credential.updatedAt.getTime() > credential.createdAt.getTime()
    );
    nextStatus = hasCompletedPasswordSetup
      ? USER_STATUSES.ACTIVE
      : USER_STATUSES.PENDING_PASSWORD_CHANGE;
  }

  await tx.user.update({
    where: { id: user.id },
    data: { status: nextStatus },
  });

  return nextStatus;
}

/**
 * FR-05 (#409, #412): Updates supervisor identity fields on the shared Auth User
 * record with email uniqueness protection.
 */
export async function syncSupervisorIdentityInTx(
  tx: TxClient,
  params: {
    userId: string;
    companyId: string;
    fullName?: string;
    corporateEmail?: string;
    phoneNumber?: string | null;
  }
): Promise<void> {
  const user = await tx.user.findUnique({
    where: { id: params.userId },
    select: { id: true, role: true, companyId: true, email: true },
  });

  if (!user || user.role !== ROLES.SUPERVISOR || user.companyId !== params.companyId) {
    throw new AppError(
      'Associated supervisor account was not found for this company.',
      404,
      'NOT_FOUND'
    );
  }

  const normalizedEmail = params.corporateEmail?.trim().toLowerCase();
  if (normalizedEmail && normalizedEmail !== user.email) {
    const conflict = await tx.user.findFirst({
      where: {
        email: normalizedEmail,
        id: { not: user.id },
      },
      select: { id: true },
    });

    if (conflict) {
      throw new AppError(
        `An account with email "${normalizedEmail}" already exists.`,
        409,
        'CONFLICT'
      );
    }
  }

  const data: {
    name?: string;
    email?: string;
    phoneNumber?: string | null;
  } = {};
  if (params.fullName !== undefined) data.name = params.fullName.trim();
  if (normalizedEmail !== undefined) data.email = normalizedEmail;
  if (params.phoneNumber !== undefined) {
    data.phoneNumber = params.phoneNumber?.trim() || null;
  }

  if (Object.keys(data).length > 0) {
    await tx.user.update({
      where: { id: user.id },
      data,
    });
  }
}

/**
 * FR-05: Resets a supervisor's password to a freshly generated random temporary
 * password, revokes active sessions, sets PENDING_PASSWORD_CHANGE, and persists
 * the encrypted handoff password until the supervisor activates their account.
 */
export async function resetSupervisorPasswordInTx(
  tx: TxClient,
  params: {
    userId: string;
    companyId: string;
  }
): Promise<{ temporaryPassword: string; userStatus: UserStatus }> {
  const user = await tx.user.findUnique({
    where: { id: params.userId },
    select: { id: true, role: true, companyId: true },
  });

  if (!user || user.role !== ROLES.SUPERVISOR || user.companyId !== params.companyId) {
    throw new AppError(
      'Associated supervisor account was not found for this company.',
      404,
      'NOT_FOUND'
    );
  }

  const temporaryPassword = generateSupervisorTemporaryPassword();
  const passwordHash = await hashPassword(temporaryPassword);

  const updatedAccounts = await tx.account.updateMany({
    where: { userId: user.id, providerId: 'credential' },
    data: { password: passwordHash },
  });

  if (updatedAccounts.count === 0) {
    await tx.account.create({
      data: {
        accountId: user.id,
        providerId: 'credential',
        userId: user.id,
        password: passwordHash,
      },
    });
  }

  await tx.session.deleteMany({ where: { userId: user.id } });
  await tx.user.update({
    where: { id: user.id },
    data: { status: USER_STATUSES.PENDING_PASSWORD_CHANGE },
  });
  await storePendingSupervisorTempPasswordInTx(tx, user.id, temporaryPassword);

  return {
    temporaryPassword,
    userStatus: USER_STATUSES.PENDING_PASSWORD_CHANGE,
  };
}

export async function getPendingSupervisorTemporaryPassword(
  userId: string
): Promise<string | null> {
  const record = await prisma.verification.findFirst({
    where: {
      identifier: supervisorTempCredentialIdentifier(userId),
      expiresAt: { gt: new Date() },
    },
    orderBy: { createdAt: 'desc' },
    select: { value: true },
  });

  if (!record) return null;
  return decryptTemporaryPassword(record.value);
}

export async function clearPendingSupervisorTemporaryPassword(
  userId: string
): Promise<void> {
  await prisma.verification.deleteMany({
    where: { identifier: supervisorTempCredentialIdentifier(userId) },
  });
}
