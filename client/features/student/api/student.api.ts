import { apiClient } from '@/lib/api-client';
import type { PaginatedResponse } from '@/types/api.types';
import type {
  AppealCategoryType,
  AppealStatusType,
  ApplicationStatus,
  NotificationCategoryType,
  AvailableCompanyCapacityItem,
  CompanyFilterOptions,
  CompanyListResult,
  CompanySearchFilters,
  ReportStatus,
  ReportType,
  ResubmitReportPayload,
  StudentAcademicMilestones,
  StudentAppealItem,
  StudentApplicationItem,
  StudentAssignedMentorDetails,
  StudentAssignedSupervisorDetails,
  StudentAssignedTaskItem,
  StudentDashboardSummary,
  StudentDefenseEvaluationItem,
  StudentDefenseScheduleItem,
  StudentDepartmentalGrade,
  StudentEligibility,
  StudentFeedbackSummary,
  StudentGradesOverview,
  StudentNotificationItem,
  StudentNotificationsFeed,
  StudentPlacementDetails,
  StudentPlacementRunSummary,
  StudentPlacementTaskItem,
  StudentReportContext,
  StudentReportItem,
  StudentTaskStatus,
  StudentTaskType,
  SubmitAppealPayload,
  SubmitApplicationPayload,
  SubmitReportPayload,
  SubmitTaskWorkPayload,
  SupervisorTaskStatus,
  UpdateAppealPayload,
  UpdateReportPayload,
  UpdateStudentTaskProgressPayload,
  UploadedAppealEvidenceResult,
  UploadedReportFileResult,
  UploadedTaskAttachmentResult,
  WeeklyLogFieldsPayload,
} from '../types/student.types';

export const STUDENT_API_ORIGIN = (
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api'
).replace(/\/api$/, '');

function buildQueryString(filters: CompanySearchFilters): string {
  const params = new URLSearchParams();

  if (filters.page) params.set('page', String(filters.page));
  if (filters.limit) params.set('limit', String(filters.limit));
  if (filters.search?.trim()) params.set('search', filters.search.trim());
  if (filters.industrySector) params.set('industrySector', filters.industrySector);
  if (filters.academicYear) params.set('academicYear', filters.academicYear);
  if (filters.minSlots !== undefined && filters.minSlots > 0) {
    params.set('minSlots', String(filters.minSlots));
  }
  if (filters.sortBy) params.set('sortBy', filters.sortBy);
  if (filters.order) params.set('order', filters.order);

  const query = params.toString();
  return query ? `?${query}` : '';
}

export async function fetchAvailableCompanies(
  filters: CompanySearchFilters = {}
): Promise<CompanyListResult> {
  const queryString = buildQueryString(filters);
  const response = (await apiClient<AvailableCompanyCapacityItem[]>(
    `/student/companies${queryString}`
  )) as unknown as PaginatedResponse<AvailableCompanyCapacityItem>;

  return {
    items: response.data,
    pagination: response.pagination,
  };
}

export async function fetchCompanyFilters(): Promise<CompanyFilterOptions> {
  const response = await apiClient<CompanyFilterOptions>('/student/companies/filters');
  return response.data;
}

export async function fetchStudentEligibility(): Promise<StudentEligibility> {
  const response = await apiClient<StudentEligibility>('/student/eligibility');
  return response.data;
}

export async function fetchStudentApplications(
  status?: ApplicationStatus
): Promise<StudentApplicationItem[]> {
  const query = status ? `?status=${encodeURIComponent(status)}` : '';
  const response = await apiClient<StudentApplicationItem[]>(
    `/student/applications${query}`
  );
  return response.data;
}

async function uploadStudentAttachment<TResult>(
  endpoint:
    | '/student/report-files'
    | '/student/appeals/evidence'
    | '/supervisor/student/tasks/attachments',
  file: File
): Promise<TResult> {
  const response = await apiClient<TResult>(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': file.type || 'application/octet-stream',
      'X-File-Name': encodeURIComponent(file.name),
    },
    body: file,
  });
  return response.data;
}

