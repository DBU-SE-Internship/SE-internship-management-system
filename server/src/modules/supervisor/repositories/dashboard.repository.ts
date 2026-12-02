import type { PlacementStatus, SupervisionVisitStatus } from '../types/dashboard.types';
import { SUPERVISOR_DEFAULT_MOCK_KEY } from '../shared/supervisor.constants';

export interface SupervisorPlacementRecord {
  id: string;
  supervisorId: string;
  studentId: string;
  studentName: string;
  studentIdentifier: string;
  companyName: string;
  status: PlacementStatus;
}

export interface SupervisorTaskRecord {
  id: string;
  placementId: string;
  supervisorId: string;
  status: 'ASSIGNED' | 'SUBMITTED' | 'REVIEWED' | 'RETURNED' | 'CANCELLED';
}

export interface SupervisorAttendanceRecord {
  id: string;
  placementId: string;
  supervisorId: string;
  date: string;
  status: 'PRESENT' | 'ABSENT' | 'LATE' | 'EXCUSED';
}

export interface SupervisorVisitRecord {
  id: string;
  placementId: string;
  supervisorId: string;
  studentId: string;
  studentName: string;
  studentIdentifier: string;
  advisorId: string;
  advisorName: string;
  companyName: string;
  scheduledAt: string;
  purpose: string;
  status: SupervisionVisitStatus;
}

export interface SupervisorMessageThreadRecord {
  conversationId: string;
  supervisorId: string;
  unreadCount: number;
}

/**
 * Repository contract (Adapter boundary) so mock records can be swapped cleanly
 * for Prisma queries once Placement, SupervisorTask, Attendance, SupervisionVisit,
 * and Conversation/DirectMessage models are added to prisma/schema.prisma.
 */
export interface ISupervisorDashboardRepository {
  findPlacementsBySupervisor(supervisorId: string): Promise<SupervisorPlacementRecord[]>;
  findTasksBySupervisor(supervisorId: string): Promise<SupervisorTaskRecord[]>;
  findAttendanceBySupervisor(supervisorId: string): Promise<SupervisorAttendanceRecord[]>;
  findVisitsBySupervisor(supervisorId: string): Promise<SupervisorVisitRecord[]>;
  findUnreadMessageThreadsBySupervisor(
    supervisorId: string
  ): Promise<SupervisorMessageThreadRecord[]>;
}

const MOCK_PLACEMENTS: SupervisorPlacementRecord[] = [
  {
    id: 'plc-sup-101',
    supervisorId: SUPERVISOR_DEFAULT_MOCK_KEY,
    studentId: 'stu-01',
    studentName: 'Abebe Bikila',
    studentIdentifier: 'UGR/1401/14',
    companyName: 'Ethio Telecom IT Division',
    status: 'ACTIVE',
  },
  {
    id: 'plc-sup-102',
    supervisorId: SUPERVISOR_DEFAULT_MOCK_KEY,
    studentId: 'stu-02',
    studentName: 'Sara Mekonnen',
    studentIdentifier: 'UGR/1428/14',
    companyName: 'Ethio Telecom IT Division',
    status: 'ACTIVE',
  },
  {
    id: 'plc-sup-103',
    supervisorId: SUPERVISOR_DEFAULT_MOCK_KEY,
    studentId: 'stu-03',
    studentName: 'Yonas Alemu',
    studentIdentifier: 'UGR/1455/14',
    companyName: 'Ethio Telecom IT Division',
    status: 'ACTIVE',
  },
  {
    id: 'plc-sup-104',
    supervisorId: SUPERVISOR_DEFAULT_MOCK_KEY,
    studentId: 'stu-04',
    studentName: 'Meron Tadesse',
    studentIdentifier: 'UGR/1489/14',
    companyName: 'Ethio Telecom IT Division',
    status: 'ASSIGNED',
  },
];

