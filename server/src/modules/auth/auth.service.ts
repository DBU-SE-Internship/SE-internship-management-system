import type { IncomingHttpHeaders } from 'node:http';
import { fromNodeHeaders } from 'better-auth/node';
import { env } from '../../config/env';
import { prisma } from '../../config/prisma';
import { auth } from '../../lib/auth';
import {
  USER_STATUSES,
  type PortalType,
  type Role,
  type UserStatus,
} from '../../shared/constants/roles';
import { AppError } from '../../shared/utils/AppError';
import { recordSystemAuditLog } from '../../shared/utils/auditLogger';
import { markCompanyRepActivatedIfApplicable } from '../companies';
import { clearPendingSupervisorTemporaryPassword } from '../users';
import {
  ROLE_DASHBOARD_PATHS,
  type ActiveSessionSummary,
  type ChangePasswordResult,
  type PortalLoginResult,
  type UserProfileData,
} from './auth.types';
import type {
  ChangePasswordDTO,
  ForgotPasswordDTO,
  PortalLoginDTO,
  ResetPasswordDTO,
  UpdateProfileDTO,
} from './auth.validation';

export async function login(
  dto: PortalLoginDTO,
  headers: IncomingHttpHeaders,
  ipAddress?: string | null
): Promise<PortalLoginResult> {
  const user = await prisma.user.findUnique({
    where: { email: dto.email },
    select: {
      id: true,
      name: true,
      email: true,
      identifier: true,
      role: true,
      portalType: true,
      status: true,
      companyId: true,
      accessExpiresAt: true,
    },
  });

  if (!user) {
    await recordSystemAuditLog({
      action: 'LOGIN_FAILED',
      outcome: 'FAILURE',
      headers,
      ipAddress,
      metadata: { reason: 'UNKNOWN_EMAIL' },
    });
    throw new AppError('Invalid email or password.', 401, 'UNAUTHENTICATED');
  }

  if (user.accessExpiresAt && user.accessExpiresAt <= new Date()) {
    if (user.status !== USER_STATUSES.INACTIVE) {
      await prisma.user.update({
        where: { id: user.id },
        data: { status: USER_STATUSES.INACTIVE },
      });
    }
    await recordSystemAuditLog({
      action: 'LOGIN_FAILED',
      outcome: 'FAILURE',
      actorId: user.id,
      headers,
      ipAddress,
      metadata: { reason: 'ACCESS_EXPIRED', role: user.role },
    });
    throw new AppError(
      'Your defense evaluation access period has expired. Please contact the Department Head.',
      403,
      'FORBIDDEN'
    );
  }

  if (user.status === USER_STATUSES.INACTIVE) {
    await recordSystemAuditLog({
      action: 'LOGIN_FAILED',
      outcome: 'FAILURE',
      actorId: user.id,
      headers,
      ipAddress,
      metadata: { reason: 'INACTIVE_ACCOUNT', role: user.role },
    });
    throw new AppError(
      'Your account is inactive. Please contact the Department Head or Company Representative.',
      403,
      'FORBIDDEN'
    );
  }

  const signInResponse = await auth.api.signInEmail({
    body: {
      email: dto.email,
      password: dto.password,
    },
    headers: fromNodeHeaders(headers),
    asResponse: true,
  });

  if (!signInResponse.ok) {
    await recordSystemAuditLog({
      action: 'LOGIN_FAILED',
      outcome: 'FAILURE',
      actorId: user.id,
      headers,
      ipAddress,
      metadata: { reason: 'INVALID_PASSWORD', role: user.role },
    });
    throw new AppError('Invalid email or password.', 401, 'UNAUTHENTICATED');
  }

  const cookies = signInResponse.headers.getSetCookie();
  const role = user.role as Role;
  const status = user.status as UserStatus;

  await recordSystemAuditLog({
    action: 'LOGIN_SUCCESS',
    outcome: 'SUCCESS',
    actorId: user.id,
    headers,
    ipAddress,
    metadata: { role, status },
  });

  const redirectTo =
    status === USER_STATUSES.PENDING_PASSWORD_CHANGE
      ? '/change-password'
      : ROLE_DASHBOARD_PATHS[role];

  return {
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      identifier: user.identifier,
      role,
      portalType: user.portalType as PortalType,
      status,
      companyId: user.companyId,
    },
    redirectTo,
    cookies,
  };
}

