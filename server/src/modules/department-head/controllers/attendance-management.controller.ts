import type { NextFunction, Request, Response } from 'express';
import { ApiResponse } from '../../../shared/utils/apiResponse';
import {
  getDepartmentHeadAttendanceRecord,
  getDepartmentHeadAttendanceReportSummary,
  getDepartmentHeadMonthlyAttendanceRoster,
  getDepartmentHeadStudentAttendanceSummary,
  listDepartmentHeadAttendance,
} from '../services/attendance-management.service';
import {
  attendanceMonthlyRosterQuerySchema,
  attendanceIdParamsSchema,
  attendanceManagementFilterQuerySchema,
  attendanceManagementListQuerySchema,
  attendanceStudentIdParamsSchema,
  studentAttendanceSummaryQuerySchema,
} from '../validations/attendance-management.validation';

export async function listDepartmentHeadAttendanceHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const query = attendanceManagementListQuerySchema.parse(req.query);
    const result = await listDepartmentHeadAttendance(query);
    ApiResponse.paginated(res, result.items, result.pagination);
  } catch (error) {
    next(error);
  }
}

export async function getDepartmentHeadAttendanceRecordHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { attendanceId } = attendanceIdParamsSchema.parse(req.params);
    const record = await getDepartmentHeadAttendanceRecord(attendanceId);
    ApiResponse.success(res, record);
  } catch (error) {
    next(error);
  }
}

export async function getDepartmentHeadStudentAttendanceSummaryHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { studentId } = attendanceStudentIdParamsSchema.parse(req.params);
    const query = studentAttendanceSummaryQuerySchema.parse(req.query);
    const summary = await getDepartmentHeadStudentAttendanceSummary(
      studentId,
      query
    );
    ApiResponse.success(res, summary);
  } catch (error) {
    next(error);
  }
}

export async function getDepartmentHeadAttendanceReportSummaryHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const query = attendanceManagementFilterQuerySchema.parse(req.query);
    const summary = await getDepartmentHeadAttendanceReportSummary(query);
    ApiResponse.success(res, summary);
  } catch (error) {
    next(error);
  }
}

export async function getDepartmentHeadMonthlyAttendanceRosterHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const query = attendanceMonthlyRosterQuerySchema.parse(req.query);
    const roster = await getDepartmentHeadMonthlyAttendanceRoster(query);
    ApiResponse.success(res, roster);
  } catch (error) {
    next(error);
  }
}
