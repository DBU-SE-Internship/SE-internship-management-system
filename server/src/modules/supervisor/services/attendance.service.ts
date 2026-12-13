import type { PaginationMeta } from '../../../shared/types/common.types';
import { AppError } from '../../../shared/utils/AppError';
import { ABSENCE_WARNING_THRESHOLD } from '../shared/supervisor.constants';
import { supervisorAttendanceEventBus } from '../domain/attendance.events';
import { ATTENDANCE_POLICY } from '../domain/attendance.policy';
import {
  supervisorAttendanceRepository,
  type IAttendanceRepository,
} from '../repositories/attendance.repository';
import type {
  AttendanceHistoryItemDTO,
  AttendancePlacementContext,
  AttendanceSummariesResponseDTO,
  AttendanceWarningEventPayload,
  DailyAttendanceSheetDTO,
  DbuMonthlyAttendanceSheetDTO,
  FlaggedAttendanceStudentDTO,
  ListAttendanceQueryInput,
  MentorStudentProgressDTO,
  MonthlyAttendanceMatrixDTO,
  MonthlyMatrixCellDTO,
  RecordAttendanceNormalizedInput,
  RecordAttendanceResultDTO,
  StoredAttendanceEntry,
  StudentAttendanceSummaryDTO,
  StudentAttendanceViewDTO,
  UpdateAttendanceInput,
} from '../types/attendance.types';

function toHistoryItemDTO(
  record: StoredAttendanceEntry,
  placement: AttendancePlacementContext
): AttendanceHistoryItemDTO {
  const lockReason = ATTENDANCE_POLICY.getLockReason(
    placement.status,
    placement.evaluationStatus
  );

  return {
    id: record.id,
    placementId: record.placementId,
    studentId: placement.studentId,
    studentName: placement.studentName,
    studentIdentifier: placement.studentIdentifier,
    date: record.date,
    status: record.status,
    remark: record.remark,
    isEditable: lockReason === null,
    lockReason,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
  };
}

function toStudentSummaryDTO(
  placement: AttendancePlacementContext,
  records: StoredAttendanceEntry[]
): StudentAttendanceSummaryDTO {
  const summary = ATTENDANCE_POLICY.summarize(records);
  return {
    studentId: placement.studentId,
    studentName: placement.studentName,
    studentIdentifier: placement.studentIdentifier,
    placementId: placement.id,
    placementStatus: placement.status,
    evaluationStatus: placement.evaluationStatus,
    ...summary,
  };
}

function buildAttendanceEventPayload(params: {
  placement: AttendancePlacementContext;
  supervisorId: string;
  date: string;
  status: StoredAttendanceEntry['status'];
  previousAbsentDays: number;
  currentAbsentDays: number;
}): AttendanceWarningEventPayload {
  const crossedWarningNow =
    params.previousAbsentDays < ABSENCE_WARNING_THRESHOLD &&
    params.currentAbsentDays >= ABSENCE_WARNING_THRESHOLD;
  const crossedFailureNow =
    params.previousAbsentDays <= ABSENCE_WARNING_THRESHOLD &&
    params.currentAbsentDays > ABSENCE_WARNING_THRESHOLD;
  const crossedThresholdNow = crossedWarningNow || crossedFailureNow;

  const isWarning = params.currentAbsentDays >= ABSENCE_WARNING_THRESHOLD;
  const absenceStatus = ATTENDANCE_POLICY.getAbsenceStatus(
    params.currentAbsentDays
  );

  return {
    eventType: isWarning
      ? 'ATTENDANCE_WARNING_5_ABSENT'
      : 'ATTENDANCE_RECORDED',
    placementId: params.placement.id,
    supervisorId: params.supervisorId,
    studentId: params.placement.studentId,
    studentName: params.placement.studentName,
    studentIdentifier: params.placement.studentIdentifier,
    advisorId: params.placement.advisorId,
    date: params.date,
    status: params.status,
    totalAbsentDays: params.currentAbsentDays,
    threshold: ABSENCE_WARNING_THRESHOLD,
    absenceFailureReached: params.currentAbsentDays > ABSENCE_WARNING_THRESHOLD,
    absenceStatus,
    crossedThresholdNow,
    occurredAt: new Date().toISOString(),
  };
}

