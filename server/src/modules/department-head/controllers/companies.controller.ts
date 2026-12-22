import type { NextFunction, Request, Response } from 'express';
import { ApiResponse } from '../../../shared/utils/apiResponse';
import {
  companyListQuerySchema,
  companyParamsSchema,
  updateCompanyProfileSchema,
  updateCompanyStatusSchema,
} from '../validations/department-head.validation';
import {
  getManagedCompany,
  listManagedCompanies,
  updateManagedCompanyProfile,
  updateManagedCompanyStatus,
} from '../services/companies.service';

export async function listManagedCompaniesHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const query = companyListQuerySchema.parse(req.query);
    const result = await listManagedCompanies(query);
    ApiResponse.paginated(res, result.items, result.pagination);
  } catch (error) {
    next(error);
  }
}

export async function getManagedCompanyHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { companyId } = companyParamsSchema.parse(req.params);
    const company = await getManagedCompany(companyId);
    ApiResponse.success(res, company);
  } catch (error) {
    next(error);
  }
}

export async function updateManagedCompanyProfileHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { companyId } = companyParamsSchema.parse(req.params);
    const payload = updateCompanyProfileSchema.parse(req.body);
    const company = await updateManagedCompanyProfile(companyId, payload);
    ApiResponse.success(res, company, 'Company profile updated successfully.');
  } catch (error) {
    next(error);
  }
}

export async function updateManagedCompanyStatusHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { companyId } = companyParamsSchema.parse(req.params);
    const payload = updateCompanyStatusSchema.parse(req.body);
    const company = await updateManagedCompanyStatus(companyId, payload);
    ApiResponse.success(res, company, 'Company status updated successfully.');
  } catch (error) {
    next(error);
  }
}
