import { apiClient } from '@/lib/api-client';

const MENTOR_API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
import type {
  AttendanceStatus,
  ChatContactConversation,
  ChatUploadedAttachment,
  CompleteSupervisionVisitPayload,
  CreateInfoRequestPayload,
  CreateProgressFeedbackPayload,
  CreateSupervisionVisitPayload,
  DirectMessage,
  MentorAttendanceOverview,
  MentorDashboardSummary,
  MentorDefenseRoomAssignment,
  MentorEvaluationSummary,
  MentorNotificationCategory,
  MentorNotificationsResponse,
  MentorProgressFeedback,
  MentorReport,
  NextSupervisionVisit,
  ProgressFilterStatus,
  ProgressInfoRequest,
  ReportCategory,
  ReportReviewStatus,
  StudentProgressDetail,
  StudentProgressOverviewItem,
  SupervisionVisit,
  SupervisionVisitStatus,
  UpdateSupervisionVisitPayload,
  VisitSchedulableStudent,
} from '../types/mentor.types';

/**
 * Fetches the authenticated mentor's dashboard summary (#66, #67, #68).
 */
export async function fetchMentorDashboardSummary(): Promise<MentorDashboardSummary> {
  const response = await apiClient<MentorDashboardSummary>('/mentor/dashboard');
  return response.data;
}

/**
 * Fetches all upcoming non-cancelled supervision visits for the mentor.
 */
export async function fetchUpcomingSupervisionVisits(): Promise<NextSupervisionVisit[]> {
  const response = await apiClient<NextSupervisionVisit[]>('/mentor/visits/upcoming');
  return response.data;
}

/**
 * Fetches progress overview for all assigned students (#75, #78).
 */
export async function fetchStudentProgressOverview(params?: {
  status?: ProgressFilterStatus;
  search?: string;
}): Promise<StudentProgressOverviewItem[]> {
  const query = new URLSearchParams();
  if (params?.status && params.status !== 'ALL') {
    query.set('status', params.status);
  }
  if (params?.search?.trim()) {
    query.set('search', params.search.trim());
  }
  const qs = query.toString();
  const endpoint = qs ? `/mentor/progress?${qs}` : '/mentor/progress';
  const response = await apiClient<StudentProgressOverviewItem[]>(endpoint);
  return response.data;
}

/**
 * Fetches detailed progress records for one assigned student (#75, #76, #77).
 */
export async function fetchStudentProgressDetail(
  studentId: string
): Promise<StudentProgressDetail> {
  const response = await apiClient<StudentProgressDetail>(`/mentor/progress/${studentId}`);
  return response.data;
}

/**
 * Submits mentor progress feedback (#79).
 */
export async function submitProgressFeedback(
  studentId: string,
  payload: CreateProgressFeedbackPayload
): Promise<MentorProgressFeedback> {
  const response = await apiClient<MentorProgressFeedback>(
    `/mentor/progress/${studentId}/feedback`,
    {
      method: 'POST',
      body: JSON.stringify(payload),
    }
  );
  return response.data;
}

/**
 * Requests additional progress information from student or supervisor (#80).
 */
export async function requestAdditionalProgressInfo(
  studentId: string,
  payload: CreateInfoRequestPayload
): Promise<ProgressInfoRequest> {
  const response = await apiClient<ProgressInfoRequest>(
    `/mentor/progress/${studentId}/info-request`,
    {
      method: 'POST',
      body: JSON.stringify(payload),
    }
  );
  return response.data;
}

/**
 * Fetches all supervision visits for the mentor (FR-7.6, FR-7.10).
 */
export async function fetchSupervisionVisits(params?: {
  status?: 'ALL' | SupervisionVisitStatus;
  studentId?: string;
}): Promise<SupervisionVisit[]> {
  const query = new URLSearchParams();
  if (params?.status && params.status !== 'ALL') {
    query.set('status', params.status);
  }
  if (params?.studentId) {
    query.set('studentId', params.studentId);
  }
  const qs = query.toString();
  const response = await apiClient<SupervisionVisit[]>(
    qs ? `/mentor/visits?${qs}` : '/mentor/visits'
  );
  return response.data;
}

/**
 * Fetches assigned students eligible for scheduling a supervision visit (FR-7.2).
 */
export async function fetchVisitSchedulableStudents(): Promise<VisitSchedulableStudent[]> {
  const response = await apiClient<VisitSchedulableStudent[]>('/mentor/visits/students');
  return response.data;
}

/**
 * Schedules a new supervision visit (FR-7.1 - FR-7.4).
 */
