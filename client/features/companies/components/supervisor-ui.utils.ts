import type { UserStatus } from '@/types/auth.types';
import type { SupervisorServiceStatus } from '../types/supervisors.types';

export function serviceStatusVariant(
  status: SupervisorServiceStatus
): 'success' | 'destructive' {
  return status === 'ACTIVE' ? 'success' : 'destructive';
}

export function accountStatusVariant(
  status: UserStatus
): 'success' | 'warning' | 'outline' {
  if (status === 'ACTIVE') return 'success';
  if (status === 'INACTIVE') return 'warning';
  return 'outline';
}

export function accountStatusLabel(status: UserStatus): string {
  if (status === 'PENDING_PASSWORD_CHANGE') return 'Pending activation';
  return status.charAt(0) + status.slice(1).toLowerCase();
}
