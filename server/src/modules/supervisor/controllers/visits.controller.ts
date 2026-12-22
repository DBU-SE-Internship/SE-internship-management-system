import type { NextFunction, Request, Response } from 'express';
import { ApiResponse } from '../../../shared/utils/apiResponse';
import { AppError } from '../../../shared/utils/AppError';
import { supervisorVisitsService } from '../services/visits.service';
import {
  listVisitsQuerySchema,
  respondToVisitSchema,
  visitIdParamsSchema,
} from '../validations/visits.validation';

function getAuthenticatedUserId(req: Request): string {
  if (!req.user?.id) {
    throw new AppError('Authentication required.', 401, 'UNAUTHENTICATED');
  }
  return req.user.id;
}

export async function listSupervisionVisitsHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const supervisorId = getAuthenticatedUserId(req);
    const query = listVisitsQuerySchema.parse(req.query);
    const result = await supervisorVisitsService.listVisits(supervisorId, query);

    ApiResponse.paginated(res, result.items, result.pagination);
  } catch (error) {
    next(error);
  }
}

export async function respondToVisitHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const supervisorId = getAuthenticatedUserId(req);
    const { visitId } = visitIdParamsSchema.parse(req.params);
    const body = respondToVisitSchema.parse(req.body);
    const updated = await supervisorVisitsService.respondToVisit(
      supervisorId,
      visitId,
      body
    );

    const message =
      updated.status === 'CONFIRMED'
        ? 'Supervision visit confirmed successfully'
        : 'Reschedule request submitted successfully';

    ApiResponse.success(res, updated, message);
  } catch (error) {
    next(error);
  }
}
