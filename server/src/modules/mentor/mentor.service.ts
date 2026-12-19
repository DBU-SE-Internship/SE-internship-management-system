import { prisma } from '../../config/prisma';
import { AppError } from '../../shared/utils/AppError';
import {
  buildScopeKey,
  evaluateProgressHealth,
  IN_MEMORY_FEEDBACK,
  IN_MEMORY_INFO_REQUESTS,
} from './mentor-progress.store';
import {
  getPendingWeeklyReportsCountFromStore,
  getWeeklyProgressReportsMapByMentor,
} from './mentor-reports.service';
import type {
  AssignedStudentCountDTO,
  MentorDashboardSummaryDTO,
  MentorProgressFeedbackDTO,
  NextSupervisionVisitDTO,
  PendingWeeklyReportsCountDTO,
  ProgressInfoRequestDTO,
  StudentActivityDTO,
  StudentProgressDetailDTO,
  StudentProgressOverviewItemDTO,
  StudentProgressReportDTO,
  SupervisionVisitDTO,
  SupervisorProgressUpdateDTO,
  VisitSchedulableStudentDTO,
  Weekday,
} from './mentor.types';
import type {
  CompleteSupervisionVisitDTO,
  CreateInfoRequestDTO,
  CreateProgressFeedbackDTO,
  CreateSupervisionVisitDTO,
  ProgressListQueryDTO,
  UpdateSupervisionVisitDTO,
  VisitsListQueryDTO,
} from './mentor.validation';

const WEEKDAYS: readonly Weekday[] = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

function getWeekdayName(date: Date): Weekday {
  return WEEKDAYS[date.getDay()] ?? 'Monday';
}

function mapScoreToRating(
  score: number,
  maxScore: number
): 'EXCELLENT' | 'GOOD' | 'NEEDS_ATTENTION' {
  if (maxScore <= 0) return 'GOOD';
  const ratio = score / maxScore;
  if (ratio >= 0.85) return 'EXCELLENT';
  if (ratio >= 0.6) return 'GOOD';
  return 'NEEDS_ATTENTION';
}

/**
 * FR-1.1 (#66): Returns total assigned students and active placements from Prisma.
 */
export async function getAssignedStudentCount(
  mentorId: string
): Promise<AssignedStudentCountDTO> {
  const placements = await prisma.placement.findMany({
    where: { mentorId },
    select: { studentId: true, status: true },
  });

  const uniqueStudents = new Set(placements.map((p) => p.studentId));
  const activePlacementsCount = placements.filter(
    (p) => p.status === 'ACTIVE' || p.status === 'ASSIGNED'
  ).length;

  return {
    mentorId,
    assignedStudentsCount: uniqueStudents.size,
    activePlacementsCount,
  };
}

/**
 * FR-1.3 (#67): Returns count of weekly reports awaiting review.
 * Note: Student Report model is not in prisma/schema.prisma yet; returns 0 until added.
 */
export async function getPendingWeeklyReportsCount(
  mentorId: string
): Promise<PendingWeeklyReportsCountDTO> {
  const pendingWeeklyReportsCount =
    await getPendingWeeklyReportsCountFromStore(mentorId);

  return {
    mentorId,
    pendingWeeklyReportsCount,
  };
}

/**
 * FR-1.4 (#68): Returns all upcoming non-cancelled supervision visits from Prisma.
 */
export async function getUpcomingSupervisionVisits(
  mentorId: string
): Promise<NextSupervisionVisitDTO[]> {
  const visits = await prisma.supervisionVisit.findMany({
    where: {
      mentorId,
      status: { notIn: ['CANCELLED', 'COMPLETED'] },
      scheduledAt: { gt: new Date() },
    },
    include: {
      student: { select: { id: true, name: true, identifier: true } },
      placement: { include: { company: { select: { name: true } } } },
      supervisor: { select: { name: true } },
    },
    orderBy: { scheduledAt: 'asc' },
  });

  return visits.map((v) => ({
    id: v.id,
    mentorId: v.mentorId,
    studentId: v.student.id,
    studentName: v.student.name,
    studentIdentifier: v.student.identifier,
    companyName: v.placement.company.name,
    supervisorName: v.supervisor.name,
    scheduledAt: v.scheduledAt.toISOString(),
    purpose: v.purpose,
    location: v.location,
    status: v.status,
  }));
}