class SupervisorAttendanceService {
  constructor(private readonly repo: IAttendanceRepository) {}

  async getDailyRollCallSheet(
    supervisorId: string,
    rawDate?: string
  ): Promise<DailyAttendanceSheetDTO> {
    const date = rawDate ?? ATTENDANCE_POLICY.getLocalTodayIso();
    ATTENDANCE_POLICY.assertValidAttendanceDate(date);

    const placements =
      await this.repo.findSupervisorPlacementsWithEvalStatus(supervisorId);
    const allRecords = await this.repo.findAttendanceByPlacementIds(
      placements.map((p) => p.id)
    );

    const rows = placements.map((placement) => {
      const placementRecords = allRecords.filter(
        (r) => r.placementId === placement.id
      );
      const dayRecord = placementRecords.find((r) => r.date === date);
      const lockReason = ATTENDANCE_POLICY.getSheetRowLockReason(
        placement.status,
        placement.evaluationStatus,
        date,
        placement.startDate,
        placement.endDate
      );
      const absentDaysTotal =
        ATTENDANCE_POLICY.countStrictAbsentDays(placementRecords);

      return {
        studentId: placement.studentId,
        studentName: placement.studentName,
        studentIdentifier: placement.studentIdentifier,
        placementId: placement.id,
        placementStatus: placement.status,
        evaluationStatus: placement.evaluationStatus,
        attendanceId: dayRecord?.id ?? null,
        status: dayRecord?.status ?? null,
        remark: dayRecord?.remark ?? null,
        isEditable: lockReason === null,
        lockReason,
        absentDaysTotal,
        absenceThresholdReached: absentDaysTotal >= ABSENCE_WARNING_THRESHOLD,
        absenceFailureReached: absentDaysTotal > ABSENCE_WARNING_THRESHOLD,
        absenceStatus: ATTENDANCE_POLICY.getAbsenceStatus(absentDaysTotal),
      };
    });

    rows.sort((a, b) => a.studentName.localeCompare(b.studentName));

    return { date, rows };
  }

