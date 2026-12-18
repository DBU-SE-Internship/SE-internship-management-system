import { prisma } from '../../../config/prisma';
import type { AuthenticatedUser } from '../../../shared/types/express';
import { AppError } from '../../../shared/utils/AppError';
import type {
  StudentDashboardSummaryDTO,
  StudentDefenseScheduleDTO,
  StudentDefenseScheduleStatus,
} from '../types';
import { evaluateStudentEligibility } from './company-application.service';
import {
  getStudentLiveGradeProgress,
  getStudentPublishedDepartmentalGrade,
  listStudentFinalizedDefenseEvaluations,
} from './grades.service';
import { getUnreadNotificationCount } from './notification.service';
import {
  getMyPlacement,
  getStudentAssignedMentorDetails,
  getStudentPlacementRunStatus,
} from './placement.service';

const DEFENSE_STATUS_LABELS: Record<StudentDefenseScheduleStatus, string> = {
  SCHEDULED: 'Scheduled',
  IN_PROGRESS: 'Present / In Progress',
  EVALUATED: 'Evaluated',
  ABSENT: 'Absent',
  RESCHEDULED: 'Rescheduled',
};

const defenseScheduleInclude = {
  room: {
    include: {
      panelMembers: {
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
        },
        orderBy: [{ panelRole: 'asc' as const }, { assignedAt: 'asc' as const }],
      },
    },
  },
  evaluations: {
    select: {
      totalScore: true,
      isFinalized: true,
    },
  },
};

function extractMeetingLink(value: string): string | null {
  const match = value.match(/https?:\/\/[^\s)]+/i);
  return match ? match[0] : null;
}

function mapDefenseScheduleToDTO(schedule: {
  id: string;
  projectTitle: string;
  status: StudentDefenseScheduleStatus;
  scheduledStartTime: Date;
  scheduledEndTime: Date;
  createdAt: Date;
  updatedAt: Date;
  room: {
    id: string;
    name: string;
    buildingLocation: string;
    date: Date;
    sessionWindow: string;
    panelMembers: Array<{
      panelRole: 'CHAIR' | 'MEMBER' | 'SECRETARY';
      user: {
        id: string;
        name: string;
        email: string;
      };
    }>;
  };
  evaluations: Array<{
    totalScore: number;
    isFinalized: boolean;
  }>;
}): StudentDefenseScheduleDTO {
  const finalizedEvaluations = schedule.evaluations.filter(
    (evaluation) => evaluation.isFinalized
  );
  const averageScore =
    finalizedEvaluations.length > 0
      ? Number(
          (
            finalizedEvaluations.reduce((sum, item) => sum + item.totalScore, 0) /
            finalizedEvaluations.length
          ).toFixed(2)
        )
      : null;

  const meetingLink =
    extractMeetingLink(schedule.room.buildingLocation) ??
    extractMeetingLink(schedule.room.name);

  return {
    id: schedule.id,
    projectTitle: schedule.projectTitle,
    status: schedule.status,
    statusLabel: DEFENSE_STATUS_LABELS[schedule.status],
    scheduledStartTime: schedule.scheduledStartTime.toISOString(),
    scheduledEndTime: schedule.scheduledEndTime.toISOString(),
    meetingLink,
    room: {
      id: schedule.room.id,
      name: schedule.room.name,
      buildingLocation: schedule.room.buildingLocation,
      date: schedule.room.date.toISOString(),
      sessionWindow: schedule.room.sessionWindow,
    },
    panelMembers: schedule.room.panelMembers.map((member) => ({
      userId: member.user.id,
      fullName: member.user.name,
      email: member.user.email,
      panelRole: member.panelRole,
    })),
    evaluationSummary: {
      submittedCount: schedule.evaluations.length,
      finalizedCount: finalizedEvaluations.length,
      averageScore,
    },
    createdAt: schedule.createdAt.toISOString(),
    updatedAt: schedule.updatedAt.toISOString(),
  };
}

export async function getStudentDefenseSchedules(
  studentUserId: string
): Promise<StudentDefenseScheduleDTO[]> {
  const schedules = await prisma.defenseSchedule.findMany({
    where: { studentId: studentUserId },
    include: defenseScheduleInclude,
    orderBy: [{ scheduledStartTime: 'asc' }, { updatedAt: 'desc' }],
  });

  return schedules.map(mapDefenseScheduleToDTO);
}

export async function getStudentDefenseScheduleById(
  studentUserId: string,
  scheduleId: string
): Promise<StudentDefenseScheduleDTO> {
  const schedule = await prisma.defenseSchedule.findUnique({
    where: { id: scheduleId },
    include: defenseScheduleInclude,
  });

  if (!schedule) {
    throw new AppError('Defense schedule not found.', 404, 'NOT_FOUND');
  }

  if (schedule.studentId !== studentUserId) {
    throw new AppError(
      'You are not authorized to access another student’s defense schedule.',
      403,
      'FORBIDDEN'
    );
  }

  return mapDefenseScheduleToDTO(schedule);
}

