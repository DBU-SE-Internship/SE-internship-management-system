import type { NextFunction, Request, Response } from 'express';
import { ApiResponse } from '../../shared/utils/apiResponse';
import {
  getActiveGradingWeights,
  listMentorEvaluations,
  upsertGradingWeights,
  upsertMentorEvaluation,
} from './grading.service';
import {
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
