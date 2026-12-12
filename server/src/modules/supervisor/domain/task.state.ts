import { AppError } from '../../../shared/utils/AppError';
import type {
  EvaluationSummaryRecord,
  SupervisorTaskRecord,
  TaskEvaluationRecord,
} from '../types/supervisor.records';
import type { SupervisorTaskStatus } from '../types/tasks.types';

/**
 * GoF State Pattern: Enforces valid SupervisorTask lifecycle rules,
 * conditional hard deletion vs cancellation, and evaluation lock invariants
 * (FR-3.1 - FR-3.6).
 */
export const TASK_STATE_POLICY = {
  isEvaluationSubmitted(
    evaluationSummary: EvaluationSummaryRecord | undefined
  ): boolean {
    return evaluationSummary?.status === 'SUBMITTED';
  },

  assertEvaluationMutable(
    evaluationSummary: EvaluationSummaryRecord | undefined
  ): void {
    if (this.isEvaluationSubmitted(evaluationSummary)) {
      throw new AppError(
        'Tasks cannot be modified after the final Supervisor evaluation has been submitted.',
        409,
        'CONFLICT'
      );
    }
  },

  canEditTask(
    task: SupervisorTaskRecord,
    evaluationSummary: EvaluationSummaryRecord | undefined
  ): boolean {
    return (
      task.status !== 'CANCELLED' &&
      !this.isEvaluationSubmitted(evaluationSummary)
    );
  },

  assertCanEditTask(
    task: SupervisorTaskRecord,
    evaluationSummary: EvaluationSummaryRecord | undefined
  ): void {
    this.assertEvaluationMutable(evaluationSummary);
    if (task.status === 'CANCELLED') {
      throw new AppError(
        'Cancelled tasks cannot be edited.',
        409,
        'CONFLICT'
      );
    }
  },

  canHardDeleteTask(
    submissionsCount: number,
    evaluation: TaskEvaluationRecord | undefined,
    evaluationSummary: EvaluationSummaryRecord | undefined
  ): boolean {
    return (
      submissionsCount === 0 &&
      !evaluation &&
      !this.isEvaluationSubmitted(evaluationSummary)
    );
  },

  assertCanHardDeleteTask(
    submissionsCount: number,
    evaluation: TaskEvaluationRecord | undefined,
    evaluationSummary: EvaluationSummaryRecord | undefined
  ): void {
    this.assertEvaluationMutable(evaluationSummary);
    if (submissionsCount > 0 || evaluation) {
      throw new AppError(
        'Cannot hard-delete a task that already has student submissions or an evaluation. Cancel the task instead.',
        409,
        'CONFLICT'
      );
    }
  },

  canCancelTask(
    task: SupervisorTaskRecord,
    evaluationSummary: EvaluationSummaryRecord | undefined
  ): boolean {
    return (
      task.status !== 'CANCELLED' &&
      !this.isEvaluationSubmitted(evaluationSummary)
    );
  },

  assertCanCancelTask(
    task: SupervisorTaskRecord,
    evaluationSummary: EvaluationSummaryRecord | undefined
  ): void {
    this.assertEvaluationMutable(evaluationSummary);
    if (task.status === 'CANCELLED') {
      throw new AppError('Task is already cancelled.', 409, 'CONFLICT');
    }
  },

  canStudentSubmitTask(status: SupervisorTaskStatus): boolean {
    return status === 'ASSIGNED' || status === 'RETURNED' || status === 'SUBMITTED';
  },

  assertCanStudentSubmitTask(task: SupervisorTaskRecord): void {
    if (task.status === 'CANCELLED') {
      throw new AppError(
        'Cannot submit work for a cancelled task.',
        409,
        'CONFLICT'
      );
    }
    if (task.status === 'REVIEWED') {
      throw new AppError(
        'This task has already been reviewed and approved.',
        409,
        'CONFLICT'
      );
    }
  },

  canReviewTask(
    task: SupervisorTaskRecord,
    submissionsCount: number,
    evaluationSummary: EvaluationSummaryRecord | undefined
  ): boolean {
    return (
      task.status !== 'CANCELLED' &&
      submissionsCount > 0 &&
      !this.isEvaluationSubmitted(evaluationSummary)
    );
  },

  assertCanReviewTask(
    task: SupervisorTaskRecord,
    submissionsCount: number,
    evaluationSummary: EvaluationSummaryRecord | undefined
  ): void {
    this.assertEvaluationMutable(evaluationSummary);
    if (task.status === 'CANCELLED') {
      throw new AppError(
        'Cannot review a cancelled task.',
        409,
        'CONFLICT'
      );
    }
    if (submissionsCount === 0) {
      throw new AppError(
        'Cannot review a task before the student submits work.',
        409,
        'CONFLICT'
      );
    }
  },
};
