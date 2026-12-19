import type { NextFunction, Request, Response } from 'express';
import { ApiResponse } from '../../../shared/utils/apiResponse';
import {
  mentorAssignedStudentsQuerySchema,
  mentorListQuerySchema,
  mentorParamsSchema,
  mentorWorkloadQuerySchema,
  updateMentorCapacitySchema,
  updateUserAccountStatusSchema,
} from '../validations/department-head.validation';
import {
  getAcademicMentor,
  listAcademicMentors,
} from '../services/mentors.service';
import { listMentorAssignedStudents } from '../services/mentor-assigned-students.service';
import {
  getMentorManagementOverview,
  listMentorWorkloads,
  updateMentorCapacity,
} from '../services/mentor-workload.service';
import { updateMentorAccountStatus } from '../services/user-account-status.service';

export async function listAcademicMentorsHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const query = mentorListQuerySchema.parse(req.query);
    const result = await listAcademicMentors(query);
    ApiResponse.paginated(res, result.items, result.pagination);
  } catch (error) {
    next(error);
  }
}

export async function listMentorWorkloadsHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const query = mentorWorkloadQuerySchema.parse(req.query);
    const result = await listMentorWorkloads(query);
    ApiResponse.paginated(res, result.items, result.pagination);
  } catch (error) {
    next(error);
  }
}

export async function updateMentorCapacityHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { mentorId } = mentorParamsSchema.parse(req.params);
    const input = updateMentorCapacitySchema.parse(req.body);
    const result = await updateMentorCapacity(mentorId, input);
    ApiResponse.success(res, result);
  } catch (error) {
    next(error);
  }
}

export async function updateMentorAccountStatusHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { mentorId } = mentorParamsSchema.parse(req.params);
    const input = updateUserAccountStatusSchema.parse(req.body);
    const result = await updateMentorAccountStatus(mentorId, input);
    ApiResponse.success(res, result, 'Mentor account status updated successfully.');
  } catch (error) {
    next(error);
  }
}

export async function getMentorManagementOverviewHandler(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const overview = await getMentorManagementOverview();
    ApiResponse.success(res, overview);
  } catch (error) {
    next(error);
  }
}

export async function getAcademicMentorHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { mentorId } = mentorParamsSchema.parse(req.params);
    const mentor = await getAcademicMentor(mentorId);
    ApiResponse.success(res, mentor);
  } catch (error) {
    next(error);
  }
}

export async function getMentorAssignedStudentsHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { mentorId } = mentorParamsSchema.parse(req.params);
    const query = mentorAssignedStudentsQuerySchema.parse(req.query);
    const result = await listMentorAssignedStudents(mentorId, query);
    ApiResponse.paginated(res, result.items, result.pagination);
  } catch (error) {
    next(error);
  }
}
