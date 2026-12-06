import { AppError } from '../../shared/utils/AppError';
import {
  evaluateProgressHealth,
  MOCK_STUDENT_PROGRESS_RECORDS,
  type MockStudentProgressRecord,
} from './mentor-progress.store';
import type {
  AssignedStudentCountDTO,
  MentorDashboardSummaryDTO,
  MentorProgressFeedbackDTO,
  NextSupervisionVisitDTO,
  PendingWeeklyReportsCountDTO,
  ProgressInfoRequestDTO,
  StudentProgressDetailDTO,
  StudentProgressOverviewItemDTO,
} from './mentor.types';
import type {
  CreateInfoRequestDTO,
  CreateProgressFeedbackDTO,
  ProgressListQueryDTO,
} from './mentor.validation';

/**
 * Temporary mock records aligned with docs/DATABASE_SCHEMA_PLAN.md.
 * Will be replaced by Prisma queries once Placement, Report, and SupervisionVisit
 * models are added to prisma/schema.prisma.
 */
interface MockPlacementRecord {
  id: string;
  mentorId: string;
  studentId: string;
  status: 'ASSIGNED' | 'ACTIVE' | 'COMPLETED' | 'TERMINATED';
}

interface MockWeeklyReportRecord {
  id: string;
  placementId: string;
  mentorId: string;
  reportType: 'WEEKLY' | 'INTERIM' | 'FINAL';
  status: 'SUBMITTED' | 'REVISION_REQUESTED' | 'APPROVED';
}

const DEFAULT_MOCK_PLACEMENTS: MockPlacementRecord[] = [
  { id: 'plc-101', mentorId: 'DEFAULT_MENTOR', studentId: 'stu-01', status: 'ACTIVE' },
  { id: 'plc-102', mentorId: 'DEFAULT_MENTOR', studentId: 'stu-02', status: 'ACTIVE' },
  { id: 'plc-103', mentorId: 'DEFAULT_MENTOR', studentId: 'stu-03', status: 'ACTIVE' },
  { id: 'plc-104', mentorId: 'DEFAULT_MENTOR', studentId: 'stu-04', status: 'ASSIGNED' },
  { id: 'plc-105', mentorId: 'DEFAULT_MENTOR', studentId: 'stu-05', status: 'COMPLETED' },
];

const DEFAULT_MOCK_REPORTS: MockWeeklyReportRecord[] = [
  { id: 'rep-201', placementId: 'plc-101', mentorId: 'DEFAULT_MENTOR', reportType: 'WEEKLY', status: 'SUBMITTED' },
  { id: 'rep-202', placementId: 'plc-102', mentorId: 'DEFAULT_MENTOR', reportType: 'WEEKLY', status: 'SUBMITTED' },
  { id: 'rep-203', placementId: 'plc-103', mentorId: 'DEFAULT_MENTOR', reportType: 'WEEKLY', status: 'SUBMITTED' },
  { id: 'rep-204', placementId: 'plc-101', mentorId: 'DEFAULT_MENTOR', reportType: 'WEEKLY', status: 'APPROVED' },
  { id: 'rep-205', placementId: 'plc-104', mentorId: 'DEFAULT_MENTOR', reportType: 'INTERIM', status: 'SUBMITTED' },
];

