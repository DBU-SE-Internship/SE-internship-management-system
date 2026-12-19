import type { NextFunction, Request, Response } from 'express';
import { ApiResponse } from '../../../shared/utils/apiResponse';
import {
  getDepartmentHeadReport,
  getDepartmentHeadReportsOverview,
} from '../services/reports.service';
import {
  departmentHeadReportQuerySchema,
  departmentHeadReportsOverviewQuerySchema,
} from '../validations/reports.validation';

export async function getDepartmentHeadReportsOverviewHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const query = departmentHeadReportsOverviewQuerySchema.parse(req.query);
    const overview = await getDepartmentHeadReportsOverview(query.academicYear);
    ApiResponse.success(res, overview);
  } catch (error) {
    next(error);
  }
}

export async function getDepartmentHeadReportHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const query = departmentHeadReportQuerySchema.parse(req.query);
    const report = await getDepartmentHeadReport(query);
    ApiResponse.success(res, report);
  } catch (error) {
    next(error);
  }
}