const MOCK_TASKS: SupervisorTaskRecord[] = [
  { id: 'tsk-01', placementId: 'plc-sup-101', supervisorId: SUPERVISOR_DEFAULT_MOCK_KEY, status: 'SUBMITTED' },
  { id: 'tsk-02', placementId: 'plc-sup-102', supervisorId: SUPERVISOR_DEFAULT_MOCK_KEY, status: 'SUBMITTED' },
  { id: 'tsk-03', placementId: 'plc-sup-103', supervisorId: SUPERVISOR_DEFAULT_MOCK_KEY, status: 'SUBMITTED' },
  { id: 'tsk-04', placementId: 'plc-sup-101', supervisorId: SUPERVISOR_DEFAULT_MOCK_KEY, status: 'REVIEWED' },
  { id: 'tsk-05', placementId: 'plc-sup-102', supervisorId: SUPERVISOR_DEFAULT_MOCK_KEY, status: 'ASSIGNED' },
  { id: 'tsk-06', placementId: 'plc-sup-103', supervisorId: SUPERVISOR_DEFAULT_MOCK_KEY, status: 'CANCELLED' },
];

const MOCK_ATTENDANCE: SupervisorAttendanceRecord[] = [
  // stu-01 has 5 strict ABSENT days + 1 LATE (LATE must NOT count toward 5-day rule)
  { id: 'att-01', placementId: 'plc-sup-101', supervisorId: SUPERVISOR_DEFAULT_MOCK_KEY, date: '2026-11-23', status: 'ABSENT' },
  { id: 'att-02', placementId: 'plc-sup-101', supervisorId: SUPERVISOR_DEFAULT_MOCK_KEY, date: '2026-11-24', status: 'ABSENT' },
  { id: 'att-03', placementId: 'plc-sup-101', supervisorId: SUPERVISOR_DEFAULT_MOCK_KEY, date: '2026-11-25', status: 'ABSENT' },
  { id: 'att-04', placementId: 'plc-sup-101', supervisorId: SUPERVISOR_DEFAULT_MOCK_KEY, date: '2026-11-27', status: 'ABSENT' },
  { id: 'att-05', placementId: 'plc-sup-101', supervisorId: SUPERVISOR_DEFAULT_MOCK_KEY, date: '2026-11-30', status: 'ABSENT' },
  { id: 'att-06', placementId: 'plc-sup-101', supervisorId: SUPERVISOR_DEFAULT_MOCK_KEY, date: '2026-12-01', status: 'LATE' },
  // stu-02 has 3 ABSENT + 2 EXCUSED + 1 LATE = 3 strict ABSENT (must NOT trigger warning)
  { id: 'att-07', placementId: 'plc-sup-102', supervisorId: SUPERVISOR_DEFAULT_MOCK_KEY, date: '2026-11-24', status: 'ABSENT' },
  { id: 'att-08', placementId: 'plc-sup-102', supervisorId: SUPERVISOR_DEFAULT_MOCK_KEY, date: '2026-11-25', status: 'EXCUSED' },
  { id: 'att-09', placementId: 'plc-sup-102', supervisorId: SUPERVISOR_DEFAULT_MOCK_KEY, date: '2026-11-26', status: 'ABSENT' },
  { id: 'att-10', placementId: 'plc-sup-102', supervisorId: SUPERVISOR_DEFAULT_MOCK_KEY, date: '2026-11-27', status: 'EXCUSED' },
  { id: 'att-11', placementId: 'plc-sup-102', supervisorId: SUPERVISOR_DEFAULT_MOCK_KEY, date: '2026-11-28', status: 'LATE' },
  { id: 'att-12', placementId: 'plc-sup-102', supervisorId: SUPERVISOR_DEFAULT_MOCK_KEY, date: '2026-12-01', status: 'ABSENT' },
];

