import type { NextFunction, Request, Response } from 'express';
import { ApiResponse } from '../../../shared/utils/apiResponse';
import { requireAuthenticatedUser } from '../utils/request-user';
import {
  generateWeeklyReportTemplatePdf,
  getReportFileForStudent,
  getStudentFeedbackOverview,
  getStudentReportById,
  getStudentReportContext,
  listStudentReports,
  resubmitStudentReport,
  saveUploadedReportFile,
  submitStudentReport,
  updateStudentReport,
} from '../services/report.service';
import {
  reportFilterQuerySchema,
  resubmitReportSchema,
  submitReportSchema,
  updateReportSchema,
  weeklyTemplatePdfSchema,
  type ReportFileIdParamDTO,
  type ReportIdParamDTO,
} from '../validations/report.validation';

export async function getStudentReportContextHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = requireAuthenticatedUser(req);
    const context = await getStudentReportContext(user);
    ApiResponse.success(res, context);
  } catch (error) {
    next(error);
  }
}

export async function uploadReportFileHandler(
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

    const uploaded = await saveUploadedReportFile(
      user.id,
      rawName,
      contentType,
      fileBuffer
    );

    ApiResponse.created(res, uploaded, 'Report file uploaded successfully.');
  } catch (error) {
    next(error);
  }
}

export async function downloadReportFileHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = requireAuthenticatedUser(req);
    const { fileId } = req.params as unknown as ReportFileIdParamDTO;
    const record = await getReportFileForStudent(user.id, fileId);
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

export async function submitReportHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = requireAuthenticatedUser(req);
    const payload = submitReportSchema.parse(req.body);
    const created = await submitStudentReport(user, payload);
    ApiResponse.created(
      res,
      created,
      'Internship report submitted successfully.'
    );
  } catch (error) {
    next(error);
  }
}

export async function listReportsHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = requireAuthenticatedUser(req);
    const filters = reportFilterQuerySchema.parse(req.query);
    const reports = await listStudentReports(user.id, filters);
    ApiResponse.success(res, reports);
  } catch (error) {
    next(error);
  }
}

export async function getReportByIdHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = requireAuthenticatedUser(req);
    const { reportId } = req.params as unknown as ReportIdParamDTO;
    const report = await getStudentReportById(user.id, reportId);
    ApiResponse.success(res, report);
  } catch (error) {
    next(error);
  }
}

export async function updateReportHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = requireAuthenticatedUser(req);
    const { reportId } = req.params as unknown as ReportIdParamDTO;
    const payload = updateReportSchema.parse(req.body);
    const updated = await updateStudentReport(user, reportId, payload);
    ApiResponse.success(
      res,
      updated,
      'Internship report updated successfully.'
    );
  } catch (error) {
    next(error);
  }
}

export async function resubmitReportHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = requireAuthenticatedUser(req);
    const { reportId } = req.params as unknown as ReportIdParamDTO;
    const payload = resubmitReportSchema.parse(req.body);
    const updated = await resubmitStudentReport(user, reportId, payload);
    ApiResponse.success(
      res,
      updated,
      'Revised internship report resubmitted successfully.'
    );
  } catch (error) {
    next(error);
  }
}

export async function downloadWeeklyTemplatePdfHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = requireAuthenticatedUser(req);
    const payload = weeklyTemplatePdfSchema.parse(req.body ?? {});
    const pdf = await generateWeeklyReportTemplatePdf(user, payload);
    res.setHeader('Content-Type', pdf.mimeType);
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${pdf.fileName}"`
    );
    res.status(200).send(pdf.content);
  } catch (error) {
    next(error);
  }
}

export async function getStudentFeedbackOverviewHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = requireAuthenticatedUser(req);
    const overview = await getStudentFeedbackOverview(user);
    ApiResponse.success(res, overview);
  } catch (error) {
    next(error);
  }
}