function buildDefaultMockVisits(mentorId: string): NextSupervisionVisitDTO[] {
  const now = Date.now();
  const inThreeDays = new Date(now + 3 * 24 * 60 * 60 * 1000).toISOString();
  const inSevenDays = new Date(now + 7 * 24 * 60 * 60 * 1000).toISOString();
  const inEightDays = new Date(now + 8 * 24 * 60 * 60 * 1000).toISOString();
  const inTenDays = new Date(now + 10 * 24 * 60 * 60 * 1000).toISOString();
  const cancelledVisit = new Date(now + 1 * 24 * 60 * 60 * 1000).toISOString();
  const pastVisit = new Date(now - 2 * 24 * 60 * 60 * 1000).toISOString();

  return [
    {
      id: 'vis-301',
      mentorId,
      studentId: 'stu-01',
      studentName: 'Abebe Bikila',
      studentIdentifier: 'UGR/1401/14',
      companyName: 'Ethio Telecom IT Division',
      supervisorName: 'Dawit Tadesse',
      scheduledAt: cancelledVisit,
      purpose: 'Initial workplace orientation check',
      location: 'Addis Ababa HQ, Floor 4',
      status: 'CANCELLED',
    },
    {
      id: 'vis-302',
      mentorId,
      studentId: 'stu-02',
      studentName: 'Nigus Mekonn',
      studentIdentifier: 'UGR/1428/14',
      companyName: 'Commercial Bank of Ethiopia - Tech Hub',
      supervisorName: 'Tigist Hailu',
      scheduledAt: inThreeDays,
      purpose: 'Midterm internship progress & workplace evaluation',
      location: 'CBE Tech Hub, Room 204',
      status: 'CONFIRMED',
    },
    {
      id: 'vis-303',
      mentorId,
      studentId: 'stu-03',
      studentName: 'Yonas Alemu',
      studentIdentifier: 'UGR/1455/14',
      companyName: 'INSA Software Engineering Center',
      supervisorName: 'Bereket Tesfaye',
      scheduledAt: inSevenDays,
      purpose: 'Technical logbook and task alignment review',
      location: 'INSA Campus, Block B',
      status: 'SCHEDULED',
    },
    {
      id: 'vis-300',
      mentorId,
      studentId: 'stu-01',
      studentName: 'Abebe Bikila',
      studentIdentifier: 'UGR/1401/14',
      companyName: 'Ethio Telecom IT Division',
      supervisorName: 'Dawit Tadesse',
      scheduledAt: pastVisit,
      purpose: 'Completed week-2 check-in',
      location: 'Addis Ababa HQ, Floor 4',
      status: 'COMPLETED',
    },
    {
      id: 'vis-304',
      mentorId,
      studentId: 'stu-04',
      studentName: 'Hanna Bekele',
      studentIdentifier: 'UGR/1482/14',
      companyName: 'Ethiopian Artificial Intelligence Institute (EAII)',
      supervisorName: 'Mekdes Girma',
      scheduledAt: inEightDays,
      purpose: 'AI project progress and workplace integration review',
      location: 'EAII Main Building, Lab 3',
      status: 'CONFIRMED',
    },
    {
      id: 'vis-305',
      mentorId,
      studentId: 'stu-05',
      studentName: 'Dawit Kebede',
      studentIdentifier: 'UGR/1503/14',
      companyName: 'Ministry of Innovation and Technology (MInT)',
      supervisorName: 'Solomon Tadesse',
      scheduledAt: inTenDays,
      purpose: 'Mid-internship supervision and supervisor feedback check',
      location: 'MInT HQ, 3rd Floor',
      status: 'SCHEDULED',
    },
  ];
}

/**
 * FR-1.1 (#66): Returns total assigned students and active placements for the mentor.
 */
