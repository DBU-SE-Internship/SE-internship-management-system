import type { NextFunction, Request, Response } from 'express';
import { ApiResponse } from '../../../shared/utils/apiResponse';
import {
  getStudentAcademicMilestones,
  getStudentDashboardSummary,
  getStudentDefenseScheduleById,
  getStudentDefenseSchedules,
} from '../services/dashboard-schedule.service';
import { requireAuthenticatedUser } from '../utils/request-user';
import type { ScheduleIdParamDTO } from '../validations/placement.validation';

export async function getStudentDashboardHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = requireAuthenticatedUser(req);
    const dashboard = await getStudentDashboardSummary(user);
    ApiResponse.success(
      res,
      dashboard,
      'Student dashboard summary retrieved successfully.'
    );
  } catch (error) {
    next(error);
  }
}

export async function getStudentScheduleHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = requireAuthenticatedUser(req);
    const schedules = await getStudentDefenseSchedules(user.id);
    ApiResponse.success(
      res,
      schedules,
      'Student defense schedules retrieved successfully.'
    );
  } catch (error) {
    next(error);
  }
}

export async function getStudentScheduleByIdHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = requireAuthenticatedUser(req);
    const { scheduleId } = req.params as unknown as ScheduleIdParamDTO;
    const schedule = await getStudentDefenseScheduleById(user.id, scheduleId);
    ApiResponse.success(
      res,
      schedule,
      'Student defense schedule retrieved successfully.'
    );
  } catch (error) {
    next(error);
  }
}

export async function getStudentMilestonesHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = requireAuthenticatedUser(req);
    const milestones = await getStudentAcademicMilestones(user);
    ApiResponse.success(
      res,
      milestones,
      'Student academic milestones retrieved successfully.'
    );
  } catch (error) {
    next(error);
  }
}
