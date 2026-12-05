export type Role =
  | 'DEPARTMENT_HEAD'
  | 'STUDENT'
  | 'MENTOR'
  | 'COMPANY_REP'
  | 'SUPERVISOR'
  | 'DEFENSE_COMMITTEE';

export interface MentorAuthenticatedUser {
  id: string;
  name: string;
  email: string;
  identifier: string;
  role: Role;
}

export interface AssignedStudentCountDTO {
  mentorId: string;
  assignedStudentsCount: number;
  activePlacementsCount: number;
}

export interface PendingWeeklyReportsCountDTO {
  mentorId: string;
  pendingWeeklyReportsCount: number;
}

export type SupervisionVisitStatus =
  | 'SCHEDULED'
  | 'CONFIRMED'
  | 'RESCHEDULE_REQUESTED'
  | 'CANCELLED'
  | 'COMPLETED';

export interface NextSupervisionVisitDTO {
  id: string;
  mentorId: string;
  studentId: string;
  studentName: string;
  studentIdentifier: string;
  companyName: string;
  supervisorName: string;
  scheduledAt: string;
  purpose: string;
  location: string;
  status: SupervisionVisitStatus;
}

export interface MentorDashboardSummaryDTO {
  mentorId: string;
  assignedStudentsCount: number;
  activePlacementsCount: number;
  pendingWeeklyReportsCount: number;
  upcomingVisitsCount: number;
  nextVisit: NextSupervisionVisitDTO | null;
  lastUpdatedAt: string;
}
