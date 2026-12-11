import type { Prisma } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { AppError } from './AppError';

export const GLOBAL_APPLICATION_CYCLE_SETTING_ID = 'global';

type ApplicationCycleClient = Pick<
  Prisma.TransactionClient,
  'internshipApplicationCycleSetting' | 'studentProfile'
>;

export interface StudentApplicationCycleAccess {
  isOpen: boolean;
  batchEligible: boolean;
  canAccessOpportunities: boolean;
}

export function canStudentAccessApplicationCycle(
  isOpen: boolean,
  studentBatch: string | null,
  eligibleBatches: readonly string[]
): boolean {
  return Boolean(
    isOpen && studentBatch && eligibleBatches.includes(studentBatch)
  );
}

export async function getStudentApplicationCycleAccess(
  studentUserId: string,
  client: ApplicationCycleClient = prisma
): Promise<StudentApplicationCycleAccess> {
  const [setting, profile] = await Promise.all([
    client.internshipApplicationCycleSetting.findUnique({
      where: { id: GLOBAL_APPLICATION_CYCLE_SETTING_ID },
      select: { isOpen: true, eligibleBatches: true },
    }),
    client.studentProfile.findUnique({
      where: { userId: studentUserId },
      select: { batch: true },
    }),
  ]);
  const isOpen = setting?.isOpen ?? false;
  const batchEligible = canStudentAccessApplicationCycle(
    isOpen,
    profile?.batch ?? null,
    setting?.eligibleBatches ?? []
  );

  return {
    isOpen,
    batchEligible,
    canAccessOpportunities: batchEligible,
  };
}

export async function assertStudentCanAccessApplicationCycle(
  studentUserId: string,
  client: ApplicationCycleClient = prisma
): Promise<StudentApplicationCycleAccess> {
  const access = await getStudentApplicationCycleAccess(studentUserId, client);
  if (!access.isOpen) {
    throw new AppError(
      'The internship application cycle is currently closed.',
      403,
      'FORBIDDEN'
    );
  }
  if (!access.batchEligible) {
    throw new AppError(
      'Your student batch is not eligible for the current internship application cycle.',
      403,
      'FORBIDDEN'
    );
  }
  return access;
}