  async recordDailyAttendance(
    supervisorId: string,
    input: RecordAttendanceNormalizedInput
  ): Promise<RecordAttendanceResultDTO> {
    ATTENDANCE_POLICY.assertValidAttendanceDate(input.date);
    ATTENDANCE_POLICY.assertWorkingDay(input.date);

    const placements =
      await this.repo.findSupervisorPlacementsWithEvalStatus(supervisorId);
    const placementByStudentId = new Map<string, AttendancePlacementContext>();
    for (const placement of placements) {
      if (!placementByStudentId.has(placement.studentId)) {
        placementByStudentId.set(placement.studentId, placement);
      }
    }

    const targetPlacements: AttendancePlacementContext[] = [];
    for (const entry of input.entries) {
      const placement = placementByStudentId.get(entry.studentId);
      if (!placement) {
        throw new AppError(
          'Access denied: you are not assigned as the Workplace Supervisor for one or more selected students.',
          403,
          'FORBIDDEN'
        );
      }
      ATTENDANCE_POLICY.assertMutable(
        placement.status,
        placement.evaluationStatus
      );
      ATTENDANCE_POLICY.assertWithinPlacementPeriod(
        input.date,
        placement.startDate,
        placement.endDate
      );
      targetPlacements.push(placement);
    }

    const placementIds = targetPlacements.map((p) => p.id);
    const existingRecordsBefore =
      await this.repo.findAttendanceByPlacementIds(placementIds);

    const parsedDate = new Date(`${input.date}T00:00:00.000Z`);
    const savedRecords = await this.repo.upsertAttendanceBatch(
      input.entries.map((entry, idx) => {
        const placement = targetPlacements[idx];
        return {
          placementId: placement.id,
          supervisorId,
          studentId: placement.studentId,
          date: parsedDate,
          status: entry.status,
          remark: entry.remark ?? null,
        };
      })
    );

    const updatedRecordsAfter =
      await this.repo.findAttendanceByPlacementIds(placementIds);

    const triggeredWarnings: AttendanceWarningEventPayload[] = [];
    const placementById = new Map(targetPlacements.map((p) => [p.id, p]));

    for (const saved of savedRecords) {
      const placement = placementById.get(saved.placementId);
      if (!placement) continue;

      const beforeList = existingRecordsBefore.filter(
        (r) => r.placementId === placement.id
      );
      const afterList = updatedRecordsAfter.filter(
        (r) => r.placementId === placement.id
      );
      const previousAbsentDays =
        ATTENDANCE_POLICY.countStrictAbsentDays(beforeList);
      const currentAbsentDays =
        ATTENDANCE_POLICY.countStrictAbsentDays(afterList);

      const event = buildAttendanceEventPayload({
        placement,
        supervisorId,
        date: saved.date,
        status: saved.status,
        previousAbsentDays,
        currentAbsentDays,
      });

      supervisorAttendanceEventBus.emit(event);

      if (
        event.eventType === 'ATTENDANCE_WARNING_5_ABSENT' &&
        (saved.status === 'ABSENT' || event.crossedThresholdNow)
      ) {
        triggeredWarnings.push(event);
      }
    }

    const responseRecords = savedRecords
      .map((record) => {
        const placement = placementById.get(record.placementId);
        return placement ? toHistoryItemDTO(record, placement) : null;
      })
      .filter((item): item is AttendanceHistoryItemDTO => item !== null);

    return {
      date: input.date,
      recordedCount: responseRecords.length,
      records: responseRecords,
      triggeredWarnings,
    };
  }

  async updateAttendanceRecord(
    supervisorId: string,
    attendanceId: string,
    input: UpdateAttendanceInput
  ): Promise<{
    record: AttendanceHistoryItemDTO;
    triggeredWarning: AttendanceWarningEventPayload | null;
  }> {
    const existing = await this.repo.findAttendanceById(attendanceId);
    if (!existing) {
      throw new AppError('Attendance record not found.', 404, 'NOT_FOUND');
    }

    const placement = await this.repo.findPlacementContextById(
      existing.placementId
    );
    if (!placement || placement.supervisorId !== supervisorId) {
      throw new AppError(
        'Access denied: you cannot update attendance for a student outside your supervision.',
        403,
        'FORBIDDEN'
      );
    }

    ATTENDANCE_POLICY.assertMutable(
      placement.status,
      placement.evaluationStatus
    );
    ATTENDANCE_POLICY.assertWorkingDay(existing.date);
    ATTENDANCE_POLICY.assertWithinPlacementPeriod(
      existing.date,
      placement.startDate,
      placement.endDate
    );

    const recordsBefore = await this.repo.findAttendanceByPlacementIds([
      placement.id,
    ]);
    const previousAbsentDays =
      ATTENDANCE_POLICY.countStrictAbsentDays(recordsBefore);

    const updated = await this.repo.updateAttendanceById(attendanceId, input);
    const recordsAfter = await this.repo.findAttendanceByPlacementIds([
      placement.id,
    ]);
    const currentAbsentDays =
      ATTENDANCE_POLICY.countStrictAbsentDays(recordsAfter);

    const event = buildAttendanceEventPayload({
      placement,
      supervisorId,
      date: updated.date,
      status: updated.status,
      previousAbsentDays,
      currentAbsentDays,
    });
    supervisorAttendanceEventBus.emit(event);

    const triggeredWarning =
      event.eventType === 'ATTENDANCE_WARNING_5_ABSENT' &&
      (updated.status === 'ABSENT' || event.crossedThresholdNow)
        ? event
        : null;

    return {
      record: toHistoryItemDTO(updated, placement),
      triggeredWarning,
    };
  }

