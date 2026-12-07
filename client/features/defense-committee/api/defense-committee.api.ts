import { apiClient } from '@/lib/api-client';
import type { ApiResponse } from '@/types/api.types';
import type {
  AssignedDefenseRoom,
  CandidateDeliverablesSummary,
  DefenseAccessSummary,
  DefenseAttendanceStatus,
  DefenseCandidateSchedule,
  DefenseRubricCriterion,
  SubmitEvaluationPayload,
} from '../types/defense-committee.types';

export async function fetchDefenseAccess(): Promise<DefenseAccessSummary> {
  const res = await apiClient<DefenseAccessSummary>('/defense-committee/access');
  return res.data;
}

export async function fetchAssignedDefenseRooms(): Promise<AssignedDefenseRoom[]> {
  const res = await apiClient<AssignedDefenseRoom[]>('/defense-committee/rooms');
  return res.data;
}

export async function fetchDefenseSchedules(filters?: {
  date?: string;
  status?: string;
  search?: string;
}): Promise<DefenseCandidateSchedule[]> {
  const params = new URLSearchParams();
  if (filters?.date) params.set('date', filters.date);
  if (filters?.status) params.set('status', filters.status);
  if (filters?.search) params.set('search', filters.search);
  const qs = params.toString();
  const res = await apiClient<DefenseCandidateSchedule[]>(
    `/defense-committee/schedules${qs ? `?${qs}` : ''}`
  );
  return res.data;
}

export async function fetchScheduleDeliverables(
  scheduleId: string
): Promise<CandidateDeliverablesSummary> {
  const res = await apiClient<CandidateDeliverablesSummary>(
    `/defense-committee/schedules/${scheduleId}/deliverables`
  );
  return res.data;
}

export async function updateCandidateAttendance(
  scheduleId: string,
  attendanceStatus: DefenseAttendanceStatus
): Promise<ApiResponse<{ id: string; status: string }>> {
  return apiClient(`/defense-committee/schedules/${scheduleId}/attendance`, {
    method: 'PATCH',
    body: JSON.stringify({ attendanceStatus }),
  });
}

export async function fetchActiveDefenseRubric(): Promise<
  DefenseRubricCriterion[]
> {
  const res = await apiClient<DefenseRubricCriterion[]>(
    '/defense-committee/rubric'
  );
  return res.data;
}

export async function submitDefenseEvaluation(
  scheduleId: string,
  payload: SubmitEvaluationPayload
): Promise<
  ApiResponse<{
    id: string;
    scheduleId: string;
    totalScore: number;
    isFinalized: boolean;
    submittedAt: string | null;
  }>
> {
  return apiClient(`/defense-committee/schedules/${scheduleId}/evaluation`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}
