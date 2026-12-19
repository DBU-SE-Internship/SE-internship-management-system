import type { NextFunction, Request, Response } from 'express';
import { ApiResponse } from '../../shared/utils/apiResponse';
import {
  completeMyCompanyProfile,
  getCompanyOnboardingStatus,
  getCompanyProfileById,
  getMyCompanyProfile,
  getMyCompanyVerificationStatus,
  listCompaniesForDepartmentHead,
  registerRepresentativeForExistingCompany,
  resendCompanyRepInvitation,
  updateMyCompanyProfile,
  updateCompanyPartnershipAndVerification,
} from './companies.service';
import {
  listCompaniesQuerySchema,
  type CompanyIdParamsDTO,
  type CompanyRepParamsDTO,
  type CompleteCompanyProfileDTO,
  type RegisterExistingCompanyRepDTO,
  type UpdateCompanyProfileDTO,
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

export async function getMyCompanyProfileHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const result = await getMyCompanyProfile(req.user!);
    ApiResponse.success(res, result, 'Company profile retrieved successfully');
  } catch (error) {
    next(error);
  }
}

export async function getCompanyProfileByIdHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { companyId } = req.params as unknown as CompanyIdParamsDTO;
    const result = await getCompanyProfileById(companyId, req.user!);
    ApiResponse.success(res, result, 'Company profile retrieved successfully');
  } catch (error) {
    next(error);
  }
}

export async function completeMyCompanyProfileHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const result = await completeMyCompanyProfile(
      req.user!,
      req.body as CompleteCompanyProfileDTO
    );
    ApiResponse.success(
      res,
      result,
      'Company profile completed and submitted for university verification'
    );
  } catch (error) {
    next(error);
  }
}

export async function updateMyCompanyProfileHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const result = await updateMyCompanyProfile(
      req.user!,
      req.body as UpdateCompanyProfileDTO
    );
    ApiResponse.success(res, result, 'Company profile updated successfully');
  } catch (error) {
    next(error);
  }
}

export async function getMyCompanyVerificationStatusHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const result = await getMyCompanyVerificationStatus(req.user!);
    ApiResponse.success(
      res,
      result,
      'Company verification and partnership status retrieved successfully'
    );
  } catch (error) {
    next(error);
  }
}

export function checkInternshipAccessHandler(req: Request, res: Response): void {
  ApiResponse.success(
    res,
    {
      eligible: true,
      companyId: req.user!.companyId,
    },
    'Company is verified and eligible for internship management features'
  );
}