export async function submitInternshipApplication(
  payload: SubmitApplicationPayload
): Promise<StudentApplicationItem> {
  const response = await apiClient<StudentApplicationItem>('/student/applications', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return response.data;
}

export async function withdrawInternshipApplication(
  applicationId: string
): Promise<StudentApplicationItem> {
  const response = await apiClient<StudentApplicationItem>(
    `/student/applications/${encodeURIComponent(applicationId)}/withdraw`,
    {
      method: 'PATCH',
    }
  );
  return response.data;
}

export async function fetchStudentPlacement(): Promise<StudentPlacementDetails | null> {
  const response = await apiClient<StudentPlacementDetails | null>(
    '/student/placement'
  );
  return response.data;
}

export async function fetchStudentReportContext(): Promise<StudentReportContext> {
  const response = await apiClient<StudentReportContext>(
    '/student/reports/context'
  );
  return response.data;
}

export async function uploadStudentReportFile(
  file: File
): Promise<UploadedReportFileResult> {
  return uploadStudentAttachment<UploadedReportFileResult>(
    '/student/report-files',
    file
  );
}

export async function submitStudentReportRequest(
  payload: SubmitReportPayload
): Promise<StudentReportItem> {
  const response = await apiClient<StudentReportItem>('/student/reports', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return response.data;
}

export async function fetchStudentReports(filters?: {
  reportType?: ReportType;
  status?: ReportStatus;
}): Promise<StudentReportItem[]> {
  const params = new URLSearchParams();
  if (filters?.reportType) params.set('reportType', filters.reportType);
  if (filters?.status) params.set('status', filters.status);
  const query = params.toString();
  const response = await apiClient<StudentReportItem[]>(
    `/student/reports${query ? `?${query}` : ''}`
  );
  return response.data;
}

export async function resubmitStudentReportRequest(
  reportId: string,
  payload: ResubmitReportPayload
): Promise<StudentReportItem> {
  const response = await apiClient<StudentReportItem>(
    `/student/reports/${encodeURIComponent(reportId)}/resubmit`,
    {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }
  );
  return response.data;
}

export async function updateStudentReportRequest(
  reportId: string,
  payload: UpdateReportPayload
): Promise<StudentReportItem> {
  const response = await apiClient<StudentReportItem>(
    `/student/reports/${encodeURIComponent(reportId)}`,
    {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }
  );
  return response.data;
}

export async function downloadWeeklyReportTemplatePdf(
  payload: WeeklyLogFieldsPayload & {
    weekNumber?: number;
    title?: string;
    summary?: string;
  }
): Promise<Blob> {
  const response = await fetch(
    `${STUDENT_API_ORIGIN}/api/student/reports/weekly-template-pdf`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(payload),
    }
  );

  if (!response.ok) {
    throw new Error('Unable to generate weekly internship report PDF.');
  }

  return response.blob();
}

export async function fetchStudentFeedbackOverview(): Promise<StudentFeedbackSummary> {
  const response = await apiClient<StudentFeedbackSummary>('/student/feedback');
  return response.data;
}

export async function fetchStudentAssignedTasks(
  status?: SupervisorTaskStatus
): Promise<StudentAssignedTaskItem[]> {
  const query = status ? `?status=${encodeURIComponent(status)}` : '';
  const response = await apiClient<StudentAssignedTaskItem[]>(
    `/supervisor/student/tasks${query}`
  );
  return response.data;
}

export async function uploadStudentTaskAttachment(
  file: File
): Promise<UploadedTaskAttachmentResult> {
  return uploadStudentAttachment<UploadedTaskAttachmentResult>(
    '/supervisor/student/tasks/attachments',
    file
  );
}

export async function submitStudentTaskWork(
  taskId: string,
  payload: SubmitTaskWorkPayload
): Promise<StudentAssignedTaskItem> {
  const response = await apiClient<StudentAssignedTaskItem>(
    `/supervisor/student/tasks/${encodeURIComponent(taskId)}/submissions`,
    {
      method: 'POST',
      body: JSON.stringify(payload),
    }
  );
  return response.data;
}

export async function fetchStudentPlacementTasks(filters?: {
  taskType?: StudentTaskType;
  status?: StudentTaskStatus;
}): Promise<StudentPlacementTaskItem[]> {
  const params = new URLSearchParams();
  if (filters?.taskType) params.set('taskType', filters.taskType);
  if (filters?.status) params.set('status', filters.status);
  const query = params.toString();
  const response = await apiClient<StudentPlacementTaskItem[]>(
    `/student/tasks${query ? `?${query}` : ''}`
  );
  return response.data;
}

export async function updateStudentPlacementTaskProgress(
  taskId: string,
  payload: UpdateStudentTaskProgressPayload
): Promise<StudentPlacementTaskItem> {
  const response = await apiClient<StudentPlacementTaskItem>(
    `/student/tasks/${encodeURIComponent(taskId)}/progress`,
    {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }
  );
  return response.data;
}

export async function fetchStudentDashboard(): Promise<StudentDashboardSummary> {
  const response = await apiClient<StudentDashboardSummary>('/student/dashboard');
  return response.data;
}

export async function fetchStudentDefenseSchedules(): Promise<
  StudentDefenseScheduleItem[]
> {
  const response = await apiClient<StudentDefenseScheduleItem[]>(
    '/student/schedule'
  );
  return response.data;
}

export async function fetchStudentAcademicMilestones(): Promise<StudentAcademicMilestones> {
  const response = await apiClient<StudentAcademicMilestones>(
    '/student/schedule/milestones'
  );
  return response.data;
}

export async function uploadAppealEvidence(
  file: File
): Promise<UploadedAppealEvidenceResult> {
  return uploadStudentAttachment<UploadedAppealEvidenceResult>(
    '/student/appeals/evidence',
    file
  );
}

export async function fetchStudentAppeals(filters?: {
  status?: AppealStatusType;
  category?: AppealCategoryType;
}): Promise<StudentAppealItem[]> {
  const params = new URLSearchParams();
  if (filters?.status) params.set('status', filters.status);
  if (filters?.category) params.set('category', filters.category);
  const query = params.toString();
  const response = await apiClient<StudentAppealItem[]>(
    `/student/appeals${query ? `?${query}` : ''}`
  );
  return response.data;
}

export async function submitStudentAppeal(
  payload: SubmitAppealPayload
): Promise<StudentAppealItem> {
  const response = await apiClient<StudentAppealItem>('/student/appeals', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return response.data;
}

export async function updateStudentAppeal(
  appealId: string,
  payload: UpdateAppealPayload
): Promise<StudentAppealItem> {
  const response = await apiClient<StudentAppealItem>(
    `/student/appeals/${encodeURIComponent(appealId)}`,
    {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }
  );
  return response.data;
}

export async function deleteStudentAppeal(appealId: string): Promise<void> {
  await apiClient<null>(`/student/appeals/${encodeURIComponent(appealId)}`, {
    method: 'DELETE',
  });
}

export async function fetchStudentAssignedMentor(): Promise<StudentAssignedMentorDetails> {
  const response = await apiClient<StudentAssignedMentorDetails>(
    '/student/placement/mentor'
  );
  return response.data;
}

export async function fetchStudentAssignedSupervisor(): Promise<StudentAssignedSupervisorDetails> {
  const response = await apiClient<StudentAssignedSupervisorDetails>(
    '/student/placement/supervisor'
  );
  return response.data;
}

export async function fetchStudentPlacementRunStatus(): Promise<StudentPlacementRunSummary | null> {
  const response = await apiClient<StudentPlacementRunSummary | null>(
    '/student/placement/run-status'
  );
  return response.data;
}

export async function fetchStudentGradesOverview(): Promise<StudentGradesOverview> {
  const response = await apiClient<StudentGradesOverview>('/student/grades');
  return response.data;
}

export async function fetchStudentFinalizedEvaluations(): Promise<
  StudentDefenseEvaluationItem[]
> {
  const response = await apiClient<StudentDefenseEvaluationItem[]>(
    '/student/grades/evaluations'
  );
  return response.data;
}

export async function fetchStudentPublishedDepartmentalGrade(): Promise<StudentDepartmentalGrade | null> {
  const response = await apiClient<StudentDepartmentalGrade | null>(
    '/student/grades/departmental'
  );
  return response.data;
}

export async function fetchStudentNotifications(filters?: {
  type?: NotificationCategoryType;
  unreadOnly?: boolean;
  limit?: number;
}): Promise<StudentNotificationsFeed> {
  const params = new URLSearchParams();
  if (filters?.type) params.set('type', filters.type);
  if (filters?.unreadOnly) params.set('unreadOnly', 'true');
  if (filters?.limit) params.set('limit', String(filters.limit));
  const query = params.toString();
  const response = await apiClient<StudentNotificationsFeed>(
    `/student/notifications${query ? `?${query}` : ''}`
  );
  return response.data;
}

export async function fetchStudentUnreadNotificationCount(): Promise<number> {
  const response = await apiClient<{ unreadCount: number }>(
    '/student/notifications/unread-count'
  );
  return response.data.unreadCount;
}

export async function markStudentNotificationRead(notificationId: string): Promise<{
  notification: StudentNotificationItem;
  unreadCount: number;
}> {
  const response = await apiClient<{
    notification: StudentNotificationItem;
    unreadCount: number;
  }>(`/student/notifications/${encodeURIComponent(notificationId)}/read`, {
    method: 'PATCH',
  });
  return response.data;
}

export async function markAllStudentNotificationsRead(): Promise<{
  updatedCount: number;
  unreadCount: number;
}> {
  const response = await apiClient<{
    updatedCount: number;
    unreadCount: number;
  }>('/student/notifications/read-all', {
    method: 'PATCH',
  });
  return response.data;
}

export async function clearStudentNotification(notificationId: string): Promise<{
  deletedId: string;
  unreadCount: number;
  totalCount: number;
}> {
  const response = await apiClient<{
    deletedId: string;
    unreadCount: number;
    totalCount: number;
  }>(`/student/notifications/${encodeURIComponent(notificationId)}`, {
    method: 'DELETE',
  });
  return response.data;
}

export async function clearAllStudentNotifications(): Promise<{
  deletedCount: number;
  unreadCount: number;
  totalCount: number;
}> {
  const response = await apiClient<{
    deletedCount: number;
    unreadCount: number;
    totalCount: number;
  }>('/student/notifications', {
    method: 'DELETE',
  });
  return response.data;
}
