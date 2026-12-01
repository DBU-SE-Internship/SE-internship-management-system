import type { NextFunction, Request, Response } from 'express';
import type { PortalType, Role } from '../constants/roles';
import { AppError } from '../utils/AppError';

/**
 * Restricts route access to users holding one of the specified roles.
 * Must be mounted after `authenticateSession`.
 */
export function requireRole(allowedRoles: readonly Role[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      return next(new AppError('Authentication required.', 401, 'UNAUTHENTICATED'));
    }

    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new AppError(
          'You do not have permission to perform this action.',
          403,
          'FORBIDDEN'
        )
      );
    }

    next();
  };
}

/**
 * Enforces portal segregation (INSIDER vs OUTSIDER).
 * Must be mounted after `authenticateSession`.
 */
export function requirePortal(portalType: PortalType) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      return next(new AppError('Authentication required.', 401, 'UNAUTHENTICATED'));
    }

    if (req.user.portalType !== portalType) {
      return next(
        new AppError(
          `Access restricted to ${portalType} portal users.`,
          403,
          'FORBIDDEN'
        )
      );
    }

    next();
  };
}
