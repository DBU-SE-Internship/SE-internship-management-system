import type { PaginationMeta } from '@/types/api.types';
import type { InternshipType } from '@/components/createopportinuty/types';

export type {
  CreateInternshipOpportunityPayload,
  InternshipType,
  OpportunityCreationAction,
  UpdateInternshipOpportunityPayload,
} from '@/components/createopportinuty/types';

export type CompanyStatus = 'PENDING' | 'ACTIVE' | 'SUSPENDED' | 'EXPIRED';
export type InternshipOpportunityStatus =
  | 'DRAFT'
  | 'SUBMITTED'
  | 'APPROVED'
  | 'REVISION_REQUESTED'
  | 'CLOSED';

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
  internshipType: InternshipType;
  availablePositions: string[];
  academicYear: string;
  capacity: number;
  remainingSlots: number;
  maleCapacity: number | null;
  femaleCapacity: number | null;
  minimumGpa: number | null;
  requiredSkills: string[];
  applicationDeadline: string;
  duration: string;
  location: string;
  status: InternshipOpportunityStatus;
}

export interface ManagedCompanyDetails extends ManagedCompanySummary {
  representativeEmail: string | null;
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
