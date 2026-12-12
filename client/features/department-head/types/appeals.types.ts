import type { PaginationMeta } from '@/types/api.types';

export type AppealCategory =
  | 'PLACEMENT'
  | 'EVALUATION'
  | 'ATTENDANCE'
  | 'OTHER';

export type AppealStatus =
  | 'OPEN'
  | 'UNDER_REVIEW'
  | 'RESOLVED'
  | 'DISMISSED';

export interface DepartmentHeadAppealDTO {
  id: string;
  studentId: string;
  student: {
    id: string;
    name: string;
    email: string;
    identifier: string;
    studentProfile: {
      studentId: string;
      department: string;
      batch: string;
      program: string;
    } | null;
  };
  category: AppealCategory;
  subject: string;
  description: string;
  evidenceFileId: string | null;
  evidenceFileName: string | null;
  evidenceMimeType: string | null;
  evidenceSizeBytes: number | null;
  evidenceDownloadUrl: string | null;
  status: AppealStatus;
  resolutionNote: string | null;
  reviewedById: string | null;
  reviewedBy: { id: string; name: string } | null;
  resolvedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface DepartmentHeadAppealsSummaryDTO {
  total: number;
  open: number;
  underReview: number;
  resolved: number;
  dismissed: number;
}

export interface DepartmentHeadAppealListFilters {
  page: number;
  limit: number;
  status?: AppealStatus;
  category?: AppealCategory;
  search?: string;
}

export interface DepartmentHeadAppealListResult {
  items: DepartmentHeadAppealDTO[];
  pagination: PaginationMeta;
  summary: DepartmentHeadAppealsSummaryDTO;
}

export interface DepartmentHeadAppealsOverview {
  summary: DepartmentHeadAppealsSummaryDTO;
  latestPending: DepartmentHeadAppealDTO[];
}

export interface ReviewDepartmentHeadAppealPayload {
  status: 'UNDER_REVIEW' | 'RESOLVED' | 'DISMISSED';
  resolutionNote?: string;
}

export interface PaginatedDepartmentHeadAppealFilters {
  page: number;
  limit: number;
  status: AppealStatus | 'ALL';
  category: AppealCategory | 'ALL';
  search: string;
}