function buildMockVisits(): SupervisorVisitRecord[] {
  const now = Date.now();
  const dayMs = 24 * 60 * 60 * 1000;

  return [
    {
      id: 'vis-sup-201',
      placementId: 'plc-sup-101',
      supervisorId: SUPERVISOR_DEFAULT_MOCK_KEY,
      studentId: 'stu-01',
      studentName: 'Abebe Bikila',
      studentIdentifier: 'UGR/1401/14',
      advisorId: 'adv-01',
      advisorName: 'Dr. Girma Alemu',
      companyName: 'Ethio Telecom IT Division',
      scheduledAt: new Date(now + 2 * dayMs).toISOString(),
      purpose: 'Midterm progress & attendance follow-up',
      status: 'PENDING',
    },
    {
      id: 'vis-sup-202',
      placementId: 'plc-sup-102',
      supervisorId: SUPERVISOR_DEFAULT_MOCK_KEY,
      studentId: 'stu-02',
      studentName: 'Sara Mekonnen',
      studentIdentifier: 'UGR/1428/14',
      advisorId: 'adv-01',
      advisorName: 'Dr. Girma Alemu',
      companyName: 'Ethio Telecom IT Division',
      scheduledAt: new Date(now + 5 * dayMs).toISOString(),
      purpose: 'Technical task review & workplace assessment',
      status: 'CONFIRMED',
    },
    {
      id: 'vis-sup-203',
      placementId: 'plc-sup-103',
      supervisorId: SUPERVISOR_DEFAULT_MOCK_KEY,
      studentId: 'stu-03',
      studentName: 'Yonas Alemu',
      studentIdentifier: 'UGR/1455/14',
      advisorId: 'adv-02',
      advisorName: 'Selamawit Bekele',
      companyName: 'Ethio Telecom IT Division',
      scheduledAt: new Date(now + 1 * dayMs).toISOString(),
      purpose: 'Cancelled initial check-in',
      status: 'CANCELLED',
    },
    {
      id: 'vis-sup-204',
      placementId: 'plc-sup-101',
      supervisorId: SUPERVISOR_DEFAULT_MOCK_KEY,
      studentId: 'stu-01',
      studentName: 'Abebe Bikila',
      studentIdentifier: 'UGR/1401/14',
      advisorId: 'adv-01',
      advisorName: 'Dr. Girma Alemu',
      companyName: 'Ethio Telecom IT Division',
      scheduledAt: new Date(now - 3 * dayMs).toISOString(),
      purpose: 'Week 2 orientation visit',
      status: 'COMPLETED',
    },
  ];
}

const MOCK_MESSAGE_THREADS: SupervisorMessageThreadRecord[] = [
  { conversationId: 'conv-01', supervisorId: SUPERVISOR_DEFAULT_MOCK_KEY, unreadCount: 2 },
  { conversationId: 'conv-02', supervisorId: SUPERVISOR_DEFAULT_MOCK_KEY, unreadCount: 1 },
  { conversationId: 'conv-03', supervisorId: SUPERVISOR_DEFAULT_MOCK_KEY, unreadCount: 0 },
];

function belongsToSupervisor(recordSupervisorId: string, supervisorId: string): boolean {
  return (
    recordSupervisorId === supervisorId ||
    recordSupervisorId === SUPERVISOR_DEFAULT_MOCK_KEY
  );
}

export class MockSupervisorDashboardRepository implements ISupervisorDashboardRepository {
  async findPlacementsBySupervisor(
    supervisorId: string
  ): Promise<SupervisorPlacementRecord[]> {
    return MOCK_PLACEMENTS.filter((p) => belongsToSupervisor(p.supervisorId, supervisorId));
  }

  async findTasksBySupervisor(supervisorId: string): Promise<SupervisorTaskRecord[]> {
    return MOCK_TASKS.filter((t) => belongsToSupervisor(t.supervisorId, supervisorId));
  }

  async findAttendanceBySupervisor(
    supervisorId: string
  ): Promise<SupervisorAttendanceRecord[]> {
    return MOCK_ATTENDANCE.filter((a) => belongsToSupervisor(a.supervisorId, supervisorId));
  }

  async findVisitsBySupervisor(supervisorId: string): Promise<SupervisorVisitRecord[]> {
    return buildMockVisits().filter((v) => belongsToSupervisor(v.supervisorId, supervisorId));
  }

  async findUnreadMessageThreadsBySupervisor(
    supervisorId: string
  ): Promise<SupervisorMessageThreadRecord[]> {
    return MOCK_MESSAGE_THREADS.filter((m) =>
      belongsToSupervisor(m.supervisorId, supervisorId)
    );
  }
}

export const supervisorDashboardRepository: ISupervisorDashboardRepository =
  new MockSupervisorDashboardRepository();
