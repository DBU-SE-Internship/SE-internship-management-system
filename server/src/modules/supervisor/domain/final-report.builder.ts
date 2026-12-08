import { AppError } from '../../../shared/utils/AppError';
import { ATTENDANCE_POLICY } from './attendance.policy';
import type {
  FinalReportDetailDTO,
  FinalReportEvaluationStatus,
  FinalReportSnapshotMetrics,
  FinalReportStatusDTO,
  StoredFinalReportRecord,
  SubmitFinalReportInput,
} from '../types/final-reports.types';
import type {
  AttendanceRecord,
  EvaluationSummaryRecord,
  SupervisorPlacementRecord,
  SupervisorTaskRecord,
} from '../types/supervisor.records';

export const FINAL_REPORT_POLICY = {
  assertEditable(status: FinalReportStatusDTO): void {
    if (status === 'SUBMITTED') {
      throw new AppError(
        'Submitted final internship reports are locked and cannot be edited.',
        409,
        'CONFLICT'
      );
    }
  },

  assertPlacementActiveForSubmission(
    placementStatus: SupervisorPlacementRecord['status']
  ): void {
    if (placementStatus === 'TERMINATED') {
      throw new AppError(
        'Cannot submit a final report for a terminated placement.',
        409,
        'CONFLICT'
      );
    }
  },

  assertReadyForSubmission(input: SubmitFinalReportInput): void {
    if (input.completionSummary.trim().length < 20) {
      throw new AppError(
        'Completion summary must be at least 20 characters before final submission.',
        422,
        'VALIDATION_ERROR'
      );
    }
    if (
      !input.tasksOverview.trim() ||
      !input.attendanceOverview.trim() ||
      !input.strengths.trim() ||
      !input.recommendation.trim()
    ) {
      throw new AppError(
        'Completion summary, tasks overview, attendance overview, strengths, and recommendation are required for final submission.',
        422,
        'VALIDATION_ERROR'
      );
    }
  },
};

/**
 * GoF Builder Pattern: Pre-assembles live tasks, evaluation scores, and attendance summaries
 * alongside any saved SupervisorFinalReport DRAFT/SUBMITTED record.
 */
export class FinalReportBuilder {
  private placement!: SupervisorPlacementRecord;
  private tasks: SupervisorTaskRecord[] = [];
  private evaluation:
    | Pick<EvaluationSummaryRecord, 'status' | 'percentage'>
    | undefined;
  private attendances: AttendanceRecord[] = [];
  private existingReport: StoredFinalReportRecord | null = null;

  withPlacement(placement: SupervisorPlacementRecord): this {
    this.placement = placement;
    return this;
  }

  withTasks(
    tasks: SupervisorTaskRecord[],
    evaluation: Pick<EvaluationSummaryRecord, 'status' | 'percentage'> | undefined
  ): this {
    this.tasks = tasks;
    this.evaluation = evaluation;
    return this;
  }

  withAttendance(attendances: AttendanceRecord[]): this {
    this.attendances = attendances;
    return this;
  }

  withExistingReport(report: StoredFinalReportRecord | null): this {
    this.existingReport = report;
    return this;
  }

