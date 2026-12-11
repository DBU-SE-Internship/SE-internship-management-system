import type { PaginationMeta } from '@/types/api.types';

export type DepartmentHeadReportType =
  | 'PLACEMENTS'
  | 'COMPANIES'
  | 'MENTOR_WORKLOAD'
  | 'ATTENDANCE'
  | 'APPLICATIONS'
  | 'DEFENSES'
  | 'ACADEMIC_RESULTS';

export interface DepartmentHeadReportsOverview {
  academicYear: string | null;
  registeredStudents: number;
  placedStudents: number;
  unplacedStudents: number;
  studentsNotStarted: number;
  studentsUndertakingInternships: number;
  completedInternships: number;
  activeCompanies: number;
  internshipOpportunities: number;
  activeMentors: number;
  availablePositions: number;
  occupiedPositions: number;
  totalPositions: number;
  placementRate: number;
  completionRate: number | null;
}

export type ReportCell = string | number | null;

export interface DepartmentHeadReportColumn {
  key: string;
  label: string;
}

export interface DepartmentHeadReportSummaryItem {
  label: string;
  value: string | number;
}

export type DepartmentHeadReportRow = Record<string, ReportCell>;

export interface DepartmentHeadReportFilters {
  reportType: DepartmentHeadReportType;
  page: number;
  limit: number;
  academicYear?: string;
  student?: string;
  company?: string;
  mentor?: string;
  status?: string;
  from?: string;
  to?: string;
}

export interface DepartmentHeadReportDataset {
  reportType: DepartmentHeadReportType;
  title: string;
  generatedAt: string;
  filters: {
    academicYear: string | null;
    student: string | null;
    company: string | null;
    mentor: string | null;
    status: string | null;
    from: string | null;
    to: string | null;
  };
  summary: DepartmentHeadReportSummaryItem[];
  columns: DepartmentHeadReportColumn[];
  rows: DepartmentHeadReportRow[];
  pagination: PaginationMeta;
}

