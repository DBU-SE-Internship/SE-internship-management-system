import { Prisma } from '@prisma/client';
import { prisma } from '../../../config/prisma';
import { PORTAL_TYPES, ROLES } from '../../../shared/constants/roles';
import { GLOBAL_APPLICATION_CYCLE_SETTING_ID } from '../../../shared/utils/internship-application-cycle';
import { AppError } from '../../../shared/utils/AppError';
import type { InternshipApplicationCycleDTO } from '../types/application-cycle.types';
import type { UpdateInternshipApplicationCycleDTO } from '../validations/application-cycle.validation';

async function getCurrentStudentBatches(
  transaction: Prisma.TransactionClient | typeof prisma
): Promise<string[]> {
  const profiles = await transaction.studentProfile.findMany({
    where: {
      user: {
        is: {
          role: ROLES.STUDENT,
          portalType: PORTAL_TYPES.INSIDER,
        },
      },
    },
    select: { batch: true },
    distinct: ['batch'],
    orderBy: { batch: 'asc' },
  });
  return profiles.map(({ batch }) => batch);
}

export async function getInternshipApplicationCycleSettings(): Promise<InternshipApplicationCycleDTO> {
  const [setting, currentBatches] = await Promise.all([
    prisma.internshipApplicationCycleSetting.findUnique({
      where: { id: GLOBAL_APPLICATION_CYCLE_SETTING_ID },
      select: { isOpen: true, eligibleBatches: true },
    }),
    getCurrentStudentBatches(prisma),
  ]);
  const eligibleBatches = setting?.eligibleBatches ?? [];
  const availableBatches = Array.from(
    new Set([...currentBatches, ...eligibleBatches])
  ).sort((left, right) => left.localeCompare(right));
  const pendingApplicationsByBatch = await Promise.all(
    availableBatches.map(async (batch) => ({
      batch,
      count: await prisma.internshipApplication.count({
        where: {
          status: { in: ['PENDING', 'APPROVED'] },
          student: {
            is: {
              studentProfile: { is: { batch } },
            },
          },
        },
      }),
    }))
  );

  return {
    isOpen: setting?.isOpen ?? false,
    eligibleBatches,
    availableBatches,
    pendingApplicationsByBatch,
  };
}

export async function updateInternshipApplicationCycleSettings(
  input: UpdateInternshipApplicationCycleDTO
): Promise<InternshipApplicationCycleDTO> {
  await prisma.$transaction(async (transaction) => {
    const [existing, currentBatches] = await Promise.all([
      transaction.internshipApplicationCycleSetting.findUnique({
        where: { id: GLOBAL_APPLICATION_CYCLE_SETTING_ID },
        select: { eligibleBatches: true },
      }),
      getCurrentStudentBatches(transaction),
    ]);
    const validBatches = new Set([
      ...currentBatches,
      ...(existing?.eligibleBatches ?? []),
    ]);
    const unknownBatches = input.eligibleBatches.filter(
      (batch) => !validBatches.has(batch)
    );
    if (unknownBatches.length > 0) {
      throw new AppError(
        'One or more selected batches are not present in current student records.',
        400,
        'VALIDATION_ERROR'
      );
    }

    await transaction.internshipApplicationCycleSetting.upsert({
      where: { id: GLOBAL_APPLICATION_CYCLE_SETTING_ID },
      create: {
        id: GLOBAL_APPLICATION_CYCLE_SETTING_ID,
        isOpen: input.isOpen,
        eligibleBatches: input.eligibleBatches,
      },
      update: {
        isOpen: input.isOpen,
        eligibleBatches: input.eligibleBatches,
      },
    });
  });

  return getInternshipApplicationCycleSettings();
}
