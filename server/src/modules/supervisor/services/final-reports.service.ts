import type { PaginationMeta } from '../../../shared/types/common.types';
import {
  FINAL_REPORT_POLICY,
  FinalReportBuilder,
} from '../domain/final-report.builder';
import { supervisorNotificationEventBus } from '../domain/notifications.events';
import {
  finalReportAssessmentStore,
  type IFinalReportAssessmentStore,
} from '../repositories/final-report-assessment.store';
import {
  supervisorFinalReportRepository,
  type ISupervisorFinalReportRepository,
} from '../repositories/final-report.repository';
import {
  supervisorPlacementRepository,
  type ISupervisorPlacementRepository,
} from '../repositories/placement.repository';
import { verifySupervisorPlacementAccess } from '../shared/placement-access.guard';
import type {
  DepartmentHeadSubmittedReportDTO,
  FinalReportDetailDTO,
  FinalReportListItemDTO,
  FinalReportStatusDTO,
  ListFinalReportsQueryInput,
  ListSubmittedReportsQueryInput,
  SaveFinalReportDraftInput,
  SubmitFinalReportInput,
} from '../types/final-reports.types';

export class SupervisorFinalReportsService {
  constructor(
    private readonly placementRepo: ISupervisorPlacementRepository = supervisorPlacementRepository,
    private readonly reportRepo: ISupervisorFinalReportRepository = supervisorFinalReportRepository,
    private readonly assessmentStore: IFinalReportAssessmentStore = finalReportAssessmentStore
  ) {}

  async listFinalReports(
    supervisorId: string,
    query: ListFinalReportsQueryInput
  ): Promise<FinalReportListItemDTO[]> {
    const placements = await this.placementRepo.findPlacementsBySupervisor(
      supervisorId
    );
    if (placements.length === 0) {
      return [];
    }

    const placementIds = placements.map((p) => p.id);
    const [evaluations, storedReports] = await Promise.all([
      this.placementRepo.findEvaluationsByPlacementIds(placementIds),
      this.reportRepo.findBySupervisor(supervisorId),
    ]);

    const evalByPlacement = new Map(
      evaluations.map((e) => [e.placementId, e])
    );
    const reportByPlacement = new Map(
      storedReports.map((r) => [r.placementId, r])
    );

    const search = query.search?.trim().toLowerCase() ?? '';

    const items: FinalReportListItemDTO[] = [];
    for (const placement of placements) {
      const report = reportByPlacement.get(placement.id);
      const evaluation = evalByPlacement.get(placement.id);
      const status: FinalReportStatusDTO = report?.status ?? 'NOT_STARTED';

      if (query.status && status !== query.status) {
        continue;
      }

      if (search) {
        const matchesSearch =
          placement.studentName.toLowerCase().includes(search) ||
          placement.studentIdentifier.toLowerCase().includes(search) ||
          placement.companyName.toLowerCase().includes(search);
        if (!matchesSearch) {
          continue;
        }
      }

      items.push({
        reportId: report?.id ?? null,
        placementId: placement.id,
        studentId: placement.studentId,
        studentName: placement.studentName,
        studentIdentifier: placement.studentIdentifier,
        studentDepartment: placement.studentDepartment,
        companyName: placement.companyName,
        advisorName: placement.advisorName,
        placementStatus: placement.status,
        evaluationStatus: evaluation?.status ?? 'NOT_STARTED',
        evaluationPercentage: evaluation?.percentage ?? null,
        status,
        submittedAt: report?.submittedAt ?? null,
        updatedAt: report?.updatedAt ?? null,
      });
    }

    return items;
  }

  async getFinalReportDetail(
    supervisorId: string,
    studentId: string,
    supervisorName = 'Company Supervisor'
  ): Promise<FinalReportDetailDTO> {
    const placement = await verifySupervisorPlacementAccess(
      supervisorId,
      studentId,
      this.placementRepo
    );

    const [tasks, attendances, evaluations, existingReport, assessment] =
      await Promise.all([
        this.placementRepo.findTasksByPlacementIds([placement.id]),
        this.placementRepo.findAttendanceByPlacementIds([placement.id]),
        this.placementRepo.findEvaluationsByPlacementIds([placement.id]),
        this.reportRepo.findByPlacementId(placement.id),
        this.assessmentStore.findByPlacementId(placement.id),
      ]);

    return new FinalReportBuilder()
      .withPlacement(placement)
      .withSupervisorName(supervisorName)
      .withTasks(tasks, evaluations[0])
      .withAttendance(attendances)
      .withExistingReport(existingReport)
      .withDbuAssessment(assessment)
      .buildDetail();
  }