/**
 * FR-1.4 (#68): Returns the earliest upcoming non-cancelled supervision visit.
 */
export async function getNextSupervisionVisit(
  mentorId: string
): Promise<NextSupervisionVisitDTO | null> {
  const upcoming = await getUpcomingSupervisionVisits(mentorId);
  return upcoming[0] ?? null;
}

/**
 * Aggregated dashboard summary endpoint combining #66, #67, and #68.
 */
export async function getMentorDashboardSummary(
  mentorId: string
): Promise<MentorDashboardSummaryDTO> {
  const [studentCounts, reportCounts, upcomingVisits] = await Promise.all([
    getAssignedStudentCount(mentorId),
    getPendingWeeklyReportsCount(mentorId),
    getUpcomingSupervisionVisits(mentorId),
  ]);

  return {
    mentorId,
    assignedStudentsCount: studentCounts.assignedStudentsCount,
    activePlacementsCount: studentCounts.activePlacementsCount,
    pendingWeeklyReportsCount: reportCounts.pendingWeeklyReportsCount,
    upcomingVisitsCount: upcomingVisits.length,
    nextVisit: upcomingVisits[0] ?? null,
    lastUpdatedAt: new Date().toISOString(),
  };
}

function mapPlacementToProgressParts(
  placement: {
    id: string;
    student: { id: string; name: string; identifier: string };
    company: { name: string };
    supervisor: { id: string; name: string } | null;
    supervisorTasks: Array<{
      id: string;
      title: string;
      projectName: string | null;
      taskType: string;
      maxScore: number;
      status: string;
      updatedAt: Date;
      submissions: Array<{
        submittedAt: Date;
        status: string;
        submissionText: string;
        repositoryUrl: string | null;
        liveDemoUrl: string | null;
      }>;
      evaluation: {
        id: string;
        awardedScore: number;
        feedback: string;
        evaluatedAt: Date;
      } | null;
    }>;
    supervisorEvaluations: Array<{
      id: string;
      totalAwardedScore: number;
      totalMaxScore: number;
      comment: string | null;
      submittedAt: Date | null;
      createdAt: Date;
    }>;
  },
  studentReports: StudentProgressReportDTO[] = []
): {
  overview: StudentProgressOverviewItemDTO;
  activities: StudentActivityDTO[];
  progressReports: StudentProgressReportDTO[];
  supervisorUpdates: SupervisorProgressUpdateDTO[];
} {
  const supervisorName = placement.supervisor?.name ?? 'Unassigned';

  const activities: StudentActivityDTO[] = placement.supervisorTasks
    .filter((t) => t.submissions.length > 0 || t.status === 'REVIEWED')
    .map((t): StudentActivityDTO => {
      const latestSubmission = t.submissions[0];
      const completedDate = latestSubmission?.submittedAt ?? t.updatedAt;
      const submissionStatus =
        latestSubmission?.status === 'APPROVED' ||
        latestSubmission?.status === 'RETURNED' ||
        latestSubmission?.status === 'PENDING_REVIEW'
          ? latestSubmission.status
          : 'PENDING_REVIEW';

      return {
        id: t.id,
        title: t.title,
        category: t.projectName ?? t.taskType,
        taskType: t.taskType === 'PROJECT' ? 'PROJECT' : 'TASK',
        submissionStatus,
        submissionText: latestSubmission?.submissionText ?? null,
        repositoryUrl: latestSubmission?.repositoryUrl ?? null,
        liveDemoUrl: latestSubmission?.liveDemoUrl ?? null,
        weekday: getWeekdayName(completedDate),
        completedAt: completedDate.toISOString(),
        updateId: t.evaluation?.id ?? null,
      };
    })
    .sort(
      (a, b) =>
        new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime()
    );

  const supervisorUpdates: SupervisorProgressUpdateDTO[] = [
    ...placement.supervisorTasks
      .filter((t) => t.evaluation !== null)
      .map((t) => ({
        id: t.evaluation!.id,
        supervisorName,
        summary: t.evaluation!.feedback,
        rating: mapScoreToRating(t.evaluation!.awardedScore, t.maxScore),
        submittedAt: t.evaluation!.evaluatedAt.toISOString(),
        taskId: t.id,
      })),
    ...placement.supervisorEvaluations.map((ev) => ({
      id: ev.id,
      supervisorName,
      summary: ev.comment || 'Final supervisor evaluation submitted.',
      rating: mapScoreToRating(ev.totalAwardedScore, ev.totalMaxScore),
      submittedAt: (ev.submittedAt ?? ev.createdAt).toISOString(),
      taskId: null,
    })),
  ].sort(
    (a, b) =>
      new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime()
  );

  const progressReports = [...studentReports].sort(
    (a, b) => b.weekNumber - a.weekNumber
  );

  const health = evaluateProgressHealth({
    activities,
    progressReports,
    supervisorUpdates,
  });

  return {
    overview: {
      studentId: placement.student.id,
      studentName: placement.student.name,
      studentIdentifier: placement.student.identifier,
      companyName: placement.company.name,
      supervisorId: placement.supervisor?.id ?? null,
      supervisorName,
      completedActivitiesCount: activities.length,
      submittedReportsCount: progressReports.length,
      supervisorUpdatesCount: supervisorUpdates.length,
      lastActivityAt: health.lastActivityAt,
      progressStatus: health.progressStatus,
      flagReason: health.flagReason,
    },
    activities,
    progressReports,
    supervisorUpdates,
  };
}

