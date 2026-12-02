import type { PlacementStatus, SupervisionVisitStatus } from '../types/dashboard.types';
import {
  buildMockVisits,
  MOCK_ATTENDANCE,
  MOCK_MESSAGE_THREADS,
  MOCK_PLACEMENTS,
  MOCK_TASKS,
  recordBelongsToSupervisor,
} from './mock-supervisor.store';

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

export class MockSupervisorDashboardRepository implements ISupervisorDashboardRepository {
  async findPlacementsBySupervisor(
    supervisorId: string
  ): Promise<SupervisorPlacementRecord[]> {
    return MOCK_PLACEMENTS.filter((p) =>
      recordBelongsToSupervisor(p.supervisorId, supervisorId)
    );
  }

  async findTasksBySupervisor(supervisorId: string): Promise<SupervisorTaskRecord[]> {
    return MOCK_TASKS.filter((t) =>
      recordBelongsToSupervisor(t.supervisorId, supervisorId)
    );
  }

  async findAttendanceBySupervisor(
    supervisorId: string
  ): Promise<SupervisorAttendanceRecord[]> {
    return MOCK_ATTENDANCE.filter((a) =>
      recordBelongsToSupervisor(a.supervisorId, supervisorId)
    );
  }

  async findVisitsBySupervisor(supervisorId: string): Promise<SupervisorVisitRecord[]> {
    return buildMockVisits().filter((v) =>
      recordBelongsToSupervisor(v.supervisorId, supervisorId)
    );
  }

  async findUnreadMessageThreadsBySupervisor(
    supervisorId: string
  ): Promise<SupervisorMessageThreadRecord[]> {
    return MOCK_MESSAGE_THREADS.filter((m) =>
      recordBelongsToSupervisor(m.supervisorId, supervisorId)
    );
  }
}

export const supervisorDashboardRepository: ISupervisorDashboardRepository =
  new MockSupervisorDashboardRepository();
