import type { NextFunction, Request, Response } from 'express';
import { ApiResponse } from '../../../shared/utils/apiResponse';
import {
  getDepartmentHeadStudentProfile,
  listDepartmentHeadStudents,
} from '../services/students.service';
import {
  studentListQuerySchema,
  studentParamsSchema,
} from '../validations/department-head.validation';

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
