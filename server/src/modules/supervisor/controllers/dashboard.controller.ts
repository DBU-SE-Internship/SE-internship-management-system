import type { NextFunction, Request, Response } from 'express';
import { ApiResponse } from '../../../shared/utils/apiResponse';
import { AppError } from '../../../shared/utils/AppError';
import { supervisorDashboardService } from '../services/dashboard.service';

function getAuthenticatedSupervisorId(req: Request): string {
  if (!req.user?.id) {
    throw new AppError('Authentication required.', 401, 'UNAUTHENTICATED');
  }
  return req.user.id;
}

export async function getDashboardSummaryHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const supervisorId = getAuthenticatedSupervisorId(req);
    const summary = await supervisorDashboardService.getDashboardSummary(supervisorId);
    ApiResponse.success(res, summary, 'Supervisor dashboard retrieved successfully');
  } catch (error) {
    next(error);
  }
}

export async function getAssignedStudentCountHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const supervisorId = getAuthenticatedSupervisorId(req);
    const data = await supervisorDashboardService.getAssignedStudentCount(supervisorId);
    ApiResponse.success(res, data);
  } catch (error) {
    next(error);
  }
}

export async function getPendingTaskReviewsCountHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const supervisorId = getAuthenticatedSupervisorId(req);
    const data = await supervisorDashboardService.getPendingTaskReviewsCount(supervisorId);
    ApiResponse.success(res, data);
  } catch (error) {
    next(error);
  }
}

export async function getAbsenceWarningsHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const supervisorId = getAuthenticatedSupervisorId(req);
    const data = await supervisorDashboardService.getAbsenceWarnings(supervisorId);
    ApiResponse.success(res, data);
  } catch (error) {
    next(error);
  }
}

export async function getUpcomingVisitsHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const supervisorId = getAuthenticatedSupervisorId(req);
    const data = await supervisorDashboardService.getUpcomingVisits(supervisorId);
    ApiResponse.success(res, data);
  } catch (error) {
    next(error);
  }
}

export async function getUnreadMessagesCountHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const supervisorId = getAuthenticatedSupervisorId(req);
    const data = await supervisorDashboardService.getUnreadMessagesCount(supervisorId);
    ApiResponse.success(res, data);
  } catch (error) {
    next(error);
  }
}
