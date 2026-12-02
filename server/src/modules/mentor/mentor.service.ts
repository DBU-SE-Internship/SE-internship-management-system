import type {
  AssignedStudentCountDTO,
  MentorDashboardSummaryDTO,
  NextSupervisionVisitDTO,
  PendingWeeklyReportsCountDTO,
} from './mentor.types';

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
      studentName: 'Sara Mekonnen',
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
 * FR-1.4 (#68): Returns the earliest upcoming non-cancelled supervision visit.
 */
export async function getNextSupervisionVisit(
  mentorId: string
): Promise<NextSupervisionVisitDTO | null> {
  const nowMs = Date.now();
  const visits = buildDefaultMockVisits(mentorId);

  const upcoming = visits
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

  return upcoming[0] ?? null;
}

/**
 * Aggregated dashboard summary endpoint combining #66, #67, and #68.
 */
export async function getMentorDashboardSummary(
  mentorId: string
): Promise<MentorDashboardSummaryDTO> {
  const [studentCounts, reportCounts, nextVisit] = await Promise.all([
    getAssignedStudentCount(mentorId),
    getPendingWeeklyReportsCount(mentorId),
    getNextSupervisionVisit(mentorId),
  ]);

  return {
    mentorId,
    assignedStudentsCount: studentCounts.assignedStudentsCount,
    activePlacementsCount: studentCounts.activePlacementsCount,
    pendingWeeklyReportsCount: reportCounts.pendingWeeklyReportsCount,
    nextVisit,
    lastUpdatedAt: new Date().toISOString(),
  };
}
