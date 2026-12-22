import type { NextFunction, Request, Response } from 'express';
import { ApiResponse } from '../../../shared/utils/apiResponse';
import {
  assignDefensePanel,
  createDefenseRoom,
  createDefenseSchedule,
  createExternalEvaluator,
  createRubricCriterion,
  listConsolidatedScores,
  listDefenseRooms,
  listEligibleEvaluators,
  listRubricCriteria,
  unlockDefenseEvaluation,
  updateExternalEvaluatorLifecycle,
  updateRubricCriterion,
} from '../services/defense-management.service';
import {
  assignDefensePanelSchema,
  createDefenseRoomSchema,
  createDefenseScheduleSchema,
  createExternalEvaluatorSchema,
  createRubricCriterionSchema,
  criterionParamsSchema,
  evaluationParamsSchema,
  evaluatorParamsSchema,
  roomParamsSchema,
  updateExternalEvaluatorLifecycleSchema,
  updateRubricCriterionSchema,
} from '../validations/defense-management.validation';

export async function listEligibleEvaluatorsHandler(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const evaluators = await listEligibleEvaluators();
    ApiResponse.success(res, evaluators);
  } catch (error) {
    next(error);
  }
}

export async function createExternalEvaluatorHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const dto = createExternalEvaluatorSchema.parse(req.body);
    const result = await createExternalEvaluator(dto, req.user!.id);
    ApiResponse.created(res, result, 'External Defense Committee member provisioned.');
  } catch (error) {
    next(error);
  }
}

export async function updateExternalEvaluatorLifecycleHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { userId } = evaluatorParamsSchema.parse(req.params);
    const dto = updateExternalEvaluatorLifecycleSchema.parse(req.body);
    const result = await updateExternalEvaluatorLifecycle(userId, dto);
    ApiResponse.success(res, result, 'Evaluator lifecycle updated.');
  } catch (error) {
    next(error);
  }
}

export async function listDefenseRoomsHandler(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const rooms = await listDefenseRooms();
    ApiResponse.success(res, rooms);
  } catch (error) {
    next(error);
  }
}

export async function createDefenseRoomHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const dto = createDefenseRoomSchema.parse(req.body);
    const room = await createDefenseRoom(dto, req.user!.id);
    ApiResponse.created(res, room, 'Defense room created.');
  } catch (error) {
    next(error);
  }
}

export async function assignDefensePanelHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { roomId } = roomParamsSchema.parse(req.params);
    const dto = assignDefensePanelSchema.parse(req.body);
    const room = await assignDefensePanel(roomId, dto);
    ApiResponse.success(res, room, 'Defense panel assigned.');
  } catch (error) {
    next(error);
  }
}

export async function createDefenseScheduleHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const dto = createDefenseScheduleSchema.parse(req.body);
    const schedule = await createDefenseSchedule(dto);
    ApiResponse.created(res, schedule, 'Defense schedule created.');
  } catch (error) {
    next(error);
  }
}

export async function listRubricCriteriaHandler(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const criteria = await listRubricCriteria();
    ApiResponse.success(res, criteria);
  } catch (error) {
    next(error);
  }
}

export async function createRubricCriterionHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const dto = createRubricCriterionSchema.parse(req.body);
    const criterion = await createRubricCriterion(dto);
    ApiResponse.created(res, criterion, 'Rubric criterion created.');
  } catch (error) {
    next(error);
  }
}

export async function updateRubricCriterionHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { criterionId } = criterionParamsSchema.parse(req.params);
    const dto = updateRubricCriterionSchema.parse(req.body);
    const criterion = await updateRubricCriterion(criterionId, dto);
    ApiResponse.success(res, criterion, 'Rubric criterion updated.');
  } catch (error) {
    next(error);
  }
}

export async function listConsolidatedScoresHandler(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const scores = await listConsolidatedScores();
    ApiResponse.success(res, scores);
  } catch (error) {
    next(error);
  }
}

export async function unlockDefenseEvaluationHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { evaluationId } = evaluationParamsSchema.parse(req.params);
    const result = await unlockDefenseEvaluation(evaluationId);
    ApiResponse.success(res, result, 'Defense evaluation unlocked for editing.');
  } catch (error) {
    next(error);
  }
}
