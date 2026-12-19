import { apiClient, apiFetchBlob } from '@/lib/api-client';
import type { ApiErrorResponse, ApiResponse } from '@/types/api.types';
import type {
  CompanyRecommendationTemplateDTO,
  EligibleRecommendationStudentDTO,
  IssuedRecommendationLetterDTO,
  IssueRecommendationLetterPayload,
  RecommendationAssetKind,
  RecommendationWorkspaceDTO,
  UpdateRecommendationTemplatePayload,
} from '../types/recommendations.types';

const RAW_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'
).replace(/\/$/, '');

const API_BASE_URL = RAW_BASE_URL.endsWith('/api')
  ? RAW_BASE_URL
  : `${RAW_BASE_URL}/api`;

export async function getMyCompanyRecommendationTemplate(): Promise<CompanyRecommendationTemplateDTO> {
  const response = await apiClient<CompanyRecommendationTemplateDTO>(
    '/companies/me/recommendations/template'
  );
  return response.data;
}

export async function updateMyCompanyRecommendationTemplate(
  payload: UpdateRecommendationTemplatePayload
): Promise<CompanyRecommendationTemplateDTO> {
  const response = await apiClient<CompanyRecommendationTemplateDTO>(
    '/companies/me/recommendations/template',
    {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }
  );
  return response.data;
}

export async function uploadMyCompanyRecommendationAsset(
  assetKind: RecommendationAssetKind,
  file: File
): Promise<CompanyRecommendationTemplateDTO> {
  const body = await file.arrayBuffer();
  const contentType = file.type || 'application/octet-stream';

  const response = await fetch(
    `${API_BASE_URL}/companies/me/recommendations/assets/${encodeURIComponent(
      assetKind
    )}`,
    {
      method: 'POST',
      headers: {
        'Content-Type': contentType,
        'x-file-name': encodeURIComponent(file.name),
      },
      credentials: 'include',
      body,
    }
  );

  const json = await response.json();

  if (!response.ok) {
    const errorPayload = json as ApiErrorResponse;
    throw new Error(
      errorPayload.error?.message ||
        `Upload failed with status ${response.status}`
    );
  }

  return (json as ApiResponse<CompanyRecommendationTemplateDTO>).data;
}

export async function removeMyCompanyRecommendationAsset(
  assetKind: RecommendationAssetKind
): Promise<CompanyRecommendationTemplateDTO> {
  const response = await apiClient<CompanyRecommendationTemplateDTO>(
    `/companies/me/recommendations/assets/${encodeURIComponent(assetKind)}`,
    {
      method: 'DELETE',
    }
  );
  return response.data;
}

export async function listEligibleRecommendationStudents(): Promise<
  EligibleRecommendationStudentDTO[]
> {
  const response = await apiClient<EligibleRecommendationStudentDTO[]>(
    '/companies/me/recommendations/eligible-students'
  );
  return response.data;
}

export async function getCompanyRecommendationWorkspace(
  placementId: string
): Promise<RecommendationWorkspaceDTO> {
  const response = await apiClient<RecommendationWorkspaceDTO>(
    `/companies/me/recommendations/${encodeURIComponent(placementId)}`
  );
  return response.data;
}

export async function issueCompanyRecommendationLetter(
  placementId: string,
  payload: IssueRecommendationLetterPayload
): Promise<IssuedRecommendationLetterDTO> {
  const response = await apiClient<IssuedRecommendationLetterDTO>(
    `/companies/me/recommendations/${encodeURIComponent(placementId)}/issue`,
    {
      method: 'POST',
      body: JSON.stringify(payload),
    }
  );
  return response.data;
}

export async function downloadCompanyRecommendationPdf(
  placementId: string
): Promise<void> {
  const { blob, fileName } = await apiFetchBlob(
    `/companies/me/recommendations/${encodeURIComponent(placementId)}/download`
  );
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName ?? `SEIMS-Recommendation-${placementId}.pdf`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
