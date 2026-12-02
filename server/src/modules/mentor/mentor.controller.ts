import { Response, NextFunction } from 'express';
import type { MentorRequest } from './mentor.middleware';
import {
  getAssignedStudentCount,
  getMentorDashboardSummary,
  getNextSupervisionVisit,
  getPendingWeeklyReportsCount,
} from './mentor.service';

export async function getDashboardSummaryHandler(
  req: MentorRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const mentorId = req.mentorUser!.id;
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
  req: MentorRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const mentorId = req.mentorUser!.id;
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
  req: MentorRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const mentorId = req.mentorUser!.id;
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
  req: MentorRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const mentorId = req.mentorUser!.id;
    const nextVisit = await getNextSupervisionVisit(mentorId);

    res.status(200).json({
      success: true,
      data: nextVisit,
    });
  } catch (error) {
    next(error);
  }
}