/**
 * FR-3.1, FR-3.3 (#75, #78): Returns progress overview for all assigned students from Prisma.
 */
export async function getStudentProgressOverview(
  mentorId: string,
  query: ProgressListQueryDTO = {}
): Promise<StudentProgressOverviewItemDTO[]> {
  const [placements, reportsByStudent] = await Promise.all([
    prisma.placement.findMany({
      where: { mentorId },
      include: {
        student: { select: { id: true, name: true, identifier: true } },
        company: { select: { name: true } },
        supervisor: { select: { id: true, name: true } },
        supervisorTasks: {
          where: { status: { not: 'CANCELLED' } },
          include: {
            submissions: { orderBy: { submittedAt: 'desc' }, take: 1 },
            evaluation: true,
          },
        },
        supervisorEvaluations: {
          where: { status: 'SUBMITTED' },
        },
      },
      orderBy: { createdAt: 'desc' },
    }),
    getWeeklyProgressReportsMapByMentor(mentorId),
  ]);

  const items = placements.map(
    (p) =>
      mapPlacementToProgressParts(p, reportsByStudent.get(p.student.id) ?? []).overview
  );
  const search = query.search?.toLowerCase();

  return items.filter((item) => {
    const matchesStatus =
      !query.status || query.status === 'ALL' || item.progressStatus === query.status;
    const matchesSearch =
      !search ||
      item.studentName.toLowerCase().includes(search) ||
      item.studentIdentifier.toLowerCase().includes(search) ||
      item.companyName.toLowerCase().includes(search);

    return matchesStatus && matchesSearch;
  });
}

/**
 * FR-3.1, FR-3.2, FR-6.3 (#75, #76, #77): Returns full progress details for one assigned student from Prisma.
 */
