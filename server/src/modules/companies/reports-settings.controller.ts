import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../../shared/utils/AppError';
import { ApiResponse } from '../../shared/utils/apiResponse';
import { getCompanyReports } from './reports-settings.service';
import { getCompanyReportsQuerySchema } from './reports-settings.validation';

export async function getMyCompanyReportsHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError('Authentication required.', 401, 'UNAUTHENTICATED');
    }

    const query = getCompanyReportsQuerySchema.parse(req.query);
    const reports = await getCompanyReports(req.user, query);
    ApiResponse.success(res, reports);
  } catch (error) {
    next(error);
  }
}
