import type { NextFunction, Request, Response } from 'express';
import { ApiResponse } from '../../../shared/utils/apiResponse';
import {
  getDepartmentHeadStudentProfile,
  listDepartmentHeadStudents,
} from '../services/students.service';
import {
  studentListQuerySchema,
  studentParamsSchema,
  updateUserAccountStatusSchema,
} from '../validations/department-head.validation';
import { updateStudentAccountStatus } from '../services/user-account-status.service';

export async function listDepartmentHeadStudentsHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const query = studentListQuerySchema.parse(req.query);
    const result = await listDepartmentHeadStudents(query);
    ApiResponse.paginated(res, result.items, result.pagination);
  } catch (error) {
    next(error);
  }
}

export async function getDepartmentHeadStudentProfileHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { studentId } = studentParamsSchema.parse(req.params);
    const profile = await getDepartmentHeadStudentProfile(studentId);
    ApiResponse.success(res, profile);
  } catch (error) {
    next(error);
  }
}

export async function updateStudentAccountStatusHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { studentId } = studentParamsSchema.parse(req.params);
    const input = updateUserAccountStatusSchema.parse(req.body);
    const result = await updateStudentAccountStatus(studentId, input);
    ApiResponse.success(res, result, 'Student account status updated successfully.');
  } catch (error) {
    next(error);
  }
}
