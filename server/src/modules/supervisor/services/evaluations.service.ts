import { AppError } from '../../../shared/utils/AppError';
import {
  aggregateDbuMonthlyEvaluations,
  computeDbuRubricTotals,
} from '../domain/dbu-evaluation.policy';
import { WEIGHTED_EVALUATION_POLICY } from '../domain/evaluation.strategy';
import { supervisorNotificationEventBus } from '../domain/notifications.events';
import {
  supervisorEvaluationRepository,
  type ISupervisorEvaluationRepository,
} from '../repositories/evaluation.repository';
import {
  monthlyEvaluationStore,
  type IMonthlyEvaluationStore,
} from '../repositories/monthly-evaluation.store';
import {
  supervisorPlacementRepository,
  type ISupervisorPlacementRepository,
} from '../repositories/placement.repository';
import { verifySupervisorPlacementAccess } from '../shared/placement-access.guard';
import type {
  EvaluationDraftInput,
  EvaluationRecordDetails,
  MonthlyEvaluationActionInput,
  MonthlyEvaluationRecordDTO,
  StudentEvaluationViewDTO,
  SubmitEvaluationInput,
  SupervisorEvaluationDetailDTO,
  SupervisorEvaluationListItemDTO,
} from '../types/evaluations.types';
import type {
  AttendanceRecord,
  SupervisorPlacementRecord,
  SupervisorTaskRecord,
} from '../types/supervisor.records';

function hasExplicitLegacyOverrides(
  input: EvaluationDraftInput | SubmitEvaluationInput
): boolean {
  return (
    input.finalProjectWeight !== undefined ||
    input.dailyContributionsWeight !== undefined ||
    input.attendanceWeight !== undefined ||
    input.finalProjectScore !== undefined ||
    input.dailyContributionsScore !== undefined ||
    input.attendanceScore !== undefined
  );
}

function buildEvaluationDetailDTO(
  placement: SupervisorPlacementRecord,
  supervisorName: string,
  tasks: SupervisorTaskRecord[],
  attendances: AttendanceRecord[],
  record: EvaluationRecordDetails | undefined,
  monthlyEvaluations: MonthlyEvaluationRecordDTO[]
): SupervisorEvaluationDetailDTO {
  const overallDbuSummary = aggregateDbuMonthlyEvaluations(
    monthlyEvaluations,
    tasks,
    attendances
  );
  const useDbuMode = overallDbuSummary.monthsStartedCount > 0;

  const config = WEIGHTED_EVALUATION_POLICY.resolveConfiguration({}, record);
  const computed = WEIGHTED_EVALUATION_POLICY.calculate(tasks, attendances, {
    finalProjectWeight: useDbuMode ? 50 : config.finalProjectWeight,
    dailyContributionsWeight: useDbuMode ? 25 : config.dailyContributionsWeight,
    attendanceWeight: useDbuMode ? 25 : config.attendanceWeight,
    directFinalProjectScore: useDbuMode
      ? overallDbuSummary.professionalSkillsAvg
      : config.finalProjectScore,
    directDailyContributionsScore: useDbuMode
      ? overallDbuSummary.personalSkillsAvg
      : config.dailyContributionsScore,
    directAttendanceScore: useDbuMode
      ? overallDbuSummary.generalPerformanceAvg
      : config.attendanceScore,
  });

  const status = record?.status ?? 'DRAFT';
  const submitBlockedReason = useDbuMode
    ? status === 'SUBMITTED'
      ? 'This evaluation has already been submitted and locked.'
      : overallDbuSummary.monthsStartedCount === 0
        ? 'Complete at least one Monthly Performance Evaluation before final submission.'
        : null
    : WEIGHTED_EVALUATION_POLICY.getSubmitBlockReason(status, computed);

  const resolvedPercentage = useDbuMode
    ? status === 'SUBMITTED' &&
      record?.percentage !== null &&
      record?.percentage !== undefined
      ? record.percentage
      : overallDbuSummary.overallPercentage
    : status === 'SUBMITTED' &&
        record?.percentage !== null &&
        record?.percentage !== undefined
      ? record.percentage
      : computed.totalPercentage;

  return {
    placementId: placement.id,
    companyName: placement.companyName,
    supervisorName,
    student: {
      id: placement.studentId,
      name: placement.studentName,
      identifier: placement.studentIdentifier,
      department: placement.studentDepartment,
      academicYear: placement.academicYear,
    },
    status,
    comment: record?.comment ?? null,
    submittedAt: record?.submittedAt ?? null,
    canSaveDraft: status !== 'SUBMITTED',
    canSubmit: submitBlockedReason === null,
    submitBlockedReason,
    weights: {
      finalProjectWeight: useDbuMode ? 50 : config.finalProjectWeight,
      dailyContributionsWeight: useDbuMode ? 25 : config.dailyContributionsWeight,
      attendanceWeight: useDbuMode ? 25 : config.attendanceWeight,
    },
    directFinalProjectScore: useDbuMode
      ? overallDbuSummary.professionalSkillsAvg
      : config.finalProjectScore,
    directDailyContributionsScore: useDbuMode
      ? overallDbuSummary.personalSkillsAvg
      : config.dailyContributionsScore,
    directAttendanceScore: useDbuMode
      ? overallDbuSummary.generalPerformanceAvg
      : config.attendanceScore,
    breakdown: {
      finalProject: computed.finalProject,
      dailyContributions: computed.dailyContributions,
      attendance: computed.attendance,
    },
    cancelledTasks: computed.cancelledTasks,
    rawTasksMaxScore: computed.rawTasksMaxScore,
    rawTasksAwardedScore: computed.rawTasksAwardedScore,
    totalPercentage: resolvedPercentage,
    monthlyEvaluations,
    overallDbuSummary,
  };
}

