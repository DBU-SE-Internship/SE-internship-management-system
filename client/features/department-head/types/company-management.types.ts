import type { PaginationMeta } from '@/types/api.types';

export type CompanyStatus = 'PENDING' | 'ACTIVE' | 'SUSPENDED' | 'EXPIRED';
export type InternshipOpportunityStatus =
  | 'DRAFT'
  | 'SUBMITTED'
  | 'APPROVED'
  | 'REVISION_REQUESTED'
  | 'CLOSED';
export type OpportunityCreationAction = 'SAVE_DRAFT' | 'PUBLISH';

export interface ManagedCompanySummary {
  id: string;
  name: string;
  industrySector: string;
  tinNumber: string | null;
  address: string;
  region: string | null;
  website: string | null;
  contactEmail: string | null;
  contactPhone: string | null;
  contactPerson: string | null;
  city: string | null;
  partnershipStatus: CompanyStatus;
  opportunityCount: number;
  createdAt: string;
}

export interface InternshipOpportunity {
  id: string;
  companyId: string;
  title: string;
  description: string;
  specialization: string;
  academicYear: string;
  capacity: number;
  remainingSlots: number;
  applicationDeadline: string;
  duration: string;
  location: string;
  status: InternshipOpportunityStatus;
}

export interface ManagedCompanyDetails extends ManagedCompanySummary {
  opportunities: InternshipOpportunity[];
}

export interface UpdateCompanyProfilePayload {
  name: string;
  industrySector: string;
  tinNumber: string | null;
  address: string;
  city: string | null;
  region: string | null;
  website: string | null;
  contactEmail: string | null;
  contactPhone: string | null;
}

export interface CompanyListFilters {
  page: number;
  limit: number;
  search?: string;
  status?: CompanyStatus;
}

export interface CompanyListResult {
  items: ManagedCompanySummary[];
  pagination: PaginationMeta;
}

export interface CreateInternshipOpportunityPayload {
  title: string;
  description: string;
  specialization: string;
  academicYear: string;
  capacity: number;
  applicationDeadline: string;
  duration: string;
  location: string;
}

export type UpdateInternshipOpportunityPayload = CreateInternshipOpportunityPayload;
