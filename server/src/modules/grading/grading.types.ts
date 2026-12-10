import type { EvaluationStatus } from '@prisma/client';

export interface GradingWeightConfigDTO {
  id: string | null;
  academicYear: string | null;
  mentorWeight: number;
  defenseWeight: number;
  supervisorWeight: number;
  isActive: boolean;
  updatedAt: string | null;
}

export interface MentorEvaluationPlacementDTO {
  placementId: string;
  academicYear: string;
  student: {
    id: string;
    name: string;
    email: string;
    identifier: string;
  };
  companyName: string;
  evaluation: {
    id: string;
    awardedScore: number;
    maxScore: number;
    comment: string | null;
    status: EvaluationStatus;
    submittedAt: string | null;
  } | null;
}
