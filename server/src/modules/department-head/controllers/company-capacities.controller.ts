import type { NextFunction, Request, Response } from 'express';
import type { AuthenticatedUser } from '../../../shared/types/express';
import { ApiResponse } from '../../../shared/utils/apiResponse';
import { AppError } from '../../../shared/utils/AppError';
import {
  companyCapacityListQuerySchema,
  companyParamsSchema,
  createCompanyCapacitySchema,
  opportunityParamsSchema,
  updateCompanyCapacitySchema,
  updateCapacityStatusSchema,
} from '../validations/department-head.validation';
import {
  createCompanyCapacity,
  getCompanyCapacity,
  listCompanyCapacities,
  updateCompanyCapacity,
  updateCompanyCapacityStatus,
} from '../services/company-capacities.service';

function getAuthenticatedUser(req: Request): AuthenticatedUser {
  if (!req.user) {
    throw new AppError('Authentication required.', 401, 'UNAUTHENTICATED');
  }
  return req.user;
}

export async function listCompanyCapacitiesHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { companyId } = companyParamsSchema.parse(req.params);
    const query = companyCapacityListQuerySchema.parse(req.query);
    const result = await listCompanyCapacities(companyId, query);
    ApiResponse.paginated(res, result.items, result.pagination);
  } catch (error) {
    next(error);
  }
}

export async function createCompanyCapacityHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { companyId } = companyParamsSchema.parse(req.params);
    const payload = createCompanyCapacitySchema.parse(req.body);
    const capacity = await createCompanyCapacity(
      companyId,
      getAuthenticatedUser(req),
      payload
    );
    ApiResponse.created(res, capacity, 'Internship opportunity created successfully.');
  } catch (error) {
    next(error);
  }
}

export async function getCompanyCapacityHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { companyId, opportunityId } = opportunityParamsSchema.parse(req.params);
    const capacity = await getCompanyCapacity(companyId, opportunityId);
    ApiResponse.success(res, capacity);
  } catch (error) {
    next(error);
  }
}

export async function updateCompanyCapacityHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { companyId, opportunityId } = opportunityParamsSchema.parse(req.params);
    const payload = updateCompanyCapacitySchema.parse(req.body);
    const capacity = await updateCompanyCapacity(companyId, opportunityId, payload);
    ApiResponse.success(res, capacity, 'Internship opportunity updated successfully.');
  } catch (error) {
    next(error);
  }
}

export async function updateCompanyCapacityStatusHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { companyId, opportunityId } = opportunityParamsSchema.parse(req.params);
    const payload = updateCapacityStatusSchema.parse(req.body);
    const capacity = await updateCompanyCapacityStatus(
      companyId,
      opportunityId,
      getAuthenticatedUser(req).id,
      payload
    );
    ApiResponse.success(res, capacity, 'Internship opportunity status updated.');
  } catch (error) {
    next(error);
  }
}
