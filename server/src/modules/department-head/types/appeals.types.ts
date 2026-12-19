import type { AppealCategory, AppealStatus } from '@prisma/client';
import type { PaginationMeta } from '../../../shared/types/common.types';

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

export interface DepartmentHeadAppealListResultDTO {
  items: DepartmentHeadAppealDTO[];
  pagination: PaginationMeta;
  summary: DepartmentHeadAppealsSummaryDTO;
}

export interface DepartmentHeadAppealsOverviewDTO {
  summary: DepartmentHeadAppealsSummaryDTO;
  latestPending: DepartmentHeadAppealDTO[];
}

export interface DepartmentHeadAppealEvidenceDTO {
  originalName: string;
  mimeType: string;
  content: Buffer;
}