  async listAttendanceHistory(
    supervisorId: string,
    query: ListAttendanceQueryInput
  ): Promise<{ items: AttendanceHistoryItemDTO[]; pagination: PaginationMeta }> {
    const placements =
      await this.repo.findSupervisorPlacementsWithEvalStatus(supervisorId);
    const placementById = new Map(placements.map((p) => [p.id, p]));
    const allRecords = await this.repo.findAttendanceByPlacementIds(
      placements.map((p) => p.id)
    );

    const filtered = allRecords
      .map((record) => {
        const placement = placementById.get(record.placementId);
        return placement ? toHistoryItemDTO(record, placement) : null;
      })
      .filter((item): item is AttendanceHistoryItemDTO => item !== null)
      .filter((item) => {
        if (query.studentId && item.studentId !== query.studentId) return false;
        if (query.status && item.status !== query.status) return false;
        if (query.from && item.date < query.from) return false;
        if (query.to && item.date > query.to) return false;
        return true;
      });

    filtered.sort((a, b) =>
      query.order === 'asc'
        ? a.date.localeCompare(b.date)
        : b.date.localeCompare(a.date)
    );

    const totalItems = filtered.length;
    const totalPages = Math.max(1, Math.ceil(totalItems / query.limit));
    const safePage = Math.min(query.page, totalPages);
    const startIndex = (safePage - 1) * query.limit;

    return {
      items: filtered.slice(startIndex, startIndex + query.limit),
      pagination: {
        page: safePage,
        limit: query.limit,
        totalItems,
        totalPages,
        hasNextPage: safePage < totalPages,
        hasPrevPage: safePage > 1,
      },
    };
  }

  async getAttendanceSummaries(
    supervisorId: string
  ): Promise<AttendanceSummariesResponseDTO> {
    const placements =
      await this.repo.findSupervisorPlacementsWithEvalStatus(supervisorId);
    const allRecords = await this.repo.findAttendanceByPlacementIds(
      placements.map((p) => p.id)
    );

    const summaries = placements.map((placement) => {
      const records = allRecords.filter((r) => r.placementId === placement.id);
      return toStudentSummaryDTO(placement, records);
    });

    summaries.sort((a, b) => {
      if (a.absenceThresholdReached !== b.absenceThresholdReached) {
        return a.absenceThresholdReached ? -1 : 1;
      }
      if (b.absentDays !== a.absentDays) {
        return b.absentDays - a.absentDays;
      }
      return a.studentName.localeCompare(b.studentName);
    });

    return {
      threshold: ABSENCE_WARNING_THRESHOLD,
      flaggedCount: summaries.filter((s) => s.absenceThresholdReached).length,
      summaries,
    };
  }

  async getStudentAttendanceSummary(
    supervisorId: string,
    studentId: string
  ): Promise<StudentAttendanceSummaryDTO> {
    const placement =
      await this.repo.findPlacementContextForSupervisorStudent(
        supervisorId,
        studentId
      );
    if (!placement) {
      throw new AppError(
        'Access denied: you are not assigned as the Workplace Supervisor for this student.',
        403,
        'FORBIDDEN'
      );
    }

    const records = await this.repo.findAttendanceByPlacementIds([placement.id]);
    return toStudentSummaryDTO(placement, records);
  }

