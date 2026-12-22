import { apiClient } from '@/lib/api-client';
import type {
  AddCertificationPayload,
  AddPrerequisiteCoursePayload,
  AddTechnicalSkillPayload,
  CapacitySelectionCriteriaDetail,
  UpdateAcademicEligibilityPayload,
  UpdateAllocationPreferencePayload,
  UpdateCertificationPayload,
  UpdatePrerequisiteCoursePayload,
  UpdateTechnicalSkillPayload,
  UpdateWorkModalityPayload,
} from '../types/criteria.types';

function criteriaBase(capacityId: string): string {
  return `/companies/me/capacities/${encodeURIComponent(capacityId)}/criteria`;
}

export async function getCapacitySelectionCriteria(
  capacityId: string
): Promise<CapacitySelectionCriteriaDetail> {
  const response = await apiClient<CapacitySelectionCriteriaDetail>(
    criteriaBase(capacityId)
  );
  return response.data;
}

export async function updateAcademicEligibility(
  capacityId: string,
  payload: UpdateAcademicEligibilityPayload
): Promise<CapacitySelectionCriteriaDetail> {
  const response = await apiClient<CapacitySelectionCriteriaDetail>(
    `${criteriaBase(capacityId)}/academic`,
    {
      method: 'PUT',
      body: JSON.stringify(payload),
    }
  );
  return response.data;
}

export async function addTechnicalSkill(
  capacityId: string,
  payload: AddTechnicalSkillPayload
): Promise<CapacitySelectionCriteriaDetail> {
  const response = await apiClient<CapacitySelectionCriteriaDetail>(
    `${criteriaBase(capacityId)}/skills`,
    {
      method: 'POST',
      body: JSON.stringify(payload),
    }
  );
  return response.data;
}

export async function updateTechnicalSkill(
  capacityId: string,
  skillId: string,
  payload: UpdateTechnicalSkillPayload
): Promise<CapacitySelectionCriteriaDetail> {
  const response = await apiClient<CapacitySelectionCriteriaDetail>(
    `${criteriaBase(capacityId)}/skills/${encodeURIComponent(skillId)}`,
    {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }
  );
  return response.data;
}

export async function removeTechnicalSkill(
  capacityId: string,
  skillId: string
): Promise<CapacitySelectionCriteriaDetail> {
  const response = await apiClient<CapacitySelectionCriteriaDetail>(
    `${criteriaBase(capacityId)}/skills/${encodeURIComponent(skillId)}`,
    { method: 'DELETE' }
  );
  return response.data;
}

export async function addCertification(
  capacityId: string,
  payload: AddCertificationPayload
): Promise<CapacitySelectionCriteriaDetail> {
  const response = await apiClient<CapacitySelectionCriteriaDetail>(
    `${criteriaBase(capacityId)}/certifications`,
    {
      method: 'POST',
      body: JSON.stringify(payload),
    }
  );
  return response.data;
}

export async function updateCertification(
  capacityId: string,
  certificationId: string,
  payload: UpdateCertificationPayload
): Promise<CapacitySelectionCriteriaDetail> {
  const response = await apiClient<CapacitySelectionCriteriaDetail>(
    `${criteriaBase(capacityId)}/certifications/${encodeURIComponent(certificationId)}`,
    {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }
  );
  return response.data;
}

export async function removeCertification(
  capacityId: string,
  certificationId: string
): Promise<CapacitySelectionCriteriaDetail> {
  const response = await apiClient<CapacitySelectionCriteriaDetail>(
    `${criteriaBase(capacityId)}/certifications/${encodeURIComponent(certificationId)}`,
    { method: 'DELETE' }
  );
  return response.data;
}

export async function addPrerequisiteCourse(
  capacityId: string,
  payload: AddPrerequisiteCoursePayload
): Promise<CapacitySelectionCriteriaDetail> {
  const response = await apiClient<CapacitySelectionCriteriaDetail>(
    `${criteriaBase(capacityId)}/courses`,
    {
      method: 'POST',
      body: JSON.stringify(payload),
    }
  );
  return response.data;
}

export async function updatePrerequisiteCourse(
  capacityId: string,
  courseId: string,
  payload: UpdatePrerequisiteCoursePayload
): Promise<CapacitySelectionCriteriaDetail> {
  const response = await apiClient<CapacitySelectionCriteriaDetail>(
    `${criteriaBase(capacityId)}/courses/${encodeURIComponent(courseId)}`,
    {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }
  );
  return response.data;
}

export async function removePrerequisiteCourse(
  capacityId: string,
  courseId: string
): Promise<CapacitySelectionCriteriaDetail> {
  const response = await apiClient<CapacitySelectionCriteriaDetail>(
    `${criteriaBase(capacityId)}/courses/${encodeURIComponent(courseId)}`,
    { method: 'DELETE' }
  );
  return response.data;
}

export async function updateWorkModality(
  capacityId: string,
  payload: UpdateWorkModalityPayload
): Promise<CapacitySelectionCriteriaDetail> {
  const response = await apiClient<CapacitySelectionCriteriaDetail>(
    `${criteriaBase(capacityId)}/work-modality`,
    {
      method: 'PUT',
      body: JSON.stringify(payload),
    }
  );
  return response.data;
}

export async function updateAllocationPreference(
  capacityId: string,
  payload: UpdateAllocationPreferencePayload
): Promise<CapacitySelectionCriteriaDetail> {
  const response = await apiClient<CapacitySelectionCriteriaDetail>(
    `${criteriaBase(capacityId)}/allocation-preference`,
    {
      method: 'PUT',
      body: JSON.stringify(payload),
    }
  );
  return response.data;
}
