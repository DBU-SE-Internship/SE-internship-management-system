import type { CapacityStatus, Semester } from './capacity.types';
import type { CompanyPlacementStatus } from './placements.types';

export type ReportEvaluationStatus = 'DRAFT' | 'SUBMITTED';
export type ReportFinalStatus = 'DRAFT' | 'SUBMITTED';

export interface CompanyReportOverviewSummary {
  totalPlacements: number;
  activePlacements: number;
  completedPlacements: number;
  assignedSupervisorCount: number;
  unassignedSupervisorCount: number;
  approvedTotalSlots: number;
  remainingTotalSlots: number;
  totalPresentDays: number;
  totalLateDays: number;
  totalExcusedDays: number;
  totalAbsentDays: number;
  attendanceRatePercent: number | null;
  highAbsenceRiskCount: number;
  submittedEvaluationsCount: number;
  submittedFinalReportsCount: number;
}

export interface CompanyReportSupervisorOption {
  userId: string;
  fullName: string;
  department: string;
  serviceStatus: 'ACTIVE' | 'INACTIVE';
}

export interface CompanyStudentReportItem {
  placementId: string;
  studentId: string;
  studentIdentifier: string | null;
  studentName: string;
  department: string | null;
  academicYear: string;
  status: CompanyPlacementStatus;
  startDate: string;
  endDate: string;
  supervisor: {
    userId: string;
    fullName: string;
    technicalPosition: string | null;
    department: string | null;
  } | null;
  attendance: {
    present: number;
    late: number;
    excused: number;
    absent: number;
    totalRecorded: number;
    highAbsenceRisk: boolean;
  };
  tasks: {
    totalActive: number;
    evaluatedCount: number;
  };
  evaluation: {
    status: ReportEvaluationStatus;
    percentage: number | null;
    totalAwardedScore: number;
    totalMaxScore: number;
    submittedAt: string | null;
  } | null;
  finalReport: {
    status: ReportFinalStatus;
    completionSummary: string;
    tasksOverview: string | null;
    attendanceOverview: string | null;
    strengths: string | null;
    areasForImprovement: string | null;
    recommendation: string | null;
    submittedAt: string | null;
  } | null;
}

export interface CompanyCapacityReportItem {
  id: string;
  academicYear: string;
  semester: Semester | null;
  status: CapacityStatus;
  totalSlots: number;
  remainingSlots: number;
  utilizedSlots: number;
  utilizationPercent: number;
  submittedAt: string | null;
  approvedAt: string | null;
}

export interface CompanyAuditTrailItem {
  id: string;
  source: 'COMPANY_AUDIT' | 'PLACEMENT_HISTORY';
  action: string;
  actorName: string | null;
  summary: string;
  createdAt: string;
}

export interface CompanyReportsResult {
  company: {
    id: string;
    name: string;
    industrySector: string;
  };
  summary: CompanyReportOverviewSummary;
  filterOptions: {
    academicYears: string[];
    supervisors: CompanyReportSupervisorOption[];
  };
  studentReports: CompanyStudentReportItem[];
  capacityReports: CompanyCapacityReportItem[];
  auditTrail: CompanyAuditTrailItem[];
}

export interface CompanyReportsQuery {
  academicYear?: string;
  placementStatus?: CompanyPlacementStatus;
  supervisorId?: string;
  search?: string;
}
