import { Prisma } from '@prisma/client';
import { prisma } from '../../../config/prisma';
import { PORTAL_TYPES, ROLES } from '../../../shared/constants/roles';
import { GLOBAL_APPLICATION_CYCLE_SETTING_ID } from '../../../shared/utils/internship-application-cycle';
import { AppError } from '../../../shared/utils/AppError';
import {
  compareBatches,
  getEthiopianCalendarYear,
  selectDefaultBatch,
} from './dashboard-analytics.utils';
import { placementMatchingStoredResultSchema } from './placement-matching.validation';
import type {
  DashboardApplicationStatus,
  DashboardCompanyParticipation,
  DashboardMentorWorkload,
  DashboardMonthlyApplicationCount,
  DashboardPlacementStatus,
  DashboardStatusCount,
  DepartmentHeadBatchAnalytics,
  DepartmentHeadDashboardAnalyticsResponse,
} from '../types/dashboard-analytics.types';

const APPLICATION_STATUSES: DashboardApplicationStatus[] = [
  'PENDING',
  'APPROVED',
  'REJECTED',
  'WITHDRAWN',
];
const PLACEMENT_STATUSES: DashboardPlacementStatus[] = [
  'ASSIGNED',
  'ACTIVE',
  'COMPLETED',
  'TERMINATED',
];
const PLACED_STATUSES: DashboardPlacementStatus[] = [
  'ASSIGNED',
  'ACTIVE',
  'COMPLETED',
];

interface MutableCompanyParticipation {
  companyId: string;
  companyName: string;
  studentIds: Set<string>;
  capacityIds: Set<string>;
  applicationCount: number;
  placementCount: number;
}

interface MutableMentorWorkload {
  mentorId: string;
  mentorName: string;
  studentIds: Set<string>;
  activeStudentIds: Set<string>;
  assignmentCount: number;
}

function studentUserWhere(batch: string): Prisma.UserWhereInput {
  return {
    role: ROLES.STUDENT,
    portalType: PORTAL_TYPES.INSIDER,
    studentProfile: { is: { batch } },
  };
}

function incrementStatusCount<TStatus extends string>(
  counts: Map<TStatus, number>,
  status: TStatus
): void {
  counts.set(status, (counts.get(status) ?? 0) + 1);
}

