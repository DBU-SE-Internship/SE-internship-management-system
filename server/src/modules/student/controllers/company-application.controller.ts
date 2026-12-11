import type { NextFunction, Request, Response } from 'express';
import { ApiResponse } from '../../../shared/utils/apiResponse';
import { AppError } from '../../../shared/utils/AppError';
import { assertStudentCanAccessApplicationCycle } from '../../../shared/utils/internship-application-cycle';
import {
  getApprovedCapacitySelectionCriteria,
  getApprovedSelectionCriteriaByCapacityIds,
} from '../../companies';
import {
  evaluateStudentEligibility,
  getAvailableCompanyCapacityById,
  getAvailableCompanyFilters,
  getStudentApplicationById,
  getStudentResumeById,
  listAvailableCompanyCapacities,
  listStudentApplications,
  saveStudentDocument,
  submitStudentApplication,
  withdrawStudentApplication,
} from '../services/company-application.service';
import {
  applicationFilterQuerySchema,
  companySearchQuerySchema,
  submitApplicationSchema,
  type ApplicationIdParamDTO,
  type CapacityIdParamDTO,
  type DocumentIdParamDTO,
  type ResumeIdParamDTO,
} from '../validations/company-application.validation';

function requireAuthenticatedUser(req: Request) {
  if (!req.user) {
    throw new AppError('Authentication required.', 401, 'UNAUTHENTICATED');
  }
  return req.user;
}

export async function getCompanyFiltersHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = requireAuthenticatedUser(req);
    const filters = await getAvailableCompanyFilters(user.id);
    ApiResponse.success(res, filters);
  } catch (error) {
    next(error);
  }
}

export async function listAvailableCompaniesHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = requireAuthenticatedUser(req);
    const query = companySearchQuerySchema.parse(req.query);
    const { items, pagination } = await listAvailableCompanyCapacities(
      user.id,
      query
    );
    const criteriaMap = await getApprovedSelectionCriteriaByCapacityIds(
      items.map((item) => item.capacityId)
    );
    const enrichedItems = items.map((item) => ({
      ...item,
      ...(criteriaMap.has(item.capacityId)
        ? { selectionCriteria: criteriaMap.get(item.capacityId) }
        : {}),
    }));
    ApiResponse.paginated(res, enrichedItems, pagination);
  } catch (error) {
    next(error);
  }
}

export async function getAvailableCompanyByIdHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = requireAuthenticatedUser(req);
    const { capacityId } = req.params as unknown as CapacityIdParamDTO;
    const company = await getAvailableCompanyCapacityById(user.id, capacityId);
    const selectionCriteria = await getApprovedCapacitySelectionCriteria(capacityId);
    ApiResponse.success(res, {
      ...company,
      ...(selectionCriteria ? { selectionCriteria } : {}),
    });
  } catch (error) {
    next(error);
  }
}

export async function getAvailableCompanyCriteriaHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = requireAuthenticatedUser(req);
    await assertStudentCanAccessApplicationCycle(user.id);
    const { capacityId } = req.params as unknown as CapacityIdParamDTO;
    const selectionCriteria = await getApprovedCapacitySelectionCriteria(capacityId);
    if (!selectionCriteria) {
      throw new AppError(
        'Approved selection criteria not found for this capacity.',
        404,
        'NOT_FOUND'
      );
    }
    ApiResponse.success(
      res,
      selectionCriteria,
      'Approved selection criteria retrieved successfully'
    );
  } catch (error) {
    next(error);
  }
}

export async function getStudentEligibilityHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = requireAuthenticatedUser(req);
    const eligibility = await evaluateStudentEligibility(user);
    ApiResponse.success(res, eligibility);
  } catch (error) {
    next(error);
  }
}

export async function listStudentApplicationsHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = requireAuthenticatedUser(req);
    const query = applicationFilterQuerySchema.parse(req.query);
    const applications = await listStudentApplications(user.id, query);
    ApiResponse.success(res, applications);
  } catch (error) {
    next(error);
  }
}

export async function getStudentApplicationByIdHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = requireAuthenticatedUser(req);
    const { applicationId } = req.params as unknown as ApplicationIdParamDTO;
    const application = await getStudentApplicationById(user.id, applicationId);
    ApiResponse.success(res, application);
  } catch (error) {
    next(error);
  }
}

export function uploadStudentResumeHandler(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  uploadStudentAttachment(req, res, next, '/api/student/resumes/', 'Resume uploaded successfully.');
}

export function uploadStudentDocumentHandler(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  uploadStudentAttachment(
    req,
    res,
    next,
    '/api/student/documents/',
    'Supporting document uploaded successfully.'
  );
}

function uploadStudentAttachment(
  req: Request,
  res: Response,
  next: NextFunction,
  urlPrefix: '/api/student/resumes/' | '/api/student/documents/',
  successMessage: string
): void {
  try {
    const user = requireAuthenticatedUser(req);
    const headerFileName = req.headers['x-file-name'];
    const rawName =
      typeof headerFileName === 'string'
        ? decodeURIComponent(headerFileName)
        : 'document.pdf';
    const contentType =
      typeof req.headers['content-type'] === 'string'
        ? req.headers['content-type']
        : '';

    const fileBuffer = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
    const uploaded = saveStudentDocument(
      user.id,
      rawName,
      contentType,
      fileBuffer,
      urlPrefix
    );

    ApiResponse.created(res, uploaded, successMessage);
  } catch (error) {
    next(error);
  }
}

export function downloadStudentResumeHandler(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  try {
    const user = requireAuthenticatedUser(req);
    const params = req.params as Partial<ResumeIdParamDTO & DocumentIdParamDTO>;
    const docId = params.documentId || params.resumeId || '';
    const record = getStudentResumeById(user.id, docId);
    res.setHeader('Content-Type', record.mimeType);
    res.setHeader(
      'Content-Disposition',
      `inline; filename="${record.originalName}"`
    );
    res.status(200).send(record.content);
  } catch (error) {
    next(error);
  }
}

export async function submitApplicationHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = requireAuthenticatedUser(req);
    const payload = submitApplicationSchema.parse(req.body);
    const application = await submitStudentApplication(user, payload);
    ApiResponse.created(
      res,
      application,
      'Internship application submitted successfully.'
    );
  } catch (error) {
    next(error);
  }
}

export async function withdrawApplicationHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = requireAuthenticatedUser(req);
    const { applicationId } = req.params as unknown as ApplicationIdParamDTO;
    const application = await withdrawStudentApplication(user.id, applicationId);
    ApiResponse.success(
      res,
      application,
      'Internship application withdrawn successfully.'
    );
  } catch (error) {
    next(error);
  }
}