  async saveDraft(
    supervisorId: string,
    studentId: string,
    input: SaveFinalReportDraftInput,
    supervisorName = 'Company Supervisor'
  ): Promise<FinalReportDetailDTO> {
    const placement = await verifySupervisorPlacementAccess(
      supervisorId,
      studentId,
      this.placementRepo
    );
    FINAL_REPORT_POLICY.assertPlacementActiveForSubmission(placement.status);

    const existing = await this.reportRepo.findByPlacementId(placement.id);
    FINAL_REPORT_POLICY.assertEditable(existing?.status ?? 'NOT_STARTED');

    const [tasks, attendances, evaluations, currentAssessment] =
      await Promise.all([
        this.placementRepo.findTasksByPlacementIds([placement.id]),
        this.placementRepo.findAttendanceByPlacementIds([placement.id]),
        this.placementRepo.findEvaluationsByPlacementIds([placement.id]),
        this.assessmentStore.findByPlacementId(placement.id),
      ]);

    const assembled = new FinalReportBuilder()
      .withPlacement(placement)
      .withSupervisorName(supervisorName)
      .withTasks(tasks, evaluations[0])
      .withAttendance(attendances)
      .withExistingReport(existing)
      .withDbuAssessment(currentAssessment)
      .buildDetail();

    const [saved, savedAssessment] = await Promise.all([
      this.reportRepo.upsertReport({
        placementId: placement.id,
        supervisorId,
        studentId: placement.studentId,
        completionSummary: input.completionSummary.trim(),
        tasksOverview:
          input.tasksOverview !== undefined
            ? input.tasksOverview.trim() || null
            : assembled.tasksOverview,
        attendanceOverview:
          input.attendanceOverview !== undefined
            ? input.attendanceOverview.trim() || null
            : assembled.attendanceOverview,
        strengths: input.strengths?.trim() || null,
        areasForImprovement: input.areasForImprovement?.trim() || null,
        recommendation: input.recommendation?.trim() || null,
        status: 'DRAFT',
        submittedAt: null,
      }),
      input.dbuAssessment
        ? this.assessmentStore.saveByPlacementId(
            placement.id,
            input.dbuAssessment
          )
        : Promise.resolve(currentAssessment),
    ]);

    return new FinalReportBuilder()
      .withPlacement(placement)
      .withSupervisorName(supervisorName)
      .withTasks(tasks, evaluations[0])
      .withAttendance(attendances)
      .withExistingReport(saved)
      .withDbuAssessment(savedAssessment)
      .buildDetail();
  }

  async submitFinalReport(
    supervisorId: string,
    studentId: string,
    input: SubmitFinalReportInput,
    supervisorName = 'Company Supervisor'
  ): Promise<FinalReportDetailDTO> {
    const placement = await verifySupervisorPlacementAccess(
      supervisorId,
      studentId,
      this.placementRepo
    );
    FINAL_REPORT_POLICY.assertPlacementActiveForSubmission(placement.status);

    const existing = await this.reportRepo.findByPlacementId(placement.id);
    FINAL_REPORT_POLICY.assertEditable(existing?.status ?? 'NOT_STARTED');
    FINAL_REPORT_POLICY.assertReadyForSubmission(input);

    const [tasks, attendances, evaluations] = await Promise.all([
      this.placementRepo.findTasksByPlacementIds([placement.id]),
      this.placementRepo.findAttendanceByPlacementIds([placement.id]),
      this.placementRepo.findEvaluationsByPlacementIds([placement.id]),
    ]);

    const dbu = input.dbuAssessment;
    const recommendationSummary = `${input.recommendation.trim()} [Overall Rating: ${dbu.overallExperienceRating}, Project Rating: ${dbu.projectRating}, Would Employ Again: ${dbu.wouldEmployAgain}]`;

    const [submitted, savedAssessment] = await Promise.all([
      this.reportRepo.upsertReport({
        placementId: placement.id,
        supervisorId,
        studentId: placement.studentId,
        completionSummary: input.completionSummary.trim(),
        tasksOverview: input.tasksOverview.trim(),
        attendanceOverview: input.attendanceOverview.trim(),
        strengths: input.strengths.trim(),
        areasForImprovement: input.areasForImprovement?.trim() || null,
        recommendation: recommendationSummary,
        status: 'SUBMITTED',
        submittedAt: new Date(),
      }),
      this.assessmentStore.saveByPlacementId(placement.id, {
        organizationBenefit: dbu.organizationBenefit.trim(),
        functionalArea: dbu.functionalArea.trim(),
        functionalAreaStrengths: dbu.functionalAreaStrengths.trim(),
        overallExperienceRating: dbu.overallExperienceRating,
        observedDevelopment: dbu.observedDevelopment.trim(),
        completedProjectsSummary: dbu.completedProjectsSummary.trim(),
        projectRating: dbu.projectRating,
        wouldEmployAgain: dbu.wouldEmployAgain,
        employAgainReason: dbu.employAgainReason?.trim() ?? '',
      }),
    ]);

    supervisorNotificationEventBus.emit({
      supervisorId,
      type: 'FINAL_REPORT_SUBMITTED',
      category: 'FINAL_REPORT',
      title: 'Final Internship Report Submitted',
      message: `Submitted Final Internship Report for ${placement.studentName} to the Department Head.`,
      actionUrl: `/supervisor/reports/${encodeURIComponent(placement.studentId)}`,
      entityId: submitted.id,
      studentId: placement.studentId,
      occurredAt: new Date().toISOString(),
    });

    return new FinalReportBuilder()
      .withPlacement(placement)
      .withSupervisorName(supervisorName)
      .withTasks(tasks, evaluations[0])
      .withAttendance(attendances)
      .withExistingReport(submitted)
      .withDbuAssessment(savedAssessment)
      .buildDetail();
  }

  async listSubmittedForDepartmentHead(
    query: ListSubmittedReportsQueryInput
  ): Promise<{
    items: DepartmentHeadSubmittedReportDTO[];
    pagination: PaginationMeta;
  }> {
    const { items, totalItems } =
      await this.reportRepo.findSubmittedReports(query);
    const totalPages = Math.max(1, Math.ceil(totalItems / query.limit));

    return {
      items,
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
}

export const supervisorFinalReportsService =
  new SupervisorFinalReportsService();
