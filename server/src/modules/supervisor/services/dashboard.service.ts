import { ABSENCE_WARNING_THRESHOLD } from '../shared/supervisor.constants';
import {
  supervisorDashboardRepository,
  type ISupervisorDashboardRepository,
} from '../repositories/dashboard.repository';
import type {
  AbsenceWarningItemDTO,
  AbsenceWarningsResponseDTO,
  AssignedStudentCountDTO,
  PendingTaskReviewsCountDTO,
  SupervisorDashboardSummaryDTO,
  UnreadMessagesCountDTO,
  UpcomingSupervisionVisitDTO,
  UpcomingVisitsResponseDTO,
} from '../types/dashboard.types';

/**
 * Factory building the aggregated SupervisorDashboardSummaryDTO from modular query slices.
 */
function buildDashboardSummaryDTO(params: {
  supervisorId: string;
  studentCounts: AssignedStudentCountDTO;
  taskReviews: PendingTaskReviewsCountDTO;
  absenceData: AbsenceWarningsResponseDTO;
  visitsData: UpcomingVisitsResponseDTO;
  messagesData: UnreadMessagesCountDTO;
}): SupervisorDashboardSummaryDTO {
  return {
    supervisorId: params.supervisorId,
    assignedStudentsCount: params.studentCounts.assignedStudentsCount,
    activePlacementsCount: params.studentCounts.activePlacementsCount,
    pendingTaskReviewsCount: params.taskReviews.pendingTaskReviewsCount,
    absenceWarningsCount: params.absenceData.warningsCount,
    absenceWarnings: params.absenceData.warnings,
    upcomingVisitsCount: params.visitsData.upcomingVisitsCount,
    upcomingVisits: params.visitsData.visits,
    unreadMessagesCount: params.messagesData.unreadMessagesCount,
    lastUpdatedAt: new Date().toISOString(),
  };
}

export class SupervisorDashboardService {
  constructor(private readonly repository: ISupervisorDashboardRepository) {}

  /**
   * FR-1.1 (#89): Returns total unique assigned students and active placements.
   */
  async getAssignedStudentCount(supervisorId: string): Promise<AssignedStudentCountDTO> {
    const placements = await this.repository.findPlacementsBySupervisor(supervisorId);
    const uniqueStudents = new Set(placements.map((p) => p.studentId));
    const activePlacementsCount = placements.filter(
      (p) => p.status === 'ACTIVE' || p.status === 'ASSIGNED'
    ).length;

    return {
      supervisorId,
      assignedStudentsCount: uniqueStudents.size,
      activePlacementsCount,
    };
  }

  /**
   * FR-1.3 (#90): Returns count of task submissions awaiting supervisor review (status === 'SUBMITTED').
   */
  async getPendingTaskReviewsCount(
    supervisorId: string
  ): Promise<PendingTaskReviewsCountDTO> {
    const tasks = await this.repository.findTasksBySupervisor(supervisorId);
    const pendingTaskReviewsCount = tasks.filter(
      (task) => task.status === 'SUBMITTED'
    ).length;

    return {
      supervisorId,
      pendingTaskReviewsCount,
    };
  }

