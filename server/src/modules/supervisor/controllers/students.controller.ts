import type { NextFunction, Request, Response } from 'express';
import { ApiResponse } from '../../../shared/utils/apiResponse';
import { AppError } from '../../../shared/utils/AppError';
import { supervisorStudentsService } from '../services/students.service';
import {
  listAssignedStudentsQuerySchema,
  studentIdParamsSchema,
} from '../validations/students.validation';

function getAuthenticatedSupervisorId(req: Request): string {
  if (!req.user?.id) {
    throw new AppError('Authentication required.', 401, 'UNAUTHENTICATED');
  }
  return req.user.id;
}

export async function listAssignedStudentsHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const supervisorId = getAuthenticatedSupervisorId(req);
    const query = listAssignedStudentsQuerySchema.parse(req.query);
    const result = await supervisorStudentsService.listAssignedStudents(
      supervisorId,
      query
    );

    ApiResponse.paginated(res, result.items, result.pagination);
  } catch (error) {
    next(error);
  }
}

export async function getAssignedStudentDetailsHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const supervisorId = getAuthenticatedSupervisorId(req);
    const { studentId } = studentIdParamsSchema.parse(req.params);
    const details = await supervisorStudentsService.getAssignedStudentDetails(
      supervisorId,
      studentId
    );

    ApiResponse.success(
      res,
      details,
      'Assigned student details retrieved successfully'
    );
  } catch (error) {
    next(error);
  }
}
