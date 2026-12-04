import type { NextFunction, Request, Response } from 'express';
import { ApiResponse } from '../../shared/utils/apiResponse';
import {
  getCompanyOnboardingStatus,
  listCompaniesForDepartmentHead,
  registerRepresentativeForExistingCompany,
  resendCompanyRepInvitation,
  updateCompanyPartnershipAndVerification,
} from './companies.service';
import {
  listCompaniesQuerySchema,
  type CompanyIdParamsDTO,
  type CompanyRepParamsDTO,
  type RegisterExistingCompanyRepDTO,
  type UpdatePartnershipVerificationDTO,
} from './companies.validation';

export async function listCompaniesHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const query = listCompaniesQuerySchema.parse(req.query);
    const { items, pagination } = await listCompaniesForDepartmentHead(query);
    ApiResponse.paginated(res, items, pagination);
  } catch (error) {
    next(error);
  }
}

export async function registerExistingCompanyRepHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { companyId } = req.params as unknown as CompanyIdParamsDTO;
    const result = await registerRepresentativeForExistingCompany(
      companyId,
      req.body as RegisterExistingCompanyRepDTO,
      req.user!.id
    );
    ApiResponse.created(
      res,
      result,
      'Company representative account provisioned and invitation issued successfully'
    );
  } catch (error) {
    next(error);
  }
}

export async function resendCompanyRepInvitationHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { companyId, userId } = req.params as unknown as CompanyRepParamsDTO;
    const result = await resendCompanyRepInvitation(companyId, userId, req.user!.id);
    ApiResponse.success(
      res,
      result,
      'Company representative invitation re-issued successfully'
    );
  } catch (error) {
    next(error);
  }
}

export async function updatePartnershipVerificationHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { companyId } = req.params as unknown as CompanyIdParamsDTO;
    const result = await updateCompanyPartnershipAndVerification(
      companyId,
      req.body as UpdatePartnershipVerificationDTO,
      req.user!.id
    );
    ApiResponse.success(
      res,
      result,
      'Company partnership and verification status updated successfully'
    );
  } catch (error) {
    next(error);
  }
}

export async function getCompanyOnboardingStatusHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const result = await getCompanyOnboardingStatus(req.user!);
    ApiResponse.success(
      res,
      result,
      'Onboarding and verification status retrieved successfully'
    );
  } catch (error) {
    next(error);
  }
}
