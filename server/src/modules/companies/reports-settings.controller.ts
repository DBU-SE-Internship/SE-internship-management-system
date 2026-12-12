import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../../shared/utils/AppError';
import { ApiResponse } from '../../shared/utils/apiResponse';
import {
  getCompanyRepSettings,
  getCompanyReports,
  updateCompanyRepSettings,
} from './reports-settings.service';
import {
  getCompanyReportsQuerySchema,
  type UpdateCompanyRepSettingsDTO,
} from './reports-settings.validation';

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

export async function getMyCompanyRepSettingsHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError('Authentication required.', 401, 'UNAUTHENTICATED');
    }

    const settings = await getCompanyRepSettings(req.user);
    ApiResponse.success(res, settings);
  } catch (error) {
    next(error);
  }
}

export async function updateMyCompanyRepSettingsHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError('Authentication required.', 401, 'UNAUTHENTICATED');
    }

    const dto = req.body as UpdateCompanyRepSettingsDTO;
    const updated = await updateCompanyRepSettings(req.user, dto);
    ApiResponse.success(res, updated, 'Representative settings updated successfully.');
  } catch (error) {
    next(error);
  }
}
