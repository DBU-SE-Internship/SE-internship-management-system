import { WEIGHTED_EVALUATION_POLICY } from '../domain/evaluation.strategy';
import { supervisorNotificationEventBus } from '../domain/notifications.events';
import {
  supervisorEvaluationRepository,
  type ISupervisorEvaluationRepository,
} from '../repositories/evaluation.repository';
import {
  supervisorPlacementRepository,
  type ISupervisorPlacementRepository,
} from '../repositories/placement.repository';
import { verifySupervisorPlacementAccess } from '../shared/placement-access.guard';
import type {
  EvaluationDraftInput,
  EvaluationRecordDetails,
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

function buildEvaluationDetailDTO(
  placement: SupervisorPlacementRecord,
  tasks: SupervisorTaskRecord[],
  attendances: AttendanceRecord[],
  record: EvaluationRecordDetails | undefined
): SupervisorEvaluationDetailDTO {
  const config = WEIGHTED_EVALUATION_POLICY.resolveConfiguration({}, record);
  const computed = WEIGHTED_EVALUATION_POLICY.calculate(tasks, attendances, {
    finalProjectWeight: config.finalProjectWeight,
    dailyContributionsWeight: config.dailyContributionsWeight,
    attendanceWeight: config.attendanceWeight,
    directFinalProjectScore: config.finalProjectScore,
    directDailyContributionsScore: config.dailyContributionsScore,
    directAttendanceScore: config.attendanceScore,
  });
  const status = record?.status ?? 'DRAFT';
  const submitBlockedReason = WEIGHTED_EVALUATION_POLICY.getSubmitBlockReason(
    status,
    computed
  );

  return {
    placementId: placement.id,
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
      finalProjectWeight: config.finalProjectWeight,
      dailyContributionsWeight: config.dailyContributionsWeight,
      attendanceWeight: config.attendanceWeight,
    },
    directFinalProjectScore: config.finalProjectScore,
    directDailyContributionsScore: config.dailyContributionsScore,
    directAttendanceScore: config.attendanceScore,
    breakdown: {
      finalProject: computed.finalProject,
      dailyContributions: computed.dailyContributions,
      attendance: computed.attendance,
    },
    cancelledTasks: computed.cancelledTasks,
    rawTasksMaxScore: computed.rawTasksMaxScore,
    rawTasksAwardedScore: computed.rawTasksAwardedScore,
    totalPercentage:
      status === 'SUBMITTED' && record?.percentage !== null && record?.percentage !== undefined
        ? record.percentage
        : computed.totalPercentage,
  };
}

class SupervisorEvaluationsService {
  constructor(
    private readonly evaluationRepo: ISupervisorEvaluationRepository,
    private readonly placementRepo: ISupervisorPlacementRepository
  ) {}

  async listEvaluations(
    supervisorId: string
  ): Promise<SupervisorEvaluationListItemDTO[]> {
    const placements =
      await this.placementRepo.findPlacementsBySupervisor(supervisorId);
    const placementIds = placements.map((p) => p.id);

    const [tasks, attendances, evalRecords] = await Promise.all([
      this.placementRepo.findTasksByPlacementIds(placementIds),
      this.placementRepo.findAttendanceByPlacementIds(placementIds),
      this.evaluationRepo.findEvaluationRecordsByPlacementIds(placementIds),
    ]);

    return placements.map((placement) => {
      const placementTasks = tasks.filter((t) => t.placementId === placement.id);
      const placementAttendances = attendances.filter(
        (a) => a.placementId === placement.id
      );
      const record = evalRecords.find((e) => e.placementId === placement.id);
      const config = WEIGHTED_EVALUATION_POLICY.resolveConfiguration({}, record);
      const computed = WEIGHTED_EVALUATION_POLICY.calculate(
        placementTasks,
        placementAttendances,
        {
          finalProjectWeight: config.finalProjectWeight,
          dailyContributionsWeight: config.dailyContributionsWeight,
          attendanceWeight: config.attendanceWeight,
          directFinalProjectScore: config.finalProjectScore,
          directDailyContributionsScore: config.dailyContributionsScore,
          directAttendanceScore: config.attendanceScore,
        }
      );
      const status = record?.status ?? 'DRAFT';
      const totalPercentage =
        status === 'SUBMITTED' &&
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
        finalProjectWeight: config.finalProjectWeight,
        dailyContributionsWeight: config.dailyContributionsWeight,
        attendanceWeight: config.attendanceWeight,
        finalProjectScore: computed.finalProject.weightedScore,
        dailyContributionsScore: computed.dailyContributions.weightedScore,
        attendanceScore: computed.attendance.weightedScore,
        totalPercentage,
        rawTasksMaxScore: computed.rawTasksMaxScore,
        rawTasksAwardedScore: computed.rawTasksAwardedScore,
        status,
        submittedAt: record?.submittedAt ?? null,
      };
    });
  }

  async getStudentEvaluationPreview(
    supervisorId: string,
    studentId: string
  ): Promise<SupervisorEvaluationDetailDTO> {
    const placement = await verifySupervisorPlacementAccess(
      supervisorId,
      studentId,
      this.placementRepo
    );

    const [tasks, attendances, record] = await Promise.all([
      this.placementRepo.findTasksByPlacementIds([placement.id]),
      this.placementRepo.findAttendanceByPlacementIds([placement.id]),
      this.evaluationRepo.findEvaluationRecordByPlacementAndSupervisor(
        placement.id,
        supervisorId
      ),
    ]);

    return buildEvaluationDetailDTO(placement, tasks, attendances, record);
  }

  async saveEvaluationDraft(
    supervisorId: string,
    studentId: string,
    input: EvaluationDraftInput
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

    return buildEvaluationDetailDTO(placement, tasks, attendances, saved);
  }

  async submitStudentEvaluation(
    supervisorId: string,
    studentId: string,
    input: SubmitEvaluationInput
  ): Promise<SupervisorEvaluationDetailDTO> {
    const placement = await verifySupervisorPlacementAccess(
      supervisorId,
      studentId,
      this.placementRepo
    );

    return this.evaluationRepo.runSubmitTransaction(
      placement.id,
      supervisorId,
      async ({ existingEvaluation, tasks, attendances, upsertSubmitted }) => {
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

        const nextComment =
          input.comment !== undefined
            ? input.comment?.trim() || null
            : (existingEvaluation?.comment ?? null);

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

        const detail = buildEvaluationDetailDTO(
          placement,
          tasks,
          attendances,
          submitted
        );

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

        return detail;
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
  supervisorPlacementRepository
);
