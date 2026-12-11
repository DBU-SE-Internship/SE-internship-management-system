import type { NextFunction, Request, Response } from 'express';
import type { AuthenticatedUser } from '../../shared/types/express';
import { ApiResponse } from '../../shared/utils/apiResponse';
import { AppError } from '../../shared/utils/AppError';
import {
  assignStudentToSupervisor,
  assignStudentsGroupToSupervisor,
  listAssignmentsByStudent,
  listAssignmentsBySupervisor,
  listCompanyAssignmentHistory,
  listCompanyAssignments,
  reassignStudentSupervisor,
} from './assignments.service';
import {
  listAssignmentsQuerySchema,
  type AssignStudentToSupervisorDTO,
  type AssignmentPlacementParamsDTO,
  type AssignmentStudentParamsDTO,
  type AssignmentSupervisorParamsDTO,
  type GroupAssignStudentsDTO,
  type ReassignStudentSupervisorDTO,
} from './assignments.validation';

function requireUser(req: Request): AuthenticatedUser {
  if (!req.user) {
    throw new AppError('Authentication required.', 401, 'UNAUTHENTICATED');
  }
  return req.user;
}

export async function assignStudentToSupervisorHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const dto = req.body as AssignStudentToSupervisorDTO;
    const result = await assignStudentToSupervisor(requireUser(req), dto);
    ApiResponse.created(
      res,
      result,
      'Student assigned to industry supervisor successfully.'
    );
  } catch (error) {
    next(error);
  }
}

export async function assignStudentsGroupHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const dto = req.body as GroupAssignStudentsDTO;
    const result = await assignStudentsGroupToSupervisor(requireUser(req), dto);
    ApiResponse.created(
      res,
      result,
      `${result.assignedCount} student(s) assigned to ${result.supervisorName} successfully.`
    );
  } catch (error) {
    next(error);
  }
}

export async function listCompanyAssignmentsHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const query = listAssignmentsQuerySchema.parse(req.query);
    const result = await listCompanyAssignments(requireUser(req), query);
    ApiResponse.success(res, result);
  } catch (error) {
    next(error);
  }
}

export async function listCompanyAssignmentHistoryHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const query = listAssignmentsQuerySchema.parse({
      ...req.query,
      status: req.query.status ?? 'ALL',
    });
    const result = await listCompanyAssignmentHistory(requireUser(req), query);
    ApiResponse.success(res, result);
  } catch (error) {
    next(error);
  }
}

export async function listAssignmentsBySupervisorHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { supervisorId } =
      req.params as unknown as AssignmentSupervisorParamsDTO;
    const result = await listAssignmentsBySupervisor(
      requireUser(req),
      supervisorId
    );
    ApiResponse.success(res, result);
  } catch (error) {
    next(error);
  }
}

export async function listAssignmentsByStudentHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { studentId } = req.params as unknown as AssignmentStudentParamsDTO;
    const result = await listAssignmentsByStudent(requireUser(req), studentId);
    ApiResponse.success(res, result);
  } catch (error) {
    next(error);
  }
}

export async function reassignStudentSupervisorHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { placementId } =
      req.params as unknown as AssignmentPlacementParamsDTO;
    const dto = req.body as ReassignStudentSupervisorDTO;
    const result = await reassignStudentSupervisor(
      requireUser(req),
      placementId,
      dto
    );
    ApiResponse.success(
      res,
      result,
      'Student reassigned to replacement industry supervisor cleanly.'
    );
  } catch (error) {
    next(error);
  }
}
