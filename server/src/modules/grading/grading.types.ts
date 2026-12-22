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

export interface DepartmentalConsolidationItemDTO {
  placementId: string;
  academicYear: string;
  student: {
    id: string;
    name: string;
    email: string;
    identifier: string;
  };
  companyName: string;
  mentorName: string | null;
  supervisorName: string | null;
  readiness: {
    supervisorReady: boolean;
    mentorReady: boolean;
    defenseReady: boolean;
    allReady: boolean;
  };
  rawScores: {
    supervisorAwarded: number | null;
    supervisorMax: number | null;
    mentorAwarded: number | null;
    mentorMax: number | null;
    defenseAverage: number | null;
    defenseMax: number | null;
    defenseEvaluatorsCount: number;
  };
  departmentalGrade: {
    id: string;
    supervisorScore: number | null;
    supervisorMaxScore: number | null;
    mentorScore: number | null;
    mentorMaxScore: number | null;
    defenseScore: number | null;
    defenseMaxScore: number | null;
    totalScore: number;
    totalMaxScore: number;
    letterGrade: string | null;
    remarks: string | null;
    isPublished: boolean;
    publishedAt: string | null;
  } | null;
}