class SupervisorEvaluationsService {
  constructor(
    private readonly evaluationRepo: ISupervisorEvaluationRepository,
    private readonly placementRepo: ISupervisorPlacementRepository,
    private readonly monthlyStore: IMonthlyEvaluationStore = monthlyEvaluationStore
  ) {}

  async listEvaluations(
    supervisorId: string
  ): Promise<SupervisorEvaluationListItemDTO[]> {
    const placements =
      await this.placementRepo.findPlacementsBySupervisor(supervisorId);
    const placementIds = placements.map((p) => p.id);

    const [tasks, attendances, evalRecords, monthlyLists] = await Promise.all([
      this.placementRepo.findTasksByPlacementIds(placementIds),
      this.placementRepo.findAttendanceByPlacementIds(placementIds),
      this.evaluationRepo.findEvaluationRecordsByPlacementIds(placementIds),
      Promise.all(
        placementIds.map((pid) => this.monthlyStore.findByPlacementId(pid))
      ),
    ]);

    return placements.map((placement, index) => {
      const placementTasks = tasks.filter((t) => t.placementId === placement.id);
      const placementAttendances = attendances.filter(
        (a) => a.placementId === placement.id
      );
      const record = evalRecords.find((e) => e.placementId === placement.id);
      const monthly = monthlyLists[index] ?? [];
      const dbuSummary = aggregateDbuMonthlyEvaluations(
        monthly,
        placementTasks,
        placementAttendances
      );
      const useDbuMode = dbuSummary.monthsStartedCount > 0;

      const config = WEIGHTED_EVALUATION_POLICY.resolveConfiguration({}, record);
      const computed = WEIGHTED_EVALUATION_POLICY.calculate(
        placementTasks,
        placementAttendances,
        {
          finalProjectWeight: useDbuMode ? 50 : config.finalProjectWeight,
          dailyContributionsWeight: useDbuMode
            ? 25
            : config.dailyContributionsWeight,
          attendanceWeight: useDbuMode ? 25 : config.attendanceWeight,
          directFinalProjectScore: useDbuMode
            ? dbuSummary.professionalSkillsAvg
            : config.finalProjectScore,
          directDailyContributionsScore: useDbuMode
            ? dbuSummary.personalSkillsAvg
            : config.dailyContributionsScore,
          directAttendanceScore: useDbuMode
            ? dbuSummary.generalPerformanceAvg
            : config.attendanceScore,
        }
      );

      const status = record?.status ?? 'DRAFT';
      const totalPercentage = useDbuMode
        ? status === 'SUBMITTED' &&
          record?.percentage !== null &&
          record?.percentage !== undefined
          ? record.percentage
          : dbuSummary.overallPercentage
        : status === 'SUBMITTED' &&
            record?.percentage !== null &&
            record?.percentage !== undefined
          ? record.percentage
          : computed.totalPercentage;

      return {
        studentId: placement.studentId,
        studentName: placement.studentName,
        studentIdentifier: placement.studentIdentifier,
        placementId: placement.id,
        placementStatus: placement.status,
        finalProjectWeight: useDbuMode ? 50 : config.finalProjectWeight,
        dailyContributionsWeight: useDbuMode
          ? 25
          : config.dailyContributionsWeight,
        attendanceWeight: useDbuMode ? 25 : config.attendanceWeight,
        finalProjectScore: computed.finalProject.weightedScore,
        dailyContributionsScore: computed.dailyContributions.weightedScore,
        attendanceScore: computed.attendance.weightedScore,
        totalPercentage,
        rawTasksMaxScore: computed.rawTasksMaxScore,
        rawTasksAwardedScore: computed.rawTasksAwardedScore,
        status,
        submittedAt: record?.submittedAt ?? null,
        scoredMonthsCount: dbuSummary.monthsStartedCount,
        submittedMonthsCount: dbuSummary.monthsSubmittedCount,
      };
    });
  }

