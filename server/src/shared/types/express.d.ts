import type { PortalType, Role, UserStatus } from '../constants/roles';

export interface AuthenticatedUser {
  id: string;
  name: string;
  email: string;
  identifier: string;
  role: Role;
  portalType: PortalType;
  status: UserStatus;
  companyId?: string | null;
  phoneNumber?: string | null;
}

export interface ActiveSession {
  id: string;
  token: string;
  expiresAt: Date;
  userId: string;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
      session?: ActiveSession;
    }
  }
}

export {};
