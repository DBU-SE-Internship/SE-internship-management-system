import type { NextFunction, Request, Response } from 'express';
import {
  completeSupervisionVisit,
  createSupervisionVisit,
  getAssignedStudentCount,
  getMentorDashboardSummary,
  getNextSupervisionVisit,
  getPendingWeeklyReportsCount,
  getSchedulableStudentsForVisits,
  getStudentProgressDetail,
  getStudentProgressOverview,
  getUpcomingSupervisionVisits,
  listSupervisionVisits,
  requestAdditionalProgressInfo,
  submitProgressFeedback,
  updateSupervisionVisit,
} from './mentor.service';
import { getMentorAttendanceOverview } from './mentor-attendance.service';
import { listMentorDefenseSchedules } from './mentor-defense.service';
import { upsertMentorEvaluation } from './mentor-evaluations.service';
import {
  listMentorNotifications,
  markAllMentorNotificationsAsRead,
  markNotificationAsRead,
} from './mentor-notifications.service';
import {
  addReportComment,
  buildReportPdfPreview,
  listMentorReports,
  reviewMentorReport,
  signOrSubmitFinalReport,
} from './mentor-reports.service';
import type {
  AddReportCommentDTO,
  AttendanceQueryDTO,
  CompleteSupervisionVisitDTO,
  CreateInfoRequestDTO,
  CreateProgressFeedbackDTO,
  CreateSupervisionVisitDTO,
  FinalReportActionDTO,
  NotificationsQueryDTO,
  ProgressListQueryDTO,
  ReportsListQueryDTO,
  ReviewReportDTO,
  SaveMentorEvaluationDTO,
  UpdateSupervisionVisitDTO,
  VisitsListQueryDTO,
} from './mentor.validation';

export async function getDashboardSummaryHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const mentorId = req.user!.id;
    const summary = await getMentorDashboardSummary(mentorId);

    res.status(200).json({
      success: true,
      data: summary,
    });
  } catch (error) {
    next(error);
  }
}

export async function getAssignedStudentCountHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const mentorId = req.user!.id;
    const result = await getAssignedStudentCount(mentorId);

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

export async function getPendingWeeklyReportsCountHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const mentorId = req.user!.id;
    const result = await getPendingWeeklyReportsCount(mentorId);

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

export async function getNextSupervisionVisitHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const mentorId = req.user!.id;
    const nextVisit = await getNextSupervisionVisit(mentorId);

    res.status(200).json({
      success: true,
      data: nextVisit,
    });
  } catch (error) {
    next(error);
  }
}

export async function getUpcomingSupervisionVisitsHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const mentorId = req.user!.id;
    const visits = await getUpcomingSupervisionVisits(mentorId);

    res.status(200).json({
      success: true,
      data: visits,
    });
  } catch (error) {
    next(error);
  }
}

export async function getStudentProgressOverviewHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const mentorId = req.user!.id;
    const query = req.query as ProgressListQueryDTO;
    const items = await getStudentProgressOverview(mentorId, query);

    res.status(200).json({
      success: true,
      data: items,
    });
  } catch (error) {
    next(error);
  }
}

export async function getStudentProgressDetailHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const mentorId = req.user!.id;
    const studentId = req.params.studentId as string;
    const detail = await getStudentProgressDetail(mentorId, studentId);

    res.status(200).json({
      success: true,
      data: detail,
    });
  } catch (error) {
    next(error);
  }
}

export async function submitProgressFeedbackHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const mentorId = req.user!.id;
    const mentorName = req.user!.name;
    const studentId = req.params.studentId as string;
    const dto = req.body as CreateProgressFeedbackDTO;

    const feedback = await submitProgressFeedback(mentorId, mentorName, studentId, dto);

    res.status(201).json({
      success: true,
      message: 'Progress feedback submitted successfully.',
      data: feedback,
    });
  } catch (error) {
    next(error);
  }
}

export async function requestAdditionalProgressInfoHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const mentorId = req.user!.id;
    const mentorName = req.user!.name;
    const studentId = req.params.studentId as string;
    const dto = req.body as CreateInfoRequestDTO;

    const infoRequest = await requestAdditionalProgressInfo(
      mentorId,
      mentorName,
      studentId,
      dto
    );

    res.status(201).json({
      success: true,
      message: 'Additional progress information request sent.',
      data: infoRequest,
    });
  } catch (error) {
    next(error);
  }
}

