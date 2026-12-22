import { apiClient, apiFetchBlob } from '@/lib/api-client';
import type { ApiErrorResponse, ApiResponse, PaginatedResponse } from '@/types/api.types';
import type {
  AssignedStudentListItem,
  AssignedStudentsQuery,
  AttendanceHistoryItem,
  AttendanceHistoryQuery,
  AttendanceSummariesResponse,
  AttendanceWarningAlert,
  CancelTaskPayload,
  ChatContactItem,
  ChatUploadedAttachment,
  CreateTaskPayload,
  CreateTasksResult,
  DailyAttendanceSheet,
  DbuMonthlyAttendanceSheet,
  DirectChatMessage,
  EvaluationActionPayload,
  FinalReportStatus,
  MonthlyAttendanceMatrix,
  MonthlyEvaluationActionPayload,
  OpenConversationResult,
  RecordAttendancePayload,
  RecordAttendanceResult,
  RespondToVisitPayload,
  ReviewTaskPayload,
  SaveFinalReportDraftPayload,
  SendChatMessagePayload,
  StudentDetails,
  SubmitFinalReportPayload,
  SupervisorDashboardSummary,
  SupervisorEvaluationDetail,
  SupervisorEvaluationListItem,
  SupervisorFinalReportDetail,
  SupervisorFinalReportListItem,
  SupervisorNotificationCategory,
  SupervisorNotificationsFeed,
  SupervisorProject,
  SupervisorTaskDetail,
  SupervisorTaskListItem,
  SupervisorTasksQuery,
  SupervisorVisitItem,
  SupervisorVisitsQuery,
  UpdateAttendancePayload,
  UpdateTaskPayload,
  UploadedAttachment,
} from '../types/supervisor.types';

const RAW_SERVER_ORIGIN = (
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'
)
  .replace(/\/$/, '')
  .replace(/\/api$/, '');

export function getSupervisorAttachmentDownloadUrl(
  attachmentUrl: string
): string {
  if (/^https?:\/\//i.test(attachmentUrl)) {
    return attachmentUrl;
  }
  const normalizedPath = attachmentUrl.startsWith('/')
    ? attachmentUrl
    : `/${attachmentUrl}`;
  return `${RAW_SERVER_ORIGIN}${normalizedPath}`;
}

export async function uploadSupervisorTaskDocument(
  file: File
): Promise<UploadedAttachment> {
  const response = await fetch(
    `${RAW_SERVER_ORIGIN}/api/supervisor/tasks/attachments`,
    {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': file.type || 'application/octet-stream',
        'X-File-Name': encodeURIComponent(file.name),
      },
      body: file,
    }
  );

  const data = (await response.json()) as
    | ApiResponse<UploadedAttachment>
    | ApiErrorResponse;
  if (!response.ok || !data.success) {
    const errPayload = data as ApiErrorResponse;
    throw new Error(
      errPayload.error?.message || `Document upload failed (${response.status})`
    );
  }
  return data.data;
}

/**
 * Fetches the authenticated supervisor's aggregated dashboard summary (#89-#93).
 */
export async function fetchSupervisorDashboardSummary(): Promise<SupervisorDashboardSummary> {
  const response = await apiClient<SupervisorDashboardSummary>('/supervisor/dashboard');
  return response.data;
}

/**
 * Fetches paginated assigned students for the authenticated supervisor (FR-2.1).
 */
export async function fetchAssignedStudents(
  query: AssignedStudentsQuery = {}
): Promise<PaginatedResponse<AssignedStudentListItem>> {
  const params = new URLSearchParams();
  if (query.page) params.set('page', String(query.page));
  if (query.limit) params.set('limit', String(query.limit));
  if (query.search?.trim()) params.set('search', query.search.trim());
  if (query.status) params.set('status', query.status);
  if (query.sortBy) params.set('sortBy', query.sortBy);
  if (query.order) params.set('order', query.order);

  const qs = params.toString();
  const endpoint = qs ? `/supervisor/students?${qs}` : '/supervisor/students';
  const response = await apiClient<AssignedStudentListItem[]>(endpoint);
  return response as unknown as PaginatedResponse<AssignedStudentListItem>;
}

