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
    };

    if (user.status === USER_STATUSES.INACTIVE) {
      throw new AppError(
        'Your account is inactive. Please contact the Department Head or Company Representative.',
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
