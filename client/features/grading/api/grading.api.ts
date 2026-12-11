import { apiClient } from '@/lib/api-client';
import type { ApiResponse } from '@/types/api.types';
import type {
  DepartmentalConsolidationItem,
  GradingWeightConfig,
  MentorEvaluationPlacement,
  UpdateGradingWeightsPayload,
  UpsertMentorEvaluationPayload,
} from '../types/grading.types';

export async function fetchGradingWeights(
  academicYear?: string
): Promise<GradingWeightConfig> {
  const qs = academicYear
    ? `?academicYear=${encodeURIComponent(academicYear)}`
    : '';
  const res = await apiClient<GradingWeightConfig>(`/grading/weights${qs}`);
  return res.data;
}

export async function updateGradingWeights(
  payload: UpdateGradingWeightsPayload
): Promise<ApiResponse<GradingWeightConfig>> {
  return apiClient<GradingWeightConfig>('/grading/weights', {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export async function fetchMentorEvaluations(): Promise<
  MentorEvaluationPlacement[]
> {
  const res = await apiClient<MentorEvaluationPlacement[]>(
    '/grading/mentor/evaluations'
  );
  return res.data;
}

export async function upsertMentorEvaluation(
  placementId: string,
  payload: UpsertMentorEvaluationPayload
): Promise<ApiResponse<unknown>> {
  return apiClient(`/grading/mentor/evaluations/${placementId}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export async function fetchDepartmentalConsolidation(): Promise<
  DepartmentalConsolidationItem[]
> {
  const res = await apiClient<DepartmentalConsolidationItem[]>(
    '/grading/departmental'
  );
  return res.data;
}

export async function calculateDepartmentalGrade(
  placementId: string,
  remarks?: string
): Promise<ApiResponse<unknown>> {
  return apiClient(`/grading/departmental/${placementId}/calculate`, {
    method: 'POST',
    body: JSON.stringify({ remarks }),
  });
}

export async function publishDepartmentalGrade(
  gradeId: string
): Promise<ApiResponse<{ id: string; isPublished: boolean }>> {
  return apiClient(`/grading/departmental/${gradeId}/publish`, {
    method: 'PATCH',
  });
}

export async function unpublishDepartmentalGrade(
  gradeId: string
): Promise<ApiResponse<{ id: string; isPublished: boolean }>> {
  return apiClient(`/grading/departmental/${gradeId}/unpublish`, {
    method: 'PATCH',
  });
}
