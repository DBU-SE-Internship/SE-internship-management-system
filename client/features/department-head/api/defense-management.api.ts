import { apiClient } from '@/lib/api-client';
import type { ApiResponse } from '@/types/api.types';
import type {
  AssignDefensePanelPayload,
  ConsolidatedDefenseScore,
  CreateDefenseRoomPayload,
  CreateDefenseSchedulePayload,
  CreateExternalEvaluatorPayload,
  CreateRubricCriterionPayload,
  DefenseRoomItem,
  DefenseRubricCriterion,
  EligibleEvaluator,
  ProvisionedExternalEvaluator,
  UpdateEvaluatorLifecyclePayload,
} from '../types/defense-management.types';

export async function fetchEligibleEvaluators(): Promise<EligibleEvaluator[]> {
  const res = await apiClient<EligibleEvaluator[]>(
    '/department-head/defense-committee/members'
  );
  return res.data;
}

export async function createExternalEvaluator(
  payload: CreateExternalEvaluatorPayload
): Promise<ApiResponse<ProvisionedExternalEvaluator>> {
  return apiClient<ProvisionedExternalEvaluator>(
    '/department-head/defense-committee/members',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    }
  );
}

export async function updateEvaluatorLifecycle(
  userId: string,
  payload: UpdateEvaluatorLifecyclePayload
): Promise<ApiResponse<{ id: string; status: string; accessExpiresAt: string | null }>> {
  return apiClient(`/department-head/defense-committee/members/${userId}/lifecycle`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export async function fetchDefenseRooms(): Promise<DefenseRoomItem[]> {
  const res = await apiClient<DefenseRoomItem[]>('/department-head/defense-rooms');
  return res.data;
}

export async function createDefenseRoom(
  payload: CreateDefenseRoomPayload
): Promise<ApiResponse<DefenseRoomItem>> {
  return apiClient<DefenseRoomItem>('/department-head/defense-rooms', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function assignDefensePanel(
  roomId: string,
  payload: AssignDefensePanelPayload
): Promise<ApiResponse<DefenseRoomItem>> {
  return apiClient<DefenseRoomItem>(`/department-head/defense-rooms/${roomId}/panel`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export async function createDefenseSchedule(
  payload: CreateDefenseSchedulePayload
): Promise<ApiResponse<unknown>> {
  return apiClient('/department-head/defense-schedules', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function fetchDefenseRubric(): Promise<DefenseRubricCriterion[]> {
  const res = await apiClient<DefenseRubricCriterion[]>('/department-head/defense-rubric');
  return res.data;
}

export async function createRubricCriterion(
  payload: CreateRubricCriterionPayload
): Promise<ApiResponse<DefenseRubricCriterion>> {
  return apiClient<DefenseRubricCriterion>('/department-head/defense-rubric', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function toggleRubricCriterion(
  criterionId: string,
  isActive: boolean
): Promise<ApiResponse<DefenseRubricCriterion>> {
  return apiClient<DefenseRubricCriterion>(
    `/department-head/defense-rubric/${criterionId}`,
    {
      method: 'PATCH',
      body: JSON.stringify({ isActive }),
    }
  );
}

export async function fetchConsolidatedDefenseScores(): Promise<
  ConsolidatedDefenseScore[]
> {
  const res = await apiClient<ConsolidatedDefenseScore[]>(
    '/department-head/defense-scores'
  );
  return res.data;
}

export async function unlockDefenseEvaluation(
  evaluationId: string
): Promise<ApiResponse<{ id: string; isFinalized: boolean }>> {
  return apiClient(`/department-head/defense-scores/${evaluationId}/unlock`, {
    method: 'PATCH',
  });
}
