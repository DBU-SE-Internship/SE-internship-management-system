export const ROLES = {
  DEPARTMENT_HEAD: 'DEPARTMENT_HEAD',
  STUDENT: 'STUDENT',
  MENTOR: 'MENTOR',
  COMPANY_REP: 'COMPANY_REP',
  SUPERVISOR: 'SUPERVISOR',
  DEFENSE_COMMITTEE: 'DEFENSE_COMMITTEE',
} as const;

export type Role = (typeof ROLES)[keyof typeof ROLES];

export const PORTAL_TYPES = {
  INSIDER: 'INSIDER',
  OUTSIDER: 'OUTSIDER',
} as const;

export type PortalType = (typeof PORTAL_TYPES)[keyof typeof PORTAL_TYPES];

export const USER_STATUSES = {
  ACTIVE: 'ACTIVE',
  INACTIVE: 'INACTIVE',
  PENDING_PASSWORD_CHANGE: 'PENDING_PASSWORD_CHANGE',
} as const;

export type UserStatus = (typeof USER_STATUSES)[keyof typeof USER_STATUSES];

export const INSIDER_ROLES: readonly Role[] = [
  ROLES.DEPARTMENT_HEAD,
  ROLES.STUDENT,
  ROLES.MENTOR,
  ROLES.DEFENSE_COMMITTEE,
];

export const OUTSIDER_ROLES: readonly Role[] = [
  ROLES.COMPANY_REP,
  ROLES.SUPERVISOR,
];
