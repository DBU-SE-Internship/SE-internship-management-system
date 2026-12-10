import type { AppealStatus } from '@prisma/client';

export function canTransitionAppealStatus(
  current: AppealStatus,
  next: 'UNDER_REVIEW' | 'RESOLVED' | 'DISMISSED'
): boolean {
  if (current === 'OPEN') {
    return true;
  }

  return (
    current === 'UNDER_REVIEW' &&
    (next === 'RESOLVED' || next === 'DISMISSED')
  );
}
