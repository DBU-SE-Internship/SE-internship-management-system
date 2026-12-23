import { AppError } from '../../../shared/utils/AppError';
import type { PaginationMeta } from '../../../shared/types/common.types';
import {
  aggregateDbuMonthlyEvaluations,
  buildMonthlyAttendanceSnapshot,
  computeDbuRubricTotals,
} from '../domain/dbu-evaluation.policy';
import { buildCombinedMonthlyReportPdf } from '../domain/monthly-report.pdf';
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
  monthlyReportPdfStore,
  type IMonthlyReportPdfStore,
} from '../repositories/monthly-report-pdf.store';
import {
  supervisorPlacementRepository,
  type ISupervisorPlacementRepository,
} from '../repositories/placement.repository';
import { verifySupervisorPlacementAccess } from '../shared/placement-access.guard';
import type {
  DepartmentHeadMonthlyReportDTO,
  EvaluationDraftInput,
  EvaluationRecordDetails,
  ListDepartmentHeadMonthlyReportsQueryInput,
  MonthlyAttendanceSnapshotDTO,
  MonthlyDigitalSignatureDTO,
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

function buildMonthlyPdfUrl(
  studentId: string,
  monthNumber: 1 | 2 | 3 | 4,
  scope: 'SUPERVISOR' | 'HEAD'
): string {
  const encodedStudent = encodeURIComponent(studentId);
  return scope === 'HEAD'
    ? `/api/supervisor/department-head/monthly-reports/${encodedStudent}/${monthNumber}/pdf`
    : `/api/supervisor/evaluations/${encodedStudent}/monthly/${monthNumber}/pdf`;
}

function buildDefaultMonthlyPdfFileName(
  studentIdentifier: string,
  monthNumber: 1 | 2 | 3 | 4
): string {
  const safeStudent = studentIdentifier.replace(/[^a-zA-Z0-9_-]/g, '_');
  return `DBU-Month-${monthNumber}-Combined-Report-${safeStudent}.pdf`;
}

function decorateMonthlyWithPdfUrls(
  months: MonthlyEvaluationRecordDTO[],
  studentId: string,
  studentIdentifier: string,
  scope: 'SUPERVISOR' | 'HEAD'
): MonthlyEvaluationRecordDTO[] {
  return months.map((m) => {
    if (m.status !== 'SUBMITTED') {
      return m;
    }
    return {
      ...m,
      pdfFileName:
        m.pdfFileName ??
        buildDefaultMonthlyPdfFileName(studentIdentifier, m.monthNumber),
      pdfUrl: m.pdfUrl ?? buildMonthlyPdfUrl(studentId, m.monthNumber, scope),
    };
  });
}

function resolveSubmittedCategoryOverrides(
  useDbuMode: boolean,
  dbuSummary: ReturnType<typeof aggregateDbuMonthlyEvaluations>,
  config: ReturnType<typeof WEIGHTED_EVALUATION_POLICY.resolveConfiguration>,
  recordStatus: string
) {
  const hasStoredCategoryScores =
    recordStatus === 'SUBMITTED' &&
    (config.finalProjectScore !== null ||
      config.dailyContributionsScore !== null ||
      config.attendanceScore !== null);

  if (useDbuMode && (dbuSummary.overallPercentage > 0 || !hasStoredCategoryScores)) {
    return {
      finalProjectWeight: 50,
      dailyContributionsWeight: 25,
      attendanceWeight: 25,
      directFinalProjectScore: dbuSummary.professionalSkillsAvg,
      directDailyContributionsScore: dbuSummary.personalSkillsAvg,
      directAttendanceScore: dbuSummary.generalPerformanceAvg,
    };
  }

  return {
    finalProjectWeight: config.finalProjectWeight,
    dailyContributionsWeight: config.dailyContributionsWeight,
    attendanceWeight: config.attendanceWeight,
    directFinalProjectScore: config.finalProjectScore,
    directDailyContributionsScore: config.dailyContributionsScore,
    directAttendanceScore: config.attendanceScore,
  };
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
  const status = record?.status ?? 'DRAFT';
  const categoryOverrides = resolveSubmittedCategoryOverrides(
    useDbuMode,
    overallDbuSummary,
    config,
    status
  );
  const computed = WEIGHTED_EVALUATION_POLICY.calculate(
    tasks,
    attendances,
    categoryOverrides
  );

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

  const monthlyAttendanceSheets: MonthlyAttendanceSnapshotDTO[] = (
    [1, 2, 3, 4] as const
  ).map((monthNumber) => {
    const monthRecord = monthlyEvaluations.find(
      (m) => m.monthNumber === monthNumber
    );
    if (monthRecord?.status === 'SUBMITTED' && monthRecord.attendanceSnapshot) {
      return monthRecord.attendanceSnapshot;
    }
    return buildMonthlyAttendanceSnapshot(
      placement.startDate,
      placement.endDate,
      attendances,
      monthNumber
    );
  });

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
    monthlyEvaluations: decorateMonthlyWithPdfUrls(
      monthlyEvaluations,
      placement.studentId,
      placement.studentIdentifier,
      'SUPERVISOR'
    ),
    monthlyAttendanceSheets,
    overallDbuSummary,
  };
}

