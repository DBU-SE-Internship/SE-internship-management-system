import { apiClient } from '@/lib/api-client';
import type {
  ProvisionedCompanyResult,
  ProvisionedUserResult,
  RegisterCompanyDTO,
  RegisterMentorDTO,
  RegisterStudentDTO,
} from '../types/department-head.types';

export async function provisionStudent(
  dto: RegisterStudentDTO
): Promise<ProvisionedUserResult> {
  const response = await apiClient<ProvisionedUserResult>('/users/students', {
    method: 'POST',
    body: JSON.stringify({
      ...dto,
      cgpa: Number(dto.cgpa),
    }),
  });
  return response.data;
}

export async function provisionMentor(
  dto: RegisterMentorDTO
): Promise<ProvisionedUserResult> {
  const response = await apiClient<ProvisionedUserResult>('/users/mentors', {
    method: 'POST',
    body: JSON.stringify(dto),
  });
  return response.data;
}

export async function provisionCompany(
  dto: RegisterCompanyDTO
): Promise<ProvisionedCompanyResult> {
  const response = await apiClient<ProvisionedCompanyResult>('/users/companies', {
    method: 'POST',
    body: JSON.stringify(dto),
  });
  return response.data;
}
