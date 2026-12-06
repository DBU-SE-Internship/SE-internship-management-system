import type {
  MentorProgressFeedbackDTO,
  ProgressHealthStatus,
  ProgressInfoRequestDTO,
  StudentActivityDTO,
  StudentProgressReportDTO,
  SupervisorProgressUpdateDTO,
} from './mentor.types';

export interface MockStudentProgressRecord {
  studentId: string;
  mentorId: string;
  studentName: string;
  studentIdentifier: string;
  companyName: string;
  supervisorName: string;
  activities: StudentActivityDTO[];
  progressReports: StudentProgressReportDTO[];
  supervisorUpdates: SupervisorProgressUpdateDTO[];
  feedbackHistory: MentorProgressFeedbackDTO[];
  infoRequests: ProgressInfoRequestDTO[];
}

function daysAgoIso(days: number): string {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
}

export const MOCK_STUDENT_PROGRESS_RECORDS: MockStudentProgressRecord[] = [
  {
    studentId: 'stu-01',
    mentorId: 'DEFAULT_MENTOR',
    studentName: 'Abebe Bikila',
    studentIdentifier: 'UGR/1401/14',
    companyName: 'Ethio Telecom IT Division',
    supervisorName: 'Dawit Tadesse',
    activities: [
      {
        id: 'act-1',
        title: 'Implemented REST endpoint for billing reconciliation',
        category: 'Backend Development',
        weekday: 'Tuesday',
        workContext: 'IN_COMPANY',
        completedAt: daysAgoIso(2),
        hoursSpent: 14,
      },
      {
        id: 'act-2',
        title: 'Wrote integration tests for customer service module',
        category: 'Quality Assurance',
        weekday: 'Saturday',
        workContext: 'BY_OWN',
        completedAt: daysAgoIso(5),
        hoursSpent: 10,
      },
    ],
    progressReports: [
      {
        id: 'rep-201',
        weekNumber: 4,
        dateFrom: daysAgoIso(8).slice(0, 10),
        dateTo: daysAgoIso(2).slice(0, 10),
        title: 'Week 4 Progress Report',
        summary: 'Completed billing API integration and resolved staging deployment issues.',
        submittedAt: daysAgoIso(2),
        status: 'SUBMITTED',
      },
    ],
    supervisorUpdates: [
      {
        id: 'sup-1',
        supervisorName: 'Dawit Tadesse',
        summary: 'Consistent delivery and strong collaboration with the backend team.',
        rating: 'EXCELLENT',
        submittedAt: daysAgoIso(3),
      },
    ],
    feedbackHistory: [],
    infoRequests: [],
  },
  {
    studentId: 'stu-02',
    mentorId: 'DEFAULT_MENTOR',
    studentName: 'Sara Mekonnen',
    studentIdentifier: 'UGR/1428/14',
    companyName: 'Commercial Bank of Ethiopia - Tech Hub',
    supervisorName: 'Tigist Hailu',
    activities: [
      {
        id: 'act-3',
        title: 'Designed dashboard wireframes for branch analytics',
        category: 'UI/UX Design',
        weekday: 'Thursday',
        workContext: 'IN_COMPANY',
        completedAt: daysAgoIso(1),
        hoursSpent: 12,
      },
    ],
    progressReports: [
      {
        id: 'rep-202',
        weekNumber: 4,
        dateFrom: daysAgoIso(7).slice(0, 10),
        dateTo: daysAgoIso(1).slice(0, 10),
        title: 'Week 4 Progress Report',
        summary: 'Completed responsive UI components and accessibility review.',
        submittedAt: daysAgoIso(1),
        status: 'SUBMITTED',
      },
    ],
    supervisorUpdates: [
      {
        id: 'sup-2',
        supervisorName: 'Tigist Hailu',
        summary: 'Good progress on frontend tasks; punctual and proactive.',
        rating: 'GOOD',
        submittedAt: daysAgoIso(2),
      },
    ],
    feedbackHistory: [],
    infoRequests: [],
  },
  {
    studentId: 'stu-03',
    mentorId: 'DEFAULT_MENTOR',
    studentName: 'Yonas Alemu',
    studentIdentifier: 'UGR/1455/14',
    companyName: 'INSA Software Engineering Center',
    supervisorName: 'Bereket Tesfaye',
    activities: [
      {
        id: 'act-4',
        title: 'Initial repository setup and environment configuration',
        category: 'DevOps',
        weekday: 'Monday',
        workContext: 'IN_COMPANY',
        completedAt: daysAgoIso(16),
        hoursSpent: 6,
      },
    ],
    progressReports: [
      {
        id: 'rep-203',
        weekNumber: 2,
        dateFrom: daysAgoIso(21).slice(0, 10),
        dateTo: daysAgoIso(15).slice(0, 10),
        title: 'Week 2 Progress Report',
        summary: 'Still onboarding on internal security tooling.',
        submittedAt: daysAgoIso(15),
        status: 'SUBMITTED',
      },
    ],
    supervisorUpdates: [
      {
        id: 'sup-3',
        supervisorName: 'Bereket Tesfaye',
        summary: 'Missed two weekly sprint check-ins; needs closer follow-up.',
        rating: 'NEEDS_ATTENTION',
        submittedAt: daysAgoIso(6),
      },
    ],
    feedbackHistory: [],
    infoRequests: [],
  },
  {
    studentId: 'stu-04',
    mentorId: 'DEFAULT_MENTOR',
    studentName: 'Hanna Bekele',
    studentIdentifier: 'UGR/1482/14',
    companyName: 'Ethiopian Artificial Intelligence Institute (EAII)',
    supervisorName: 'Mekdes Girma',
    activities: [],
    progressReports: [],
    supervisorUpdates: [],
    feedbackHistory: [],
    infoRequests: [],
  },
  {
    studentId: 'stu-05',
    mentorId: 'DEFAULT_MENTOR',
    studentName: 'Dawit Kebede',
    studentIdentifier: 'UGR/1503/14',
    companyName: 'Ministry of Innovation and Technology (MInT)',
    supervisorName: 'Solomon Tadesse',
    activities: [
      {
        id: 'act-5',
        title: 'Completed national portal data migration scripts',
        category: 'Data Engineering',
        weekday: 'Wednesday',
        workContext: 'IN_COMPANY',
        completedAt: daysAgoIso(3),
        hoursSpent: 16,
      },
    ],
    progressReports: [
      {
        id: 'rep-204',
        weekNumber: 5,
        dateFrom: daysAgoIso(9).slice(0, 10),
        dateTo: daysAgoIso(3).slice(0, 10),
        title: 'Week 5 Progress Report',
        summary: 'Finalized migration validation and documented schema mapping.',
        submittedAt: daysAgoIso(3),
        status: 'APPROVED',
      },
    ],
    supervisorUpdates: [
      {
        id: 'sup-4',
        supervisorName: 'Solomon Tadesse',
        summary: 'Delivered ahead of schedule with clean documentation.',
        rating: 'EXCELLENT',
        submittedAt: daysAgoIso(2),
      },
    ],
    feedbackHistory: [],
    infoRequests: [],
  },
];

/**
 * FR-3.3 (#78): Computes whether a student's internship progress is ON_TRACK, DELAYED, or INSUFFICIENT.
 */
export function evaluateProgressHealth(record: MockStudentProgressRecord): {
  progressStatus: ProgressHealthStatus;
  flagReason: string | null;
  lastActivityAt: string | null;
} {
  const activityDates = [
    ...record.activities.map((a) => new Date(a.completedAt).getTime()),
    ...record.progressReports.map((r) => new Date(r.submittedAt).getTime()),
  ].filter((ts) => !Number.isNaN(ts));

  const latestMs = activityDates.length > 0 ? Math.max(...activityDates) : null;
  const lastActivityAt = latestMs ? new Date(latestMs).toISOString() : null;

  if (record.activities.length === 0 && record.progressReports.length === 0) {
    return {
      progressStatus: 'INSUFFICIENT',
      flagReason: 'No internship activities or progress reports submitted yet.',
      lastActivityAt,
    };
  }

  const daysSinceLastActivity = latestMs
    ? (Date.now() - latestMs) / (1000 * 60 * 60 * 24)
    : Infinity;

  const hasAttentionUpdate = record.supervisorUpdates.some(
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