export async function getStudentProgressDetail(
  mentorId: string,
  studentId: string
): Promise<StudentProgressDetailDTO> {
  const [placement, reportsByStudent] = await Promise.all([
    prisma.placement.findFirst({
      where: { mentorId, studentId },
      include: {
        student: { select: { id: true, name: true, identifier: true } },
        company: { select: { name: true } },
        supervisor: { select: { id: true, name: true } },
        supervisorTasks: {
          where: { status: { not: 'CANCELLED' } },
          include: {
            submissions: { orderBy: { submittedAt: 'desc' }, take: 1 },
            evaluation: true,
          },
        },
        supervisorEvaluations: {
          where: { status: 'SUBMITTED' },
        },
      },
    }),
    getWeeklyProgressReportsMapByMentor(mentorId),
  ]);

  if (!placement) {
    throw new AppError(
      'Assigned student progress record not found.',
      404,
      'NOT_FOUND'
    );
  }

  const mapped = mapPlacementToProgressParts(
    placement,
    reportsByStudent.get(placement.student.id) ?? []
  );
  const scopeKey = buildScopeKey(mentorId, studentId);

  return {
    ...mapped.overview,
    activities: mapped.activities,
    progressReports: mapped.progressReports,
    supervisorUpdates: mapped.supervisorUpdates,
    feedbackHistory: IN_MEMORY_FEEDBACK.get(scopeKey) ?? [],
    infoRequests: IN_MEMORY_INFO_REQUESTS.get(scopeKey) ?? [],
  };
}

/**
 * FR-3.4 (#79): Submits mentor feedback on an assigned student's internship progress.
 */
export async function submitProgressFeedback(
  mentorId: string,
  mentorName: string,
  studentId: string,
  dto: CreateProgressFeedbackDTO
): Promise<MentorProgressFeedbackDTO> {
  const placement = await prisma.placement.findFirst({
    where: { mentorId, studentId },
    select: { id: true, supervisorId: true },
  });

  if (!placement) {
    throw new AppError(
      'Assigned student progress record not found.',
      404,
      'NOT_FOUND'
    );
  }

  const feedback: MentorProgressFeedbackDTO = {
    id: `fb-${Date.now()}`,
    studentId,
    mentorId,
    mentorName,
    comment: dto.comment,
    rating: dto.rating,
    createdAt: new Date().toISOString(),
  };

  const scopeKey = buildScopeKey(mentorId, studentId);
  const existing = IN_MEMORY_FEEDBACK.get(scopeKey) ?? [];
  IN_MEMORY_FEEDBACK.set(scopeKey, [feedback, ...existing]);

  await prisma.notification.create({
    data: {
      recipientId: studentId,
      type: 'SYSTEM',
      title: `Mentor Progress Feedback (${dto.rating})`,
      message: `${mentorName}: ${dto.comment}`,
    },
  });

  return feedback;
}

/**
 * FR-3.5 (#80): Requests additional progress information from student or supervisor.
 */
export async function requestAdditionalProgressInfo(
  mentorId: string,
  mentorName: string,
  studentId: string,
  dto: CreateInfoRequestDTO
): Promise<ProgressInfoRequestDTO> {
  const placement = await prisma.placement.findFirst({
    where: { mentorId, studentId },
    select: { id: true, supervisorId: true },
  });

  if (!placement) {
    throw new AppError(
      'Assigned student progress record not found.',
      404,
      'NOT_FOUND'
    );
  }

  const request: ProgressInfoRequestDTO = {
    id: `req-${Date.now()}`,
    studentId,
    mentorId,
    mentorName,
    target: dto.target,
    message: dto.message,
    status: 'PENDING',
    createdAt: new Date().toISOString(),
  };

  const scopeKey = buildScopeKey(mentorId, studentId);
  const existing = IN_MEMORY_INFO_REQUESTS.get(scopeKey) ?? [];
  IN_MEMORY_INFO_REQUESTS.set(scopeKey, [request, ...existing]);

  const recipientId =
    dto.target === 'STUDENT' ? studentId : placement.supervisorId;
  if (recipientId) {
    await prisma.notification.create({
      data: {
        recipientId,
        type: 'SYSTEM',
        title: 'Information Request from Academic Mentor',
        message: `${mentorName}: ${dto.message}`,
      },
    });
  }

  return request;
}