  private buildMetricsAndAutoText(): {
    metrics: FinalReportSnapshotMetrics;
    autoTasksOverview: string;
    autoAttendanceOverview: string;
  } {
    const activeTasks = this.tasks.filter((t) => t.status !== 'CANCELLED');
    const reviewedTasks = activeTasks.filter((t) => t.status === 'REVIEWED');
    const submittedTasks = activeTasks.filter((t) => t.status === 'SUBMITTED');

    let totalMaxPoints = 0;
    let totalAwardedPoints = 0;
    for (const task of activeTasks) {
      totalMaxPoints += task.maxScore;
      if (task.status === 'REVIEWED' && task.awardedScore !== null) {
        totalAwardedPoints += task.awardedScore;
      }
    }

    const evaluationStatus: FinalReportEvaluationStatus =
      this.evaluation?.status ?? 'NOT_STARTED';
    const evaluationPercentage =
      this.evaluation?.percentage !== null &&
      this.evaluation?.percentage !== undefined
        ? Math.round(this.evaluation.percentage * 100) / 100
        : null;

    const attendanceSummary = ATTENDANCE_POLICY.summarize(
      this.attendances.map((a) => ({ date: a.date, status: a.status }))
    );

    const autoTasksOverview =
      activeTasks.length === 0
        ? 'No active workplace tasks have been recorded for this placement yet.'
        : `Completed review on ${reviewedTasks.length} of ${activeTasks.length} active workplace task(s) (${submittedTasks.length} awaiting review), earning ${totalAwardedPoints} / ${totalMaxPoints} raw task points.${
            evaluationPercentage !== null
              ? ` Overall weighted supervisor evaluation score: ${evaluationPercentage.toFixed(2)}% (${evaluationStatus}).`
              : ''
          }`;

    const autoAttendanceOverview =
      attendanceSummary.totalDaysRecorded === 0
        ? 'No daily workplace attendance logs have been recorded yet.'
        : `Recorded ${attendanceSummary.totalDaysRecorded} attendance day(s): ${attendanceSummary.presentDays} present, ${attendanceSummary.lateDays} late, ${attendanceSummary.excusedDays} excused, and ${attendanceSummary.absentDays} absent (${attendanceSummary.attendanceRate.toFixed(1)}% effective attendance rate).${
            attendanceSummary.absenceThresholdReached
              ? ' Note: Student reached the 5-day ABSENT warning threshold.'
              : ''
          }`;

    return {
      metrics: {
        activeTasksCount: activeTasks.length,
        reviewedTasksCount: reviewedTasks.length,
        submittedTasksCount: submittedTasks.length,
        totalAwardedPoints: Math.round(totalAwardedPoints * 100) / 100,
        totalMaxPoints: Math.round(totalMaxPoints * 100) / 100,
        evaluationPercentage,
        evaluationStatus,
        attendanceDaysRecorded: attendanceSummary.totalDaysRecorded,
        presentDays: attendanceSummary.presentDays,
        absentDays: attendanceSummary.absentDays,
        lateDays: attendanceSummary.lateDays,
        excusedDays: attendanceSummary.excusedDays,
        attendanceRate: attendanceSummary.attendanceRate,
        absenceThresholdReached: attendanceSummary.absenceThresholdReached,
      },
      autoTasksOverview,
      autoAttendanceOverview,
    };
  }

  buildDetail(): FinalReportDetailDTO {
    const { metrics, autoTasksOverview, autoAttendanceOverview } =
      this.buildMetricsAndAutoText();

    const report = this.existingReport;
    const status: FinalReportStatusDTO = report?.status ?? 'NOT_STARTED';
    const isLocked = status === 'SUBMITTED';
    const canEdit = !isLocked && this.placement.status !== 'TERMINATED';

    return {
      reportId: report?.id ?? null,
      placementId: this.placement.id,
      studentId: this.placement.studentId,
      studentName: this.placement.studentName,
      studentIdentifier: this.placement.studentIdentifier,
      studentDepartment: this.placement.studentDepartment,
      companyName: this.placement.companyName,
      advisorName: this.placement.advisorName,
      advisorEmail: this.placement.advisorEmail,
      placementStatus: this.placement.status,
      status,
      canEdit,
      canSubmit: canEdit,
      submittedAt: report?.submittedAt ?? null,
      updatedAt: report?.updatedAt ?? null,
      completionSummary: report?.completionSummary ?? '',
      tasksOverview: report?.tasksOverview ?? autoTasksOverview,
      attendanceOverview: report?.attendanceOverview ?? autoAttendanceOverview,
      strengths: report?.strengths ?? '',
      areasForImprovement: report?.areasForImprovement ?? '',
      recommendation: report?.recommendation ?? '',
      autoGeneratedTasksOverview: autoTasksOverview,
      autoGeneratedAttendanceOverview: autoAttendanceOverview,
      metrics,
    };
  }
}
