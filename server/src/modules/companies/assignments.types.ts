import type {
  CompanyPlacementStatus,
} from './placements.types';
import type { SupervisorServiceStatus } from './supervisors.types';

export type StudentSupervisorAssignmentStatus = 'ACTIVE' | 'ENDED';

export interface SupervisorAssignmentView {
  id: string;
  placementId: string;
  studentId: string;
  studentIdentifier: string | null;
  studentName: string;
  studentEmail: string;
  studentDepartment: string | null;
  supervisorId: string;
  supervisorProfileId: string | null;
  supervisorName: string;
  supervisorEmail: string;
  supervisorTechnicalPosition: string | null;
  supervisorDepartment: string | null;
  supervisorServiceStatus: SupervisorServiceStatus | null;
  academicYear: string;
  placementStatus: CompanyPlacementStatus;
  technicalArea: string | null;
  groupBatchKey: string | null;
  status: StudentSupervisorAssignmentStatus;
  reassignmentReason: string | null;
  assignedById: string;
  assignedByName: string | null;
  assignedAt: string;
  endedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AssignmentsSummaryMetrics {
  totalActive: number;
  totalEnded: number;
  unassignedPlacementsCount: number;
  eligibleSupervisorsCount: number;
}

export interface AssignmentsListResult {
  items: SupervisorAssignmentView[];
  summary: AssignmentsSummaryMetrics;
  pagination: {
    page: number;
    limit: number;
    totalItems: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
  };
}

export interface GroupAssignmentResult {
  groupBatchKey: string;
  assignedCount: number;
  supervisorId: string;
  supervisorName: string;
  technicalArea: string | null;
  assignments: SupervisorAssignmentView[];
}

export interface StudentAssignmentHistoryResult {
  placementId: string;
  studentId: string;
  studentName: string;
  studentIdentifier: string | null;
  academicYear: string;
  currentAssignment: SupervisorAssignmentView | null;
  history: SupervisorAssignmentView[];
}
