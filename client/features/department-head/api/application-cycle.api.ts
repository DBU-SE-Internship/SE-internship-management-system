import { apiClient } from '@/lib/api-client';
import type { InternshipApplicationCycleSettings } from '../types/application-cycle.types';

export async function fetchInternshipApplicationCycleSettings(): Promise<InternshipApplicationCycleSettings> {
  const response = await apiClient<InternshipApplicationCycleSettings>(
    '/department-head/application-cycle'
  );
  return response.data;
}

export async function saveInternshipApplicationCycleSettings(input: {
  isOpen: boolean;
  eligibleBatches: string[];
}): Promise<InternshipApplicationCycleSettings> {
  const response = await apiClient<InternshipApplicationCycleSettings>(
    '/department-head/application-cycle',
    {
      method: 'PUT',
      body: JSON.stringify(input),
    }
  );
  return response.data;
}
