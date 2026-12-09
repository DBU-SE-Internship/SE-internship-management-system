import type { AbsenceAlertLevelDTO } from './attendance.types';
import type { PlacementStatus } from './dashboard.types';

export type StudentSex = 'MALE' | 'FEMALE';
export type StudentEvaluationStatus = 'DRAFT' | 'SUBMITTED';
export type StudentFinalReportStatus = 'NOT_STARTED' | 'DRAFT' | 'SUBMITTED';

interface AcademicAdvisorContactDTO {
  id: string;
  name: string;
  identifier: string;
  email: string;
  phoneNumber: string | null;
}

export interface AssignedStudentListItemDTO {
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
  absenceFailureReached: boolean;
  absenceStatus: AbsenceAlertLevelDTO;
  evaluationStatus: StudentEvaluationStatus;
  finalReportStatus: StudentFinalReportStatus;
}

interface StudentTasksOverviewDTO {
  totalActiveTasks: number;
  assignedCount: number;
  submittedCount: number;
  reviewedCount: number;
  returnedCount: number;
  cancelledCount: number;
  recentTasks: Array<{
    id: string;
    title: string;
    dueDate: string | null;
    status: 'ASSIGNED' | 'SUBMITTED' | 'REVIEWED' | 'RETURNED' | 'CANCELLED';
  }>;
}

interface StudentAttendanceOverviewDTO {
  totalDaysRecorded: number;
  presentDays: number;
  absentDays: number;
  lateDays: number;
  excusedDays: number;
  threshold: number;
  absenceThresholdReached: boolean;
  absenceFailureReached: boolean;
  absenceStatus: AbsenceAlertLevelDTO;
  recentRecords: Array<{
    id: string;
    date: string;
    status: 'PRESENT' | 'ABSENT' | 'LATE' | 'EXCUSED';
    remark: string | null;
  }>;
}

export interface StudentDetailsDTO {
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
  academicAdvisor: AcademicAdvisorContactDTO | null;
  tasksSummary: StudentTasksOverviewDTO;
  attendanceSummary: StudentAttendanceOverviewDTO;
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

export interface ListAssignedStudentsQuery {
  page: number;
  limit: number;
  search?: string;
  status?: PlacementStatus;
  sortBy:
    | 'studentName'
    | 'studentIdentifier'
    | 'studentUniversity'
    | 'startDate'
    | 'status';
  order: 'asc' | 'desc';
}