class SupervisorEvaluationsService {
  constructor(
    private readonly evaluationRepo: ISupervisorEvaluationRepository,
    private readonly placementRepo: ISupervisorPlacementRepository,
    private readonly monthlyStore: IMonthlyEvaluationStore = monthlyEvaluationStore,
    private readonly pdfStore: IMonthlyReportPdfStore = monthlyReportPdfStore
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
      const status = record?.status ?? 'DRAFT';
      const categoryOverrides = resolveSubmittedCategoryOverrides(
        useDbuMode,
        dbuSummary,
        config,
        status
      );
      const computed = WEIGHTED_EVALUATION_POLICY.calculate(
        placementTasks,
        placementAttendances,
        categoryOverrides
      );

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
        finalProjectWeight: categoryOverrides.finalProjectWeight,
        dailyContributionsWeight: categoryOverrides.dailyContributionsWeight,
        attendanceWeight: categoryOverrides.attendanceWeight,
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

    const [tasks, attendances, existingRecord, supervisorIdentifier] =
      await Promise.all([
        this.placementRepo.findTasksByPlacementIds([placement.id]),
        this.placementRepo.findAttendanceByPlacementIds([placement.id]),
        this.evaluationRepo.findEvaluationRecordByPlacementAndSupervisor(
          placement.id,
          supervisorId
        ),
        targetStatus === 'SUBMITTED'
          ? this.evaluationRepo.findUserIdentifierById(supervisorId)
          : Promise.resolve(null),
      ]);

    WEIGHTED_EVALUATION_POLICY.assertCanSaveDraft(existingRecord?.status);
    const rubricTotals = computeDbuRubricTotals(input.scores);
    if (targetStatus === 'SUBMITTED' && rubricTotals.totalPercentage <= 0) {
      throw new AppError(
        'Cannot submit an unfilled monthly evaluation (total score is 0%). Please fill all evaluation criteria.',
        422,
        'VALIDATION_ERROR'
      );
    }

    const attendanceSnapshot =
      targetStatus === 'SUBMITTED'
        ? buildMonthlyAttendanceSnapshot(
            placement.startDate,
            placement.endDate,
            attendances,
            monthNumber
          )
        : null;

    const digitalSignature: MonthlyDigitalSignatureDTO | null =
      targetStatus === 'SUBMITTED'
        ? {
            signedByName: input.signatureName?.trim() || supervisorName,
            signedByIdentifier: `${supervisorIdentifier || supervisorId}-${Date.now()}`,
            signedAt: new Date().toISOString(),
          }
        : null;

    const pdfFileName =
      targetStatus === 'SUBMITTED'
        ? buildDefaultMonthlyPdfFileName(
            placement.studentIdentifier,
            monthNumber
          )
        : null;

    const updatedMonthly = await this.monthlyStore.upsertMonth(
      placement.id,
      monthNumber,
      input,
      targetStatus,
      {
        supervisorId,
        studentId: placement.studentId,
        attendanceSnapshot,
        digitalSignature,
        pdfFileName,
      }
    );

    const updatedMonthRecord = updatedMonthly.find(
      (m) => m.monthNumber === monthNumber
    );
    if (
      targetStatus === 'SUBMITTED' &&
      attendanceSnapshot &&
      updatedMonthRecord
    ) {
      const generatedPdf = buildCombinedMonthlyReportPdf({
        studentName: placement.studentName,
        studentIdentifier: placement.studentIdentifier,
        studentDepartment: placement.studentDepartment,
        academicYear: placement.academicYear,
        batch: placement.batch,
        companyName: placement.companyName,
        companySector: placement.companySector,
        companyAddress: placement.companyAddress,
        supervisorName,
        supervisorIdentifier: placement.supervisorIdentifier,
        supervisorEmail: placement.supervisorEmail,
        supervisorPhoneNumber: placement.supervisorPhoneNumber,
        monthNumber,
        evaluation: updatedMonthRecord,
        attendanceSheet: attendanceSnapshot,
        digitalSignature,
      });
      await this.pdfStore.savePdf(placement.id, monthNumber, generatedPdf.buffer);
    }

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

    if (targetStatus === 'SUBMITTED' && attendanceSnapshot) {
      const monthLabel = input.monthLabel?.trim() || `Month ${monthNumber}`;
      supervisorNotificationEventBus.emit({
        supervisorId,
        type: 'EVALUATION_SUBMITTED',
        category: 'EVALUATION',
        title: `Month ${monthNumber} Combined Report Submitted to Head`,
        message: `Submitted ${monthLabel} combined report for ${placement.studentName} (Evaluation ${rubricTotals.totalPercentage.toFixed(2)}%, ${attendanceSnapshot.totalAbsentInMonth} absent day(s)).`,
        actionUrl: `/supervisor/evaluations/${encodeURIComponent(placement.studentId)}`,
        entityId: `${placement.id}:month:${monthNumber}`,
        studentId: placement.studentId,
        occurredAt: new Date().toISOString(),
      });

      try {
        await this.evaluationRepo.notifyDepartmentHeadMonthlyReport({
          placementId: placement.id,
          studentName: placement.studentName,
          studentIdentifier: placement.studentIdentifier,
          monthNumber,
          monthLabel,
          totalPercentage: rubricTotals.totalPercentage,
          totalAbsentInMonth: attendanceSnapshot.totalAbsentInMonth,
          supervisorName,
        });
      } catch {
        // Non-blocking notification fan-out
      }
    }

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

  async listDepartmentHeadMonthlyReports(
    query: ListDepartmentHeadMonthlyReportsQueryInput
  ): Promise<{
    items: DepartmentHeadMonthlyReportDTO[];
    pagination: PaginationMeta;
  }> {
    const placementIds = await this.monthlyStore.listAllStoredPlacementIds();
    const [placementBundles, storedLists] = await Promise.all([
      this.evaluationRepo.findPlacementsWithSupervisorByIds(placementIds),
      Promise.all(
        placementIds.map((pid) => this.monthlyStore.findByPlacementId(pid))
      ),
    ]);

    const bundleByPlacementId = new Map(
      placementBundles.map((b) => [b.placement.id, b])
    );
    const search = query.search?.trim().toLowerCase() ?? '';
    const allItems: DepartmentHeadMonthlyReportDTO[] = [];

    for (let i = 0; i < placementIds.length; i++) {
      const placementId = placementIds[i];
      const bundle = bundleByPlacementId.get(placementId);
      if (!bundle) continue;

      const { placement, supervisorDisplayName, attendances } = bundle;
      if (query.studentId && placement.studentId !== query.studentId) {
        continue;
      }

      if (search) {
        const matches =
          placement.studentName.toLowerCase().includes(search) ||
          placement.studentIdentifier.toLowerCase().includes(search) ||
          placement.companyName.toLowerCase().includes(search) ||
          supervisorDisplayName.toLowerCase().includes(search);
        if (!matches) continue;
      }

      const months = storedLists[i] ?? [];
      for (const monthRecord of months) {
        if (monthRecord.status !== 'SUBMITTED') continue;
        if (
          query.monthNumber !== undefined &&
          monthRecord.monthNumber !== query.monthNumber
        ) {
          continue;
        }

        const attendanceSheet =
          monthRecord.attendanceSnapshot ??
          buildMonthlyAttendanceSnapshot(
            placement.startDate,
            placement.endDate,
            attendances,
            monthRecord.monthNumber
          );

        const pdfFileName =
          monthRecord.pdfFileName ??
          buildDefaultMonthlyPdfFileName(
            placement.studentIdentifier,
            monthRecord.monthNumber
          );
        const pdfUrl = buildMonthlyPdfUrl(
          placement.studentId,
          monthRecord.monthNumber,
          'HEAD'
        );

        allItems.push({
          placementId: placement.id,
          student: {
            id: placement.studentId,
            name: placement.studentName,
            identifier: placement.studentIdentifier,
            department: placement.studentDepartment,
            academicYear: placement.academicYear,
          },
          companyName: placement.companyName,
          supervisorId: placement.supervisorId,
          supervisorName: supervisorDisplayName,
          monthNumber: monthRecord.monthNumber,
          monthLabel: monthRecord.monthLabel,
          submittedAt:
            monthRecord.submittedAt ??
            monthRecord.updatedAt ??
            new Date(0).toISOString(),
          digitalSignature: monthRecord.digitalSignature,
          pdfFileName,
          pdfUrl,
          evaluation: {
            ...monthRecord,
            pdfFileName,
            pdfUrl,
          },
          attendanceSheet,
        });
      }
    }

    allItems.sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));

