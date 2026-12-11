import type {
  DepartmentHeadSelectionCriteriaSummary,
  PublicSelectionCriteriaSummary,
} from './criteria.types';

export type CapacityStatus =
  | 'DRAFT'
  | 'SUBMITTED'
  | 'APPROVED'
  | 'REVISION_REQUESTED';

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
  selectionCriteria?: DepartmentHeadSelectionCriteriaSummary;
}

export type CapacityNotificationType =
  | 'CAPACITY_SUBMITTED'
  | 'CAPACITY_RESUBMITTED'
  | 'CAPACITY_APPROVED'
  | 'CAPACITY_REVISION_REQUESTED';

export interface CapacityNotificationEvent {
  type: CapacityNotificationType;
  capacityId: string;
  companyId: string;
  companyName: string;
  academicYear: string;
  semester: Semester;
  totalCapacity: number;
  actorId: string;
  recipientIds: string[];
  title: string;
  message: string;
  feedback?: string | null;
  createdAt: string;
}

export interface DepartmentHeadCapacityItem extends CompanyCapacitySummary {
  company: {
    id: string;
    name: string;
    industrySector: string;
    city: string | null;
    region: string | null;
    partnershipStatus: string;
    verificationStatus: string;
  };
  createdBy: {
    id: string;
    name: string;
    email: string;
  };
  selectionCriteria: DepartmentHeadSelectionCriteriaSummary;
}

export interface ApprovedCapacityOpportunity {
  id: string;
  academicYear: string;
  semester: Semester;
  totalCapacity: number;
  remainingSlots: number;
  approvedAt: string | null;
  company: {
    id: string;
    name: string;
    industrySector: string;
    city: string | null;
    region: string | null;
    address: string;
    website: string | null;
    description: string | null;
    companySize: string | null;
  };
  selectionCriteria: PublicSelectionCriteriaSummary;
}

export interface CompanyCapacityStatusAndHistory {
  capacityId: string;
  companyId: string;
  academicYear: string;
  semester: Semester;
  currentStatus: CapacityStatus;
  totalCapacity: number;
  remainingSlots: number;
  submittedAt: string | null;
  reviewedById: string | null;
  reviewedAt: string | null;
  reviewFeedback: string | null;
  histories: CapacityHistoryEntry[];
}
