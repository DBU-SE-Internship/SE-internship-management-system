import type { NextFunction, Request, Response } from 'express';
import { ApiResponse } from '../../../shared/utils/apiResponse';
import { AppError } from '../../../shared/utils/AppError';
import { supervisorEvaluationsService } from '../services/evaluations.service';
import {
  monthlyEvaluationActionSchema,
  monthlyEvaluationParamsSchema,
  saveEvaluationDraftSchema,
  submitEvaluationSchema,
} from '../validations/evaluations.validation';
import { studentIdParamsSchema } from '../validations/students.validation';

function getAuthenticatedUserId(req: Request): string {
  if (!req.user?.id) {
    throw new AppError('Authentication required.', 401, 'UNAUTHENTICATED');
  }
  return req.user.id;
}

function getAuthenticatedSupervisorName(req: Request): string {
  return req.user?.name?.trim() || 'Company Supervisor';
}

export async function listSupervisorEvaluationsHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const supervisorId = getAuthenticatedUserId(req);
    const items = await supervisorEvaluationsService.listEvaluations(supervisorId);

    ApiResponse.success(
      res,
      items,
      'Supervisor evaluations overview retrieved successfully'
    );
  } catch (error) {
    next(error);
  }
}

export async function getSupervisorEvaluationDetailHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const supervisorId = getAuthenticatedUserId(req);
    const { studentId } = studentIdParamsSchema.parse(req.params);
    const detail =
      await supervisorEvaluationsService.getStudentEvaluationPreview(
        supervisorId,
        studentId,
        getAuthenticatedSupervisorName(req)
      );

    ApiResponse.success(
      res,
      detail,
      'Student evaluation breakdown retrieved successfully'
    );
  } catch (error) {
    next(error);
  }
}

export async function saveSupervisorEvaluationDraftHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const supervisorId = getAuthenticatedUserId(req);
    const { studentId } = studentIdParamsSchema.parse(req.params);
    const body = saveEvaluationDraftSchema.parse(req.body);
    const saved = await supervisorEvaluationsService.saveEvaluationDraft(
      supervisorId,
      studentId,
      body,
      getAuthenticatedSupervisorName(req)
    );

    ApiResponse.success(
      res,
      saved,
      'Evaluation draft saved successfully'
    );
  } catch (error) {
    next(error);
  }
}

export async function submitSupervisorEvaluationHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const supervisorId = getAuthenticatedUserId(req);
    const { studentId } = studentIdParamsSchema.parse(req.params);
    const body = submitEvaluationSchema.parse(req.body);
    const submitted = await supervisorEvaluationsService.submitStudentEvaluation(
      supervisorId,
      studentId,
      body,
      getAuthenticatedSupervisorName(req)
    );

    ApiResponse.success(
      res,
      submitted,
      'Final supervisor evaluation submitted and locked successfully'
    );
  } catch (error) {
    next(error);
  }
}

export async function saveMonthlyEvaluationDraftHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const supervisorId = getAuthenticatedUserId(req);
    const { studentId, monthNumber } = monthlyEvaluationParamsSchema.parse(
      req.params
    );
    const body = monthlyEvaluationActionSchema.parse(req.body);
    const updated = await supervisorEvaluationsService.saveMonthlyEvaluation(
      supervisorId,
      studentId,
      monthNumber,
      body,
      'DRAFT',
      getAuthenticatedSupervisorName(req)
    );

    ApiResponse.success(
      res,
      updated,
      `Month ${monthNumber} evaluation draft saved successfully`
    );
  } catch (error) {
    next(error);
  }
}

export async function submitMonthlyEvaluationHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const supervisorId = getAuthenticatedUserId(req);
    const { studentId, monthNumber } = monthlyEvaluationParamsSchema.parse(
      req.params
    );
    const body = monthlyEvaluationActionSchema.parse(req.body);
    const updated = await supervisorEvaluationsService.saveMonthlyEvaluation(
      supervisorId,
      studentId,
      monthNumber,
      body,
      'SUBMITTED',
      getAuthenticatedSupervisorName(req)
    );

    ApiResponse.success(
      res,
      updated,
      `Month ${monthNumber} performance evaluation submitted successfully`
    );
  } catch (error) {
    next(error);
  }
}

export async function getStudentEvaluationViewHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const studentId = getAuthenticatedUserId(req);
    const result =
      await supervisorEvaluationsService.getStudentVisibleEvaluation(studentId);

    ApiResponse.success(
      res,
      result,
      'Student supervisor evaluation retrieved successfully'
    );
  } catch (error) {
    next(error);
  }
}
