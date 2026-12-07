import type { DefensePanelRole, DefenseScheduleStatus } from '@prisma/client';

export interface DefenseAccessSummary {
  hasAccess: boolean;
  activeRoomCount: number;
}

export interface AssignedDefenseRoom {
  id: string;
  name: string;
  buildingLocation: string;
  date: string;
  sessionWindow: string;
  myPanelRole: DefensePanelRole;
  myAccessExpiresAt: string | null;
  candidateCount: number;
  panelMembers: Array<{
    userId: string;
    name: string;
    email: string;
    panelRole: DefensePanelRole;
  }>;
}

export interface DefenseCandidateSchedule {
  id: string;
  roomId: string;
  roomName: string;
  buildingLocation: string;
  projectTitle: string;
  scheduledStartTime: string;
  scheduledEndTime: string;
  status: DefenseScheduleStatus;
  student: {
    id: string;
    name: string;
    email: string;
    identifier: string;
  };
  companyName: string | null;
  mentorName: string | null;
  myEvaluation: {
    id: string;
    totalScore: number;
    remarks: string | null;
    isFinalized: boolean;
    submittedAt: string | null;
    scores: Array<{
      criterionId: string;
      score: number;
    }>;
  } | null;
}

export interface CandidateDeliverablesSummary {
  scheduleId: string;
  projectTitle: string;
  status: DefenseScheduleStatus;
  student: {
    id: string;
    name: string;
    email: string;
    identifier: string;
  };
  companyName: string | null;
  mentorName: string | null;
  supervisorName: string | null;
  deliverablesComplete: boolean;
  supervisorFinalReport: {
    status: string;
    submittedAt: string | null;
    completionSummary: string;
    recommendation: string | null;
  } | null;
  supervisorEvaluationsCount: number;
}
