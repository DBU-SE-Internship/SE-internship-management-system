import type { NextFunction, Request, Response } from 'express';
import { ApiResponse } from '../../../shared/utils/apiResponse';
import {
  mentorListQuerySchema,
  mentorParamsSchema,
} from '../validations/department-head.validation';
import {
  getAcademicMentor,
  listAcademicMentors,
} from '../services/mentors.service';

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