export async function getAssignedStudentCount(
  mentorId: string
): Promise<AssignedStudentCountDTO> {
  const placements = DEFAULT_MOCK_PLACEMENTS.filter(
    (p) => p.mentorId === mentorId || p.mentorId === 'DEFAULT_MENTOR'
  );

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
 * FR-1.3 (#67): Returns count of weekly reports awaiting review (status === 'SUBMITTED').
 */
export async function getPendingWeeklyReportsCount(
  mentorId: string
): Promise<PendingWeeklyReportsCountDTO> {
  const pendingWeeklyReportsCount = DEFAULT_MOCK_REPORTS.filter(
    (r) =>
      (r.mentorId === mentorId || r.mentorId === 'DEFAULT_MENTOR') &&
      r.reportType === 'WEEKLY' &&
      r.status === 'SUBMITTED'
  ).length;

  return {
    mentorId,
    pendingWeeklyReportsCount,
  };
}

/**
 * FR-1.4 (#68): Returns all upcoming non-cancelled supervision visits sorted earliest-first.
 */
export async function getUpcomingSupervisionVisits(
  mentorId: string
): Promise<NextSupervisionVisitDTO[]> {
  const nowMs = Date.now();
  const visits = buildDefaultMockVisits(mentorId);

  return visits
    .filter((v) => {
      const visitTime = new Date(v.scheduledAt).getTime();
      return (
        v.mentorId === mentorId &&
        v.status !== 'CANCELLED' &&
        v.status !== 'COMPLETED' &&
        visitTime > nowMs
      );
    })
    .sort(
      (a, b) =>
        new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime()
    );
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

function findAssignedStudentRecord(
  mentorId: string,
  studentId: string
): MockStudentProgressRecord {
  const record = MOCK_STUDENT_PROGRESS_RECORDS.find(
    (r) =>
      r.studentId === studentId &&
      (r.mentorId === mentorId || r.mentorId === 'DEFAULT_MENTOR')
  );

  if (!record) {
    throw new AppError(
      'Assigned student progress record not found.',
      404,
      'NOT_FOUND'
    );
  }

  return record;
}

function toOverviewItem(
  record: MockStudentProgressRecord
): StudentProgressOverviewItemDTO {
  const health = evaluateProgressHealth(record);

  return {
    studentId: record.studentId,
    studentName: record.studentName,
    studentIdentifier: record.studentIdentifier,
    companyName: record.companyName,
    supervisorName: record.supervisorName,
    completedActivitiesCount: record.activities.length,
    submittedReportsCount: record.progressReports.length,
    supervisorUpdatesCount: record.supervisorUpdates.length,
    lastActivityAt: health.lastActivityAt,
    progressStatus: health.progressStatus,
    flagReason: health.flagReason,
  };
}

/**
 * FR-3.1, FR-3.3 (#75, #78): Returns progress overview for all assigned students.
 */
export async function getStudentProgressOverview(
  mentorId: string,
  query: ProgressListQueryDTO = {}
): Promise<StudentProgressOverviewItemDTO[]> {
  const items = MOCK_STUDENT_PROGRESS_RECORDS.filter(
    (r) => r.mentorId === mentorId || r.mentorId === 'DEFAULT_MENTOR'
  ).map(toOverviewItem);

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
 * FR-3.1, FR-3.2, FR-6.3 (#75, #76, #77): Returns full progress details for one assigned student.
 */
export async function getStudentProgressDetail(
  mentorId: string,
  studentId: string
): Promise<StudentProgressDetailDTO> {
  const record = findAssignedStudentRecord(mentorId, studentId);
  const overview = toOverviewItem(record);

  return {
    ...overview,
    activities: record.activities,
    progressReports: record.progressReports,
    supervisorUpdates: record.supervisorUpdates,
    feedbackHistory: record.feedbackHistory,
    infoRequests: record.infoRequests,
  };
}

/**
 * FR-3.4 (#79): Submits mentor feedback on a student's internship progress.
 */
export async function submitProgressFeedback(
  mentorId: string,
  mentorName: string,
  studentId: string,
  dto: CreateProgressFeedbackDTO
): Promise<MentorProgressFeedbackDTO> {
  const record = findAssignedStudentRecord(mentorId, studentId);

  const feedback: MentorProgressFeedbackDTO = {
    id: `fb-${Date.now()}`,
    studentId,
    mentorId,
    mentorName,
    comment: dto.comment,
    rating: dto.rating,
    createdAt: new Date().toISOString(),
  };

  record.feedbackHistory.unshift(feedback);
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
  const record = findAssignedStudentRecord(mentorId, studentId);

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

  record.infoRequests.unshift(request);
  return request;
}
