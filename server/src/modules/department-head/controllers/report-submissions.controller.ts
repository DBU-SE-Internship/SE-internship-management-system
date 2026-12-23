import type { NextFunction, Request, Response } from 'express';
import { ApiResponse } from '../../../shared/utils/apiResponse';
import {
  createDepartmentHeadMentorReportArchive,
  createDepartmentHeadSupervisorReportArchive,
  getDepartmentHeadMentorReportAttachment,
  getDepartmentHeadSupervisorReportAttachment,
  listDepartmentHeadReportSubmissions,
} from '../services/report-submissions.service';
import type {
  DepartmentHeadReportArchive,
  DepartmentHeadReportAttachment,
} from '../types/report-submissions.types';
import {
  reportSubmissionParamsSchema,
  reportSubmissionsArchiveQuerySchema,
  reportSubmissionsQuerySchema,
} from '../validations/report-submissions.validation';

function sendArchiveResponse(
  res: Response,
  archive: DepartmentHeadReportArchive
): void {
  res.setHeader('Content-Type', 'application/zip');
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="${archive.fileName}"`
  );
  res.setHeader('Content-Length', archive.content.byteLength);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'private, no-store');
  res.status(200).send(archive.content);
}

function sendAttachmentResponse(
  res: Response,
  file: DepartmentHeadReportAttachment
): void {
  const safeFileName = file.originalName.replace(/["\r\n]/g, '_');
  res.setHeader('Content-Type', file.mimeType);
  res.setHeader(
    'Content-Disposition',
    `inline; filename="${safeFileName}"; filename*=UTF-8''${encodeURIComponent(file.originalName)}`
  );
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'private, no-store');
  res.status(200).send(file.content);
}

export async function listDepartmentHeadReportSubmissionsHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const query = reportSubmissionsQuerySchema.parse(req.query);
    const result = await listDepartmentHeadReportSubmissions(query);
    ApiResponse.paginated(res, result.items, result.pagination);
  } catch (error) {
    next(error);
  }
}

export async function downloadDepartmentHeadMentorReportArchiveHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const query = reportSubmissionsArchiveQuerySchema.parse(req.query);
    const archive = await createDepartmentHeadMentorReportArchive(query);
    sendArchiveResponse(res, archive);
  } catch (error) {
    next(error);
  }
}

export async function downloadDepartmentHeadMentorReportAttachmentHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { reportId } = reportSubmissionParamsSchema.parse(req.params);
    const file = await getDepartmentHeadMentorReportAttachment(reportId);
    sendAttachmentResponse(res, file);
  } catch (error) {
    next(error);
  }
}

export async function downloadDepartmentHeadSupervisorReportArchiveHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const query = reportSubmissionsArchiveQuerySchema.parse(req.query);
    const archive = await createDepartmentHeadSupervisorReportArchive(query);
    sendArchiveResponse(res, archive);
  } catch (error) {
    next(error);
  }
}

export async function downloadDepartmentHeadSupervisorReportAttachmentHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { reportId } = reportSubmissionParamsSchema.parse(req.params);
    const file = await getDepartmentHeadSupervisorReportAttachment(reportId);
    sendAttachmentResponse(res, file);
  } catch (error) {
    next(error);
  }
}