  async getStudentEvaluationPreview(
    supervisorId: string,
    studentId: string,
    supervisorName = 'Company Supervisor'
  ): Promise<SupervisorEvaluationDetailDTO> {
    const placement = await verifySupervisorPlacementAccess(
      supervisorId,
      studentId,
      this.placementRepo
    );

    const [tasks, attendances, record, monthly] = await Promise.all([
      this.placementRepo.findTasksByPlacementIds([placement.id]),
      this.placementRepo.findAttendanceByPlacementIds([placement.id]),
      this.evaluationRepo.findEvaluationRecordByPlacementAndSupervisor(
        placement.id,
        supervisorId
      ),
      this.monthlyStore.findByPlacementId(placement.id),
    ]);

    return buildEvaluationDetailDTO(
      placement,
      supervisorName,
      tasks,
      attendances,
      record,
      monthly
    );
  }

  async saveMonthlyEvaluation(
    supervisorId: string,
    studentId: string,
    monthNumber: 1 | 2 | 3 | 4,
    input: MonthlyEvaluationActionInput,
    targetStatus: 'DRAFT' | 'SUBMITTED',
    supervisorName = 'Company Supervisor'
  ): Promise<SupervisorEvaluationDetailDTO> {
    const placement = await verifySupervisorPlacementAccess(
      supervisorId,
      studentId,
      this.placementRepo
    );

    const [tasks, attendances, existingRecord] = await Promise.all([
      this.placementRepo.findTasksByPlacementIds([placement.id]),
      this.placementRepo.findAttendanceByPlacementIds([placement.id]),
      this.evaluationRepo.findEvaluationRecordByPlacementAndSupervisor(
        placement.id,
        supervisorId
      ),
    ]);

    WEIGHTED_EVALUATION_POLICY.assertCanSaveDraft(existingRecord?.status);
    computeDbuRubricTotals(input.scores);

    const updatedMonthly = await this.monthlyStore.upsertMonth(
      placement.id,
      monthNumber,
      input,
      targetStatus
    );

    const summary = aggregateDbuMonthlyEvaluations(
      updatedMonthly,
      tasks,
      attendances
    );

    const saved = await this.evaluationRepo.upsertDraftEvaluation({
      placementId: placement.id,
      supervisorId,
      studentId: placement.studentId,
      finalProjectWeight: 50,
      dailyContributionsWeight: 25,
      attendanceWeight: 25,
      finalProjectScore: summary.professionalSkillsAvg,
      dailyContributionsScore: summary.personalSkillsAvg,
      attendanceScore: summary.generalPerformanceAvg,
      totalMaxScore: 100,
      totalAwardedScore: summary.overallPercentage,
      percentage: summary.overallPercentage,
      comment: existingRecord?.comment ?? null,
      status: 'DRAFT',
      submittedAt: null,
    });

    return buildEvaluationDetailDTO(
      placement,
      supervisorName,
      tasks,
      attendances,
      saved,
      updatedMonthly
    );
  }