    const totalItems = allItems.length;
    const totalPages = Math.max(1, Math.ceil(totalItems / query.limit));
    const offset = (query.page - 1) * query.limit;

    return {
      items: allItems.slice(offset, offset + query.limit),
      pagination: {
        page: query.page,
        limit: query.limit,
        totalItems,
        totalPages,
        hasNextPage: query.page < totalPages,
        hasPrevPage: query.page > 1,
      },
    };
  }

  async getDepartmentHeadMonthlyReportDetail(
    studentId: string,
    monthNumber: 1 | 2 | 3 | 4
  ): Promise<DepartmentHeadMonthlyReportDTO> {
    const result = await this.listDepartmentHeadMonthlyReports({
      page: 1,
      limit: 50,
      studentId,
      monthNumber,
    });
    const match = result.items[0];
    if (!match) {
      throw new AppError(
        `Submitted Month ${monthNumber} report not found for this student.`,
        404,
        'NOT_FOUND'
      );
    }
    return match;
  }

  async getSupervisorMonthlyReportPdf(
    supervisorId: string,
    studentId: string,
    monthNumber: 1 | 2 | 3 | 4,
    supervisorName = 'Company Supervisor'
  ): Promise<{ fileName: string; buffer: Buffer }> {
    const placement = await verifySupervisorPlacementAccess(
      supervisorId,
      studentId,
      this.placementRepo
    );
    const [monthly, attendances] = await Promise.all([
      this.monthlyStore.findByPlacementId(placement.id),
      this.placementRepo.findAttendanceByPlacementIds([placement.id]),
    ]);
    const monthRecord = monthly.find((m) => m.monthNumber === monthNumber);
    if (!monthRecord || monthRecord.status !== 'SUBMITTED') {
      throw new AppError(
        `Submitted Month ${monthNumber} report not found for this student.`,
        404,
        'NOT_FOUND'
      );
    }

    const fileName =
      monthRecord.pdfFileName ??
      buildDefaultMonthlyPdfFileName(placement.studentIdentifier, monthNumber);
    const existingBuffer = await this.pdfStore.readPdf(placement.id, monthNumber);
    if (existingBuffer) {
      return { fileName, buffer: existingBuffer };
    }

    const attendanceSheet =
      monthRecord.attendanceSnapshot ??
      buildMonthlyAttendanceSnapshot(
        placement.startDate,
        placement.endDate,
        attendances,
        monthNumber
      );
    const generated = buildCombinedMonthlyReportPdf({
      studentName: placement.studentName,
      studentIdentifier: placement.studentIdentifier,
      studentDepartment: placement.studentDepartment,
      academicYear: placement.academicYear,
      batch: placement.batch,
      companyName: placement.companyName,
      companySector: placement.companySector,
      companyAddress: placement.companyAddress,
      supervisorName,
      supervisorIdentifier: placement.supervisorIdentifier,
      supervisorEmail: placement.supervisorEmail,
      supervisorPhoneNumber: placement.supervisorPhoneNumber,
      monthNumber,
      evaluation: monthRecord,
      attendanceSheet,
      digitalSignature: monthRecord.digitalSignature,
    });
    await this.pdfStore.savePdf(placement.id, monthNumber, generated.buffer);
    return { fileName, buffer: generated.buffer };
  }

  async getDepartmentHeadMonthlyReportPdf(
    studentId: string,
    monthNumber: 1 | 2 | 3 | 4
  ): Promise<{ fileName: string; buffer: Buffer }> {
    const report = await this.getDepartmentHeadMonthlyReportDetail(
      studentId,
      monthNumber
    );
    const fileName =
      report.pdfFileName ??
      buildDefaultMonthlyPdfFileName(report.student.identifier, monthNumber);
    const existingBuffer = await this.pdfStore.readPdf(
      report.placementId,
      monthNumber
    );
    if (existingBuffer) {
      return { fileName, buffer: existingBuffer };
    }

    const generated = buildCombinedMonthlyReportPdf({
      studentName: report.student.name,
      studentIdentifier: report.student.identifier,
      studentDepartment: report.student.department,
      academicYear: report.student.academicYear,
      companyName: report.companyName,
      supervisorName: report.supervisorName,
      monthNumber,
      evaluation: report.evaluation,
      attendanceSheet: report.attendanceSheet,
      digitalSignature: report.digitalSignature,
    });
    await this.pdfStore.savePdf(
      report.placementId,
      monthNumber,
      generated.buffer
    );
    return { fileName, buffer: generated.buffer };
  }
}

export const supervisorEvaluationsService = new SupervisorEvaluationsService(
  supervisorEvaluationRepository,
  supervisorPlacementRepository,
  monthlyEvaluationStore,
  monthlyReportPdfStore
);
