import type { PaginationMeta } from '@/types/api.types';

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
  data: DepartmentHeadReportSubmission[];
  pagination: PaginationMeta;
}