  async saveEvaluationDraft(
    supervisorId: string,
    studentId: string,
    input: EvaluationDraftInput,
    supervisorName = 'Company Supervisor'
  ): Promise<SupervisorEvaluationDetailDTO> {
    const placement = await verifySupervisorPlacementAccess(
      supervisorId,
      studentId,
      this.placementRepo
    );

    const [tasks, attendances, existingRecord, monthly] = await Promise.all([
      this.placementRepo.findTasksByPlacementIds([placement.id]),
      this.placementRepo.findAttendanceByPlacementIds([placement.id]),
      this.evaluationRepo.findEvaluationRecordByPlacementAndSupervisor(
        placement.id,
        supervisorId
      ),
      this.monthlyStore.findByPlacementId(placement.id),
    ]);

    WEIGHTED_EVALUATION_POLICY.assertCanSaveDraft(existingRecord?.status);

    const dbuSummary = aggregateDbuMonthlyEvaluations(monthly, tasks, attendances);
    const useDbuMode =
      dbuSummary.monthsStartedCount > 0 && !hasExplicitLegacyOverrides(input);

    if (useDbuMode) {
      const saved = await this.evaluationRepo.upsertDraftEvaluation({
        placementId: placement.id,
        supervisorId,
        studentId: placement.studentId,
        finalProjectWeight: 50,
        dailyContributionsWeight: 25,
        attendanceWeight: 25,
        finalProjectScore: dbuSummary.professionalSkillsAvg,
        dailyContributionsScore: dbuSummary.personalSkillsAvg,
        attendanceScore: dbuSummary.generalPerformanceAvg,
        totalMaxScore: 100,
        totalAwardedScore: dbuSummary.overallPercentage,
        percentage: dbuSummary.overallPercentage,
        comment:
          input.comment !== undefined
            ? input.comment?.trim() || null
            : (existingRecord?.comment ?? null),
        status: 'DRAFT',
        submittedAt: null,
      });

      return buildEvaluationDetailDTO(
        placement,
        supervisorName,
        tasks,
        attendances,
        saved,
        monthly
      );
    }

    const config = WEIGHTED_EVALUATION_POLICY.resolveConfiguration(
      input,
      existingRecord
    );
    const computed = WEIGHTED_EVALUATION_POLICY.calculate(tasks, attendances, {
      finalProjectWeight: config.finalProjectWeight,
      dailyContributionsWeight: config.dailyContributionsWeight,
      attendanceWeight: config.attendanceWeight,
      directFinalProjectScore: config.finalProjectScore,
      directDailyContributionsScore: config.dailyContributionsScore,
      directAttendanceScore: config.attendanceScore,
    });
    const saved = await this.evaluationRepo.upsertDraftEvaluation({
      placementId: placement.id,
      supervisorId,
      studentId: placement.studentId,
      finalProjectWeight: config.finalProjectWeight,
      dailyContributionsWeight: config.dailyContributionsWeight,
      attendanceWeight: config.attendanceWeight,
      finalProjectScore: config.finalProjectScore,
      dailyContributionsScore: config.dailyContributionsScore,
      attendanceScore: config.attendanceScore,
      totalMaxScore: computed.rawTasksMaxScore,
      totalAwardedScore: computed.rawTasksAwardedScore,
      percentage: computed.totalPercentage,
      comment:
        input.comment !== undefined
          ? input.comment?.trim() || null
          : (existingRecord?.comment ?? null),
      status: 'DRAFT',
      submittedAt: null,
    });

    return buildEvaluationDetailDTO(
      placement,
      supervisorName,
      tasks,
      attendances,
      saved,
      monthly
    );
  }

