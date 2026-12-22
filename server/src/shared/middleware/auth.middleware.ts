import type { NextFunction, Request, Response } from 'express';
import { fromNodeHeaders } from 'better-auth/node';
import { auth } from '../../lib/auth';
import { AppError } from '../utils/AppError';
import { USER_STATUSES, type PortalType, type Role, type UserStatus } from '../constants/roles';

/**
 * Resolves the Better Auth session from cookies/headers, attaches req.user & req.session,
 * and blocks unauthenticated or INACTIVE users.
 */
export async function authenticateSession(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const sessionData = await auth.api.getSession({
      headers: fromNodeHeaders(req.headers),
    });

    if (!sessionData || !sessionData.user || !sessionData.session) {
      throw new AppError('Authentication required. Please log in.', 401, 'UNAUTHENTICATED');
    }

    const user = sessionData.user as typeof sessionData.user & {
      identifier: string;
      role: Role;
      portalType: PortalType;
      status: UserStatus;
      phoneNumber?: string | null;
      companyId?: string | null;
      accessExpiresAt?: Date | string | null;
    };

    if (user.status === USER_STATUSES.INACTIVE) {
      throw new AppError(
        'Your account is inactive. Please contact the Department Head or Company Representative.',
        403,
        'FORBIDDEN'
      );
    }

    if (user.accessExpiresAt && new Date(user.accessExpiresAt) <= new Date()) {
      throw new AppError(
        'Your defense evaluation access period has expired. Please contact the Department Head.',
        403,
        'FORBIDDEN'
      );
    }

    req.user = {
      id: user.id,
      name: user.name,
      email: user.email,
      identifier: user.identifier,
      role: user.role,
      portalType: user.portalType,
      status: user.status,
      phoneNumber: user.phoneNumber ?? null,
      companyId: user.companyId ?? null,
    };

    req.session = {
      id: sessionData.session.id,
      token: sessionData.session.token,
      expiresAt: sessionData.session.expiresAt,
      userId: sessionData.session.userId,
    };

    next();
  } catch (error) {
    next(error);
  }
}

/**
 * Ensures the authenticated user's account status is ACTIVE (blocks both INACTIVE
 * and PENDING_PASSWORD_CHANGE users from accessing protected domain resources).
 * Must be mounted after `authenticateSession`.
 */
export function requireActiveAccount(
  req: Request,
  _res: Response,
  next: NextFunction
): void {
  if (!req.user) {
    return next(new AppError('Authentication required.', 401, 'UNAUTHENTICATED'));
  }

  if (req.user.status === USER_STATUSES.INACTIVE) {
    return next(
      new AppError(
        'Your account is inactive. Please contact the Department Head or Company Representative.',
        403,
        'FORBIDDEN'
      )
    );
  }

  if (req.user.status === USER_STATUSES.PENDING_PASSWORD_CHANGE) {
    return next(
      new AppError(
        'You must complete your initial password setup before accessing protected resources.',
        403,
        'FORBIDDEN'
      )
    );
  }

  if (req.user.status !== USER_STATUSES.ACTIVE) {
    return next(new AppError('Your account is not active.', 403, 'FORBIDDEN'));
  }

  next();


}
