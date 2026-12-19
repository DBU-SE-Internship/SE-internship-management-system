import type { NextFunction, Request, Response } from 'express';
import type { AuthenticatedUser } from '../../../shared/types/express';
import { ApiResponse } from '../../../shared/utils/apiResponse';
import { AppError } from '../../../shared/utils/AppError';
import {
  assignStudentPlacement,
  listStudentPlacementOptions,
  unassignStudentPlacement,
} from '../services/student-placement-adjustments.service';
import {
  assignStudentPlacementSchema,
  studentParamsSchema,
} from '../validations/department-head.validation';

function getAuthenticatedUser(req: Request): AuthenticatedUser {
  if (!req.user) {
    throw new AppError('Authentication required.', 401, 'UNAUTHENTICATED');
  }
  return req.user;
}

export async function listStudentPlacementOptionsHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { studentId } = studentParamsSchema.parse(req.params);
    const options = await listStudentPlacementOptions(studentId);
    ApiResponse.success(res, options);
  } catch (error) {
    next(error);
  }
}

export async function assignStudentPlacementHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { studentId } = studentParamsSchema.parse(req.params);
    const { capacityId } = assignStudentPlacementSchema.parse(req.body);
    const placement = await assignStudentPlacement(
      studentId,
      capacityId,
      getAuthenticatedUser(req).id
    );
    ApiResponse.success(
      res,
      placement,
      'Student internship placement updated.'
    );
  } catch (error) {
    next(error);
  }
}

export async function unassignStudentPlacementHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { studentId } = studentParamsSchema.parse(req.params);
    const placement = await unassignStudentPlacement(studentId);
    ApiResponse.success(res, placement, 'Student unassigned from internship.');
  } catch (error) {
    next(error);
  }
}
