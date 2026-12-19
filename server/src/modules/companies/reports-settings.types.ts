export type PlacementStatus = 'ASSIGNED' | 'ACTIVE' | 'COMPLETED' | 'TERMINATED';
export type CapacityStatus =
  | 'DRAFT'
  | 'SUBMITTED'
  | 'APPROVED'
  | 'REVISION_REQUESTED'
  | 'CLOSED';
export type Semester = 'FIRST' | 'SECOND' | 'SUMMER';
export type EvaluationStatus = 'DRAFT' | 'SUBMITTED';
export type FinalReportStatus = 'DRAFT' | 'SUBMITTED';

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
  status: PlacementStatus;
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
    status: EvaluationStatus;
    percentage: number | null;
    totalAwardedScore: number;
    totalMaxScore: number;
    submittedAt: string | null;
  } | null;
  finalReport: {
    status: FinalReportStatus;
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