  /**
   * FR-1.4 (#91): Strictly counts cumulative ABSENT records per placement (LATE & EXCUSED excluded)
   * and returns students meeting or exceeding ABSENCE_WARNING_THRESHOLD (5 days).
   */
  async getAbsenceWarnings(supervisorId: string): Promise<AbsenceWarningsResponseDTO> {
    const [placements, attendanceRecords] = await Promise.all([
      this.repository.findPlacementsBySupervisor(supervisorId),
      this.repository.findAttendanceBySupervisor(supervisorId),
    ]);

    const absentStatsByPlacement = new Map<
      string,
      { count: number; lastAbsentDate: string | null }
    >();

    for (const record of attendanceRecords) {
      if (record.status !== 'ABSENT') continue;

      const current = absentStatsByPlacement.get(record.placementId) ?? {
        count: 0,
        lastAbsentDate: null,
      };
      const nextCount = current.count + 1;
      const latestDate =
        !current.lastAbsentDate || record.date > current.lastAbsentDate
          ? record.date
          : current.lastAbsentDate;

      absentStatsByPlacement.set(record.placementId, {
        count: nextCount,
        lastAbsentDate: latestDate,
      });
    }

    const warnings: AbsenceWarningItemDTO[] = [];

    for (const placement of placements) {
      const stats = absentStatsByPlacement.get(placement.id);
      if (stats && stats.count >= ABSENCE_WARNING_THRESHOLD) {
        warnings.push({
          studentId: placement.studentId,
          studentName: placement.studentName,
          studentIdentifier: placement.studentIdentifier,
          placementId: placement.id,
          companyName: placement.companyName,
          totalAbsentDays: stats.count,
          threshold: ABSENCE_WARNING_THRESHOLD,
          lastAbsentDate: stats.lastAbsentDate,
        });
      }
    }

    warnings.sort((a, b) => b.totalAbsentDays - a.totalAbsentDays);

    return {
      supervisorId,
      threshold: ABSENCE_WARNING_THRESHOLD,
      warningsCount: warnings.length,
      warnings,
    };
  }

  /**
   * FR-1.5 (#92): Returns upcoming supervision visits (scheduledAt > now, excluding CANCELLED & COMPLETED).
   */
  async getUpcomingVisits(supervisorId: string): Promise<UpcomingVisitsResponseDTO> {
    const nowMs = Date.now();
    const allVisits = await this.repository.findVisitsBySupervisor(supervisorId);

    const upcomingVisits: UpcomingSupervisionVisitDTO[] = allVisits
      .filter((visit) => {
        const scheduledMs = new Date(visit.scheduledAt).getTime();
        return (
          visit.status !== 'CANCELLED' &&
          visit.status !== 'COMPLETED' &&
          scheduledMs > nowMs
        );
      })
      .sort(
        (a, b) =>
          new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime()
      )
      .map((visit) => ({
        id: visit.id,
        placementId: visit.placementId,
        studentId: visit.studentId,
        studentName: visit.studentName,
        studentIdentifier: visit.studentIdentifier,
        advisorId: visit.advisorId,
        advisorName: visit.advisorName,
        companyName: visit.companyName,
        scheduledAt: visit.scheduledAt,
        purpose: visit.purpose,
        location: visit.location,
        status: visit.status,
      }));

    return {
      supervisorId,
      upcomingVisitsCount: upcomingVisits.length,
      visits: upcomingVisits,
    };
  }

  /**
   * FR-1.5 (#93): Returns total unread direct messages across Advisor-Supervisor conversations.
   */
  async getUnreadMessagesCount(supervisorId: string): Promise<UnreadMessagesCountDTO> {
    const threads = await this.repository.findUnreadMessageThreadsBySupervisor(
      supervisorId
    );
    const unreadMessagesCount = threads.reduce(
      (sum, thread) => sum + thread.unreadCount,
      0
    );

    return {
      supervisorId,
      unreadMessagesCount,
    };
  }

  /**
   * Aggregated dashboard summary endpoint combining #89 through #93.
   */
  async getDashboardSummary(
    supervisorId: string
  ): Promise<SupervisorDashboardSummaryDTO> {
    const [studentCounts, taskReviews, absenceData, visitsData, messagesData] =
      await Promise.all([
        this.getAssignedStudentCount(supervisorId),
        this.getPendingTaskReviewsCount(supervisorId),
        this.getAbsenceWarnings(supervisorId),
        this.getUpcomingVisits(supervisorId),
        this.getUnreadMessagesCount(supervisorId),
      ]);

    return buildDashboardSummaryDTO({
      supervisorId,
      studentCounts,
      taskReviews,
      absenceData,
      visitsData,
      messagesData,
    });
  }
}

export const supervisorDashboardService = new SupervisorDashboardService(
  supervisorDashboardRepository
);