/**
 * Fetches permitted profile, placement, Academic Advisor contact, and activity
 * summaries for a specific assigned student (FR-2.2 - FR-2.5).
 */
export async function fetchAssignedStudentDetails(
  studentId: string
): Promise<StudentDetails> {
  const response = await apiClient<StudentDetails>(
    `/supervisor/students/${encodeURIComponent(studentId)}`
  );
  return response.data;
}

export async function fetchSupervisorProjects(): Promise<SupervisorProject[]> {
  const response = await apiClient<SupervisorProject[]>(
    '/supervisor/tasks/projects'
  );
  return response.data;
}

/**
 * Fetches paginated workplace tasks created by the authenticated supervisor (#114).
 */
export async function fetchSupervisorTasks(
  query: SupervisorTasksQuery = {}
): Promise<PaginatedResponse<SupervisorTaskListItem>> {
  const params = new URLSearchParams();
  if (query.page) params.set('page', String(query.page));
  if (query.limit) params.set('limit', String(query.limit));
  if (query.studentId) params.set('studentId', query.studentId);
  if (query.status) params.set('status', query.status);
  if (query.hasSubmissions !== undefined) {
    params.set('hasSubmissions', String(query.hasSubmissions));
  }
  if (query.search?.trim()) params.set('search', query.search.trim());
  if (query.sortBy) params.set('sortBy', query.sortBy);
  if (query.order) params.set('order', query.order);

  const qs = params.toString();
  const endpoint = qs ? `/supervisor/tasks?${qs}` : '/supervisor/tasks';
  const response = await apiClient<SupervisorTaskListItem[]>(endpoint);
  return response as unknown as PaginatedResponse<SupervisorTaskListItem>;
}

/**
 * Fetches task details, versioned submissions, and single active evaluation.
 */
export async function fetchSupervisorTaskDetails(
  taskId: string
): Promise<SupervisorTaskDetail> {
  const response = await apiClient<SupervisorTaskDetail>(
    `/supervisor/tasks/${encodeURIComponent(taskId)}`
  );
  return response.data;
}

/**
 * Creates a workplace task assigned to an owned student placement (FR-3.1).
 */
