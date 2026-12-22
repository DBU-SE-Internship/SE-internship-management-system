import type { NextFunction, Request, Response } from 'express';
import type { AuthenticatedUser } from '../../../shared/types/express';
import { ApiResponse } from '../../../shared/utils/apiResponse';
import { AppError } from '../../../shared/utils/AppError';
import {
  getDepartmentHeadAppealById,
  getDepartmentHeadAppealEvidence,
  getDepartmentHeadAppealsOverview,
  listDepartmentHeadAppeals,
  reviewDepartmentHeadAppeal,
} from '../services/appeals.service';
import {
  appealIdParamSchema,
  departmentHeadAppealListQuerySchema,
  updateAppealReviewSchema,
} from '../validations/appeals.validation';

function getAuthenticatedUser(req: Request): AuthenticatedUser {
  if (!req.user) {
    throw new AppError('Authentication required.', 401, 'UNAUTHENTICATED');
  }
  return req.user;
}

export async function listDepartmentHeadAppealsHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const query = departmentHeadAppealListQuerySchema.parse(req.query);
    const result = await listDepartmentHeadAppeals(query);
    ApiResponse.success(res, result);
  } catch (error) {
    next(error);
  }
}

export async function getDepartmentHeadAppealsOverviewHandler(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const result = await getDepartmentHeadAppealsOverview();
    ApiResponse.success(res, result);
  } catch (error) {
    next(error);
  }
}

export async function getDepartmentHeadAppealByIdHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { appealId } = appealIdParamSchema.parse(req.params);
    const appeal = await getDepartmentHeadAppealById(appealId);
    ApiResponse.success(res, appeal);
  } catch (error) {
    next(error);
  }
}

export async function getDepartmentHeadAppealEvidenceHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { appealId } = appealIdParamSchema.parse(req.params);
    const file = await getDepartmentHeadAppealEvidence(appealId);
    res.setHeader('Content-Type', file.mimeType);
    res.setHeader(
      'Content-Disposition',
      `inline; filename="appeal-evidence"; filename*=UTF-8''${encodeURIComponent(file.originalName)}`
    );
    res.status(200).send(file.content);
  } catch (error) {
    next(error);
  }
}

export async function reviewDepartmentHeadAppealHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { appealId } = appealIdParamSchema.parse(req.params);
    const payload = updateAppealReviewSchema.parse(req.body);
    const appeal = await reviewDepartmentHeadAppeal(
      getAuthenticatedUser(req).id,
      appealId,
      payload
    );
    ApiResponse.success(res, appeal, 'Appeal review updated successfully.');
  } catch (error) {
    next(error);
  }
}
