import { AppError } from '../../../shared/utils/AppError';
import type {
  AttendanceRecord,
  EvaluationSummaryRecord,
  SupervisorTaskRecord,
} from '../types/supervisor.records';
import type {
  ComputedWeightedEvaluation,
  EvaluationDraftInput,
  EvaluationRecordDetails,
  EvaluationTaskBreakdownItemDTO,
  ExcludedCancelledTaskDTO,
  WeightedAttendanceComponentDTO,
  WeightedTaskComponentDTO,
} from '../types/evaluations.types';

const DEFAULT_FINAL_PROJECT_WEIGHT = 50;
const DEFAULT_DAILY_CONTRIBUTIONS_WEIGHT = 40;
const DEFAULT_ATTENDANCE_WEIGHT = 10;

interface WeightedCalculationConfig {
  finalProjectWeight?: number;
  dailyContributionsWeight?: number;
  attendanceWeight?: number;
  directFinalProjectScore?: number | null;
  directDailyContributionsScore?: number | null;
  directAttendanceScore?: number | null;
}

interface ResolvedEvaluationConfig {
  finalProjectWeight: number;
  dailyContributionsWeight: number;
  attendanceWeight: number;
  finalProjectScore: number | null;
  dailyContributionsScore: number | null;
  attendanceScore: number | null;
}

function roundTwo(value: number): number {
  return Math.round(value * 100) / 100;
}

function resolveBoundedComponentScore(
  rawScore: number | null | undefined,
  maxWeight: number,
  label: string
): number | null {
  if (rawScore === null || rawScore === undefined) {
    return null;
  }
  if (!Number.isFinite(rawScore) || rawScore < 0 || rawScore > maxWeight) {
    throw new AppError(
      `${label} score cannot exceed its configured volume (${maxWeight}). Must be between 0 and ${maxWeight}.`,
      422,
      'VALIDATION_ERROR'
    );
  }
  return roundTwo(rawScore);
}

function hasAnyDirectOverride(computed: ComputedWeightedEvaluation): boolean {
  return [
    computed.finalProject.directScore,
    computed.dailyContributions.directScore,
    computed.attendance.directScore,
  ].some((score) => score !== null && score !== undefined);
}

function buildWeightedTaskComponent(
  tasks: SupervisorTaskRecord[],
  weight: number,
  directOverrideScore?: number | null
): WeightedTaskComponentDTO {
  let rawMaxScore = 0;
  let rawAwardedScore = 0;
  let reviewedCount = 0;

  const breakdownItems: EvaluationTaskBreakdownItemDTO[] = tasks.map((task) => {
    const isReviewed = task.status === 'REVIEWED' && task.awardedScore !== null;
    const effectiveScore = isReviewed ? (task.awardedScore ?? 0) : 0;

    if (isReviewed) {
      reviewedCount += 1;
    }
    rawMaxScore += task.maxScore;
    rawAwardedScore += effectiveScore;

    return {
      id: task.id,
      taskType: task.taskType,
      projectName: task.projectName,
      title: task.title,
      status: task.status,
      maxScore: task.maxScore,
      awardedScore: task.awardedScore ?? 0,
      effectiveScore,
      isUnsubmittedOrUnreviewed: !isReviewed,
      dueDate: task.dueDate,
    };
  });

  const hasDirectOverride =
    directOverrideScore !== null && directOverrideScore !== undefined;

  const weightedScore = hasDirectOverride
    ? roundTwo(Math.min(weight, Math.max(0, directOverrideScore)))
    : rawMaxScore > 0
      ? roundTwo(Math.min(weight, (rawAwardedScore / rawMaxScore) * weight))
      : 0;

  return {
    weight,
    rawMaxScore: roundTwo(rawMaxScore),
    rawAwardedScore: roundTwo(rawAwardedScore),
    weightedScore,
    tasksCount: breakdownItems.length,
    reviewedCount,
    ...(directOverrideScore !== undefined
      ? {
          scoringSource: hasDirectOverride
            ? 'DIRECT_EVALUATION'
            : 'PROJECT_TASKS',
          directScore: hasDirectOverride ? weightedScore : null,
        }
      : {}),
    tasks: breakdownItems,
  };
}

