import type { NextFunction, Request, Response } from 'express';
import { ApiResponse } from '../../../shared/utils/apiResponse';
import {
  getStudentFinalizedEvaluationById,
  getStudentGradesOverview,
  getStudentPublishedDepartmentalGrade,
  getStudentPublishedDepartmentalGradeById,
  listStudentFinalizedDefenseEvaluations,
} from '../services/grades.service';
import { requireAuthenticatedUser } from '../utils/request-user';
import type {
  EvaluationIdParamDTO,
  GradeIdParamDTO,
} from '../validations/grades.validation';

export async function getStudentGradesOverviewHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = requireAuthenticatedUser(req);
    const overview = await getStudentGradesOverview(user.id);
    ApiResponse.success(res, overview);
  } catch (error) {
    next(error);
  }
}

export async function listStudentFinalizedEvaluationsHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = requireAuthenticatedUser(req);
    const evaluations = await listStudentFinalizedDefenseEvaluations(user.id);
    ApiResponse.success(res, evaluations);
  } catch (error) {
    next(error);
  }
}

export async function getStudentFinalizedEvaluationByIdHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = requireAuthenticatedUser(req);
    const { evaluationId } = req.params as unknown as EvaluationIdParamDTO;
    const evaluation = await getStudentFinalizedEvaluationById(
      user.id,
      evaluationId
    );
    ApiResponse.success(res, evaluation);
  } catch (error) {
    next(error);
  }
}

export async function getStudentPublishedDepartmentalGradeHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = requireAuthenticatedUser(req);
    const grade = await getStudentPublishedDepartmentalGrade(user.id);
    ApiResponse.success(res, grade);
  } catch (error) {
    next(error);
  }
}

export async function getStudentPublishedDepartmentalGradeByIdHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = requireAuthenticatedUser(req);
    const { gradeId } = req.params as unknown as GradeIdParamDTO;
    const grade = await getStudentPublishedDepartmentalGradeById(
      user.id,
      gradeId
    );
    ApiResponse.success(res, grade);
  } catch (error) {
    next(error);
  }
}
