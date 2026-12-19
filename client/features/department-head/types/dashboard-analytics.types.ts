export type DashboardPlacementStatus =
  | 'ASSIGNED'
  | 'ACTIVE'
  | 'COMPLETED'
  | 'TERMINATED';

export type DashboardApplicationStatus =
  | 'PENDING'
  | 'APPROVED'
  | 'REJECTED'
  | 'WITHDRAWN';

export interface DashboardStatusCount<TStatus extends string> {
  status: TStatus;
  count: number;
}

export interface DashboardCompanyParticipation {
  companyId: string;
  companyName: string;
  studentsEngaged: number;
  applicationCount: number;
  placementCount: number;
  opportunityCount: number;
}

export interface DashboardMentorWorkload {
  mentorId: string;
  mentorName: string;
  studentsAssigned: number;
  activeStudents: number;
  assignmentCount: number;
}

export interface DashboardMonthlyApplicationCount {
  month: string;
  count: number;
}

export interface DepartmentHeadBatchAnalytics {
  registeredStudents: number;
  placedStudents: number;
  unplacedStudents: number;
  awaitingManualReviewStudents: number;
  placementSuccessRate: number;
  applicationsCount: number;
  applicationStatuses: DashboardStatusCount<DashboardApplicationStatus>[];
  participatingCompanies: number;
  associatedOpportunities: number;
  placementStatuses: DashboardStatusCount<DashboardPlacementStatus>[];
  internshipProgress: {
    assigned: number;
    active: number;
    completed: number;
    terminated: number;
    completionRate: number;
  };
  companyParticipation: DashboardCompanyParticipation[];
  mentorAssignmentCount: number;
  studentsWithMentorAssignment: number;
  mentorWorkloads: DashboardMentorWorkload[];
  monthlyApplications: DashboardMonthlyApplicationCount[];
}

export interface DepartmentHeadDashboardAnalyticsResponse {
  batchSelection: {
    availableBatches: string[];
    selectedBatch: string | null;
    defaultBatch: string | null;
    expectedBatchYear: number;
    officiallyActiveBatches: string[];
    applicationCycleOpen: boolean;
  };
  analytics: DepartmentHeadBatchAnalytics | null;
}
