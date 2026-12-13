import type { NextFunction, Request, Response } from 'express';
import { ApiResponse } from '../../../shared/utils/apiResponse';
import { AppError } from '../../../shared/utils/AppError';
import { supervisorAttendanceService } from '../services/attendance.service';
import {
  attendanceIdParamsSchema,
  attendanceSheetQuerySchema,
  listAttendanceQuerySchema,
  monthlyAttendanceSheetQuerySchema,
  monthlyMatrixQuerySchema,
  recordAttendanceSchema,
  updateAttendanceSchema,
} from '../validations/attendance.validation';
import { studentIdParamsSchema } from '../validations/students.validation';

function getAuthenticatedUserId(req: Request): string {
  if (!req.user?.id) {
    throw new AppError('Authentication required.', 401, 'UNAUTHENTICATED');
  }
  return req.user.id;
}

export async function getDailyAttendanceSheetHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const supervisorId = getAuthenticatedUserId(req);
    const { date } = attendanceSheetQuerySchema.parse(req.query);
    const sheet = await supervisorAttendanceService.getDailyRollCallSheet(
      supervisorId,
      date
    );

    ApiResponse.success(
      res,
      sheet,
      'Daily attendance sheet retrieved successfully'
    );
  } catch (error) {
    next(error);
  }
}

export async function getDbuMonthlyAttendanceSheetHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const supervisorId = getAuthenticatedUserId(req);
    const { studentId, period, month } = monthlyAttendanceSheetQuerySchema.parse(
      req.query
    );
    const supervisorName = req.user?.name?.trim() || 'Company Supervisor';
    const sheet =
      await supervisorAttendanceService.getDbuMonthlyAttendanceSheet(
        supervisorId,
        studentId,
        { period, month },
        supervisorName
      );

    ApiResponse.success(
      res,
      sheet,
      'Monthly DBU attendance sheet retrieved successfully'
    );
  } catch (error) {
    next(error);
  }
}

export async function getMonthlyAttendanceMatrixHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const supervisorId = getAuthenticatedUserId(req);
    const { month, studentId, status } = monthlyMatrixQuerySchema.parse(
      req.query
    );
    const matrix = await supervisorAttendanceService.getMonthlyAttendanceMatrix(
      supervisorId,
      month,
      studentId,
      status
    );

    ApiResponse.success(
      res,
      matrix,
      'Monthly attendance matrix retrieved successfully'
    );
  } catch (error) {
    next(error);
  }
}

export async function recordAttendanceHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const supervisorId = getAuthenticatedUserId(req);
    const body = recordAttendanceSchema.parse(req.body);
    const result = await supervisorAttendanceService.recordDailyAttendance(
      supervisorId,
      body
    );

    ApiResponse.success(
      res,
      result,
      `Recorded attendance for ${result.recordedCount} student(s)`
    );
  } catch (error) {
    next(error);
  }
}

export async function updateAttendanceHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const supervisorId = getAuthenticatedUserId(req);
    const { attendanceId } = attendanceIdParamsSchema.parse(req.params);
    const body = updateAttendanceSchema.parse(req.body);
    const result = await supervisorAttendanceService.updateAttendanceRecord(
      supervisorId,
      attendanceId,
      body
    );

    ApiResponse.success(
      res,
      result,
      'Attendance record updated successfully'
    );
  } catch (error) {
    next(error);
  }
}

export async function listAttendanceHistoryHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const supervisorId = getAuthenticatedUserId(req);
    const query = listAttendanceQuerySchema.parse(req.query);
    const result = await supervisorAttendanceService.listAttendanceHistory(
      supervisorId,
      query
    );

    ApiResponse.paginated(res, result.items, result.pagination);
  } catch (error) {
    next(error);
  }
}

export async function getAttendanceSummariesHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const supervisorId = getAuthenticatedUserId(req);
    const result =
      await supervisorAttendanceService.getAttendanceSummaries(supervisorId);

    ApiResponse.success(
      res,
      result,
      'Attendance summaries retrieved successfully'
    );
  } catch (error) {
    next(error);
  }
}

export async function getStudentAttendanceSummaryHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const supervisorId = getAuthenticatedUserId(req);
    const { studentId } = studentIdParamsSchema.parse(req.params);
    const summary =
      await supervisorAttendanceService.getStudentAttendanceSummary(
        supervisorId,
        studentId
      );

    ApiResponse.success(
      res,
      summary,
      'Student attendance summary retrieved successfully'
    );
  } catch (error) {
    next(error);
  }
}

export async function getStudentOwnAttendanceHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const studentId = getAuthenticatedUserId(req);
    const data =
      await supervisorAttendanceService.getStudentOwnAttendance(studentId);

    ApiResponse.success(
      res,
      data,
      'Student attendance history retrieved successfully'
    );
  } catch (error) {
    next(error);
  }
}

export async function getMentorStudentProgressHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const mentorId = getAuthenticatedUserId(req);
    const { studentId } = studentIdParamsSchema.parse(req.params);
    const data = await supervisorAttendanceService.getMentorStudentProgress(
      mentorId,
      studentId
    );

    ApiResponse.success(
      res,
      data,
      'Student workplace progress retrieved successfully'
    );
  } catch (error) {
    next(error);
  }
}

export async function getFlaggedAttendanceForDepartmentHeadHandler(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const flagged =
      await supervisorAttendanceService.getDepartmentHeadFlaggedAttendance();

    ApiResponse.success(
      res,
      flagged,
      'Flagged 5-day absence warnings retrieved successfully'
    );
  } catch (error) {
    next(error);
  }
}
