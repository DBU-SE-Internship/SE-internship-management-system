import type { PaginationMeta } from '../../../shared/types/common.types';

export type ReportSubmissionSource = 'MENTOR' | 'SUPERVISOR';

export interface DepartmentHeadReportSubmission {
  source: ReportSubmissionSource;
  reportId: string;
  studentId: string;
  studentName: string;
  academicYear: string;
  batch: string | null;
  submitterName: string;
  companyName: string;
  title: string;
  summary: string;
  tasksOverview: string | null;
  attendanceOverview: string | null;
  strengths: string | null;
  areasForImprovement: string | null;
  recommendation: string | null;
  submittedAt: string;
  fileName: string | null;
  mimeType: string | null;
  hasAttachment: boolean;
}

export interface DepartmentHeadReportSubmissionsPage {
  items: DepartmentHeadReportSubmission[];
  pagination: PaginationMeta;
}

export interface DepartmentHeadReportAttachment {
  originalName: string;
  mimeType: string;
  content: Buffer;
}

export interface DepartmentHeadReportArchive {
  fileName: string;
  content: Buffer;
}