export async function listSupervisionVisitsHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const mentorId = req.user!.id;
    const query = req.query as unknown as VisitsListQueryDTO;
    const visits = await listSupervisionVisits(mentorId, query);

    res.status(200).json({
      success: true,
      data: visits,
    });
  } catch (error) {
    next(error);
  }
}

export async function getVisitSchedulableStudentsHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const mentorId = req.user!.id;
    const students = await getSchedulableStudentsForVisits(mentorId);

    res.status(200).json({
      success: true,
      data: students,
    });
  } catch (error) {
    next(error);
  }
}

export async function createSupervisionVisitHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const mentorId = req.user!.id;
    const dto = req.body as CreateSupervisionVisitDTO;
    const visit = await createSupervisionVisit(mentorId, dto);

    res.status(201).json({
      success: true,
      message: 'Supervision visit scheduled successfully.',
      data: visit,
    });
  } catch (error) {
    next(error);
  }
}

export async function updateSupervisionVisitHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const mentorId = req.user!.id;
    const visitId = req.params.visitId as string;
    const dto = req.body as UpdateSupervisionVisitDTO;
    const visit = await updateSupervisionVisit(mentorId, visitId, dto);

    res.status(200).json({
      success: true,
      message:
        dto.action === 'CANCEL'
          ? 'Supervision visit cancelled.'
          : 'Supervision visit rescheduled.',
      data: visit,
    });
  } catch (error) {
    next(error);
  }
}

export async function completeSupervisionVisitHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const mentorId = req.user!.id;
    const visitId = req.params.visitId as string;
    const dto = req.body as CompleteSupervisionVisitDTO;
    const visit = await completeSupervisionVisit(mentorId, visitId, dto);

    res.status(200).json({
      success: true,
      message: 'Supervision visit observations recorded.',
      data: visit,
    });
  } catch (error) {
    next(error);
  }
}

export async function getMentorAttendanceOverviewHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const mentorId = req.user!.id;
    const query = req.query as unknown as AttendanceQueryDTO;
    const overview = await getMentorAttendanceOverview(mentorId, query);

    res.status(200).json({
      success: true,
      data: overview,
    });
  } catch (error) {
    next(error);
  }
}

export async function listMentorReportsHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const query = req.query as unknown as ReportsListQueryDTO;
    const reports = await listMentorReports(req.user!.id, query);
    res.status(200).json({ success: true, data: reports });
  } catch (error) {
    next(error);
  }
}

export async function addReportCommentHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const dto = req.body as AddReportCommentDTO;
    const report = await addReportComment(
      req.user!.id,
      req.user!.name,
      req.params.reportId as string,
      dto
    );
    res.status(201).json({ success: true, data: report });
  } catch (error) {
    next(error);
  }
}

export async function reviewMentorReportHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const dto = req.body as ReviewReportDTO;
    const report = await reviewMentorReport(
      req.user!.id,
      req.user!.name,
      req.params.reportId as string,
      dto
    );
    res.status(200).json({ success: true, data: report });
  } catch (error) {
    next(error);
  }
}

export async function finalReportActionHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const dto = req.body as FinalReportActionDTO;
    const report = await signOrSubmitFinalReport(
      req.user!.id,
      req.user!.name,
      req.user!.identifier,
      req.params.reportId as string,
      dto
    );
    res.status(200).json({ success: true, data: report });
  } catch (error) {
    next(error);
  }
}

export async function downloadReportPdfHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { fileName, mimeType, buffer } = await buildReportPdfPreview(
      req.user!.id,
      req.params.reportId as string
    );
    res.setHeader('Content-Type', mimeType);
    res.setHeader('Content-Disposition', `inline; filename="${fileName}"`);
    res.status(200).send(buffer);
  } catch (error) {
    next(error);
  }
}

export async function listMentorNotificationsHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const query = req.query as unknown as NotificationsQueryDTO;
    const data = await listMentorNotifications(req.user!.id, query);
    res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function markMentorNotificationReadHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const result = await markNotificationAsRead(
      req.user!.id,
      req.params.notificationId as string
    );
    res.status(200).json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
}

export async function markAllMentorNotificationsReadHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const result = await markAllMentorNotificationsAsRead(req.user!.id);
    res.status(200).json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
}

export async function listMentorDefenseScheduleHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const data = await listMentorDefenseSchedules(req.user!.id);
    res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function saveMentorEvaluationHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const dto = req.body as SaveMentorEvaluationDTO;
    const data = await upsertMentorEvaluation(
      req.user!.id,
      req.params.studentId as string,
      dto
    );
    res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}