export async function logoutSession(
  headers: IncomingHttpHeaders,
  actorId?: string | null,
  ipAddress?: string | null
): Promise<string[]> {
  const signOutResponse = await auth.api.signOut({
    headers: fromNodeHeaders(headers),
    asResponse: true,
  });

  await recordSystemAuditLog({
    action: 'LOGOUT',
    outcome: 'SUCCESS',
    actorId: actorId ?? null,
    headers,
    ipAddress,
  });

  return signOutResponse.headers.getSetCookie();
}

export async function changeUserPassword(
  userId: string,
  role: Role,
  dto: ChangePasswordDTO,
  headers: IncomingHttpHeaders,
  ipAddress?: string | null
): Promise<ChangePasswordResult> {
  const changeResponse = await auth.api.changePassword({
    body: {
      currentPassword: dto.currentPassword,
      newPassword: dto.newPassword,
      revokeOtherSessions: true,
    },
    headers: fromNodeHeaders(headers),
    asResponse: true,
  });

  if (!changeResponse.ok) {
    throw new AppError(
      'Current password is incorrect or could not be updated.',
      400,
      'VALIDATION_ERROR'
    );
  }

  await prisma.user.update({
    where: { id: userId },
    data: { status: USER_STATUSES.ACTIVE },
  });

  await markCompanyRepActivatedIfApplicable(userId);
  await clearPendingSupervisorTemporaryPassword(userId);

  await recordSystemAuditLog({
    action: 'PASSWORD_CHANGED',
    outcome: 'SUCCESS',
    actorId: userId,
    targetUserId: userId,
    headers,
    ipAddress,
    metadata: { role },
  });

  return {
    redirectTo: ROLE_DASHBOARD_PATHS[role],
    cookies: changeResponse.headers.getSetCookie(),
  };
}

export async function requestPasswordReset(
  dto: ForgotPasswordDTO,
  headers: IncomingHttpHeaders,
  ipAddress?: string | null
): Promise<void> {
  await auth.api.requestPasswordReset({
    body: {
      email: dto.email,
      redirectTo: `${env.CLIENT_URL}/reset-password`,
    },
    headers: fromNodeHeaders(headers),
  });

  const emailDomain = dto.email.split('@')[1] ?? 'unknown';
  await recordSystemAuditLog({
    action: 'PASSWORD_RESET_REQUESTED',
    outcome: 'SUCCESS',
    headers,
    ipAddress,
    metadata: { emailDomain },
  });
}

export async function resetUserPassword(
  dto: ResetPasswordDTO,
  headers: IncomingHttpHeaders,
  ipAddress?: string | null
): Promise<void> {
  const verification = await prisma.verification.findFirst({
    where: { identifier: `reset-password:${dto.token}` },
    select: { value: true },
  });

  const response = await auth.api.resetPassword({
    body: {
      token: dto.token,
      newPassword: dto.newPassword,
    },
    headers: fromNodeHeaders(headers),
    asResponse: true,
  });

  if (!response.ok) {
    throw new AppError(
      'Invalid or expired password reset token. Please request a new reset link.',
      400,
      'VALIDATION_ERROR'
    );
  }

  if (verification?.value) {
    const userRecord = await prisma.user.findUnique({
      where: { id: verification.value },
      select: { id: true, status: true },
    });

    if (userRecord?.status === USER_STATUSES.PENDING_PASSWORD_CHANGE) {
      await prisma.user.update({
        where: { id: userRecord.id },
        data: { status: USER_STATUSES.ACTIVE },
      });
      await markCompanyRepActivatedIfApplicable(userRecord.id);
    }
    if (userRecord) {
      await clearPendingSupervisorTemporaryPassword(userRecord.id);
    }
  }

  await recordSystemAuditLog({
    action: 'PASSWORD_RESET_COMPLETED',
    outcome: 'SUCCESS',
    actorId: verification?.value ?? null,
    targetUserId: verification?.value ?? null,
    headers,
    ipAddress,
  });
}

