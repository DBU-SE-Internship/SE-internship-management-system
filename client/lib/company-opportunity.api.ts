import { apiClient } from '@/lib/api-client';
import type {
  CreateInternshipOpportunityPayload,
  OpportunityCreationAction,
} from '@/components/createopportinuty/types';

export interface CreatedCompanyOpportunity {
  title: string;
  status: string;
}

export async function createCompanyOpportunity(
  companyId: string,
  payload: CreateInternshipOpportunityPayload,
  action: OpportunityCreationAction
): Promise<CreatedCompanyOpportunity> {
  const response = await apiClient<CreatedCompanyOpportunity>(
    `/companies/${encodeURIComponent(companyId)}/opportunities`,
    {
      method: 'POST',
      body: JSON.stringify({ ...payload, action }),
    }
  );
  return response.data;
}
