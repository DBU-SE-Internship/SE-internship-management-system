import type { PaginationMeta } from '../../../shared/types/common.types';
import { verifySupervisorPlacementAccess } from '../shared/placement-access.guard';
import { ATTENDANCE_POLICY } from '../domain/attendance.policy';
import { ABSENCE_WARNING_THRESHOLD } from '../shared/supervisor.constants';
import {
  supervisorPlacementRepository,
  type ISupervisorPlacementRepository,
} from '../repositories/placement.repository';
import type {
  AssignedStudentListItemDTO,
  ListAssignedStudentsQuery,
  StudentDetailsDTO,
} from '../types/students.types';

interface PaginatedAssignedStudentsResult {
  items: AssignedStudentListItemDTO[];
  pagination: PaginationMeta;
}

class SupervisorStudentsService {
  constructor(private readonly repository: ISupervisorPlacementRepository) {}

  /**
   * FR-2.1: Returns a paginated, searchable, filterable list of students assigned
   * to the authenticated supervisor.
   */
  async listAssignedStudents(
    supervisorId: string,
    query: ListAssignedStudentsQuery
  ): Promise<PaginatedAssignedStudentsResult> {
    const allPlacements = await this.repository.findPlacementsBySupervisor(
      supervisorId
    );
    const placementIds = allPlacements.map((p) => p.id);

    const [tasks, attendances, evaluations, finalReports] = await Promise.all([
      this.repository.findTasksByPlacementIds(placementIds),
      this.repository.findAttendanceByPlacementIds(placementIds),
      this.repository.findEvaluationsByPlacementIds(placementIds),
      this.repository.findFinalReportsByPlacementIds(placementIds),
    ]);

    const items: AssignedStudentListItemDTO[] = allPlacements.map((placement) => {
      const placementTasks = tasks.filter((t) => t.placementId === placement.id);
      const activeTasksCount = placementTasks.filter(
        (t) => t.status !== 'CANCELLED'
      ).length;
      const pendingReviewsCount = placementTasks.filter(
        (t) => t.status === 'SUBMITTED'
      ).length;

      // Strict ABSENT count (LATE & EXCUSED excluded)
      const totalAbsentDays = attendances.filter(
        (a) => a.placementId === placement.id && a.status === 'ABSENT'
      ).length;

      const evalRecord = evaluations.find((e) => e.placementId === placement.id);
      const reportRecord = finalReports.find((r) => r.placementId === placement.id);

      return {
        studentId: placement.studentId,
        studentName: placement.studentName,
        studentIdentifier: placement.studentIdentifier,
        studentEmail: placement.studentEmail,
        studentPhoneNumber: placement.studentPhoneNumber,
        studentSex: placement.studentSex,
        studentUniversity: placement.studentUniversity,
        studentDepartment: placement.studentDepartment,
        placementId: placement.id,
        companyName: placement.companyName,
        placementStatus: placement.status,
        startDate: placement.startDate,
        endDate: placement.endDate,
        activeTasksCount,
        pendingReviewsCount,
        totalAbsentDays,
        absenceThresholdReached: totalAbsentDays >= ABSENCE_WARNING_THRESHOLD,
        absenceFailureReached: totalAbsentDays > ABSENCE_WARNING_THRESHOLD,
        absenceStatus: ATTENDANCE_POLICY.getAbsenceStatus(totalAbsentDays),
        evaluationStatus: evalRecord?.status ?? 'DRAFT',
        finalReportStatus: reportRecord?.status ?? 'NOT_STARTED',
      };
    });

    const normalizedSearch = query.search?.toLowerCase() ?? '';
    const filtered = items.filter((item) => {
      if (query.status && item.placementStatus !== query.status) {
        return false;
      }
      if (normalizedSearch) {
        const matchesName = item.studentName
          .toLowerCase()
          .includes(normalizedSearch);
        const matchesIdentifier = item.studentIdentifier
          .toLowerCase()
          .includes(normalizedSearch);
        const matchesEmail = item.studentEmail
          .toLowerCase()
          .includes(normalizedSearch);
        const matchesUniversity = item.studentUniversity
          .toLowerCase()
          .includes(normalizedSearch);
        const matchesDepartment = item.studentDepartment
          .toLowerCase()
          .includes(normalizedSearch);
        if (
          !matchesName &&
          !matchesIdentifier &&
          !matchesEmail &&
          !matchesUniversity &&
          !matchesDepartment
        ) {
          return false;
        }
      }
      return true;
    });

    const sortBy = query.sortBy ?? 'studentName';
    const order = query.order ?? 'asc';
    const page = Number.isInteger(query.page) && query.page > 0 ? query.page : 1;
    const limit =
      Number.isInteger(query.limit) && query.limit > 0 ? query.limit : 10;

    const direction = order === 'desc' ? -1 : 1;
    filtered.sort((a, b) => {
      const valA = sortBy === 'status' ? a.placementStatus : a[sortBy];
      const valB = sortBy === 'status' ? b.placementStatus : b[sortBy];
      return valA.localeCompare(valB) * direction;
    });

    const totalItems = filtered.length;
    const totalPages = Math.max(1, Math.ceil(totalItems / limit));
    const safePage = Math.min(page, totalPages);
    const startIndex = (safePage - 1) * limit;
    const paginatedItems = filtered.slice(startIndex, startIndex + limit);

    return {
      items: paginatedItems,
      pagination: {
        page: safePage,
        limit,
        totalItems,
        totalPages,
        hasNextPage: safePage < totalPages,
        hasPrevPage: safePage > 1,
      },
    };
  }

