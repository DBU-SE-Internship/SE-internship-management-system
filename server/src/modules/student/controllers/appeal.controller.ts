import type { NextFunction, Request, Response } from 'express';
import { ApiResponse } from '../../../shared/utils/apiResponse';
import {
  deleteStudentAppeal,
  getAppealEvidenceFileForStudent,
  getStudentAppealById,
  listStudentAppeals,
  saveAppealEvidenceFile,
  submitStudentAppeal,
  updateStudentAppeal,
} from '../services/appeal.service';
import { requireAuthenticatedUser } from '../utils/request-user';
import {
  appealListQuerySchema,
  createAppealSchema,
  updateAppealSchema,
  type AppealIdParamDTO,
  type EvidenceFileIdParamDTO,
} from '../validations/appeal.validation';

export async function uploadAppealEvidenceHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = requireAuthenticatedUser(req);
    const headerFileName = req.headers['x-file-name'];
    const rawName =
      typeof headerFileName === 'string'
        ? decodeURIComponent(headerFileName)
        : '';
    const contentType =
      typeof req.headers['content-type'] === 'string'
        ? req.headers['content-type']
        : '';

    const fileBuffer = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
    const uploaded = await saveAppealEvidenceFile(
      user.id,
      rawName,
      contentType,
      fileBuffer
    );

    ApiResponse.created(
      res,
      uploaded,
      'Appeal supporting evidence uploaded successfully.'
    );
  } catch (error) {
    next(error);
  }
}

export async function downloadAppealEvidenceHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = requireAuthenticatedUser(req);
    const { fileId } = req.params as unknown as EvidenceFileIdParamDTO;
    const file = await getAppealEvidenceFileForStudent(user.id, fileId);
    res.setHeader('Content-Type', file.mimeType);
    res.setHeader(
      'Content-Disposition',
      `inline; filename="${file.originalName}"`
    );
    res.status(200).send(file.content);
  } catch (error) {
    next(error);
  }
}

export async function submitAppealHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = requireAuthenticatedUser(req);
    const payload = createAppealSchema.parse(req.body);
    const appeal = await submitStudentAppeal(user, payload);
    ApiResponse.created(res, appeal, 'Appeal submitted successfully.');
  } catch (error) {
    next(error);
  }
}

export async function listStudentAppealsHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = requireAuthenticatedUser(req);
    const query = appealListQuerySchema.parse(req.query);
    const appeals = await listStudentAppeals(user.id, query);
    ApiResponse.success(res, appeals);
  } catch (error) {
    next(error);
  }
}

export async function getStudentAppealByIdHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = requireAuthenticatedUser(req);
    const { appealId } = req.params as unknown as AppealIdParamDTO;
    const appeal = await getStudentAppealById(user.id, appealId);
    ApiResponse.success(res, appeal);
  } catch (error) {
    next(error);
  }
}

export async function updateStudentAppealHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = requireAuthenticatedUser(req);
    const { appealId } = req.params as unknown as AppealIdParamDTO;
    const payload = updateAppealSchema.parse(req.body);
    const appeal = await updateStudentAppeal(user.id, appealId, payload);
    ApiResponse.success(res, appeal, 'Appeal updated successfully.');
  } catch (error) {
    next(error);
  }
}

export async function deleteStudentAppealHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = requireAuthenticatedUser(req);
    const { appealId } = req.params as unknown as AppealIdParamDTO;
    const deleted = await deleteStudentAppeal(user.id, appealId);
    ApiResponse.success(res, deleted, 'Appeal deleted successfully.');
  } catch (error) {
    next(error);
  }
}
