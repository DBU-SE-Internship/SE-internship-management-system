import type { Role, UserStatus } from '@/types/auth.types';

export type DefensePanelRole = 'CHAIR' | 'MEMBER' | 'SECRETARY';
export type DefenseScheduleStatus =
  | 'SCHEDULED'
  | 'IN_PROGRESS'
  | 'EVALUATED'
  | 'ABSENT'
  | 'RESCHEDULED';

export interface EligibleEvaluator {
  id: string;
  name: string;
  email: string;
  identifier: string;
  role: Role;
  status: UserStatus;
  phoneNumber: string | null;
  accessExpiresAt: string | null;
  isExpired: boolean;
  assignedRoomsCount: number;
  createdAt: string;
}

export interface ProvisionedExternalEvaluator {
  id: string;
  name: string;
  email: string;
  identifier: string;
  role: Role;
  status: UserStatus;
  accessExpiresAt: string | null;
  temporaryPassword: string;
  createdAt: string;
}

export interface CreateExternalEvaluatorPayload {
  title: 'Dr' | 'Prof' | 'Mr' | 'Ms' | 'Mrs';
  firstName: string;
  middleName: string;
  lastName: string;
  email: string;
  phoneNumber?: string;
  accessExpiresAt?: string | null;
}

export interface UpdateEvaluatorLifecyclePayload {
  status?: UserStatus;
  accessExpiresAt?: string | null;
}

export interface DefensePanelMemberItem {
  id: string;
  userId: string;
  panelRole: DefensePanelRole;
  accessExpiresAt: string | null;
  user: {
    id: string;
    name: string;
    email: string;
    role: Role;
    status: UserStatus;
  };
}

export interface DefenseScheduleItem {
  id: string;
  studentId: string;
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
}

export interface DefenseRoomItem {
  id: string;
  name: string;
  buildingLocation: string;
  date: string;
  sessionWindow: string;
  createdAt: string;
  panelMembers: DefensePanelMemberItem[];
  schedules: DefenseScheduleItem[];
}

export interface CreateDefenseRoomPayload {
  name: string;
  buildingLocation: string;
  date: string;
  sessionWindow: string;
}

export interface AssignDefensePanelPayload {
  members: Array<{
    userId: string;
    panelRole: DefensePanelRole;
    accessExpiresAt?: string | null;
  }>;
}

export interface CreateDefenseSchedulePayload {
  roomId: string;
  studentId: string;
  projectTitle: string;
  scheduledStartTime: string;
  scheduledEndTime: string;
}

export interface DefenseRubricCriterion {
  id: string;
  name: string;
  description: string;
  maxScore: number;
  displayOrder: number;
  isActive: boolean;
}

export interface CreateRubricCriterionPayload {
  name: string;
  description: string;
  maxScore: number;
  displayOrder?: number;
}

export interface ConsolidatedDefenseScore {
  id: string;
  scheduleId: string;
  totalScore: number;
  remarks: string | null;
  isFinalized: boolean;
  submittedAt: string | null;
  evaluator: {
    id: string;
    name: string;
    email: string;
    role: Role;
  };
  student: {
    id: string;
    name: string;
    identifier: string;
  };
  room: {
    id: string;
    name: string;
    date: string;
  };
  projectTitle: string;
  scores: Array<{
    criterionId: string;
    criterionName: string;
    maxScore: number;
    score: number;
  }>;
}
