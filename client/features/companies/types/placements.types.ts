export type CompanyPlacementStatus =
  | 'ASSIGNED'
  | 'ACTIVE'
  | 'COMPLETED'
  | 'TERMINATED';

export type SupervisorAssignmentFilter = 'ASSIGNED' | 'UNASSIGNED';

export interface CompanyPlacementFilterOptions {
  academicYears: string[];
}

interface CompanyPlacementPersonnelSummary {
  id: string;
  fullName: string;
  email: string;
}

interface CompanyPlacementHistoryItem {
  id: string;
  placementId: string;
  eventType: string;
  previousStatus: CompanyPlacementStatus | null;
  newStatus: CompanyPlacementStatus;
  assignedTechnicalArea: string | null;
  note: string | null;
  actorName: string | null;
  createdAt: string;
}

interface CompanyPlacementLetterMeta {
  placementId: string;
  fileName: string;
  mimeType: string;
  hasStoredDocument: boolean;
  previewUrl: string;
  downloadUrl: string;
  studentFullName: string;
  studentId: string | null;
  companyName: string;
  academicYear: string;
  issuedAt: string;
}

export interface CompanyPlacementSummary {
  id: string;
  academicYear: string;
  startDate: string;
  endDate: string;
  status: CompanyPlacementStatus;
  assignedTechnicalArea: string;
  opportunityTitle: string | null;
  student: {
    id: string;
    fullName: string;
    studentId: string | null;
    department: string | null;
    program: string | null;
    batch: string | null;
  };
  supervisor: CompanyPlacementPersonnelSummary | null;
  mentor: CompanyPlacementPersonnelSummary | null;
  hasOfficialLetter: boolean;
  hasRecommendationLetter?: boolean;
  letterDownloadUrl: string;
  assignedAt: string;
  updatedAt: string;
}

export interface CompanyPlacementDetail extends CompanyPlacementSummary {
  student: CompanyPlacementSummary['student'] & {
    email: string;
    phoneNumber: string | null;
  };
  workModality: 'ON_SITE' | 'HYBRID' | 'REMOTE' | null;
  assignedBy: {
    id: string;
    name: string;
  };
  letter: CompanyPlacementLetterMeta;
  histories: CompanyPlacementHistoryItem[];
}

export interface CompanyPlacementNotificationItem {
  id: string;
  placementId: string;
  title: string;
  message: string;
  academicYear: string;
  assignedTechnicalArea: string | null;
  studentFullName: string;
  studentId: string | null;
  isRead: boolean;
  readAt: string | null;
  createdAt: string;
}