const VISIT_INCLUDE = {
  student: { select: { id: true, name: true, identifier: true } },
  placement: { include: { company: { select: { name: true } } } },
  supervisor: { select: { id: true, name: true } },
} as const;

function parseFutureVisitDate(isoInput: string): Date {
  const parsed = new Date(isoInput);
  if (Number.isNaN(parsed.getTime())) {
    throw new AppError('Invalid visit date and time.', 400, 'VALIDATION_ERROR');
  }
  if (parsed.getTime() <= Date.now()) {
    throw new AppError(
      'Supervision visit must be scheduled in the future.',
      400,
      'VALIDATION_ERROR'
    );
  }
  return parsed;
}

function mapVisitRecord(v: {
  id: string;
  placementId: string;
  mentorId: string;
  supervisorId: string;
  scheduledAt: Date;
  purpose: string;
  location: string;
  status: SupervisionVisitDTO['status'];
  supervisorNote: string | null;
  proposedRescheduleAt: Date | null;
  respondedAt: Date | null;
  observations: string | null;
  recommendations: string | null;
  createdAt: Date;
  updatedAt: Date;
  student: { id: string; name: string; identifier: string };
  placement: { company: { name: string } };
  supervisor: { name: string };
}): SupervisionVisitDTO {
  return {
    id: v.id,
    placementId: v.placementId,
    mentorId: v.mentorId,
    studentId: v.student.id,
    studentName: v.student.name,
    studentIdentifier: v.student.identifier,
    companyName: v.placement.company.name,
    supervisorId: v.supervisorId,
    supervisorName: v.supervisor.name,
    scheduledAt: v.scheduledAt.toISOString(),
    purpose: v.purpose,
    location: v.location,
    status: v.status,
    supervisorNote: v.supervisorNote,
    proposedRescheduleAt: v.proposedRescheduleAt?.toISOString() ?? null,
    respondedAt: v.respondedAt?.toISOString() ?? null,
    observations: v.observations,
    recommendations: v.recommendations,
    createdAt: v.createdAt.toISOString(),
    updatedAt: v.updatedAt.toISOString(),
  };
}

/**
 * FR-7.2: Lists assigned students with active/assigned placements for visit scheduling.
 */
export async function getSchedulableStudentsForVisits(
  mentorId: string
): Promise<VisitSchedulableStudentDTO[]> {
  const placements = await prisma.placement.findMany({
    where: {
      mentorId,
      status: { in: ['ASSIGNED', 'ACTIVE'] },
    },
    include: {
      student: { select: { id: true, name: true, identifier: true } },
      company: { select: { name: true } },
      supervisor: { select: { id: true, name: true } },
    },
    orderBy: { createdAt: 'desc' },
  });

  return placements.map((p) => ({
    studentId: p.student.id,
    studentName: p.student.name,
    studentIdentifier: p.student.identifier,
    placementId: p.id,
    companyName: p.company.name,
    supervisorId: p.supervisor?.id ?? null,
    supervisorName: p.supervisor?.name ?? 'Unassigned',
  }));
}

/**
 * FR-7.6, FR-7.10: Lists all supervision visits for the mentor (with optional status/student filter).
 */
export async function listSupervisionVisits(
  mentorId: string,
  query: VisitsListQueryDTO = {}
): Promise<SupervisionVisitDTO[]> {
  const visits = await prisma.supervisionVisit.findMany({
    where: {
      mentorId,
      ...(query.status && query.status !== 'ALL' ? { status: query.status } : {}),
      ...(query.studentId ? { studentId: query.studentId } : {}),
    },
    include: VISIT_INCLUDE,
    orderBy: { scheduledAt: 'desc' },
  });

  return visits.map(mapVisitRecord);
}