  async submitStudentEvaluation(
    supervisorId: string,
    studentId: string,
    input: SubmitEvaluationInput,
    supervisorName = 'Company Supervisor'
  ): Promise<SupervisorEvaluationDetailDTO> {
    const placement = await verifySupervisorPlacementAccess(
      supervisorId,
      studentId,
      this.placementRepo
    );
    const monthly = await this.monthlyStore.findByPlacementId(placement.id);

    return this.evaluationRepo.runSubmitTransaction(
      placement.id,
      supervisorId,
      async ({ existingEvaluation, tasks, attendances, upsertSubmitted }) => {
        if (existingEvaluation?.status === 'SUBMITTED') {
          throw new AppError(
            'Final evaluation has already been submitted and locked.',
            409,
            'CONFLICT'
          );
        }

        const dbuSummary = aggregateDbuMonthlyEvaluations(
          monthly,
          tasks,
          attendances
        );
        const useDbuMode =
          dbuSummary.monthsStartedCount > 0 &&
          !hasExplicitLegacyOverrides(input);

        const nextComment =
          input.comment !== undefined
            ? input.comment?.trim() || null
            : (existingEvaluation?.comment ?? null);

        if (useDbuMode) {
          const submitted = await upsertSubmitted({
            placementId: placement.id,
            supervisorId,
            studentId: placement.studentId,
            finalProjectWeight: 50,
            dailyContributionsWeight: 25,
            attendanceWeight: 25,
            finalProjectScore: dbuSummary.professionalSkillsAvg,
            dailyContributionsScore: dbuSummary.personalSkillsAvg,
            attendanceScore: dbuSummary.generalPerformanceAvg,
            totalMaxScore: 100,
            totalAwardedScore: dbuSummary.overallPercentage,
            percentage: dbuSummary.overallPercentage,
            comment: nextComment,
            status: 'SUBMITTED',
            submittedAt: new Date(),
          });

          supervisorNotificationEventBus.emit({
            supervisorId,
            type: 'EVALUATION_SUBMITTED',
            category: 'EVALUATION',
            title: 'Final Evaluation Submitted',
            message: `Submitted DBU evaluation for ${placement.studentName} (${dbuSummary.overallPercentage.toFixed(2)}%).`,
            actionUrl: `/supervisor/evaluations/${encodeURIComponent(placement.studentId)}`,
            entityId: placement.id,
            studentId: placement.studentId,
            occurredAt: new Date().toISOString(),
          });

          return buildEvaluationDetailDTO(
            placement,
            supervisorName,
            tasks,
            attendances,
            submitted,
            monthly
          );
        }

        const config = WEIGHTED_EVALUATION_POLICY.resolveConfiguration(
          input,
          existingEvaluation
        );
        const computed = WEIGHTED_EVALUATION_POLICY.calculate(
          tasks,
          attendances,
          {
            finalProjectWeight: config.finalProjectWeight,
            dailyContributionsWeight: config.dailyContributionsWeight,
            attendanceWeight: config.attendanceWeight,
            directFinalProjectScore: config.finalProjectScore,
            directDailyContributionsScore: config.dailyContributionsScore,
            directAttendanceScore: config.attendanceScore,
          }
        );
        WEIGHTED_EVALUATION_POLICY.assertCanSubmit(
          existingEvaluation?.status,
          computed
        );

        const submitted = await upsertSubmitted({
          placementId: placement.id,
          supervisorId,
          studentId: placement.studentId,
          finalProjectWeight: config.finalProjectWeight,
          dailyContributionsWeight: config.dailyContributionsWeight,
          attendanceWeight: config.attendanceWeight,
          finalProjectScore: config.finalProjectScore,
          dailyContributionsScore: config.dailyContributionsScore,
          attendanceScore: config.attendanceScore,
          totalMaxScore: computed.rawTasksMaxScore,
          totalAwardedScore: computed.rawTasksAwardedScore,
          percentage: computed.totalPercentage,
          comment: nextComment,
          status: 'SUBMITTED',
          submittedAt: new Date(),
        });

        supervisorNotificationEventBus.emit({
          supervisorId,
          type: 'EVALUATION_SUBMITTED',
          category: 'EVALUATION',
          title: 'Final Evaluation Submitted',
          message: `Submitted final evaluation for ${placement.studentName} (${computed.totalPercentage.toFixed(2)}%).`,
          actionUrl: `/supervisor/evaluations/${encodeURIComponent(placement.studentId)}`,
          entityId: placement.id,
          studentId: placement.studentId,
          occurredAt: new Date().toISOString(),
        });

        return buildEvaluationDetailDTO(
          placement,
          supervisorName,
          tasks,
          attendances,
          submitted,
          monthly
        );
      }
    );
  }

  async getStudentVisibleEvaluation(
    studentId: string
  ): Promise<StudentEvaluationViewDTO> {
    const snapshot =
      await this.evaluationRepo.findSubmittedStudentEvaluationSnapshot(
        studentId
      );

    if (
      !snapshot ||
      !snapshot.evaluation ||
      snapshot.evaluation.status !== 'SUBMITTED' ||
      !snapshot.evaluation.submittedAt
    ) {
      return {
        submitted: false,
        evaluation: null,
      };
    }

    const computed = WEIGHTED_EVALUATION_POLICY.calculate(
      snapshot.tasks,
      snapshot.attendances,
      {
        finalProjectWeight: snapshot.evaluation.finalProjectWeight,
        dailyContributionsWeight: snapshot.evaluation.dailyContributionsWeight,
        attendanceWeight: snapshot.evaluation.attendanceWeight,
        directFinalProjectScore: snapshot.evaluation.finalProjectScore,
        directDailyContributionsScore:
          snapshot.evaluation.dailyContributionsScore,
        directAttendanceScore: snapshot.evaluation.attendanceScore,
      }
    );

    return {
      submitted: true,
      evaluation: {
        placementId: snapshot.placementId,
        status: 'SUBMITTED',
        finalProjectScore: computed.finalProject.weightedScore,
        dailyContributionsScore: computed.dailyContributions.weightedScore,
        attendanceScore: computed.attendance.weightedScore,
        totalPercentage:
          snapshot.evaluation.percentage ?? computed.totalPercentage,
        comment: snapshot.evaluation.comment,
        submittedAt: snapshot.evaluation.submittedAt,
      },
    };
  }
}

export const supervisorEvaluationsService = new SupervisorEvaluationsService(
  supervisorEvaluationRepository,
  supervisorPlacementRepository,
  monthlyEvaluationStore
);
