import type { UserStatus } from '@/types/auth.types';
import type { PaginationMeta } from '@/types/api.types';

export type SupervisorServiceStatus = 'ACTIVE' | 'INACTIVE';

interface SupervisorAssignedPlacementSummary {
  placementId: string;
  studentName: string;
  studentId: string | null;
  academicYear: string;
  status: string;
  startDate: string;
  endDate: string;
}

export interface CompanySupervisorSummary {
  id: string;
  userId: string;
  companyId: string;
  fullName: string;
  corporateEmail: string;
  phoneNumber: string | null;
  technicalPosition: string;
  department: string;
  serviceStatus: SupervisorServiceStatus;
  accountStatus: UserStatus;
  activePlacementsCount: number;
  historicalPlacementsCount: number;
  deactivatedAt: string | null;
  reactivatedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CompanySupervisorDetail extends CompanySupervisorSummary {
  pendingTemporaryPassword: string | null;
  assignedPlacements: SupervisorAssignedPlacementSummary[];
}

export interface ProvisionedSupervisorResult {
  supervisor: CompanySupervisorSummary;
  provisioning: {
    temporaryPassword: string;
    activationRequired: boolean;
    loginPath: string;
  };
}

export interface CompanySupervisorsListResult {
  items: CompanySupervisorSummary[];
  summary: {
    totalSupervisors: number;
    activeServiceCount: number;
    inactiveServiceCount: number;
    pendingActivationCount: number;
  };
  pagination: PaginationMeta;
}
