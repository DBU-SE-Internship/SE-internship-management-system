export type SupervisionVisitStatus =
  | 'SCHEDULED'
  | 'CONFIRMED'
  | 'RESCHEDULE_REQUESTED'
  | 'COMPLETED'
  | 'CANCELLED';

export interface AbsenceWarningItem {
  studentId: string;
  studentName: string;
  studentIdentifier: string;
  placementId: string;
  companyName: string;
  totalAbsentDays: number;
  threshold: number;
  lastAbsentDate: string | null;
}

export interface UpcomingSupervisionVisit {
  id: string;
  placementId: string;
  studentId: string;
  studentName: string;
  studentIdentifier: string;
  advisorId: string;
  advisorName: string;
  companyName: string;
  scheduledAt: string;
  purpose: string;
  location: string;
  status: SupervisionVisitStatus;
}

export interface SupervisorDashboardSummary {
  supervisorId: string;
  assignedStudentsCount: number;
  activePlacementsCount: number;
  pendingTaskReviewsCount: number;
  absenceWarningsCount: number;
  absenceWarnings: AbsenceWarningItem[];
  upcomingVisitsCount: number;
  upcomingVisits: UpcomingSupervisionVisit[];
  unreadMessagesCount: number;
  lastUpdatedAt: string;
}

export type StudentSex = 'MALE' | 'FEMALE';
export type PlacementStatus = 'ASSIGNED' | 'ACTIVE' | 'COMPLETED' | 'TERMINATED';
export type StudentEvaluationStatus = 'DRAFT' | 'SUBMITTED';
export type StudentFinalReportStatus = 'NOT_STARTED' | 'DRAFT' | 'SUBMITTED';
export type SupervisorTaskStatus =
  | 'ASSIGNED'
  | 'SUBMITTED'
  | 'REVIEWED'
  | 'RETURNED'
  | 'CANCELLED';
export type AttendanceStatus = 'PRESENT' | 'ABSENT' | 'LATE' | 'EXCUSED';

export interface AcademicAdvisorContact {
  id: string;
  name: string;
  identifier: string;
  email: string;
  phoneNumber: string | null;
}

export interface AssignedStudentListItem {
  studentId: string;
  studentName: string;
  studentIdentifier: string;
  studentEmail: string;
  studentPhoneNumber: string | null;
  studentSex: StudentSex | null;
  studentUniversity: string;
  studentDepartment: string;
  placementId: string;
  companyName: string;
  placementStatus: PlacementStatus;
  startDate: string;
  endDate: string;
  activeTasksCount: number;
  pendingReviewsCount: number;
  totalAbsentDays: number;
  absenceThresholdReached: boolean;
  evaluationStatus: StudentEvaluationStatus;
  finalReportStatus: StudentFinalReportStatus;
}

export interface AssignedStudentsQuery {
  page?: number;
  limit?: number;
  search?: string;
  status?: PlacementStatus | '';
  sortBy?:
    | 'studentName'
    | 'studentIdentifier'
    | 'studentUniversity'
    | 'startDate'
    | 'status';
  order?: 'asc' | 'desc';
}

export interface StudentDetails {
  student: {
    id: string;
    name: string;
    identifier: string;
    email: string;
    phoneNumber: string | null;
    sex: StudentSex | null;
    university: string;
    department: string;
    academicYear: string;
    batch: string;
  };
  company: {
    id: string;
    name: string;
    sector: string;
    address: string;
  };
  placement: {
    id: string;
    status: PlacementStatus;
    startDate: string;
    endDate: string;
  };
  academicAdvisor: AcademicAdvisorContact | null;
  tasksSummary: {
    totalActiveTasks: number;
    assignedCount: number;
    submittedCount: number;
    reviewedCount: number;
    returnedCount: number;
    cancelledCount: number;
    recentTasks: Array<{
      id: string;
      title: string;
      maxScore: number;
      awardedScore: number | null;
      dueDate: string | null;
      status: SupervisorTaskStatus;
    }>;
  };
  attendanceSummary: {
    totalDaysRecorded: number;
    presentDays: number;
    absentDays: number;
    lateDays: number;
    excusedDays: number;
    threshold: number;
    absenceThresholdReached: boolean;
    recentRecords: Array<{
      id: string;
      date: string;
      status: AttendanceStatus;
      remark: string | null;
    }>;
  };
  evaluationSummary: {
    status: StudentEvaluationStatus;
    percentage: number | null;
    submittedAt: string | null;
  };
  finalReportSummary: {
    status: StudentFinalReportStatus;
    submittedAt: string | null;
  };
}
