import type { NextFunction, Request, Response } from 'express';
import { ApiResponse } from '../../shared/utils/apiResponse';
import {
  getDefenseCommitteeAccess,
  getScheduleDeliverables,
  listActiveRubricCriteria,
  listAssignedDefenseRooms,
  listCandidateSchedules,
  submitDefenseEvaluation,
  updateCandidateAttendance,
} from './defense-committee.service';
import {
  scheduleListQuerySchema,
  scheduleParamsSchema,
  submitEvaluationSchema,
  updateAttendanceSchema,
} from './defense-committee.validation';

export async function getDefenseAccessHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const access = await getDefenseCommitteeAccess(req.user!.id, req.user!.role);
    ApiResponse.success(res, access);
  } catch (error) {
    next(error);
  }
}

export async function listAssignedRoomsHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const rooms = await listAssignedDefenseRooms(req.user!.id);
    ApiResponse.success(res, rooms);
  } catch (error) {
    next(error);
  }
}

export async function listCandidateSchedulesHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const query = scheduleListQuerySchema.parse(req.query);
    const schedules = await listCandidateSchedules(req.user!.id, query);
    ApiResponse.success(res, schedules);
  } catch (error) {
    next(error);
  }
}

export async function getScheduleDeliverablesHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { scheduleId } = scheduleParamsSchema.parse(req.params);
    const deliverables = await getScheduleDeliverables(req.user!.id, scheduleId);
    ApiResponse.success(res, deliverables);
  } catch (error) {
    next(error);
  }
}

export async function updateCandidateAttendanceHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { scheduleId } = scheduleParamsSchema.parse(req.params);
    const dto = updateAttendanceSchema.parse(req.body);
    const result = await updateCandidateAttendance(req.user!.id, scheduleId, dto);
    ApiResponse.success(res, result, 'Candidate attendance updated.');
  } catch (error) {
    next(error);
  }
}

export async function listActiveRubricHandler(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const criteria = await listActiveRubricCriteria();
    ApiResponse.success(res, criteria);
  } catch (error) {
    next(error);
  }
}

export async function submitDefenseEvaluationHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { scheduleId } = scheduleParamsSchema.parse(req.params);
    const dto = submitEvaluationSchema.parse(req.body);
    const evaluation = await submitDefenseEvaluation(req.user!.id, scheduleId, dto);
    ApiResponse.success(
      res,
      evaluation,
      dto.isFinalized ? 'Final evaluation submitted.' : 'Draft evaluation saved.'
    );
  } catch (error) {
    next(error);
  }
}