  async getDbuMonthlyAttendanceSheet(
    supervisorId: string,
    studentId: string,
    options: { period?: number; month?: string } = {},
    supervisorName = 'Company Supervisor'
  ): Promise<DbuMonthlyAttendanceSheetDTO> {
    const placement =
      await this.repo.findPlacementContextForSupervisorStudent(
        supervisorId,
        studentId
      );
    if (!placement) {
      throw new AppError(
        'Access denied: you are not assigned as the Workplace Supervisor for this student.',
        403,
        'FORBIDDEN'
      );
    }

    const records = await this.repo.findAttendanceByPlacementIds([placement.id]);
    const overall = ATTENDANCE_POLICY.summarize(records);
    const grid = ATTENDANCE_POLICY.buildDbuMonthlyGrid(
      placement.startDate,
      placement.endDate,
      records,
      options
    );

    return {
      month: grid.month,
      monthLabel: grid.monthLabel,
      periodNumber: grid.periodNumber,
      periodStartDate: grid.periodStartDate,
      periodEndDate: grid.periodEndDate,
      nextPeriodStartDate: grid.nextPeriodStartDate,
      isPeriodComplete: grid.isPeriodComplete,
      placementStartDate: placement.startDate,
      placementEndDate: placement.endDate,
      workingDaysPolicy: 'MON_FRI',
      availablePeriods: grid.availablePeriods,
      studentId: placement.studentId,
      studentName: placement.studentName,
      studentIdentifier: placement.studentIdentifier,
      companyName: placement.companyName,
      supervisorName,
      totalAbsentInMonth: grid.totalAbsentInMonth,
      totalPresentInMonth: grid.totalPresentInMonth,
      totalLateInMonth: grid.totalLateInMonth,
      totalExcusedInMonth: grid.totalExcusedInMonth,
      totalAbsentOverall: overall.absentDays,
      absenceThresholdReached: overall.absenceThresholdReached,
      absenceFailureReached: overall.absenceFailureReached,
      absenceStatus: overall.absenceStatus,
      weeks: grid.weeks,
    };
  }

  async getMonthlyAttendanceMatrix(
    supervisorId: string,
    requestedMonth?: string,
    studentIdFilter?: string,
    statusFilter?: StoredAttendanceEntry['status']
  ): Promise<MonthlyAttendanceMatrixDTO> {
    const month = requestedMonth ?? new Date().toISOString().slice(0, 7);
    const { monthLabel, days } = ATTENDANCE_POLICY.buildMonthWeekdayColumns(month);

    const placements =
      await this.repo.findSupervisorPlacementsWithEvalStatus(supervisorId);
    const scopedPlacements = studentIdFilter
      ? placements.filter((p) => p.studentId === studentIdFilter)
      : placements;

    const allRecords = await this.repo.findAttendanceByPlacementIds(
      scopedPlacements.map((p) => p.id)
    );

    const rows = scopedPlacements
      .map((placement) => {
        const lockReason = ATTENDANCE_POLICY.getLockReason(
          placement.status,
          placement.evaluationStatus
        );
        const isEditable = lockReason === null;
        const cells: Record<string, MonthlyMatrixCellDTO> = {};

        for (const rec of allRecords) {
          if (rec.placementId !== placement.id) continue;
          if (!rec.date.startsWith(`${month}-`)) continue;
          if (statusFilter && rec.status !== statusFilter) continue;
          cells[rec.date] = {
            attendanceId: rec.id,
            status: rec.status,
            remark: rec.remark,
            isEditable,
            lockReason,
          };
        }

        return {
          studentId: placement.studentId,
          studentName: placement.studentName,
          studentIdentifier: placement.studentIdentifier,
          placementId: placement.id,
          isEditable,
          lockReason,
          cells,
        };
      })
      .sort((a, b) => a.studentName.localeCompare(b.studentName));

    return {
      month,
      monthLabel,
      days,
      rows,
    };
  }

