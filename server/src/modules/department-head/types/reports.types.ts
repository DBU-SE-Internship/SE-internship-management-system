import type { PaginationMeta } from '../../../shared/types/common.types';

export const DEPARTMENT_HEAD_REPORT_TYPES = [
  'PLACEMENTS',
  'COMPANIES',
  'MENTOR_WORKLOAD',
  'ATTENDANCE',
  'APPLICATIONS',
  'DEFENSES',
  'ACADEMIC_RESULTS',
] as const;

export type DepartmentHeadReportType =
  (typeof DEPARTMENT_HEAD_REPORT_TYPES)[number];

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
