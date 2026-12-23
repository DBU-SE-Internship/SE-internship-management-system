import type { NextFunction, Request, Response } from 'express';
import type { PortalType, Role } from '../constants/roles';
import { AppError } from '../utils/AppError';
import { recordSystemAuditLog } from '../utils/auditLogger';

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
      void recordSystemAuditLog({
        action: 'PERMISSION_DENIED_PROBE',
        outcome: 'FAILURE',
        actorId: req.user.id,
        headers: req.headers,
        ipAddress: req.ip || req.socket.remoteAddress || null,
        metadata: {
          path: req.originalUrl,
          method: req.method,
          userRole: req.user.role,
        },
      });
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
      void recordSystemAuditLog({
        action: 'PERMISSION_DENIED_PROBE',
        outcome: 'FAILURE',
        actorId: req.user.id,
        headers: req.headers,
        ipAddress: req.ip || req.socket.remoteAddress || null,
        metadata: {
          path: req.originalUrl,
          method: req.method,
          userRole: req.user.role,
          requiredPortal: portalType,
        },
      });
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