  async getStudentOwnAttendance(
    studentId: string
  ): Promise<StudentAttendanceViewDTO> {
    const placement = await this.repo.findLatestPlacementForStudent(studentId);
    if (!placement) {
      throw new AppError(
        'No active internship placement found for this student.',
        404,
        'NOT_FOUND'
      );
    }

    const records = await this.repo.findAttendanceByPlacementIds([placement.id]);
    const summary = ATTENDANCE_POLICY.summarize(records);

    return {
      placementId: placement.id,
      companyName: placement.companyName,
      placementStatus: placement.status,
      totalDaysRecorded: summary.totalDaysRecorded,
      presentDays: summary.presentDays,
      absentDays: summary.absentDays,
      lateDays: summary.lateDays,
      excusedDays: summary.excusedDays,
      attendanceRate: summary.attendanceRate,
      threshold: summary.threshold,
      absenceThresholdReached: summary.absenceThresholdReached,
      records: records.map((r) => ({
        id: r.id,
        date: r.date,
        status: r.status,
        remark: r.remark,
      })),
    };
  }

  async getMentorStudentProgress(
    mentorId: string,
    studentId: string
  ): Promise<MentorStudentProgressDTO> {
    const placement = await this.repo.findPlacementForMentorAndStudent(
      mentorId,
      studentId
    );
    if (!placement) {
      throw new AppError(
        'Access denied: you are not assigned as the Academic Advisor for this student.',
        403,
        'FORBIDDEN'
      );
    }

    const [attendances, tasks] = await Promise.all([
      this.repo.findAttendanceByPlacementIds([placement.id]),
      this.repo.findTasksByPlacementId(placement.id),
    ]);

    const activeTasks = tasks.filter((t) => t.status !== 'CANCELLED');

    return {
      studentId: placement.studentId,
      studentName: placement.studentName,
      studentIdentifier: placement.studentIdentifier,
      placementId: placement.id,
      placementStatus: placement.status,
      companyName: placement.companyName,
      attendanceSummary: toStudentSummaryDTO(placement, attendances),
      tasksSummary: {
        totalActiveTasks: activeTasks.length,
        assignedCount: tasks.filter((t) => t.status === 'ASSIGNED').length,
        submittedCount: tasks.filter((t) => t.status === 'SUBMITTED').length,
        reviewedCount: tasks.filter((t) => t.status === 'REVIEWED').length,
        returnedCount: tasks.filter((t) => t.status === 'RETURNED').length,
        cancelledCount: tasks.filter((t) => t.status === 'CANCELLED').length,
        recentTasks: tasks.slice(0, 10).map((t) => ({
          id: t.id,
          taskType: t.taskType,
          projectName: t.projectName,
          title: t.title,
          status: t.status,
          maxScore: t.maxScore,
          awardedScore: t.awardedScore,
          dueDate: t.dueDate,
          updatedAt: t.updatedAt,
        })),
      },
    };
  }

  async getDepartmentHeadFlaggedAttendance(): Promise<
    FlaggedAttendanceStudentDTO[]
  > {
    const entries =
      await this.repo.findAllActiveOrAssignedPlacementsWithAbsentRecords();

    const flagged: FlaggedAttendanceStudentDTO[] = [];
    for (const { placement, attendances } of entries) {
      const summary = ATTENDANCE_POLICY.summarize(attendances);
      if (!summary.absenceThresholdReached) continue;

      const latestAbsence = attendances.find((r) => r.status === 'ABSENT');
      flagged.push({
        studentId: placement.studentId,
        studentName: placement.studentName,
        studentIdentifier: placement.studentIdentifier,
        studentEmail: placement.studentEmail,
        placementId: placement.id,
        placementStatus: placement.status,
        companyId: placement.companyId,
        companyName: placement.companyName,
        supervisorId: placement.supervisorId,
        advisorId: placement.advisorId,
        totalDaysRecorded: summary.totalDaysRecorded,
        presentDays: summary.presentDays,
        absentDays: summary.absentDays,
        lateDays: summary.lateDays,
        excusedDays: summary.excusedDays,
        threshold: ABSENCE_WARNING_THRESHOLD,
        latestAbsenceDate: latestAbsence?.date ?? null,
      });
    }

    flagged.sort((a, b) => b.absentDays - a.absentDays);
    return flagged;
  }
}

export const supervisorAttendanceService = new SupervisorAttendanceService(
  supervisorAttendanceRepository
);