export async function createSupervisionVisit(
  payload: CreateSupervisionVisitPayload
): Promise<SupervisionVisit> {
  const response = await apiClient<SupervisionVisit>('/mentor/visits', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return response.data;
}

/**
 * Reschedules or cancels a supervision visit (FR-7.7).
 */
export async function updateSupervisionVisit(
  visitId: string,
  payload: UpdateSupervisionVisitPayload
): Promise<SupervisionVisit> {
  const response = await apiClient<SupervisionVisit>(`/mentor/visits/${visitId}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
  return response.data;
}

/**
 * Completes a supervision visit and saves observations & recommendations (FR-7.8, FR-7.9).
 */
export async function completeSupervisionVisit(
  visitId: string,
  payload: CompleteSupervisionVisitPayload
): Promise<SupervisionVisit> {
  const response = await apiClient<SupervisionVisit>(
    `/mentor/visits/${visitId}/complete`,
    {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }
  );
  return response.data;
}

export function getMentorChatStreamUrl(): string {
  return `${MENTOR_API_BASE_URL}/mentor/messages/stream`;
}

export function resolveMentorAttachmentUrl(attachmentUrl: string): string {
  if (attachmentUrl.startsWith('http')) return attachmentUrl;
  const baseOrigin = MENTOR_API_BASE_URL.replace(/\/api$/, '');
  return `${baseOrigin}${attachmentUrl}`;
}

export async function fetchMentorChatContacts(): Promise<ChatContactConversation[]> {
  const response = await apiClient<ChatContactConversation[]>('/mentor/messages/contacts');
  return response.data;
}

export async function sendChatPresenceHeartbeat(): Promise<void> {
  await apiClient<{ ok: boolean }>('/mentor/messages/presence', { method: 'POST' });
}

export async function openOrCreateMentorConversation(payload: {
  peerId: string;
  placementId?: string;
}): Promise<{ conversationId: string; peerId: string; messages: DirectMessage[] }> {
  const response = await apiClient<{
    conversationId: string;
    peerId: string;
    messages: DirectMessage[];
  }>('/mentor/messages/conversations', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return response.data;
}

export async function fetchConversationMessages(
  conversationId: string
): Promise<DirectMessage[]> {
  const response = await apiClient<DirectMessage[]>(
    `/mentor/messages/conversations/${conversationId}/messages`
  );
  return response.data;
}

export async function sendDirectMessage(
  conversationId: string,
  payload: {
    content?: string;
    replyToId?: string;
    attachment?: ChatUploadedAttachment;
  }
): Promise<DirectMessage> {
  const response = await apiClient<DirectMessage>(
    `/mentor/messages/conversations/${conversationId}/messages`,
    {
      method: 'POST',
      body: JSON.stringify(payload),
    }
  );
  return response.data;
}

export async function editDirectMessage(
  messageId: string,
  content: string
): Promise<DirectMessage> {
  const response = await apiClient<DirectMessage>(`/mentor/messages/${messageId}`, {
    method: 'PATCH',
    body: JSON.stringify({ content }),
  });
  return response.data;
}

export async function deleteDirectMessage(
  messageId: string,
  mode: 'FOR_ME' | 'FOR_BOTH'
): Promise<{ id: string; conversationId: string; mode: 'FOR_ME' | 'FOR_BOTH' }> {
  const response = await apiClient<{
    id: string;
    conversationId: string;
    mode: 'FOR_ME' | 'FOR_BOTH';
  }>(`/mentor/messages/${messageId}/delete`, {
    method: 'POST',
    body: JSON.stringify({ mode }),
  });
  return response.data;
}

export async function forwardDirectMessage(
  messageId: string,
  targetPeerId: string
): Promise<DirectMessage> {
  const response = await apiClient<DirectMessage>(
    `/mentor/messages/${messageId}/forward`,
    {
      method: 'POST',
      body: JSON.stringify({ targetPeerId }),
    }
  );
  return response.data;
}

export async function sendChatTypingIndicator(
  conversationId: string,
  isTyping: boolean
): Promise<void> {
  await apiClient<{ ok: boolean }>(
    `/mentor/messages/conversations/${conversationId}/typing`,
    {
      method: 'POST',
      body: JSON.stringify({ isTyping }),
    }
  );
}

export async function uploadChatAttachment(
  file: File
): Promise<ChatUploadedAttachment> {
  const res = await fetch(`${MENTOR_API_BASE_URL}/mentor/messages/upload`, {
    method: 'POST',
    credentials: 'include',
    headers: {
      'Content-Type': file.type || 'application/octet-stream',
      'x-file-name': encodeURIComponent(file.name),
    },
    body: file,
  });
  const json = (await res.json()) as {
    success: boolean;
    data?: ChatUploadedAttachment;
    message?: string;
  };
  if (!res.ok || !json.success || !json.data) {
    throw new Error(json.message ?? 'Failed to upload attachment.');
  }
  return json.data;
}

export async function fetchMentorAttendance(params?: {
  studentId?: string;
  status?: 'ALL' | AttendanceStatus;
  dateFrom?: string;
  dateTo?: string;
}): Promise<MentorAttendanceOverview> {
  const query = new URLSearchParams();
  if (params?.studentId) query.set('studentId', params.studentId);
  if (params?.status && params.status !== 'ALL') query.set('status', params.status);
  if (params?.dateFrom) query.set('dateFrom', params.dateFrom);
  if (params?.dateTo) query.set('dateTo', params.dateTo);
  const qs = query.toString();
  const response = await apiClient<MentorAttendanceOverview>(
    qs ? `/mentor/attendance?${qs}` : '/mentor/attendance'
  );
  return response.data;
}

export function resolveReportPdfUrl(reportId: string): string {
  return `${MENTOR_API_BASE_URL}/mentor/reports/${encodeURIComponent(reportId)}/pdf`;
}

export async function fetchMentorReports(params?: {
  category?: 'ALL' | ReportCategory;
  status?: 'ALL' | ReportReviewStatus;
  studentId?: string;
}): Promise<MentorReport[]> {
  const query = new URLSearchParams();
  if (params?.category && params.category !== 'ALL') {
    query.set('category', params.category);
  }
  if (params?.status && params.status !== 'ALL') {
    query.set('status', params.status);
  }
  if (params?.studentId) query.set('studentId', params.studentId);
  const qs = query.toString();
  const response = await apiClient<MentorReport[]>(
    qs ? `/mentor/reports?${qs}` : '/mentor/reports'
  );
  return response.data;
}

export async function addMentorReportComment(
  reportId: string,
  comment: string
): Promise<MentorReport> {
  const response = await apiClient<MentorReport>(
    `/mentor/reports/${encodeURIComponent(reportId)}/comments`,
    {
      method: 'POST',
      body: JSON.stringify({ comment }),
    }
  );
  return response.data;
}

export async function reviewMentorReport(
  reportId: string,
  payload: { action: 'APPROVE' | 'REQUEST_REVISION' | 'REOPEN'; comment?: string }
): Promise<MentorReport> {
  const response = await apiClient<MentorReport>(
    `/mentor/reports/${encodeURIComponent(reportId)}/review`,
    {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }
  );
  return response.data;
}

export async function signOrSubmitFinalMentorReport(
  reportId: string,
  payload: { action: 'SIGN' | 'SUBMIT_TO_DEPARTMENT'; signatureName?: string }
): Promise<MentorReport> {
  const response = await apiClient<MentorReport>(
    `/mentor/reports/${encodeURIComponent(reportId)}/final-action`,
    {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }
  );
  return response.data;
}

export async function fetchMentorNotifications(params?: {
  category?: 'ALL' | MentorNotificationCategory;
  unreadOnly?: boolean;
}): Promise<MentorNotificationsResponse> {
  const query = new URLSearchParams();
  if (params?.category && params.category !== 'ALL') {
    query.set('category', params.category);
  }
  if (params?.unreadOnly) {
    query.set('unreadOnly', 'true');
  }
  const qs = query.toString();
  const response = await apiClient<MentorNotificationsResponse>(
    qs ? `/mentor/notifications?${qs}` : '/mentor/notifications'
  );
  return response.data;
}

export async function markMentorNotificationRead(
  notificationId: string
): Promise<{ notificationId: string; isRead: true }> {
  const response = await apiClient<{ notificationId: string; isRead: true }>(
    `/mentor/notifications/${encodeURIComponent(notificationId)}/read`,
    { method: 'PATCH' }
  );
  return response.data;
}

export async function markAllMentorNotificationsRead(): Promise<{
  markedCount: number;
}> {
  const response = await apiClient<{ markedCount: number }>(
    '/mentor/notifications/read-all',
    { method: 'PATCH' }
  );
  return response.data;
}

export async function fetchMentorDefenseSchedule(): Promise<
  MentorDefenseRoomAssignment[]
> {
  const response = await apiClient<MentorDefenseRoomAssignment[]>(
    '/mentor/defense-schedule'
  );
  return response.data;
}

export async function saveMentorEvaluation(
  studentId: string,
  payload: {
    awardedScore: number;
    comment?: string;
    action: 'SAVE_DRAFT' | 'SUBMIT';
  }
): Promise<MentorEvaluationSummary> {
  const response = await apiClient<MentorEvaluationSummary>(
    `/mentor/evaluations/${encodeURIComponent(studentId)}`,
    {
      method: 'PUT',
      body: JSON.stringify(payload),
    }
  );
  return response.data;
}
