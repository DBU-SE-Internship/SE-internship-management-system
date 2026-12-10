import { z } from 'zod';
import type {
  PlacementRunExecutionStatus,
  PlacementRunReviewStatus,
} from '../types/placement-management.types';
import { AppError } from '../../../shared/utils/AppError';
import { placementMatchingStoredResultSchema } from './placement-matching.validation';

const finalizedPlacementReferenceSchema = z.object({
  applicationId: z.string().min(1),
  placementId: z.string().min(1),
  startDate: z.string().datetime(),
  endDate: z.string().datetime(),
});

const finalizedResultsSchema = z.object({
  matchingResult: placementMatchingStoredResultSchema,
  finalizedAt: z.string().datetime(),
  placements: z.array(finalizedPlacementReferenceSchema),
});

export type ParsedFinalizedResults = z.infer<typeof finalizedResultsSchema>;

export interface PlacementRunReversalState {
  academicYear: string;
  status: PlacementRunExecutionStatus;
  reviewStatus: PlacementRunReviewStatus;
  finalizedAt: Date | null;
  finalizedById: string | null;
}

export interface ReversalPlacementRecord {
  id: string;
  studentId: string;
  companyId: string;
  capacityId: string | null;
  applicationId: string | null;
  academicYear: string;
  startDate: Date;
  endDate: Date;
  status: 'ASSIGNED' | 'ACTIVE' | 'COMPLETED' | 'TERMINATED';
  assignedById: string;
}

export interface ReversalApplicationLink {
  id: string;
  studentId: string;
  applicationId: string | null;
}

export interface PlacementRunReversalPlan {
  placementIdsToTerminate: string[];
  capacitySlotsToRestore: Map<string, number>;
}

export function applicationIdForFinalizedPlacement(
  applicationId: string,
  applicationIdsWithHistory: ReadonlySet<string>
): string | null {
  return applicationIdsWithHistory.has(applicationId) ? null : applicationId;
}

export function parseFinalizedResults(value: unknown): ParsedFinalizedResults {
  const parsed = finalizedResultsSchema.safeParse(value);
  if (!parsed.success) {
    throw new AppError(
      'Finalized placement data is missing or invalid; the run cannot be reversed safely.',
      409,
      'CONFLICT'
    );
  }
  return parsed.data;
}

export function buildPlacementRunReversalPlan(
  run: PlacementRunReversalState,
  finalizedResults: ParsedFinalizedResults,
  placementRecords: ReversalPlacementRecord[],
  applicationLinks: ReversalApplicationLink[]
): PlacementRunReversalPlan {
  if (
    run.status !== 'FINALIZED' ||
    run.reviewStatus !== 'APPROVED' ||
    !run.finalizedAt ||
    !run.finalizedById
  ) {
    throw new AppError(
      'Only a finalized, approved placement run can be reversed.',
      409,
      'CONFLICT'
    );
  }
  if (
    finalizedResults.matchingResult.academicYear !== run.academicYear ||
    finalizedResults.finalizedAt !== run.finalizedAt.toISOString()
  ) {
    throw new AppError(
      'Finalized placement data does not match the placement run.',
      409,
      'CONFLICT'
    );
  }

  const allocatedApplications =
    finalizedResults.matchingResult.applications.filter(
      (application) =>
        application.eligibility.status === 'ELIGIBLE' &&
        application.allocation.status === 'ALLOCATED' &&
        application.allocation.selected
    );
  const applicationById = new Map(
    allocatedApplications.map((application) => [
      application.applicationId,
      application,
    ])
  );
  const referenceByPlacementId = new Map(
    finalizedResults.placements.map((reference) => [
      reference.placementId,
      reference,
    ])
  );
  const referenceByApplicationId = new Map(
    finalizedResults.placements.map((reference) => [
      reference.applicationId,
      reference,
    ])
  );

  if (
    applicationById.size !== allocatedApplications.length ||
    referenceByPlacementId.size !== finalizedResults.placements.length ||
    referenceByApplicationId.size !== finalizedResults.placements.length ||
    allocatedApplications.length !== finalizedResults.placements.length ||
    placementRecords.length !== finalizedResults.placements.length
  ) {
    throw new AppError(
      'Finalized placement references are incomplete or duplicated; the run cannot be reversed safely.',
      409,
      'CONFLICT'
    );
  }

  const placementById = new Map(
    placementRecords.map((placement) => [placement.id, placement])
  );

  const studentIds = new Set<string>();
  const placementIdsToTerminate: string[] = [];
  const capacitySlotsToRestore = new Map<string, number>();

  for (const reference of finalizedResults.placements) {
    const application = applicationById.get(reference.applicationId);
    const placement = placementById.get(reference.placementId);
    const opportunity = application?.opportunity;
    if (
      !application ||
      !placement ||
      !opportunity ||
      opportunity.academicYear !== run.academicYear ||
      opportunity.capacityId !== placement.capacityId ||
      opportunity.companyId !== placement.companyId ||
      application.student.userId !== placement.studentId ||
      placement.academicYear !== run.academicYear ||
      placement.assignedById !== run.finalizedById ||
      placement.startDate.toISOString() !== reference.startDate ||
      placement.endDate.toISOString() !== reference.endDate ||
      (placement.applicationId !== reference.applicationId &&
        placement.applicationId !== null)
    ) {
      throw new AppError(
        'A placement no longer matches its finalized run record; the run cannot be reversed safely.',
        409,
        'CONFLICT'
      );
    }

    if (placement.applicationId === null) {
      if (
        !applicationLinks.some(
          (link) =>
            link.applicationId === reference.applicationId &&
            link.studentId === application.student.userId &&
            link.id !== placement.id
        )
      ) {
        throw new AppError(
          'A placement has no application link or matching historical application record; the run cannot be reversed safely.',
          409,
          'CONFLICT'
        );
      }
    }

    if (studentIds.has(placement.studentId)) {
      throw new AppError(
        'The finalized run contains more than one placement for a student; the run cannot be reversed safely.',
        409,
        'CONFLICT'
      );
    }
    studentIds.add(placement.studentId);

    if (placement.status === 'COMPLETED') {
      throw new AppError(
        'A placement created by this run is already completed; the run cannot be reversed safely.',
        409,
        'CONFLICT'
      );
    }
    if (placement.status === 'TERMINATED') continue;

    placementIdsToTerminate.push(placement.id);
    if (!placement.capacityId) {
      throw new AppError(
        'A placement created by this run is missing its capacity; the run cannot be reversed safely.',
        409,
        'CONFLICT'
      );
    }
    capacitySlotsToRestore.set(
      placement.capacityId,
      (capacitySlotsToRestore.get(placement.capacityId) ?? 0) + 1
    );
  }

  return { placementIdsToTerminate, capacitySlotsToRestore };
}
