import type { IncomingHttpHeaders } from 'node:http';
import { fromNodeHeaders } from 'better-auth/node';
import { prisma } from '../../config/prisma';
import { auth } from '../../lib/auth';
import {
  PORTAL_TYPES,
  USER_STATUSES,
  type PortalType,
  type Role,
  type UserStatus,
} from '../../shared/constants/roles';
import { AppError } from '../../shared/utils/AppError';
import { markCompanyRepActivatedIfApplicable } from '../companies';
import { ROLE_DASHBOARD_PATHS, type ChangePasswordResult, type PortalLoginResult } from './auth.types';
import type { ChangePasswordDTO, PortalLoginDTO } from './auth.validation';

export async function loginWithPortal(
  dto: PortalLoginDTO,
  expectedPortal: PortalType,
  headers: IncomingHttpHeaders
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
    },
  });

  if (!user) {
    throw new AppError('Invalid email or password.', 401, 'UNAUTHENTICATED');
  }

  // #40: Enforce Portal Type Segregation before creating any session
  if (user.portalType !== expectedPortal) {
    const designatedPortal =
      user.portalType === PORTAL_TYPES.INSIDER
        ? 'University Portal'
        : 'Industry Partner Portal';

    throw new AppError(
      `Access denied for this portal. Please sign in through the ${designatedPortal}.`,
      403,
      'FORBIDDEN'
    );
  }

  // #41: Account Status Verification during login
  if (user.status === USER_STATUSES.INACTIVE) {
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
    throw new AppError('Invalid email or password.', 401, 'UNAUTHENTICATED');
  }

  const cookies = signInResponse.headers.getSetCookie();
  const role = user.role as Role;
  const status = user.status as UserStatus;

  // #42: Determine destination path based on account status and role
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
  headers: IncomingHttpHeaders
): Promise<string[]> {
  const signOutResponse = await auth.api.signOut({
    headers: fromNodeHeaders(headers),
    asResponse: true,
  });

  return signOutResponse.headers.getSetCookie();
}

export async function changeUserPassword(
  userId: string,
  role: Role,
  dto: ChangePasswordDTO,
  headers: IncomingHttpHeaders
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

  return {
    redirectTo: ROLE_DASHBOARD_PATHS[role],
    cookies: changeResponse.headers.getSetCookie(),
  };
}