/**
 * FR-7.1 - FR-7.5: Creates a new supervision visit for an assigned student & their Company Supervisor.
 */
export async function createSupervisionVisit(
  mentorId: string,
  dto: CreateSupervisionVisitDTO
): Promise<SupervisionVisitDTO> {
  const scheduledAt = parseFutureVisitDate(dto.scheduledAt);

  const placement = await prisma.placement.findFirst({
    where: {
      mentorId,
      studentId: dto.studentId,
      status: { in: ['ASSIGNED', 'ACTIVE'] },
    },
    select: {
      id: true,
      studentId: true,
      supervisorId: true,
    },
  });

  if (!placement) {
    throw new AppError(
      'Assigned student placement not found.',
      404,
      'NOT_FOUND'
    );
  }

  if (!placement.supervisorId) {
    throw new AppError(
      'Cannot schedule a visit until a Company Supervisor is assigned to this placement.',
      400,
      'VALIDATION_ERROR'
    );
  }

  const created = await prisma.supervisionVisit.create({
    data: {
      placementId: placement.id,
      studentId: placement.studentId,
      mentorId,
      supervisorId: placement.supervisorId,
      scheduledAt,
      purpose: dto.purpose,
      location: dto.location,
      status: 'SCHEDULED',
    },
    include: VISIT_INCLUDE,
  });

  return mapVisitRecord(created);
}

/**
 * FR-7.7: Reschedules or cancels a scheduled supervision visit.
 */
export async function updateSupervisionVisit(
  mentorId: string,
  visitId: string,
  dto: UpdateSupervisionVisitDTO
): Promise<SupervisionVisitDTO> {
  const existing = await prisma.supervisionVisit.findFirst({
    where: { id: visitId, mentorId },
    select: { id: true, status: true },
  });

  if (!existing) {
    throw new AppError('Supervision visit not found.', 404, 'NOT_FOUND');
  }

  if (existing.status === 'COMPLETED' || existing.status === 'CANCELLED') {
    throw new AppError(
      'Completed or cancelled visits cannot be modified.',
      400,
      'INVALID_STATE'
    );
  }

  if (dto.action === 'CANCEL') {
    const cancelled = await prisma.supervisionVisit.update({
      where: { id: visitId },
      data: { status: 'CANCELLED' },
      include: VISIT_INCLUDE,
    });
    return mapVisitRecord(cancelled);
  }

  const scheduledAt = parseFutureVisitDate(dto.scheduledAt!);
  const rescheduled = await prisma.supervisionVisit.update({
    where: { id: visitId },
    data: {
      scheduledAt,
      ...(dto.purpose ? { purpose: dto.purpose } : {}),
      ...(dto.location ? { location: dto.location } : {}),
      status: 'SCHEDULED',
      proposedRescheduleAt: null,
    },
    include: VISIT_INCLUDE,
  });

  return mapVisitRecord(rescheduled);
}

/**
 * FR-7.8, FR-7.9: Marks a visit as completed and records observations and recommendations.
 */
export async function completeSupervisionVisit(
  mentorId: string,
  visitId: string,
  dto: CompleteSupervisionVisitDTO
): Promise<SupervisionVisitDTO> {
  const existing = await prisma.supervisionVisit.findFirst({
    where: { id: visitId, mentorId },
    select: { id: true, status: true },
  });

  if (!existing) {
    throw new AppError('Supervision visit not found.', 404, 'NOT_FOUND');
  }

  if (existing.status !== 'CONFIRMED') {
    throw new AppError(
      'Only visits confirmed by the Company Supervisor can be marked as completed.',
      400,
      'INVALID_STATE'
    );
  }

  const completed = await prisma.supervisionVisit.update({
    where: { id: visitId },
    data: {
      status: 'COMPLETED',
      observations: dto.observations,
      recommendations: dto.recommendations,
    },
    include: VISIT_INCLUDE,
  });

  return mapVisitRecord(completed);
}
