import type { NextFunction, Request, Response } from 'express';
import { ApiResponse } from '../../shared/utils/apiResponse';
import {
  provisionCompany,
  provisionMentor,
  provisionStudent,
} from './users.service';
import type {
  RegisterCompanyDTO,
  RegisterMentorDTO,
  RegisterStudentDTO,
} from './users.validation';

export async function registerStudentHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const result = await provisionStudent(
      req.body as RegisterStudentDTO,
      req.user!.id
    );
    ApiResponse.created(res, result, 'Student account provisioned successfully');
  } catch (error) {
    next(error);
  }
}

export async function registerMentorHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const result = await provisionMentor(
      req.body as RegisterMentorDTO,
      req.user!.id
    );
    ApiResponse.created(res, result, 'Mentor account provisioned successfully');
  } catch (error) {
    next(error);
  }
}

export async function registerCompanyHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const result = await provisionCompany(
      req.body as RegisterCompanyDTO,
      req.user!.id
    );
    ApiResponse.created(
      res,
      result,
      'Company and representative account provisioned successfully'
    );
  } catch (error) {
    next(error);
  }
}