export async function createSupervisorTask(
  payload: CreateTaskPayload
): Promise<CreateTasksResult> {
  const response = await apiClient<CreateTasksResult>('/supervisor/tasks', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return response.data;
}

/**
 * Edits task details before final evaluation submission (FR-3.2).
 */
export async function updateSupervisorTask(
  taskId: string,
  payload: UpdateTaskPayload
): Promise<SupervisorTaskDetail> {
  const response = await apiClient<SupervisorTaskDetail>(
    `/supervisor/tasks/${encodeURIComponent(taskId)}`,
    {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }
  );
  return response.data;
}

/**
 * Hard-deletes a task that has zero submissions and zero evaluations (FR-3.3).
 */
export async function deleteSupervisorTask(
  taskId: string
): Promise<{ id: string }> {
  const response = await apiClient<{ id: string }>(
    `/supervisor/tasks/${encodeURIComponent(taskId)}`,
    {
      method: 'DELETE',
    }
  );
  return response.data;
}

/**
 * Cancels a task while preserving history and excluding it from grading (FR-3.4).
 */
export async function cancelSupervisorTask(
  taskId: string,
  payload: CancelTaskPayload = {}
): Promise<SupervisorTaskDetail> {
  const response = await apiClient<SupervisorTaskDetail>(
    `/supervisor/tasks/${encodeURIComponent(taskId)}/cancel`,
    {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }
  );
  return response.data;
}

/**
 * Reviews a submitted task with feedback and either returns for revision or
 * approves the submission (FR-3.6).
 */
export async function reviewSupervisorTask(
  taskId: string,
  payload: ReviewTaskPayload
): Promise<SupervisorTaskDetail> {
  const response = await apiClient<SupervisorTaskDetail>(
    `/supervisor/tasks/${encodeURIComponent(taskId)}/review`,
    {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }
  );
  return response.data;
}

export async function fetchSupervisorEvaluations(): Promise<
  SupervisorEvaluationListItem[]
> {
  const response = await apiClient<SupervisorEvaluationListItem[]>(
    '/supervisor/evaluations'
  );
  return response.data;
}

export async function fetchSupervisorEvaluationDetail(
  studentId: string
): Promise<SupervisorEvaluationDetail> {
  const response = await apiClient<SupervisorEvaluationDetail>(
    `/supervisor/evaluations/${encodeURIComponent(studentId)}`
  );
  return response.data;
}

export async function saveSupervisorEvaluationDraft(
  studentId: string,
  payload: EvaluationActionPayload
): Promise<SupervisorEvaluationDetail> {
  const response = await apiClient<SupervisorEvaluationDetail>(
    `/supervisor/evaluations/${encodeURIComponent(studentId)}/draft`,
    {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }
  );
  return response.data;
}

export async function submitSupervisorEvaluation(
  studentId: string,
  payload: EvaluationActionPayload
): Promise<SupervisorEvaluationDetail> {
  const response = await apiClient<SupervisorEvaluationDetail>(
    `/supervisor/evaluations/${encodeURIComponent(studentId)}/submit`,
    {
      method: 'POST',
      body: JSON.stringify(payload),
    }
  );
  return response.data;
}

export async function saveSupervisorMonthlyEvaluationDraft(
  studentId: string,
  monthNumber: 1 | 2 | 3 | 4,
  payload: MonthlyEvaluationActionPayload
): Promise<SupervisorEvaluationDetail> {
  const response = await apiClient<SupervisorEvaluationDetail>(
    `/supervisor/evaluations/${encodeURIComponent(studentId)}/monthly/${monthNumber}/draft`,
    {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }
  );
  return response.data;
}

export async function submitSupervisorMonthlyEvaluation(
  studentId: string,
  monthNumber: 1 | 2 | 3 | 4,
  payload: MonthlyEvaluationActionPayload
): Promise<SupervisorEvaluationDetail> {
  const response = await apiClient<SupervisorEvaluationDetail>(
    `/supervisor/evaluations/${encodeURIComponent(studentId)}/monthly/${monthNumber}/submit`,
    {
      method: 'POST',
      body: JSON.stringify(payload),
    }
  );
  return response.data;
}

export async function downloadSupervisorMonthlyReportPdf(
  studentId: string,
  monthNumber: 1 | 2 | 3 | 4
): Promise<{ blob: Blob; fileName: string }> {
  const { blob, fileName } = await apiFetchBlob(
    `/supervisor/evaluations/${encodeURIComponent(studentId)}/monthly/${monthNumber}/pdf?download=true`
  );
  return {
    blob,
    fileName:
      fileName ?? `DBU-Month-${monthNumber}-Combined-Report-${studentId}.pdf`,
  };
}

export async function fetchDailyAttendanceSheet(
  date?: string
): Promise<DailyAttendanceSheet> {
  const endpoint = date
    ? `/supervisor/attendance/sheet?date=${encodeURIComponent(date)}`
    : '/supervisor/attendance/sheet';
  const response = await apiClient<DailyAttendanceSheet>(endpoint);
  return response.data;
}

export async function recordSupervisorAttendance(
  payload: RecordAttendancePayload
): Promise<RecordAttendanceResult> {
  const response = await apiClient<RecordAttendanceResult>(
    '/supervisor/attendance',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    }
  );
  return response.data;
}

