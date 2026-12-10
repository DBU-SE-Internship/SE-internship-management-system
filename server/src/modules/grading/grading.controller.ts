import type { NextFunction, Request, Response } from 'express';
import { ApiResponse } from '../../shared/utils/apiResponse';
import {
  calculateAndUpsertDepartmentalGrade,
  getActiveGradingWeights,
  listDepartmentalConsolidation,
  listMentorEvaluations,
  publishDepartmentalGrade,
  unpublishDepartmentalGrade,
  upsertGradingWeights,
  upsertMentorEvaluation,
} from './grading.service';
import {
  calculateDepartmentalGradeSchema,
  gradeParamsSchema,
  placementParamsSchema,
  updateGradingWeightsSchema,
  upsertMentorEvaluationSchema,
  weightsQuerySchema,
} from './grading.validation';

export async function getGradingWeightsHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const query = weightsQuerySchema.parse(req.query);
    const weights = await getActiveGradingWeights(query.academicYear);
    ApiResponse.success(res, weights);
  } catch (error) {
    next(error);
  }
}

export async function updateGradingWeightsHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const dto = updateGradingWeightsSchema.parse(req.body);
    const weights = await upsertGradingWeights(dto, req.user!.id);
    ApiResponse.success(res, weights, 'Grading weights updated.');
  } catch (error) {
    next(error);
  }
}

export async function listMentorEvaluationsHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const items = await listMentorEvaluations(req.user!.id);
    ApiResponse.success(res, items);
  } catch (error) {
    next(error);
  }
}

export async function upsertMentorEvaluationHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { placementId } = placementParamsSchema.parse(req.params);
    const dto = upsertMentorEvaluationSchema.parse(req.body);
    const evaluation = await upsertMentorEvaluation(
      req.user!.id,
      placementId,
      dto
    );
    ApiResponse.success(
      res,
      evaluation,
      dto.submit ? 'Mentor evaluation submitted.' : 'Mentor evaluation draft saved.'
    );
  } catch (error) {
    next(error);
  }
}

export async function listDepartmentalConsolidationHandler(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const items = await listDepartmentalConsolidation();
    ApiResponse.success(res, items);
  } catch (error) {
    next(error);
  }
}

export async function calculateDepartmentalGradeHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { placementId } = placementParamsSchema.parse(req.params);
    const dto = calculateDepartmentalGradeSchema.parse(req.body ?? {});
    const grade = await calculateAndUpsertDepartmentalGrade(placementId, dto);
    ApiResponse.success(res, grade, 'Departmental grade calculated.');
  } catch (error) {
    next(error);
  }
}

export async function publishDepartmentalGradeHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { gradeId } = gradeParamsSchema.parse(req.params);
    const result = await publishDepartmentalGrade(gradeId, req.user!.id);
    ApiResponse.success(res, result, 'Departmental grade published.');
  } catch (error) {
    next(error);
  }
}

export async function unpublishDepartmentalGradeHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { gradeId } = gradeParamsSchema.parse(req.params);
    const result = await unpublishDepartmentalGrade(gradeId);
    ApiResponse.success(res, result, 'Departmental grade unpublished.');
  } catch (error) {
    next(error);
  }
}