export async function getStudentDashboardSummary(
  user: AuthenticatedUser
): Promise<StudentDashboardSummaryDTO> {
  const [
    eligibility,
    placement,
    assignedMentor,
    latestPlacementRun,
    applications,
    academicTasks,
    workplaceTasks,
    reports,
    appeals,
    finalizedEvaluations,
    publishedDepartmentalGrade,
    liveGradeProgress,
    unreadNotificationsCount,
    defenseSchedules,
  ] = await Promise.all([
    evaluateStudentEligibility(user),
    getMyPlacement(user),
    getStudentAssignedMentorDetails(user),
    getStudentPlacementRunStatus(user),
    prisma.internshipApplication.findMany({
      where: { studentId: user.id },
      select: { status: true },
    }),
    prisma.task.findMany({
      where: { studentId: user.id },
      select: { status: true },
    }),
    prisma.supervisorTask.findMany({
      where: {
        placement: { is: { studentId: user.id } },
        status: { not: 'CANCELLED' },
      },
      select: { status: true },
    }),
    prisma.report.findMany({
      where: { studentId: user.id },
      select: { status: true },
    }),
    prisma.appeal.findMany({
      where: { studentId: user.id },
      select: { status: true },
    }),
    listStudentFinalizedDefenseEvaluations(user.id),
    getStudentPublishedDepartmentalGrade(user.id),
    getStudentLiveGradeProgress(user.id),
    getUnreadNotificationCount(user.id),
    getStudentDefenseSchedules(user.id),
  ]);

  const applicationsSummary = {
    total: applications.length,
    pending: applications.filter((item) => item.status === 'PENDING').length,
    approved: applications.filter((item) => item.status === 'APPROVED').length,
    rejected: applications.filter((item) => item.status === 'REJECTED').length,
    withdrawn: applications.filter((item) => item.status === 'WITHDRAWN').length,
  };

  let pendingTasks = 0;
  let inProgressTasks = 0;
  let submittedTasks = 0;
  let completedTasks = 0;

  for (const task of academicTasks) {
    if (task.status === 'PENDING') pendingTasks += 1;
    else if (task.status === 'IN_PROGRESS') inProgressTasks += 1;
    else if (task.status === 'SUBMITTED') submittedTasks += 1;
    else if (task.status === 'COMPLETED') completedTasks += 1;
  }

  for (const task of workplaceTasks) {
    if (task.status === 'ASSIGNED') pendingTasks += 1;
    else if (task.status === 'RETURNED') inProgressTasks += 1;
    else if (task.status === 'SUBMITTED') submittedTasks += 1;
    else if (task.status === 'REVIEWED') completedTasks += 1;
  }

  const tasksSummary = {
    total: academicTasks.length + workplaceTasks.length,
    pending: pendingTasks,
    inProgress: inProgressTasks,
    submitted: submittedTasks,
    completed: completedTasks,
  };

  const reportsSummary = {
    total: reports.length,
    submitted: reports.filter((item) => item.status === 'SUBMITTED').length,
    revisionRequested: reports.filter(
      (item) => item.status === 'REVISION_REQUESTED'
    ).length,
    approved: reports.filter((item) => item.status === 'APPROVED').length,
  };

  const appealsSummary = {
    total: appeals.length,
    open: appeals.filter((item) => item.status === 'OPEN').length,
    underReview: appeals.filter((item) => item.status === 'UNDER_REVIEW').length,
    resolved: appeals.filter((item) => item.status === 'RESOLVED').length,
    dismissed: appeals.filter((item) => item.status === 'DISMISSED').length,
  };

  const gradesSummary = {
    finalizedEvaluationCount: finalizedEvaluations.length,
    isDepartmentalResultPublished: publishedDepartmentalGrade !== null,
    submittedComponentsCount: publishedDepartmentalGrade
      ? publishedDepartmentalGrade.components.filter((c) => c.score !== null)
          .length
      : (liveGradeProgress?.submittedComponentsCount ?? 0),
    partialScore: publishedDepartmentalGrade
      ? publishedDepartmentalGrade.totalScore
      : (liveGradeProgress?.partialScore ?? null),
    partialMaxScore: publishedDepartmentalGrade
      ? publishedDepartmentalGrade.totalMaxScore
      : (liveGradeProgress?.partialMaxScore ?? null),
    totalScore: publishedDepartmentalGrade?.totalScore ?? null,
    totalMaxScore: publishedDepartmentalGrade?.totalMaxScore ?? null,
    letterGrade: publishedDepartmentalGrade?.letterGrade ?? null,
  };

  return {
    eligibility,
    placement,
    assignedMentor,
    latestPlacementRun,
    applicationsSummary,
    tasksSummary,
    reportsSummary,
    appealsSummary,
    gradesSummary,
    unreadNotificationsCount,
    defenseSchedules,
  };
}
