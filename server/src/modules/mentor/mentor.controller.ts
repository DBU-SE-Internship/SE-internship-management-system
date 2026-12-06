import type { NextFunction, Request, Response } from 'express';
import {
  getAssignedStudentCount,
  getMentorDashboardSummary,
  getNextSupervisionVisit,
  getPendingWeeklyReportsCount,
  getStudentProgressDetail,
  getStudentProgressOverview,
  getUpcomingSupervisionVisits,
  requestAdditionalProgressInfo,
  submitProgressFeedback,
} from './mentor.service';
import type {
  CreateInfoRequestDTO,
  CreateProgressFeedbackDTO,
  ProgressListQueryDTO,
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
