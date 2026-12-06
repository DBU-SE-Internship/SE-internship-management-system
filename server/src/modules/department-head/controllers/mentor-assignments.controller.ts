import type { NextFunction, Request, Response } from 'express';
import type { AuthenticatedUser } from '../../../shared/types/express';
import { ApiResponse } from '../../../shared/utils/apiResponse';
import { AppError } from '../../../shared/utils/AppError';
import {
  createStudentMentorAssignment,
  reassignStudentMentorAssignment,
} from '../services/mentor-assignments.service';
import { listAvailableMentors } from '../services/mentor-workload.service';
import {
  availableMentorListQuerySchema,
  createStudentMentorAssignmentSchema,
  studentParamsSchema,
} from '../validations/department-head.validation';

function getAuthenticatedUser(req: Request): AuthenticatedUser {
  if (!req.user) {
    throw new AppError('Authentication required.', 401, 'UNAUTHENTICATED');
  }
  return req.user;
}

export async function listAvailableMentorsHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const query = availableMentorListQuerySchema.parse(req.query);
    const result = await listAvailableMentors(query);
    ApiResponse.paginated(res, result.items, result.pagination);
  } catch (error) {
    next(error);
  }
}

export async function createStudentMentorAssignmentHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { studentId } = studentParamsSchema.parse(req.params);
    const input = createStudentMentorAssignmentSchema.parse(req.body);
    const assignment = await createStudentMentorAssignment(
      studentId,
      input,
      getAuthenticatedUser(req).id
    );
    ApiResponse.created(res, assignment, 'Mentor assigned successfully.');
  } catch (error) {
    next(error);
  }
}

export async function reassignStudentMentorAssignmentHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { studentId } = studentParamsSchema.parse(req.params);
    const input = createStudentMentorAssignmentSchema.parse(req.body);
    const assignment = await reassignStudentMentorAssignment(
      studentId,
      input,
      getAuthenticatedUser(req).id
    );
    ApiResponse.created(res, assignment, 'Mentor reassigned successfully.');
  } catch (error) {
    next(error);
  }
}