function getMonthKey(date: Date): string {
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`;
}

function buildMonthlyApplicationCounts(
  dates: Date[]
): DashboardMonthlyApplicationCount[] {
  const countsByMonth = new Map<string, number>();
  for (const date of dates) {
    const month = getMonthKey(date);
    countsByMonth.set(month, (countsByMonth.get(month) ?? 0) + 1);
  }

  const populatedMonths = [...countsByMonth.keys()].sort();
  if (populatedMonths.length === 0) return [];

  const firstPopulatedMonth = populatedMonths[0];
  const lastPopulatedMonth = populatedMonths[populatedMonths.length - 1];
  const [firstYear, firstMonth] = firstPopulatedMonth.split('-').map(Number);
  const [lastYear, lastMonth] = lastPopulatedMonth.split('-').map(Number);
  const monthDifference =
    (lastYear - firstYear) * 12 + lastMonth - firstMonth;
  const firstVisibleMonth = new Date(
    Date.UTC(
      lastYear,
      lastMonth - 1 - Math.min(monthDifference, 11),
      1
    )
  );
  const visibleMonthCount = Math.min(monthDifference + 1, 12);

  return Array.from({ length: visibleMonthCount }, (_, index) => {
    const date = new Date(
      Date.UTC(
        firstVisibleMonth.getUTCFullYear(),
        firstVisibleMonth.getUTCMonth() + index,
        1
      )
    );
    const month = getMonthKey(date);
    return { month, count: countsByMonth.get(month) ?? 0 };
  });
}

function countAwaitingManualReviewStudents(
  pendingRunResults: Prisma.JsonValue[],
  batch: string
): number {
  const allocatedStudentIds = new Set<string>();
  const manualReviewStudentIds = new Set<string>();

  for (const provisionalResults of pendingRunResults) {
    const parsed =
      placementMatchingStoredResultSchema.safeParse(provisionalResults);
    if (!parsed.success) {
      throw new AppError(
        'A pending placement run contains invalid stored results, so manual-review statistics cannot be calculated.',
        500,
        'INTERNAL_SERVER_ERROR'
      );
    }

    for (const application of parsed.data.applications) {
      if (application.student.batch !== batch) continue;

      const studentId = application.student.userId;
      if (
        application.eligibility.status === 'ELIGIBLE' &&
        application.allocation.status === 'ALLOCATED' &&
        application.allocation.selected
      ) {
        allocatedStudentIds.add(studentId);
      } else if (
        application.eligibility.status === 'MANUAL_REVIEW' ||
        application.allocation.status === 'MANUAL_REVIEW'
      ) {
        manualReviewStudentIds.add(studentId);
      }
    }
  }

  for (const studentId of allocatedStudentIds) {
    manualReviewStudentIds.delete(studentId);
  }
  return manualReviewStudentIds.size;
}

async function getBatchAnalytics(
  transaction: Prisma.TransactionClient,
  batch: string
): Promise<DepartmentHeadBatchAnalytics> {
  const student = studentUserWhere(batch);
  const [registeredStudents, placements, applications, assignments, pendingRuns] =
    await Promise.all([
      transaction.studentProfile.count({
        where: {
          batch,
          user: {
            is: { role: ROLES.STUDENT, portalType: PORTAL_TYPES.INSIDER },
          },
        },
      }),
      transaction.placement.findMany({
        where: { student: { is: student } },
        select: {
          studentId: true,
          status: true,
          companyId: true,
          capacityId: true,
          company: { select: { name: true } },
        },
      }),
      transaction.internshipApplication.findMany({
        where: { student: { is: student } },
        select: {
          studentId: true,
          status: true,
          createdAt: true,
          capacity: {
            select: {
              id: true,
              companyId: true,
              company: { select: { name: true } },
            },
          },
        },
      }),
      transaction.studentMentorAssignment.findMany({
        where: { student: { is: student } },
        select: {
          studentId: true,
          status: true,
          mentorId: true,
          mentor: { select: { name: true } },
        },
      }),
      transaction.placementRun.findMany({
        where: { status: 'COMPLETED', reviewStatus: 'PENDING' },
        select: { provisionalResults: true },
      }),
    ]);

  const applicationCounts = new Map(
    APPLICATION_STATUSES.map((status) => [status, 0])
  );
  const companyParticipation = new Map<string, MutableCompanyParticipation>();
  const associatedCapacityIds = new Set<string>();
  const applicationDates: Date[] = [];

  const getCompany = (
    companyId: string,
    companyName: string
  ): MutableCompanyParticipation => {
    const existing = companyParticipation.get(companyId);
    if (existing) return existing;
    const company: MutableCompanyParticipation = {
      companyId,
      companyName,
      studentIds: new Set<string>(),
      capacityIds: new Set<string>(),
      applicationCount: 0,
      placementCount: 0,
    };
    companyParticipation.set(companyId, company);
    return company;
  };

  for (const application of applications) {
    incrementStatusCount(applicationCounts, application.status);
    applicationDates.push(application.createdAt);
    associatedCapacityIds.add(application.capacity.id);
    const company = getCompany(
      application.capacity.companyId,
      application.capacity.company.name
    );
    company.studentIds.add(application.studentId);
    company.capacityIds.add(application.capacity.id);
    company.applicationCount += 1;
  }

  const placementCounts = new Map(
    PLACEMENT_STATUSES.map((status) => [status, 0])
  );
  const placedStudentIds = new Set<string>();
  for (const placement of placements) {
    incrementStatusCount(placementCounts, placement.status);
    if (PLACED_STATUSES.includes(placement.status)) {
      placedStudentIds.add(placement.studentId);
    }
    const company = getCompany(placement.companyId, placement.company.name);
    company.studentIds.add(placement.studentId);
    company.placementCount += 1;
    if (placement.capacityId) {
      associatedCapacityIds.add(placement.capacityId);
      company.capacityIds.add(placement.capacityId);
    }
  }

  const mentorWorkloads = new Map<string, MutableMentorWorkload>();
  const assignedStudentIds = new Set<string>();
  for (const assignment of assignments) {
    assignedStudentIds.add(assignment.studentId);
    const workload = mentorWorkloads.get(assignment.mentorId) ?? {
      mentorId: assignment.mentorId,
      mentorName: assignment.mentor.name,
      studentIds: new Set<string>(),
      activeStudentIds: new Set<string>(),
      assignmentCount: 0,
    };
    workload.studentIds.add(assignment.studentId);
    if (assignment.status === 'ACTIVE') {
      workload.activeStudentIds.add(assignment.studentId);
    }
    workload.assignmentCount += 1;
    mentorWorkloads.set(assignment.mentorId, workload);
  }

  const applicationStatuses: DashboardStatusCount<DashboardApplicationStatus>[] =
    APPLICATION_STATUSES.map((status) => ({
      status,
      count: applicationCounts.get(status) ?? 0,
    }));
  const placementStatuses: DashboardStatusCount<DashboardPlacementStatus>[] =
    PLACEMENT_STATUSES.map((status) => ({
      status,
      count: placementCounts.get(status) ?? 0,
    }));
  const progress = {
    assigned: placementCounts.get('ASSIGNED') ?? 0,
    active: placementCounts.get('ACTIVE') ?? 0,
    completed: placementCounts.get('COMPLETED') ?? 0,
    terminated: placementCounts.get('TERMINATED') ?? 0,
  };
  const totalNonTerminatedPlacements =
    progress.assigned + progress.active + progress.completed;
  const companyParticipationResults: DashboardCompanyParticipation[] = [
    ...companyParticipation.values(),
  ]
    .map((company) => ({
      companyId: company.companyId,
      companyName: company.companyName,
      studentsEngaged: company.studentIds.size,
      applicationCount: company.applicationCount,
      placementCount: company.placementCount,
      opportunityCount: company.capacityIds.size,
    }))
    .sort(
      (left, right) =>
        right.studentsEngaged - left.studentsEngaged ||
        right.applicationCount - left.applicationCount ||
        left.companyName.localeCompare(right.companyName)
    );
  const mentorWorkloadResults: DashboardMentorWorkload[] = [
    ...mentorWorkloads.values(),
  ]
    .map((workload) => ({
      mentorId: workload.mentorId,
      mentorName: workload.mentorName,
      studentsAssigned: workload.studentIds.size,
      activeStudents: workload.activeStudentIds.size,
      assignmentCount: workload.assignmentCount,
    }))
    .sort(
      (left, right) =>
        right.studentsAssigned - left.studentsAssigned ||
        right.activeStudents - left.activeStudents ||
        left.mentorName.localeCompare(right.mentorName)
    );

  return {
    registeredStudents,
    placedStudents: placedStudentIds.size,
    unplacedStudents: Math.max(0, registeredStudents - placedStudentIds.size),
    awaitingManualReviewStudents: countAwaitingManualReviewStudents(
      pendingRuns.map((run) => run.provisionalResults),
      batch
    ),
    placementSuccessRate:
      registeredStudents > 0
        ? Math.round((placedStudentIds.size / registeredStudents) * 10000) / 100
        : 0,
    applicationsCount: applications.length,
    applicationStatuses,
    participatingCompanies: companyParticipationResults.length,
    associatedOpportunities: associatedCapacityIds.size,
    placementStatuses,
    internshipProgress: {
      ...progress,
      completionRate:
        totalNonTerminatedPlacements > 0
          ? Math.round(
              (progress.completed / totalNonTerminatedPlacements) * 10000
            ) / 100
          : 0,
    },
    companyParticipation: companyParticipationResults,
    mentorAssignmentCount: assignments.length,
    studentsWithMentorAssignment: assignedStudentIds.size,
    mentorWorkloads: mentorWorkloadResults,
    monthlyApplications: buildMonthlyApplicationCounts(applicationDates),
  };
}

export async function getDepartmentHeadDashboardAnalytics(
  requestedBatch?: string
): Promise<DepartmentHeadDashboardAnalyticsResponse> {
  return prisma.$transaction(
    async (transaction) => {
      const [batchProfiles, cycleSetting] = await Promise.all([
        transaction.studentProfile.findMany({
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
        }),
        transaction.internshipApplicationCycleSetting.findUnique({
          where: { id: GLOBAL_APPLICATION_CYCLE_SETTING_ID },
          select: { isOpen: true, eligibleBatches: true },
        }),
      ]);
      const availableBatches = [
        ...new Set(batchProfiles.map((profile) => profile.batch)),
      ].sort(compareBatches);
      const officiallyActiveBatches = (cycleSetting?.eligibleBatches ?? [])
        .filter((batch) => availableBatches.includes(batch))
        .sort(compareBatches);
      const expectedBatchYear = getEthiopianCalendarYear() - 4;
      const defaultBatch = selectDefaultBatch(
        availableBatches,
        officiallyActiveBatches,
        expectedBatchYear
      );
      const selectedBatch = requestedBatch ?? defaultBatch;

      if (requestedBatch && !availableBatches.includes(requestedBatch)) {
        throw new AppError(
          'The selected student batch is not present in registered student records.',
          404,
          'NOT_FOUND'
        );
      }

      return {
        batchSelection: {
          availableBatches,
          selectedBatch,
          defaultBatch,
          expectedBatchYear,
          officiallyActiveBatches,
          applicationCycleOpen: cycleSetting?.isOpen ?? false,
        },
        analytics: selectedBatch
          ? await getBatchAnalytics(transaction, selectedBatch)
          : null,
      };
    },
    { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead }
  );
}