  /**
   * FR-2.2 - FR-2.5: Returns permitted student profile, placement, Academic Advisor
   * contact info, and activity summaries after verifying assignment ownership.
   */
  async getAssignedStudentDetails(
    supervisorId: string,
    studentId: string
  ): Promise<StudentDetailsDTO> {
    const placement = await verifySupervisorPlacementAccess(
      supervisorId,
      studentId,
      this.repository
    );

    const [tasks, attendances, evaluations, finalReports] = await Promise.all([
      this.repository.findTasksByPlacementIds([placement.id]),
      this.repository.findAttendanceByPlacementIds([placement.id]),
      this.repository.findEvaluationsByPlacementIds([placement.id]),
      this.repository.findFinalReportsByPlacementIds([placement.id]),
    ]);

    const activeTasks = tasks.filter((t) => t.status !== 'CANCELLED');
    const sortedAttendances = [...attendances].sort((a, b) =>
      b.date.localeCompare(a.date)
    );
    const absentDays = attendances.filter((a) => a.status === 'ABSENT').length;

    const evalRecord = evaluations[0];
    const reportRecord = finalReports[0];

    return {
      student: {
        id: placement.studentId,
        name: placement.studentName,
        identifier: placement.studentIdentifier,
        email: placement.studentEmail,
        phoneNumber: placement.studentPhoneNumber,
        sex: placement.studentSex,
        university: placement.studentUniversity,
        department: placement.studentDepartment,
        academicYear: placement.academicYear,
        batch: placement.batch,
      },
      company: {
        id: placement.companyId,
        name: placement.companyName,
        sector: placement.companySector,
        address: placement.companyAddress,
      },
      placement: {
        id: placement.id,
        status: placement.status,
        startDate: placement.startDate,
        endDate: placement.endDate,
      },
      academicAdvisor:
        placement.advisorId &&
        placement.advisorName &&
        placement.advisorIdentifier &&
        placement.advisorEmail
          ? {
              id: placement.advisorId,
              name: placement.advisorName,
              identifier: placement.advisorIdentifier,
              email: placement.advisorEmail,
              phoneNumber: placement.advisorPhoneNumber,
            }
          : null,
      tasksSummary: {
        totalActiveTasks: activeTasks.length,
        assignedCount: tasks.filter((t) => t.status === 'ASSIGNED').length,
        submittedCount: tasks.filter((t) => t.status === 'SUBMITTED').length,
        reviewedCount: tasks.filter((t) => t.status === 'REVIEWED').length,
        returnedCount: tasks.filter((t) => t.status === 'RETURNED').length,
        cancelledCount: tasks.filter((t) => t.status === 'CANCELLED').length,
        recentTasks: tasks.slice(0, 5).map((t) => ({
          id: t.id,
          title: t.title,
          dueDate: t.dueDate,
          status: t.status,
        })),
      },
      attendanceSummary: {
        totalDaysRecorded: attendances.length,
        presentDays: attendances.filter((a) => a.status === 'PRESENT').length,
        absentDays,
        lateDays: attendances.filter((a) => a.status === 'LATE').length,
        excusedDays: attendances.filter((a) => a.status === 'EXCUSED').length,
        threshold: ABSENCE_WARNING_THRESHOLD,
        absenceThresholdReached: absentDays >= ABSENCE_WARNING_THRESHOLD,
        absenceFailureReached: absentDays > ABSENCE_WARNING_THRESHOLD,
        absenceStatus: ATTENDANCE_POLICY.getAbsenceStatus(absentDays),
        recentRecords: sortedAttendances.slice(0, 7).map((a) => ({
          id: a.id,
          date: a.date,
          status: a.status,
          remark: a.remark,
        })),
      },
      evaluationSummary: {
        status: evalRecord?.status ?? 'DRAFT',
        percentage: evalRecord?.percentage ?? null,
        submittedAt: evalRecord?.submittedAt ?? null,
      },
      finalReportSummary: {
        status: reportRecord?.status ?? 'NOT_STARTED',
        submittedAt: reportRecord?.submittedAt ?? null,
      },
    };
  }
}

export const supervisorStudentsService = new SupervisorStudentsService(
  supervisorPlacementRepository
);
