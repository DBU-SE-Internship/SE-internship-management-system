import type { PaginationMeta } from '@/types/api.types';

export type CapacityStatus =
  | 'DRAFT'
  | 'SUBMITTED'
  | 'APPROVED'
  | 'REVISION_REQUESTED'
  | 'CLOSED';

export type Semester = 'FIRST' | 'SECOND' | 'SUMMER';

export type CapacityHistoryAction =
  | 'CREATED'
  | 'DRAFT_UPDATED'
  | 'SUBMITTED'
  | 'APPROVED'
  | 'REVISION_REQUESTED'
  | 'RESUBMITTED';

export interface CapacityHistoryEntry {
  id: string;
  capacityId: string;
  actorId: string | null;
  actorName: string | null;
  actorRole: string | null;
  action: CapacityHistoryAction;
  fromStatus: CapacityStatus | null;
  toStatus: CapacityStatus;
  totalCapacitySnapshot: number;
  feedback: string | null;
  createdAt: string;
}

export interface CompanyCapacitySummary {
  id: string;
  companyId: string;
  academicYear: string;
  semester: Semester;
  totalCapacity: number;
  remainingSlots: number;
  status: CapacityStatus;
  createdById: string;
  submittedAt: string | null;
  reviewedById: string | null;
  reviewedAt: string | null;
  reviewFeedback: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CompanyCapacityDetail extends CompanyCapacitySummary {
  histories: CapacityHistoryEntry[];
}

export interface CreateCapacityDTO {
  academicYear: string;
  semester: Semester;
  totalCapacity: number;
  status: 'DRAFT' | 'SUBMITTED';
}

export interface UpdateCapacityDraftDTO {
  academicYear?: string;
  semester?: Semester;
  totalCapacity?: number;
}

export interface ListCapacitiesParams {
  page?: number;
  limit?: number;
  status?: Exclude<CapacityStatus, 'CLOSED'>;
  academicYear?: string;
  semester?: Semester;
}

export interface CompanyCapacityListResult {
  items: CompanyCapacitySummary[];
  pagination: PaginationMeta;
}
