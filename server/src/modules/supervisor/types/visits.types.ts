import type { SupervisionVisitStatus } from './dashboard.types';

export type VisitDecision = 'CONFIRMED' | 'RESCHEDULE_REQUESTED';

export interface SupervisorVisitItemDTO {
  id: string;
  placementId: string;
  studentId: string;
  studentName: string;
  studentIdentifier: string;
  advisorId: string;
  advisorName: string;
  advisorEmail: string;
  advisorPhoneNumber: string | null;
  companyName: string;
  scheduledAt: string;
  purpose: string;
  location: string;
  status: SupervisionVisitStatus;
  supervisorNote: string | null;
  proposedRescheduleAt: string | null;
  respondedAt: string | null;
  observations: string | null;
  recommendations: string | null;
  canRespond: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface RespondToVisitInput {
  decision: VisitDecision;
  supervisorNote?: string;
  proposedRescheduleAt?: string;
}

export interface ListVisitsQueryInput {
  status?: SupervisionVisitStatus;
  studentId?: string;
  page: number;
  limit: number;
}

export interface VisitPersistenceRecord {
  id: string;
  placementId: string;
  placementSupervisorId: string | null;
  supervisorId: string;
  studentId: string;
  studentName: string;
  studentIdentifier: string;
  advisorId: string;
  advisorName: string;
  advisorEmail: string;
  advisorPhoneNumber: string | null;
  companyName: string;
  scheduledAt: string;
  purpose: string;
  location: string;
  status: SupervisionVisitStatus;
  supervisorNote: string | null;
  proposedRescheduleAt: string | null;
  respondedAt: string | null;
  observations: string | null;
  recommendations: string | null;
  createdAt: string;
  updatedAt: string;
}
