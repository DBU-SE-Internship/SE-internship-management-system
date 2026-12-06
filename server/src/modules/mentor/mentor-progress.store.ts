import type {
  MentorProgressFeedbackDTO,
  ProgressHealthStatus,
  ProgressInfoRequestDTO,
  StudentActivityDTO,
  StudentProgressReportDTO,
  SupervisorProgressUpdateDTO,
} from './mentor.types';

/**
 * Temporary in-memory store ONLY for models not yet in prisma/schema.prisma:
 * - Student Weekly/Progress Reports (waiting on Student Report model)
 * - Mentor Progress Feedback & Additional Info Requests (Phase 2/3 Prisma tables)
 */
export const MOCK_REPORTS_BY_STUDENT: Record<string, StudentProgressReportDTO[]> = {};

export const IN_MEMORY_FEEDBACK = new Map<string, MentorProgressFeedbackDTO[]>();
export const IN_MEMORY_INFO_REQUESTS = new Map<string, ProgressInfoRequestDTO[]>();

export function buildScopeKey(mentorId: string, studentId: string): string {
  return `${mentorId}:${studentId}`;
}

export function evaluateProgressHealth(params: {
  activities: StudentActivityDTO[];
  progressReports: StudentProgressReportDTO[];
  supervisorUpdates: SupervisorProgressUpdateDTO[];
}): {
  progressStatus: ProgressHealthStatus;
  flagReason: string | null;
  lastActivityAt: string | null;
} {
  const activityDates = [
    ...params.activities.map((a) => new Date(a.completedAt).getTime()),
    ...params.progressReports.map((r) => new Date(r.submittedAt).getTime()),
  ].filter((ts) => !Number.isNaN(ts));

  const latestMs = activityDates.length > 0 ? Math.max(...activityDates) : null;
  const lastActivityAt = latestMs ? new Date(latestMs).toISOString() : null;

  if (params.activities.length === 0 && params.progressReports.length === 0) {
    return {
      progressStatus: 'INSUFFICIENT',
      flagReason: 'No internship activities or progress reports submitted yet.',
      lastActivityAt,
    };
  }

  const daysSinceLastActivity = latestMs
    ? (Date.now() - latestMs) / (1000 * 60 * 60 * 24)
    : Infinity;

  const hasAttentionUpdate = params.supervisorUpdates.some(
    (u) => u.rating === 'NEEDS_ATTENTION'
  );

  if (daysSinceLastActivity > 10 || hasAttentionUpdate) {
    return {
      progressStatus: 'DELAYED',
      flagReason: hasAttentionUpdate
        ? 'Supervisor flagged progress as needing attention.'
        : 'No new activity or report recorded in the last 10 days.',
      lastActivityAt,
    };
  }

  return {
    progressStatus: 'ON_TRACK',
    flagReason: null,
    lastActivityAt,
  };
}
