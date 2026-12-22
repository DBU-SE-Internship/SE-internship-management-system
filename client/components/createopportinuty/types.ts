export type InternshipType = 'ACADEMIC' | 'PAID';
export type OpportunityCreationAction = 'SAVE_DRAFT' | 'PUBLISH';

export interface CreateInternshipOpportunityPayload {
  title: string;
  description: string;
  internshipType: InternshipType;
  availablePositions: string[];
  academicYear: string;
  capacity: number;
  maleCapacity: number;
  femaleCapacity: number;
  minimumGpa: number | null;
  requiredSkills: string[];
  applicationDeadline: string;
  duration: string;
  location: string;
}

export interface CreateInternshipOpportunityFormState
  extends Omit<
    CreateInternshipOpportunityPayload,
    'maleCapacity' | 'femaleCapacity' | 'minimumGpa'
  > {
  maleCapacity: string;
  femaleCapacity: string;
  minimumGpa: string;
}

export interface UpdateInternshipOpportunityPayload {
  title: string;
  description: string;
  specialization: string;
  internshipType?: InternshipType;
  availablePositions?: string[];
  academicYear: string;
  capacity: number;
  maleCapacity?: number | null;
  femaleCapacity?: number | null;
  minimumGpa?: number | null;
  requiredSkills?: string[];
  applicationDeadline: string;
  duration: string;
  location: string;
}

export interface OpportunityFormErrors
  extends Partial<
    Record<
      | keyof CreateInternshipOpportunityFormState
      | keyof UpdateInternshipOpportunityPayload,
      string
    >
  > {
  capacity?: string;
}

export interface CreateInternshipOpportunityFormProps {
  companyName?: string;
  companyCity?: string | null;
  cancelHref: string;
  onSubmit: (
    payload: CreateInternshipOpportunityPayload,
    action: OpportunityCreationAction
  ) => Promise<{ title: string; status: string }>;
}