function buildWeightedAttendanceComponent(
  attendanceRecords: AttendanceRecord[],
  weight: number,
  directOverrideScore?: number | null
): WeightedAttendanceComponentDTO {
  let presentDays = 0;
  let excusedDays = 0;
  let lateDays = 0;
  let absentDays = 0;

  for (const record of attendanceRecords) {
    if (record.status === 'PRESENT') presentDays += 1;
    else if (record.status === 'EXCUSED') excusedDays += 1;
    else if (record.status === 'LATE') lateDays += 1;
    else if (record.status === 'ABSENT') absentDays += 1;
  }

  const totalDays = attendanceRecords.length;
  // PRESENT and EXCUSED count as full attended days; LATE counts as half credit; ABSENT counts 0.
  const effectiveAttendedDays = roundTwo(presentDays + excusedDays + lateDays * 0.5);

  const hasDirectOverride =
    directOverrideScore !== null && directOverrideScore !== undefined;

  const weightedScore = hasDirectOverride
    ? roundTwo(Math.min(weight, Math.max(0, directOverrideScore)))
    : totalDays > 0 && weight > 0
      ? roundTwo(
          Math.min(weight, (effectiveAttendedDays / totalDays) * weight)
        )
      : 0;

  return {
    weight,
    totalDays,
    presentDays,
    excusedDays,
    lateDays,
    absentDays,
    effectiveAttendedDays,
    weightedScore,
    scoringSource: hasDirectOverride ? 'DIRECT_EVALUATION' : 'ATTENDANCE_RECORDS',
    directScore: hasDirectOverride ? weightedScore : null,
  };
}

/**
 * GoF Strategy + State Policy for Supervisor Weighted Evaluation (FR-4.1 - FR-4.6):
 * - Customizable weights summing to 100 (default: Final Project 50%, Daily Contributions 40%, Attendance 10%).
 * - Final Project accepts either a direct individual mark (0..finalProjectWeight) or reviewed PROJECT tasks.
 * - CANCELLED tasks are excluded; unsubmitted/unreviewed tasks count as 0.
 * - Locks further modifications once status === 'SUBMITTED'.
 */
