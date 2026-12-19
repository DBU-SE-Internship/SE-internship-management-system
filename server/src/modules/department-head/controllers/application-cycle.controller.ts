import type { NextFunction, Request, Response } from 'express';
import { ApiResponse } from '../../../shared/utils/apiResponse';
import {
  getInternshipApplicationCycleSettings,
  updateInternshipApplicationCycleSettings,
} from '../services/application-cycle.service';
import { updateInternshipApplicationCycleSchema } from '../validations/application-cycle.validation';

export async function getInternshipApplicationCycleHandler(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const result = await getInternshipApplicationCycleSettings();
    ApiResponse.success(res, result);
  } catch (error) {
    next(error);
  }
}

export async function updateInternshipApplicationCycleHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const input = updateInternshipApplicationCycleSchema.parse(req.body);
    const result = await updateInternshipApplicationCycleSettings(input);
    ApiResponse.success(
      res,
      result,
      'Internship application cycle settings updated successfully.'
    );
  } catch (error) {
    next(error);
  }
}
