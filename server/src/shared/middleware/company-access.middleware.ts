import type { NextFunction, Request, Response } from 'express';
import { ROLES, USER_STATUSES } from '../constants/roles';
import { AppError } from '../utils/AppError';

/**
 * Allows Department Heads to manage any company and Company Reps to manage
 * only the company linked to their account. Mount after authenticateSession.
 */
export function requireCompanyAccess(
  req: Request,
  _res: Response,
  next: NextFunction
): void {
  const user = req.user;
  if (!user) {
    return next(new AppError('Authentication required.', 401, 'UNAUTHENTICATED'));
  }

  if (user.status !== USER_STATUSES.ACTIVE) {
    return next(
      new AppError(
        'Complete account activation before managing internship opportunities.',
        403,
        'FORBIDDEN'
      )
    );
  }

  if (user.role === ROLES.DEPARTMENT_HEAD) {
    return next();
  }

  const requestedCompanyId = req.params.companyId;
  if (
    user.role !== ROLES.COMPANY_REP ||
    !user.companyId ||
    !requestedCompanyId ||
    user.companyId !== requestedCompanyId
  ) {
    return next(
      new AppError(
        'You do not have permission to manage this company.',
        403,
        'FORBIDDEN'
      )
    );
  }

  next();
}