export async function updateSupervisorAttendanceRecord(
  attendanceId: string,
  payload: UpdateAttendancePayload
): Promise<{
  record: AttendanceHistoryItem;
  triggeredWarning: AttendanceWarningAlert | null;
}> {
  const response = await apiClient<{
    record: AttendanceHistoryItem;
    triggeredWarning: AttendanceWarningAlert | null;
  }>(`/supervisor/attendance/${encodeURIComponent(attendanceId)}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
  return response.data;
}

export async function fetchSupervisorAttendanceHistory(
  query: AttendanceHistoryQuery = {}
): Promise<PaginatedResponse<AttendanceHistoryItem>> {
  const params = new URLSearchParams();
  if (query.page) params.set('page', String(query.page));
  if (query.limit) params.set('limit', String(query.limit));
  if (query.studentId) params.set('studentId', query.studentId);
  if (query.status) params.set('status', query.status);
  if (query.from) params.set('from', query.from);
  if (query.to) params.set('to', query.to);
  if (query.order) params.set('order', query.order);

  const qs = params.toString();
  const endpoint = qs ? `/supervisor/attendance?${qs}` : '/supervisor/attendance';
  const response = await apiClient<AttendanceHistoryItem[]>(endpoint);
  return response as unknown as PaginatedResponse<AttendanceHistoryItem>;
}

export async function fetchSupervisorAttendanceSummaries(): Promise<AttendanceSummariesResponse> {
  const response = await apiClient<AttendanceSummariesResponse>(
    '/supervisor/attendance/summaries'
  );
  return response.data;
}

export async function fetchMonthlyAttendanceMatrix(query: {
  month?: string;
  studentId?: string;
  status?: string;
} = {}): Promise<MonthlyAttendanceMatrix> {
  const params = new URLSearchParams();
  if (query.month) params.set('month', query.month);
  if (query.studentId) params.set('studentId', query.studentId);
  if (query.status) params.set('status', query.status);

  const qs = params.toString();
  const endpoint = qs
    ? `/supervisor/attendance/monthly-matrix?${qs}`
    : '/supervisor/attendance/monthly-matrix';
  const response = await apiClient<MonthlyAttendanceMatrix>(endpoint);
  return response.data;
}

export async function fetchSupervisorVisits(
  query: SupervisorVisitsQuery = {}
): Promise<PaginatedResponse<SupervisorVisitItem>> {
  const params = new URLSearchParams();
  if (query.status) params.set('status', query.status);
  if (query.studentId) params.set('studentId', query.studentId);
  if (query.page) params.set('page', String(query.page));
  if (query.limit) params.set('limit', String(query.limit));

  const qs = params.toString();
  const endpoint = qs ? `/supervisor/visits?${qs}` : '/supervisor/visits';
  const response = await apiClient<SupervisorVisitItem[]>(endpoint);
  return response as unknown as PaginatedResponse<SupervisorVisitItem>;
}

export async function respondToSupervisorVisit(
  visitId: string,
  payload: RespondToVisitPayload
): Promise<SupervisorVisitItem> {
  const response = await apiClient<SupervisorVisitItem>(
    `/supervisor/visits/${encodeURIComponent(visitId)}/respond`,
    {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }
  );
  return response.data;
}

export function getSupervisorMessagesStreamUrl(): string {
  return `${RAW_SERVER_ORIGIN}/api/supervisor/messages/stream`;
}

export function getSupervisorChatAttachmentDownloadUrl(
  attachmentUrl: string
): string {
  const normalizedUrl = attachmentUrl.replace(
    '/api/mentor/messages/attachments/',
    '/api/supervisor/messages/attachments/'
  );
  return getSupervisorAttachmentDownloadUrl(normalizedUrl);
}

export async function fetchSupervisorChatContacts(): Promise<ChatContactItem[]> {
  const response = await apiClient<ChatContactItem[]>(
    '/supervisor/messages/contacts'
  );
  return response.data;
}

export async function openSupervisorConversation(
  peerId: string,
  placementId?: string
): Promise<OpenConversationResult> {
  const response = await apiClient<OpenConversationResult>(
    '/supervisor/messages/conversations',
    {
      method: 'POST',
      body: JSON.stringify({ peerId, ...(placementId ? { placementId } : {}) }),
    }
  );
  return response.data;
}

export async function fetchSupervisorConversationMessages(
  conversationId: string,
  limit = 60
): Promise<DirectChatMessage[]> {
  const response = await apiClient<DirectChatMessage[]>(
    `/supervisor/messages/conversations/${encodeURIComponent(conversationId)}/messages?limit=${limit}`
  );
  return response.data;
}

export async function sendSupervisorChatMessage(
  conversationId: string,
  payload: SendChatMessagePayload
): Promise<DirectChatMessage> {
  const response = await apiClient<DirectChatMessage>(
    `/supervisor/messages/conversations/${encodeURIComponent(conversationId)}/messages`,
    {
      method: 'POST',
      body: JSON.stringify(payload),
    }
  );
  return response.data;
}

export async function editSupervisorChatMessage(
  messageId: string,
  content: string
): Promise<DirectChatMessage> {
  const response = await apiClient<DirectChatMessage>(
    `/supervisor/messages/${encodeURIComponent(messageId)}`,
    {
      method: 'PATCH',
      body: JSON.stringify({ content }),
    }
  );
  return response.data;
}

export async function deleteSupervisorChatMessage(
  messageId: string,
  scope: 'FOR_ME' | 'FOR_BOTH'
): Promise<{ messageId: string; scope: 'FOR_ME' | 'FOR_BOTH' }> {
  const response = await apiClient<{
    messageId: string;
    scope: 'FOR_ME' | 'FOR_BOTH';
  }>(`/supervisor/messages/${encodeURIComponent(messageId)}/delete`, {
    method: 'POST',
    body: JSON.stringify({ scope }),
  });
  return response.data;
}

export async function forwardSupervisorChatMessage(
  messageId: string,
  targetPeerId: string
): Promise<DirectChatMessage> {
  const response = await apiClient<DirectChatMessage>(
    `/supervisor/messages/${encodeURIComponent(messageId)}/forward`,
    {
      method: 'POST',
      body: JSON.stringify({ targetPeerId }),
    }
  );
  return response.data;
}

export async function sendSupervisorTypingStatus(
  conversationId: string,
  isTyping: boolean
): Promise<void> {
  await apiClient<{ isTyping: boolean }>(
    `/supervisor/messages/conversations/${encodeURIComponent(conversationId)}/typing`,
    {
      method: 'POST',
      body: JSON.stringify({ isTyping }),
    }
  );
}

export async function sendSupervisorPresenceHeartbeat(): Promise<void> {
  await apiClient<{ online: boolean; lastSeenAt: string }>(
    '/supervisor/messages/presence',
    {
      method: 'POST',
    }
  );
}

export async function uploadSupervisorChatAttachment(
  file: File
): Promise<ChatUploadedAttachment> {
  const response = await fetch(
    `${RAW_SERVER_ORIGIN}/api/supervisor/messages/upload`,
    {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': file.type || 'application/octet-stream',
        'X-File-Name': encodeURIComponent(file.name),
      },
      body: file,
    }
  );

  const data = (await response.json()) as
    | ApiResponse<ChatUploadedAttachment>
    | ApiErrorResponse;
  if (!response.ok || !data.success) {
    const errPayload = data as ApiErrorResponse;
    throw new Error(
      errPayload.error?.message || `Attachment upload failed (${response.status})`
    );
  }
  return data.data;
}

export async function fetchSupervisorFinalReports(query?: {
  search?: string;
  status?: FinalReportStatus;
}): Promise<SupervisorFinalReportListItem[]> {
  const params = new URLSearchParams();
  if (query?.search) params.set('search', query.search);
  if (query?.status) params.set('status', query.status);

  const qs = params.toString();
  const endpoint = qs
    ? `/supervisor/final-reports?${qs}`
    : '/supervisor/final-reports';
  const response = await apiClient<SupervisorFinalReportListItem[]>(endpoint);
  return response.data;
}

export async function fetchSupervisorFinalReportDetail(
  studentId: string
): Promise<SupervisorFinalReportDetail> {
  const response = await apiClient<SupervisorFinalReportDetail>(
    `/supervisor/final-reports/${encodeURIComponent(studentId)}`
  );
  return response.data;
}

export async function saveSupervisorFinalReportDraft(
  studentId: string,
  payload: SaveFinalReportDraftPayload
): Promise<SupervisorFinalReportDetail> {
  const response = await apiClient<SupervisorFinalReportDetail>(
    `/supervisor/final-reports/${encodeURIComponent(studentId)}/draft`,
    {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }
  );
  return response.data;
}

export async function submitSupervisorFinalReport(
  studentId: string,
  payload: SubmitFinalReportPayload
): Promise<SupervisorFinalReportDetail> {
  const response = await apiClient<SupervisorFinalReportDetail>(
    `/supervisor/final-reports/${encodeURIComponent(studentId)}/submit`,
    {
      method: 'POST',
      body: JSON.stringify(payload),
    }
  );
  return response.data;
}

export async function downloadSupervisorFinalReportPdf(
  studentId: string
): Promise<{ blob: Blob; fileName: string }> {
  const { blob, fileName } = await apiFetchBlob(
    `/supervisor/final-reports/${encodeURIComponent(studentId)}/pdf?download=true`
  );
  return {
    blob,
    fileName: fileName ?? `DBU-Final-Internship-Report-${studentId}.pdf`,
  };
}

export function getSupervisorNotificationsStreamUrl(): string {
  return `${RAW_SERVER_ORIGIN}/api/supervisor/notifications/stream`;
}

export async function fetchSupervisorNotifications(query?: {
  category?: SupervisorNotificationCategory;
  unreadOnly?: boolean;
}): Promise<SupervisorNotificationsFeed> {
  const params = new URLSearchParams();
  if (query?.category) params.set('category', query.category);
  if (query?.unreadOnly) params.set('unreadOnly', 'true');

  const qs = params.toString();
  const endpoint = qs
    ? `/supervisor/notifications?${qs}`
    : '/supervisor/notifications';
  const response = await apiClient<SupervisorNotificationsFeed>(endpoint);
  return response.data;
}

export async function markSupervisorNotificationRead(
  notificationId: string
): Promise<{ notificationId: string; isRead: boolean }> {
  const response = await apiClient<{ notificationId: string; isRead: boolean }>(
    `/supervisor/notifications/${encodeURIComponent(notificationId)}/read`,
    {
      method: 'PATCH',
    }
  );
  return response.data;
}

export async function markAllSupervisorNotificationsRead(): Promise<{
  readAllBefore: string;
}> {
  const response = await apiClient<{ readAllBefore: string }>(
    '/supervisor/notifications/read-all',
    {
      method: 'POST',
    }
  );
  return response.data;
}

export async function fetchSupervisorMonthlyAttendanceSheet(
  studentId: string,
  period?: number
): Promise<DbuMonthlyAttendanceSheet> {
  const params = new URLSearchParams({ studentId });
  if (period !== undefined) params.set('period', String(period));
  const response = await apiClient<DbuMonthlyAttendanceSheet>(
    `/supervisor/attendance/monthly-sheet?${params.toString()}`
  );
  return response.data;
}

export function getSupervisorErrorMessage(
  err: unknown,
  fallback: string
): string {
  return err instanceof Error ? err.message : fallback;
}
