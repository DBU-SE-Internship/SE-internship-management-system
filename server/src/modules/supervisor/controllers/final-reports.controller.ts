import type { NextFunction, Request, Response } from 'express';
import { ApiResponse } from '../../../shared/utils/apiResponse';
import { AppError } from '../../../shared/utils/AppError';
import { supervisorFinalReportsService } from '../services/final-reports.service';
import {
  listFinalReportsQuerySchema,
  listSubmittedReportsQuerySchema,
  saveFinalReportDraftSchema,
  submitFinalReportSchema,
} from '../validations/final-reports.validation';
import { studentIdParamsSchema } from '../validations/students.validation';

function getAuthenticatedUserId(req: Request): string {
  if (!req.user?.id) {
    throw new AppError('Authentication required.', 401, 'UNAUTHENTICATED');
  }
  return req.user.id;
}

function getAuthenticatedSupervisorName(req: Request): string {
  return req.user?.name?.trim() || 'Company Supervisor';
}

export async function listSupervisorFinalReportsHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const supervisorId = getAuthenticatedUserId(req);
    const query = listFinalReportsQuerySchema.parse(req.query);
    const items = await supervisorFinalReportsService.listFinalReports(
      supervisorId,
      query
    );

    ApiResponse.success(
      res,
      items,
      'Supervisor final reports retrieved successfully'
    );
  } catch (error) {
    next(error);
  }
}

export async function getSupervisorFinalReportDetailHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const supervisorId = getAuthenticatedUserId(req);
    const { studentId } = studentIdParamsSchema.parse(req.params);
    const detail = await supervisorFinalReportsService.getFinalReportDetail(
      supervisorId,
      studentId,
      getAuthenticatedSupervisorName(req)
    );

    ApiResponse.success(
      res,
      detail,
      'Final internship report retrieved successfully'
    );
  } catch (error) {
    next(error);
  }
}

export async function saveSupervisorFinalReportDraftHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const supervisorId = getAuthenticatedUserId(req);
    const { studentId } = studentIdParamsSchema.parse(req.params);
    const body = saveFinalReportDraftSchema.parse(req.body);
    const updated = await supervisorFinalReportsService.saveDraft(
      supervisorId,
      studentId,
      body,
      getAuthenticatedSupervisorName(req)
    );

    ApiResponse.success(res, updated, 'Final report draft saved successfully');
  } catch (error) {
    next(error);
  }
}

export async function submitSupervisorFinalReportHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const supervisorId = getAuthenticatedUserId(req);
    const { studentId } = studentIdParamsSchema.parse(req.params);
    const body = submitFinalReportSchema.parse(req.body);
    const submitted = await supervisorFinalReportsService.submitFinalReport(
      supervisorId,
      studentId,
      body,
      getAuthenticatedSupervisorName(req)
    );

    ApiResponse.success(
      res,
      submitted,
      'Final internship report submitted and locked successfully'
    );
  } catch (error) {
    next(error);
  }
}

export async function listSubmittedFinalReportsForDepartmentHeadHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    getAuthenticatedUserId(req);
    const query = listSubmittedReportsQuerySchema.parse(req.query);
    const result =
      await supervisorFinalReportsService.listSubmittedForDepartmentHead(query);

    ApiResponse.paginated(res, result.items, result.pagination);
  } catch (error) {
    next(error);
  }
}

function sendFinalReportPdfResponse(
  res: Response,
  fileName: string,
  buffer: Buffer,
  asAttachment: boolean
): void {
  const safeName = fileName.replace(/["\r\n]/g, '_');
  const disposition = asAttachment ? 'attachment' : 'inline';
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `${disposition}; filename="${safeName}"`);
  res.setHeader('Content-Length', buffer.byteLength);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'private, no-store');
  res.status(200).send(buffer);
}

export async function downloadSupervisorFinalReportPdfHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const supervisorId = getAuthenticatedUserId(req);
    const { studentId } = studentIdParamsSchema.parse(req.params);
    const pdf = await supervisorFinalReportsService.getSupervisorFinalReportPdf(
      supervisorId,
      studentId,
      getAuthenticatedSupervisorName(req)
    );
    const asAttachment = req.query.download === 'true';
    sendFinalReportPdfResponse(res, pdf.fileName, pdf.buffer, asAttachment);
  } catch (error) {
    next(error);
  }
}

export async function downloadDepartmentHeadFinalReportPdfHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    getAuthenticatedUserId(req);
    const { studentId } = studentIdParamsSchema.parse(req.params);
    const pdf =
      await supervisorFinalReportsService.getDepartmentHeadFinalReportPdf(
        studentId
      );
    const asAttachment = req.query.download === 'true';
    sendFinalReportPdfResponse(res, pdf.fileName, pdf.buffer, asAttachment);
  } catch (error) {
    next(error);
  }
}