export async function getUserProfile(userId: string): Promise<UserProfileData> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      email: true,
      identifier: true,
      role: true,
      portalType: true,
      status: true,
      phoneNumber: true,
      accessExpiresAt: true,
      createdAt: true,
      company: {
        select: { name: true },
      },
      studentProfile: {
        select: {
          studentId: true,
          firstName: true,
          middleName: true,
          lastName: true,
          gender: true,
          department: true,
          program: true,
          batch: true,
          enrollmentStatus: true,
          cgpa: true,
        },
      },
      mentorProfile: {
        select: {
          title: true,
          firstName: true,
          middleName: true,
          lastName: true,
          capacityEnabled: true,
          maximumStudents: true,
        },
      },
      companyRepProfile: {
        select: {
          firstName: true,
          middleName: true,
          lastName: true,
          jobTitle: true,
          department: true,
        },
      },
      industrySupervisorProfile: {
        select: {
          fullName: true,
          corporateEmail: true,
          technicalPosition: true,
          department: true,
          serviceStatus: true,
          company: {
            select: { name: true },
          },
        },
      },
    },
  });

  if (!user) {
    throw new AppError('User account not found.', 404, 'NOT_FOUND');
  }

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    identifier: user.identifier,
    role: user.role as Role,
    portalType: user.portalType as PortalType,
    status: user.status as UserStatus,
    phoneNumber: user.phoneNumber,
    accessExpiresAt: user.accessExpiresAt
      ? user.accessExpiresAt.toISOString()
      : null,
    createdAt: user.createdAt.toISOString(),
    studentProfile: user.studentProfile,
    mentorProfile: user.mentorProfile,
    companyRepProfile: user.companyRepProfile
      ? {
          ...user.companyRepProfile,
          companyName: user.company?.name ?? null,
        }
      : null,
    industrySupervisorProfile: user.industrySupervisorProfile
      ? {
          fullName: user.industrySupervisorProfile.fullName,
          corporateEmail: user.industrySupervisorProfile.corporateEmail,
          technicalPosition: user.industrySupervisorProfile.technicalPosition,
          department: user.industrySupervisorProfile.department,
          serviceStatus: user.industrySupervisorProfile.serviceStatus,
          companyName: user.industrySupervisorProfile.company.name,
        }
      : null,
  };
}

export async function updateUserProfile(
  userId: string,
  dto: UpdateProfileDTO
): Promise<UserProfileData> {
  await prisma.user.update({
    where: { id: userId },
    data: {
      phoneNumber: dto.phoneNumber ?? null,
    },
  });

  return getUserProfile(userId);
}

export async function listUserSessions(
  currentSessionId: string,
  headers: IncomingHttpHeaders
): Promise<ActiveSessionSummary[]> {
  const sessions = await auth.api.listSessions({
    headers: fromNodeHeaders(headers),
  });

  return sessions.map((session) => ({
    id: session.id,
    ipAddress: session.ipAddress ?? null,
    userAgent: session.userAgent ?? null,
    createdAt: new Date(session.createdAt).toISOString(),
    expiresAt: new Date(session.expiresAt).toISOString(),
    isCurrent: session.id === currentSessionId,
  }));
}

export async function revokeOtherUserSessions(
  headers: IncomingHttpHeaders,
  actorId?: string | null,
  ipAddress?: string | null
): Promise<void> {
  await auth.api.revokeOtherSessions({
    headers: fromNodeHeaders(headers),
  });

  await recordSystemAuditLog({
    action: 'SESSION_REVOKED_BY_USER',
    outcome: 'SUCCESS',
    actorId: actorId ?? null,
    targetUserId: actorId ?? null,
    headers,
    ipAddress,
  });
}
