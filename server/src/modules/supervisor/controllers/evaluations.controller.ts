import type { NextFunction, Request, Response } from 'express';
import { ApiResponse } from '../../../shared/utils/apiResponse';
import { AppError } from '../../../shared/utils/AppError';
import { supervisorEvaluationsService } from '../services/evaluations.service';
import {
  listDepartmentHeadMonthlyReportsQuerySchema,
  monthlyEvaluationActionSchema,
  monthlyEvaluationParamsSchema,
  saveEvaluationDraftSchema,
  submitEvaluationSchema,
} from '../validations/evaluations.validation';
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

export async function listSupervisorEvaluationsHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const supervisorId = getAuthenticatedUserId(req);
    const items = await supervisorEvaluationsService.listEvaluations(supervisorId);

    ApiResponse.success(
      res,
      items,
      'Supervisor evaluations overview retrieved successfully'
    );
  } catch (error) {
    next(error);
  }
}

export async function getSupervisorEvaluationDetailHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const supervisorId = getAuthenticatedUserId(req);
    const { studentId } = studentIdParamsSchema.parse(req.params);
    const detail =
      await supervisorEvaluationsService.getStudentEvaluationPreview(
        supervisorId,
        studentId,
        getAuthenticatedSupervisorName(req)
      );

    ApiResponse.success(
      res,
      detail,
      'Student evaluation breakdown retrieved successfully'
    );
  } catch (error) {
    next(error);
  }
}

export async function saveSupervisorEvaluationDraftHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const supervisorId = getAuthenticatedUserId(req);
    const { studentId } = studentIdParamsSchema.parse(req.params);
    const body = saveEvaluationDraftSchema.parse(req.body);
    const saved = await supervisorEvaluationsService.saveEvaluationDraft(
      supervisorId,
      studentId,
      body,
      getAuthenticatedSupervisorName(req)
    );

    ApiResponse.success(
      res,
      saved,
      'Evaluation draft saved successfully'
    );
  } catch (error) {
    next(error);
  }
}

export async function submitSupervisorEvaluationHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const supervisorId = getAuthenticatedUserId(req);
    const { studentId } = studentIdParamsSchema.parse(req.params);
    const body = submitEvaluationSchema.parse(req.body);
    const submitted = await supervisorEvaluationsService.submitStudentEvaluation(
      supervisorId,
      studentId,
      body,
      getAuthenticatedSupervisorName(req)
    );

    ApiResponse.success(
      res,
      submitted,
      'Final supervisor evaluation submitted and locked successfully'
    );
  } catch (error) {
    next(error);
  }
}

export async function saveMonthlyEvaluationDraftHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const supervisorId = getAuthenticatedUserId(req);
    const { studentId, monthNumber } = monthlyEvaluationParamsSchema.parse(
      req.params
    );
    const body = monthlyEvaluationActionSchema.parse(req.body);
    const updated = await supervisorEvaluationsService.saveMonthlyEvaluation(
      supervisorId,
      studentId,
      monthNumber,
      body,
      'DRAFT',
      getAuthenticatedSupervisorName(req)
    );

    ApiResponse.success(
      res,
      updated,
      `Month ${monthNumber} evaluation draft saved successfully`
    );
  } catch (error) {
    next(error);
  }
}

export async function submitMonthlyEvaluationHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const supervisorId = getAuthenticatedUserId(req);
    const { studentId, monthNumber } = monthlyEvaluationParamsSchema.parse(
      req.params
    );
    const body = monthlyEvaluationActionSchema.parse(req.body);
    const updated = await supervisorEvaluationsService.saveMonthlyEvaluation(
      supervisorId,
      studentId,
      monthNumber,
      body,
      'SUBMITTED',
      getAuthenticatedSupervisorName(req)
    );

    ApiResponse.success(
      res,
      updated,
      `Month ${monthNumber} combined report submitted to Department Head successfully`
    );
  } catch (error) {
    next(error);
  }
}

export async function getStudentEvaluationViewHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const studentId = getAuthenticatedUserId(req);
    const result =
      await supervisorEvaluationsService.getStudentVisibleEvaluation(studentId);

    ApiResponse.success(
      res,
      result,
      'Student supervisor evaluation retrieved successfully'
    );
  } catch (error) {
    next(error);
  }
}

export async function listDepartmentHeadMonthlyReportsHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const query = listDepartmentHeadMonthlyReportsQuerySchema.parse(req.query);
    const result =
      await supervisorEvaluationsService.listDepartmentHeadMonthlyReports(query);

    ApiResponse.paginated(res, result.items, result.pagination);
  } catch (error) {
    next(error);
  }
}

export async function getDepartmentHeadMonthlyReportDetailHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { studentId, monthNumber } = monthlyEvaluationParamsSchema.parse(
      req.params
    );
    const item =
      await supervisorEvaluationsService.getDepartmentHeadMonthlyReportDetail(
        studentId,
        monthNumber
      );

    ApiResponse.success(
      res,
      item,
      `Month ${monthNumber} combined supervisor report retrieved successfully`
    );
  } catch (error) {
    next(error);
  }
}

function sendMonthlyReportPdfResponse(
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

export async function downloadSupervisorMonthlyReportPdfHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const supervisorId = getAuthenticatedUserId(req);
    const { studentId, monthNumber } = monthlyEvaluationParamsSchema.parse(
      req.params
    );
    const pdf = await supervisorEvaluationsService.getSupervisorMonthlyReportPdf(
      supervisorId,
      studentId,
      monthNumber,
      getAuthenticatedSupervisorName(req)
    );
    const asAttachment = req.query.download === 'true';
    sendMonthlyReportPdfResponse(res, pdf.fileName, pdf.buffer, asAttachment);
  } catch (error) {
    next(error);
  }
}

export async function downloadDepartmentHeadMonthlyReportPdfHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { studentId, monthNumber } = monthlyEvaluationParamsSchema.parse(
      req.params
    );
    const pdf =
      await supervisorEvaluationsService.getDepartmentHeadMonthlyReportPdf(
        studentId,
        monthNumber
      );
    const asAttachment = req.query.download === 'true';
    sendMonthlyReportPdfResponse(res, pdf.fileName, pdf.buffer, asAttachment);
  } catch (error) {
    next(error);
  }
}
