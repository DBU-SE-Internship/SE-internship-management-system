import type { PortalType, Role, UserStatus } from '@/types/auth.types';

export interface SystemHealthData {
  status: 'HEALTHY' | 'DEGRADED';
  checkedAt: string;
  database: {
    status: 'UP' | 'DOWN';
    latencyMs: number | null;
  };
  runtime: {
    nodeVersion: string;
    environment: string;
    uptimeSeconds: number;
    memoryMb: {
      rss: number;
      heapUsed: number;
      heapTotal: number;
    };
  };
  storage: {
    uploadsDir: string;
    fileCount: number;
    totalBytes: number;
  };
}

export interface RoleCountItem {
  role: Role;
  count: number;
}

export interface StatusCountItem {
  status: UserStatus;
  count: number;
}

export interface SecurityAlertItem {
  id: string;
  severity: 'HIGH' | 'MEDIUM' | 'INFO';
  title: string;
  description: string;
  count: number;
}

export interface DailyAuthMetric {
  date: string;
  loginSuccess: number;
  loginFailed: number;
  passwordResets: number;
}

export interface PlatformAnalyticsData {
  totalUsers: number;
  activeSessions: number;
  usersByRole: RoleCountItem[];
  usersByStatus: StatusCountItem[];
  entityCounts: {
    companies: number;
    placements: number;
    reports: number;
    tasks: number;
    defenseSchedules: number;
  };
  authSummaryLast7Days: {
    loginSuccess: number;
    loginFailed: number;
    passwordResets: number;
    daily: DailyAuthMetric[];
  };
  securityAlerts: SecurityAlertItem[];
}

export interface AuditLogItem {
  id: string;
  action: string;
  outcome: 'SUCCESS' | 'FAILURE' | string;
  actorId: string | null;
  actorName: string | null;
  actorEmail: string | null;
  targetUserId: string | null;
  ipAddress: string | null;
  userAgent: string | null;
  metadata: Record<string, unknown> | null;
  createdAt: string;
}

export interface AdminUserListItem {
  id: string;
  name: string;
  email: string;
  identifier: string;
  role: Role;
  portalType: PortalType;
  status: UserStatus;
  phoneNumber: string | null;
  accessExpiresAt: string | null;
  createdAt: string;
}

export interface CreateDepartmentHeadPayload {
  firstName: string;
  middleName: string;
  lastName: string;
  email: string;
  identifier: string;
  phoneNumber?: string | null;
}

export interface CreateDepartmentHeadResult {
  user: AdminUserListItem;
  temporaryPassword: string;
}

export interface AdminSessionListItem {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  userRole: Role;
  ipAddress: string | null;
  userAgent: string | null;
  createdAt: string;
  expiresAt: string;
  isCurrent: boolean;
}

export interface CycleRolloverPreviewData {
  closingBatch: string;
  academicYear: string;
  counts: {
    activePlacements: number;
    activeMentorAssignments: number;
    activeSupervisorAssignments: number;
    activeBatchStudents: number;
    openCapacities: number;
    activeDefenseCommitteeAccounts: number;
  };
  warnings: {
    unpublishedGradesCount: number;
    openAppealsCount: number;
  };
}

export interface ExecuteRolloverPayload {
  closingBatch: string;
  academicYear: string;
  nextBatch: string;
  confirmText: string;
  deactivateClosingBatchStudents: boolean;
}

export interface CycleRolloverExecuteResult {
  closingBatch: string;
  academicYear: string;
  nextBatch: string;
  rolledOverAt: string;
  archivedCounts: {
    placementsCompleted: number;
    mentorAssignmentsEnded: number;
    supervisorAssignmentsEnded: number;
    closingBatchStudentsAffected: number;
    studentAccountsDeactivated: number;
    capacitiesClosed: number;
    defenseCommitteeDeactivated: number;
  };
}
