import type { NextFunction, Request, Response } from 'express';
import { ApiResponse } from '../../../shared/utils/apiResponse';
import { getDepartmentHeadDashboardAnalytics } from '../services/dashboard-analytics.service';
import { departmentHeadDashboardAnalyticsQuerySchema } from '../validations/dashboard-analytics.validation';

export async function getDepartmentHeadDashboardAnalyticsHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const query = departmentHeadDashboardAnalyticsQuerySchema.parse(req.query);
    const result = await getDepartmentHeadDashboardAnalytics(query.batch);
    ApiResponse.success(res, result);
  } catch (error) {
    next(error);
  }
}
