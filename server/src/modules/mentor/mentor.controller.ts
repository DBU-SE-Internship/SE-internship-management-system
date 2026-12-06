import type { NextFunction, Request, Response } from 'express';
import {
  getAssignedStudentCount,
  getMentorDashboardSummary,
  getNextSupervisionVisit,
  getPendingWeeklyReportsCount,
  getUpcomingSupervisionVisits,
} from './mentor.service';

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