export const WEIGHTED_EVALUATION_POLICY = {
  resolveConfiguration(
    input: EvaluationDraftInput,
    existingRecord?: EvaluationRecordDetails
  ): ResolvedEvaluationConfig {
    const finalProjectWeight = roundTwo(
      input.finalProjectWeight ??
        existingRecord?.finalProjectWeight ??
        DEFAULT_FINAL_PROJECT_WEIGHT
    );
    const dailyContributionsWeight = roundTwo(
      input.dailyContributionsWeight ??
        existingRecord?.dailyContributionsWeight ??
        DEFAULT_DAILY_CONTRIBUTIONS_WEIGHT
    );
    const attendanceWeight = roundTwo(
      input.attendanceWeight ??
        existingRecord?.attendanceWeight ??
        DEFAULT_ATTENDANCE_WEIGHT
    );

    if (
      finalProjectWeight < 0 ||
      dailyContributionsWeight < 0 ||
      attendanceWeight < 0 ||
      finalProjectWeight > 100 ||
      dailyContributionsWeight > 100 ||
      attendanceWeight > 100
    ) {
      throw new AppError(
        'Each component weight must be between 0 and 100.',
        422,
        'VALIDATION_ERROR'
      );
    }

    const totalWeight = roundTwo(
      finalProjectWeight + dailyContributionsWeight + attendanceWeight
    );
    if (Math.abs(totalWeight - 100) > 0.01) {
      throw new AppError(
        `Component weights must sum to 100 (currently ${totalWeight}).`,
        422,
        'VALIDATION_ERROR'
      );
    }

    const finalProjectScore = resolveBoundedComponentScore(
      input.finalProjectScore !== undefined
        ? input.finalProjectScore
        : existingRecord?.finalProjectScore,
      finalProjectWeight,
      'Final Project'
    );
    const dailyContributionsScore = resolveBoundedComponentScore(
      input.dailyContributionsScore !== undefined
        ? input.dailyContributionsScore
        : existingRecord?.dailyContributionsScore,
      dailyContributionsWeight,
      'Daily Contributions'
    );
    const attendanceScore = resolveBoundedComponentScore(
      input.attendanceScore !== undefined
        ? input.attendanceScore
        : existingRecord?.attendanceScore,
      attendanceWeight,
      'Attendance'
    );

    return {
      finalProjectWeight,
      dailyContributionsWeight,
      attendanceWeight,
      finalProjectScore,
      dailyContributionsScore,
      attendanceScore,
    };
  },

  calculate(
    tasks: SupervisorTaskRecord[],
    attendanceRecords: AttendanceRecord[],
    config?: WeightedCalculationConfig
  ): ComputedWeightedEvaluation {
    const finalProjectWeight =
      config?.finalProjectWeight ?? DEFAULT_FINAL_PROJECT_WEIGHT;
    const dailyContributionsWeight =
      config?.dailyContributionsWeight ?? DEFAULT_DAILY_CONTRIBUTIONS_WEIGHT;
    const attendanceWeight = config?.attendanceWeight ?? DEFAULT_ATTENDANCE_WEIGHT;
    const directFinalProjectScore = config?.directFinalProjectScore ?? null;
    const directDailyContributionsScore =
      config?.directDailyContributionsScore ?? null;
    const directAttendanceScore = config?.directAttendanceScore ?? null;

    const activeProjectTasks: SupervisorTaskRecord[] = [];
    const activeDailyTasks: SupervisorTaskRecord[] = [];
    const cancelledTasks: ExcludedCancelledTaskDTO[] = [];

    for (const task of tasks) {
      if (task.status === 'CANCELLED') {
        cancelledTasks.push({
          id: task.id,
          taskType: task.taskType,
          projectName: task.projectName,
          title: task.title,
          maxScore: task.maxScore,
          cancelReason: task.cancelReason,
        });
        continue;
      }

      if (task.taskType === 'PROJECT') {
        activeProjectTasks.push(task);
      } else {
        activeDailyTasks.push(task);
      }
    }

    const finalProject = buildWeightedTaskComponent(
      activeProjectTasks,
      finalProjectWeight,
      directFinalProjectScore
    );
    const dailyContributions = buildWeightedTaskComponent(
      activeDailyTasks,
      dailyContributionsWeight,
      directDailyContributionsScore
    );
    const attendance = buildWeightedAttendanceComponent(
      attendanceRecords,
      attendanceWeight,
      directAttendanceScore
    );

    const rawTasksMaxScore = roundTwo(
      finalProject.rawMaxScore + dailyContributions.rawMaxScore
    );
    const rawTasksAwardedScore = roundTwo(
      finalProject.rawAwardedScore + dailyContributions.rawAwardedScore
    );
    const totalPercentage = roundTwo(
      Math.min(
        100,
        finalProject.weightedScore +
          dailyContributions.weightedScore +
          attendance.weightedScore
      )
    );

    return {
      finalProject,
      dailyContributions,
      attendance,
      cancelledTasks,
      rawTasksMaxScore,
      rawTasksAwardedScore,
      totalPercentage,
    };
  },

  getSubmitBlockReason(
    status: EvaluationSummaryRecord['status'] | undefined,
    computed: ComputedWeightedEvaluation
  ): string | null {
    if (status === 'SUBMITTED') {
      return 'Final evaluation has already been submitted and locked.';
    }
    if (
      computed.rawTasksMaxScore <= 0 &&
      computed.attendance.totalDays <= 0 &&
      !hasAnyDirectOverride(computed)
    ) {
      return 'Cannot submit evaluation because no active tasks, direct component grades, or attendance records exist.';
    }
    return null;
  },

  assertCanSaveDraft(
    status: EvaluationSummaryRecord['status'] | undefined
  ): void {
    if (status === 'SUBMITTED') {
      throw new AppError(
        'Cannot update a final Supervisor evaluation that has already been submitted.',
        409,
        'CONFLICT'
      );
    }
  },

  assertCanSubmit(
    status: EvaluationSummaryRecord['status'] | undefined,
    computed: ComputedWeightedEvaluation
  ): void {
    if (status === 'SUBMITTED') {
      throw new AppError(
        'Final Supervisor evaluation has already been submitted and locked.',
        409,
        'CONFLICT'
      );
    }

    if (
      computed.rawTasksMaxScore <= 0 &&
      computed.attendance.totalDays <= 0 &&
      !hasAnyDirectOverride(computed)
    ) {
      throw new AppError(
        'Cannot submit final evaluation when no active tasks, direct component scores, or attendance records exist.',
        422,
        'VALIDATION_ERROR'
      );
    }
  },
};
