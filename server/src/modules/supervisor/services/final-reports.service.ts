import type { PaginationMeta } from '../../../shared/types/common.types';
import { AppError } from '../../../shared/utils/AppError';
import {
  FINAL_REPORT_POLICY,
  FinalReportBuilder,
} from '../domain/final-report.builder';
import { buildTwoPageFinalReportPdf } from '../domain/final-report.pdf';
import { supervisorNotificationEventBus } from '../domain/notifications.events';
import {
  EMPTY_DBU_FINAL_REPORT_ASSESSMENT,
  finalReportAssessmentStore,
  type IFinalReportAssessmentStore,
} from '../repositories/final-report-assessment.store';
import {
  supervisorFinalReportRepository,
  type ISupervisorFinalReportRepository,
} from '../repositories/final-report.repository';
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
  DbuFinalReportAssessmentDTO,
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
    private readonly assessmentStore: IFinalReportAssessmentStore = finalReportAssessmentStore,
    private readonly monthlyStore: IMonthlyEvaluationStore = monthlyEvaluationStore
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

    const [
      tasks,
      attendances,
      evaluations,
      existingReport,
      legacyAssessment,
      monthlyEvaluations,
    ] = await Promise.all([
      this.placementRepo.findTasksByPlacementIds([placement.id]),
      this.placementRepo.findAttendanceByPlacementIds([placement.id]),
      this.placementRepo.findEvaluationsByPlacementIds([placement.id]),
      this.reportRepo.findByPlacementId(placement.id),
      this.assessmentStore.findByPlacementId(placement.id),
      this.monthlyStore.findByPlacementId(placement.id),
    ]);

    const assessment = existingReport?.dbuAssessment ?? legacyAssessment;

    return new FinalReportBuilder()
      .withPlacement(placement)
      .withSupervisorName(supervisorName)
      .withTasks(tasks, evaluations[0])
      .withAttendance(attendances)
      .withMonthlyEvaluations(monthlyEvaluations)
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

    const [
      tasks,
      attendances,
      evaluations,
      legacyAssessment,
      monthlyEvaluations,
    ] = await Promise.all([
      this.placementRepo.findTasksByPlacementIds([placement.id]),
      this.placementRepo.findAttendanceByPlacementIds([placement.id]),
      this.placementRepo.findEvaluationsByPlacementIds([placement.id]),
      this.assessmentStore.findByPlacementId(placement.id),
      this.monthlyStore.findByPlacementId(placement.id),
    ]);

    const currentAssessment =
      existing?.dbuAssessment ??
      legacyAssessment ??
      EMPTY_DBU_FINAL_REPORT_ASSESSMENT;

    const mergedAssessment: DbuFinalReportAssessmentDTO = input.dbuAssessment
      ? {
          organizationBenefit:
            input.dbuAssessment.organizationBenefit ??
            currentAssessment.organizationBenefit,
          functionalArea:
            input.dbuAssessment.functionalArea ??
            currentAssessment.functionalArea,
          functionalAreaStrengths:
            input.dbuAssessment.functionalAreaStrengths ??
            currentAssessment.functionalAreaStrengths,
          overallExperienceRating:
            input.dbuAssessment.overallExperienceRating !== undefined
              ? input.dbuAssessment.overallExperienceRating
              : currentAssessment.overallExperienceRating,
          observedDevelopment:
            input.dbuAssessment.observedDevelopment ??
            currentAssessment.observedDevelopment,
          completedProjectsSummary:
            input.dbuAssessment.completedProjectsSummary ??
            currentAssessment.completedProjectsSummary,
          projectRating:
            input.dbuAssessment.projectRating !== undefined
              ? input.dbuAssessment.projectRating
              : currentAssessment.projectRating,
          wouldEmployAgain:
            input.dbuAssessment.wouldEmployAgain !== undefined
              ? input.dbuAssessment.wouldEmployAgain
              : currentAssessment.wouldEmployAgain,
          employAgainReason:
            input.dbuAssessment.employAgainReason ??
            currentAssessment.employAgainReason,
        }
      : currentAssessment;

    const assembled = new FinalReportBuilder()
      .withPlacement(placement)
      .withSupervisorName(supervisorName)
      .withTasks(tasks, evaluations[0])
      .withAttendance(attendances)
      .withMonthlyEvaluations(monthlyEvaluations)
      .withExistingReport(existing)
      .withDbuAssessment(currentAssessment)
      .buildDetail();

    const saved = await this.reportRepo.upsertReport({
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
      dbuAssessment: mergedAssessment,
      status: 'DRAFT',
      submittedAt: null,
    });

    return new FinalReportBuilder()
      .withPlacement(placement)
      .withSupervisorName(supervisorName)
      .withTasks(tasks, evaluations[0])
      .withAttendance(attendances)
      .withMonthlyEvaluations(monthlyEvaluations)
      .withExistingReport(saved)
      .withDbuAssessment(mergedAssessment)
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

    const [tasks, attendances, evaluations, monthlyEvaluations] =
      await Promise.all([
        this.placementRepo.findTasksByPlacementIds([placement.id]),
        this.placementRepo.findAttendanceByPlacementIds([placement.id]),
        this.placementRepo.findEvaluationsByPlacementIds([placement.id]),
        this.monthlyStore.findByPlacementId(placement.id),
      ]);

    const dbu = input.dbuAssessment;
    const recommendationSummary = `${input.recommendation.trim()} [Overall Rating: ${dbu.overallExperienceRating}, Project Rating: ${dbu.projectRating}, Would Employ Again: ${dbu.wouldEmployAgain}]`;

    const submittedAssessment: DbuFinalReportAssessmentDTO = {
      organizationBenefit: dbu.organizationBenefit.trim(),
      functionalArea: dbu.functionalArea.trim(),
      functionalAreaStrengths: dbu.functionalAreaStrengths.trim(),
      overallExperienceRating: dbu.overallExperienceRating,
      observedDevelopment: dbu.observedDevelopment.trim(),
      completedProjectsSummary: dbu.completedProjectsSummary.trim(),
      projectRating: dbu.projectRating,
      wouldEmployAgain: dbu.wouldEmployAgain,
      employAgainReason: dbu.employAgainReason?.trim() ?? '',
    };

    const submitted = await this.reportRepo.upsertReport({
      placementId: placement.id,
      supervisorId,
      studentId: placement.studentId,
      completionSummary: input.completionSummary.trim(),
      tasksOverview: input.tasksOverview.trim(),
      attendanceOverview: input.attendanceOverview.trim(),
      strengths: input.strengths.trim(),
      areasForImprovement: input.areasForImprovement?.trim() || null,
      recommendation: recommendationSummary,
      dbuAssessment: submittedAssessment,
      status: 'SUBMITTED',
      submittedAt: new Date(),
    });

    const detail = new FinalReportBuilder()
      .withPlacement(placement)
      .withSupervisorName(supervisorName)
      .withTasks(tasks, evaluations[0])
      .withAttendance(attendances)
      .withMonthlyEvaluations(monthlyEvaluations)
      .withExistingReport(submitted)
      .withDbuAssessment(submittedAssessment)
      .buildDetail();

    const generatedPdf = buildTwoPageFinalReportPdf(detail);
    await this.assessmentStore.savePdf(
      placement.id,
      generatedPdf.buffer,
      generatedPdf.fileName
    );

    supervisorNotificationEventBus.emit({
      supervisorId,
      type: 'FINAL_REPORT_SUBMITTED',
      category: 'FINAL_REPORT',
      title: 'Final Internship Report Submitted',
      message: `Submitted 2-page Final Internship Report PDF for ${placement.studentName} to the Department Head.`,
      actionUrl: `/supervisor/reports/${encodeURIComponent(placement.studentId)}`,
      entityId: submitted.id,
      studentId: placement.studentId,
      occurredAt: new Date().toISOString(),
    });

    try {
      await this.reportRepo.notifyDepartmentHeadFinalReport({
        reportId: submitted.id,
        studentName: placement.studentName,
        studentIdentifier: placement.studentIdentifier,
        supervisorName,
        overallPercentage: detail.performanceSummary.overallPercentage,
      });
    } catch {
      // Non-blocking notification fan-out
    }

    return detail;
  }

  async getSupervisorFinalReportPdf(
    supervisorId: string,
    studentId: string,
    supervisorName = 'Company Supervisor'
  ): Promise<{ fileName: string; buffer: Buffer }> {
    const detail = await this.getFinalReportDetail(
      supervisorId,
      studentId,
      supervisorName
    );
    if (detail.status !== 'SUBMITTED') {
      throw new AppError(
        'Submit & lock the Final Internship Report before downloading the PDF.',
        409,
        'CONFLICT'
      );
    }

    const existingBuffer = await this.assessmentStore.readPdf(detail.placementId);
    if (existingBuffer) {
      return {
        fileName:
          detail.pdfFileName ??
          `DBU-Final-Internship-Report-${detail.studentIdentifier.replace(/[^a-zA-Z0-9_-]/g, '_')}.pdf`,
        buffer: existingBuffer,
      };
    }

    const generated = buildTwoPageFinalReportPdf(detail);
    await this.assessmentStore.savePdf(
      detail.placementId,
      generated.buffer,
      generated.fileName
    );
    return generated;
  }

  async getDepartmentHeadFinalReportPdf(
    studentId: string
  ): Promise<{ fileName: string; buffer: Buffer }> {
    const record =
      await this.reportRepo.findSubmittedByStudentIdForDepartmentHead(studentId);
    if (!record) {
      throw new AppError(
        'No submitted Final Internship Report found for this student.',
        404,
        'NOT_FOUND'
      );
    }

    const { report, placement, supervisorName } = record;
    const safeStudent = placement.studentIdentifier.replace(
      /[^a-zA-Z0-9_-]/g,
      '_'
    );
    const defaultFileName = `DBU-Final-Internship-Report-${safeStudent}.pdf`;

    const existingBuffer = await this.assessmentStore.readPdf(placement.id);
    if (existingBuffer) {
      return {
        fileName: defaultFileName,
        buffer: existingBuffer,
      };
    }

    const [tasks, attendances, evaluations, monthlyEvaluations] =
      await Promise.all([
        this.placementRepo.findTasksByPlacementIds([placement.id]),
        this.placementRepo.findAttendanceByPlacementIds([placement.id]),
        this.placementRepo.findEvaluationsByPlacementIds([placement.id]),
        this.monthlyStore.findByPlacementId(placement.id),
      ]);

    const detail = new FinalReportBuilder()
      .withPlacement(placement)
      .withSupervisorName(supervisorName)
      .withTasks(tasks, evaluations[0])
      .withAttendance(attendances)
      .withMonthlyEvaluations(monthlyEvaluations)
      .withExistingReport(report)
      .withDbuAssessment(report.dbuAssessment)
      .buildDetail();

    const generated = buildTwoPageFinalReportPdf(detail);
    await this.assessmentStore.savePdf(
      placement.id,
      generated.buffer,
      generated.fileName
    );
    return generated;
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
