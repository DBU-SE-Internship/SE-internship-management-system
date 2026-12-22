import { Router } from 'express';
import { ROLES } from '../../../shared/constants/roles';
import { authenticateSession } from '../../../shared/middleware/auth.middleware';
import { requireRole } from '../../../shared/middleware/rbac.middleware';
import { validate } from '../../../shared/middleware/validate';
import {
  getManagedCompanyHandler,
  listManagedCompaniesHandler,
  updateManagedCompanyProfileHandler,
  updateManagedCompanyStatusHandler,
} from '../controllers/companies.controller';
import {
  createStudentMentorAssignmentHandler,
  listAvailableMentorsHandler,
  reassignStudentMentorAssignmentHandler,
} from '../controllers/mentor-assignments.controller';
import {
  getDepartmentHeadStudentProfileHandler,
  listDepartmentHeadStudentsHandler,
  updateStudentAccountStatusHandler,
} from '../controllers/students.controller';
import {
  assignStudentPlacementHandler,
  listStudentPlacementOptionsHandler,
  unassignStudentPlacementHandler,
} from '../controllers/student-placement-adjustments.controller';
import {
  getDepartmentHeadMonthlyAttendanceRosterHandler,
  getDepartmentHeadAttendanceRecordHandler,
  getDepartmentHeadAttendanceReportSummaryHandler,
  getDepartmentHeadStudentAttendanceSummaryHandler,
  listDepartmentHeadAttendanceHandler,
} from '../controllers/attendance-management.controller';
import {
  getDepartmentHeadAppealByIdHandler,
  getDepartmentHeadAppealEvidenceHandler,
  getDepartmentHeadAppealsOverviewHandler,
  listDepartmentHeadAppealsHandler,
  reviewDepartmentHeadAppealHandler,
} from '../controllers/appeals.controller';
import {
  listDepartmentHeadNotificationsHandler,
  markAllDepartmentHeadNotificationsAsReadHandler,
  markDepartmentHeadNotificationAsReadHandler,
} from '../controllers/notifications.controller';
import {
  getMentorManagementOverviewHandler,
  getAcademicMentorHandler,
  getMentorAssignedStudentsHandler,
  listAcademicMentorsHandler,
  listMentorWorkloadsHandler,
  updateMentorCapacityHandler,
  updateMentorAccountStatusHandler,
} from '../controllers/mentors.controller';
import {
  companyListQuerySchema,
  companyParamsSchema,
  availableMentorListQuerySchema,
  assignStudentPlacementSchema,
  createStudentMentorAssignmentSchema,
  studentListQuerySchema,
  studentParamsSchema,
  mentorAssignedStudentsQuerySchema,
  mentorListQuerySchema,
  mentorParamsSchema,
  mentorWorkloadQuerySchema,
  updateMentorCapacitySchema,
  updateCompanyProfileSchema,
  updateCompanyStatusSchema,
  updateUserAccountStatusSchema,
} from '../validations/department-head.validation';
import {
  assignDefensePanelHandler,
  createDefenseRoomHandler,
  createDefenseScheduleHandler,
  createExternalEvaluatorHandler,
  createRubricCriterionHandler,
  listConsolidatedScoresHandler,
  listDefenseRoomsHandler,
  listEligibleEvaluatorsHandler,
  listRubricCriteriaHandler,
  unlockDefenseEvaluationHandler,
  updateExternalEvaluatorLifecycleHandler,
  updateRubricCriterionHandler,
} from '../controllers/defense-management.controller';
import {
  assignDefensePanelSchema,
  createDefenseRoomSchema,
  createDefenseScheduleSchema,
  createExternalEvaluatorSchema,
  createRubricCriterionSchema,
  criterionParamsSchema,
  evaluationParamsSchema,
  evaluatorParamsSchema,
  roomParamsSchema,
  updateExternalEvaluatorLifecycleSchema,
  updateRubricCriterionSchema,
} from '../validations/defense-management.validation';
import placementManagementRoutes from './placement-management.routes';
import visitsRoutes from './visits.routes';
import {
  attendanceMonthlyRosterQuerySchema,
  attendanceIdParamsSchema,
  attendanceManagementFilterQuerySchema,
  attendanceManagementListQuerySchema,
  attendanceStudentIdParamsSchema,
  studentAttendanceSummaryQuerySchema,
} from '../validations/attendance-management.validation';
import {
  appealIdParamSchema,
  departmentHeadAppealListQuerySchema,
  updateAppealReviewSchema,
} from '../validations/appeals.validation';
import { departmentHeadNotificationIdParamSchema } from '../validations/notifications.validation';
import {
  getDepartmentHeadReportHandler,
  getDepartmentHeadReportsOverviewHandler,
} from '../controllers/reports.controller';
import { getDepartmentHeadDashboardAnalyticsHandler } from '../controllers/dashboard-analytics.controller';
import {
  downloadDepartmentHeadMentorReportArchiveHandler,
  downloadDepartmentHeadMentorReportAttachmentHandler,
  downloadDepartmentHeadSupervisorReportArchiveHandler,
  downloadDepartmentHeadSupervisorReportAttachmentHandler,
  listDepartmentHeadReportSubmissionsHandler,
} from '../controllers/report-submissions.controller';
import {
  getInternshipApplicationCycleHandler,
  updateInternshipApplicationCycleHandler,
} from '../controllers/application-cycle.controller';
import {
  departmentHeadReportQuerySchema,
  departmentHeadReportsOverviewQuerySchema,
} from '../validations/reports.validation';
import { updateInternshipApplicationCycleSchema } from '../validations/application-cycle.validation';
import { departmentHeadDashboardAnalyticsQuerySchema } from '../validations/dashboard-analytics.validation';
import {
  reportSubmissionParamsSchema,
  reportSubmissionsArchiveQuerySchema,
  reportSubmissionsQuerySchema,
} from '../validations/report-submissions.validation';

const departmentHeadRoutes = Router();

departmentHeadRoutes.use(
  authenticateSession,
  requireRole([ROLES.DEPARTMENT_HEAD])
);

departmentHeadRoutes.get(
  '/application-cycle',
  getInternshipApplicationCycleHandler
);
departmentHeadRoutes.get(
  '/dashboard/analytics',
  validate({ query: departmentHeadDashboardAnalyticsQuerySchema }),
  getDepartmentHeadDashboardAnalyticsHandler
);
departmentHeadRoutes.put(
  '/application-cycle',
  validate({ body: updateInternshipApplicationCycleSchema }),
  updateInternshipApplicationCycleHandler
);

departmentHeadRoutes.get(
  '/reports/overview',
  validate({ query: departmentHeadReportsOverviewQuerySchema }),
  getDepartmentHeadReportsOverviewHandler
);
departmentHeadRoutes.get(
  '/reports/submissions',
  validate({ query: reportSubmissionsQuerySchema }),
  listDepartmentHeadReportSubmissionsHandler
);
departmentHeadRoutes.get(
  '/reports/submissions/mentor/archive',
  validate({ query: reportSubmissionsArchiveQuerySchema }),
  downloadDepartmentHeadMentorReportArchiveHandler
);
departmentHeadRoutes.get(
  '/reports/submissions/mentor/:reportId/file',
  validate({ params: reportSubmissionParamsSchema }),
  downloadDepartmentHeadMentorReportAttachmentHandler
);
departmentHeadRoutes.get(
  '/reports/submissions/supervisor/archive',
  validate({ query: reportSubmissionsArchiveQuerySchema }),
  downloadDepartmentHeadSupervisorReportArchiveHandler
);
departmentHeadRoutes.get(
  '/reports/submissions/supervisor/:reportId/file',
  validate({ params: reportSubmissionParamsSchema }),
  downloadDepartmentHeadSupervisorReportAttachmentHandler
);
departmentHeadRoutes.get(
  '/reports',
  validate({ query: departmentHeadReportQuerySchema }),
  getDepartmentHeadReportHandler
);
departmentHeadRoutes.get(
  '/notifications',
  listDepartmentHeadNotificationsHandler
);
departmentHeadRoutes.patch(
  '/notifications/read-all',
  markAllDepartmentHeadNotificationsAsReadHandler
);
departmentHeadRoutes.patch(
  '/notifications/:notificationId/read',
  validate({ params: departmentHeadNotificationIdParamSchema }),
  markDepartmentHeadNotificationAsReadHandler
);

departmentHeadRoutes.get(
  '/appeals/overview',
  getDepartmentHeadAppealsOverviewHandler
);
departmentHeadRoutes.get(
  '/appeals',
  validate({ query: departmentHeadAppealListQuerySchema }),
  listDepartmentHeadAppealsHandler
);
departmentHeadRoutes.get(
  '/appeals/:appealId/evidence',
  validate({ params: appealIdParamSchema }),
  getDepartmentHeadAppealEvidenceHandler
);
departmentHeadRoutes.patch(
  '/appeals/:appealId/review',
  validate({
    params: appealIdParamSchema,
    body: updateAppealReviewSchema,
  }),
  reviewDepartmentHeadAppealHandler
);
departmentHeadRoutes.get(
  '/appeals/:appealId',
  validate({ params: appealIdParamSchema }),
  getDepartmentHeadAppealByIdHandler
);

departmentHeadRoutes.get(
  '/students',
  validate({ query: studentListQuerySchema }),
  listDepartmentHeadStudentsHandler
);
departmentHeadRoutes.get(
  '/students/:studentId',
  validate({ params: studentParamsSchema }),
  getDepartmentHeadStudentProfileHandler
);
departmentHeadRoutes.patch(
  '/students/:studentId/status',
  validate({
    params: studentParamsSchema,
    body: updateUserAccountStatusSchema,
  }),
  updateStudentAccountStatusHandler
);
departmentHeadRoutes.get(
  '/students/:studentId/placement-options',
  validate({ params: studentParamsSchema }),
  listStudentPlacementOptionsHandler
);
departmentHeadRoutes.post(
  '/students/:studentId/placement',
  validate({
    params: studentParamsSchema,
    body: assignStudentPlacementSchema,
  }),
  assignStudentPlacementHandler
);
departmentHeadRoutes.delete(
  '/students/:studentId/placement',
  validate({ params: studentParamsSchema }),
  unassignStudentPlacementHandler
);
departmentHeadRoutes.post(
  '/students/:studentId/mentor-assignment',
  validate({
    params: studentParamsSchema,
    body: createStudentMentorAssignmentSchema,
  }),
  createStudentMentorAssignmentHandler
);
departmentHeadRoutes.post(
  '/students/:studentId/mentor-assignment/reassign',
  validate({
    params: studentParamsSchema,
    body: createStudentMentorAssignmentSchema,
  }),
  reassignStudentMentorAssignmentHandler
);
departmentHeadRoutes.get(
  '/mentors',
  validate({ query: mentorListQuerySchema }),
  listAcademicMentorsHandler
);
departmentHeadRoutes.get(
  '/mentors/available',
  validate({ query: availableMentorListQuerySchema }),
  listAvailableMentorsHandler
);
departmentHeadRoutes.get(
  '/mentors/overview',
  getMentorManagementOverviewHandler
);
departmentHeadRoutes.get(
  '/mentors/workload',
  validate({ query: mentorWorkloadQuerySchema }),
  listMentorWorkloadsHandler
);
departmentHeadRoutes.patch(
  '/mentors/:mentorId/status',
  validate({
    params: mentorParamsSchema,
    body: updateUserAccountStatusSchema,
  }),
  updateMentorAccountStatusHandler
);
departmentHeadRoutes.patch(
  '/mentors/:mentorId/capacity',
  validate({ params: mentorParamsSchema, body: updateMentorCapacitySchema }),
  updateMentorCapacityHandler
);
departmentHeadRoutes.get(
  '/mentors/:mentorId',
  validate({ params: mentorParamsSchema }),
  getAcademicMentorHandler
);
departmentHeadRoutes.get(
  '/mentors/:mentorId/assigned-students',
  validate({
    params: mentorParamsSchema,
    query: mentorAssignedStudentsQuerySchema,
  }),
  getMentorAssignedStudentsHandler
);
departmentHeadRoutes.get(
  '/companies',
  validate({ query: companyListQuerySchema }),
  listManagedCompaniesHandler
);
departmentHeadRoutes.get(
  '/companies/:companyId',
  validate({ params: companyParamsSchema }),
  getManagedCompanyHandler
);
departmentHeadRoutes.patch(
  '/companies/:companyId',
  validate({ params: companyParamsSchema, body: updateCompanyProfileSchema }),
  updateManagedCompanyProfileHandler
);
departmentHeadRoutes.patch(
  '/companies/:companyId/status',
  validate({ params: companyParamsSchema, body: updateCompanyStatusSchema }),
  updateManagedCompanyStatusHandler
);

// Defense Committee Management Routes
departmentHeadRoutes.get(
  '/defense-committee/members',
  listEligibleEvaluatorsHandler
);
departmentHeadRoutes.post(
  '/defense-committee/members',
  validate({ body: createExternalEvaluatorSchema }),
  createExternalEvaluatorHandler
);
departmentHeadRoutes.patch(
  '/defense-committee/members/:userId/lifecycle',
  validate({ params: evaluatorParamsSchema, body: updateExternalEvaluatorLifecycleSchema }),
  updateExternalEvaluatorLifecycleHandler
);
departmentHeadRoutes.get('/defense-rooms', listDefenseRoomsHandler);
departmentHeadRoutes.post(
  '/defense-rooms',
  validate({ body: createDefenseRoomSchema }),
  createDefenseRoomHandler
);
departmentHeadRoutes.put(
  '/defense-rooms/:roomId/panel',
  validate({ params: roomParamsSchema, body: assignDefensePanelSchema }),
  assignDefensePanelHandler
);
departmentHeadRoutes.post(
  '/defense-schedules',
  validate({ body: createDefenseScheduleSchema }),
  createDefenseScheduleHandler
);
departmentHeadRoutes.get('/defense-rubric', listRubricCriteriaHandler);
departmentHeadRoutes.post(
  '/defense-rubric',
  validate({ body: createRubricCriterionSchema }),
  createRubricCriterionHandler
);
departmentHeadRoutes.patch(
  '/defense-rubric/:criterionId',
  validate({ params: criterionParamsSchema, body: updateRubricCriterionSchema }),
  updateRubricCriterionHandler
);
departmentHeadRoutes.get('/defense-scores', listConsolidatedScoresHandler);
departmentHeadRoutes.patch(
  '/defense-scores/:evaluationId/unlock',
  validate({ params: evaluationParamsSchema }),
  unlockDefenseEvaluationHandler
);

departmentHeadRoutes.use('/placements', placementManagementRoutes);

departmentHeadRoutes.get(
  '/attendance/report-summary',
  validate({ query: attendanceManagementFilterQuerySchema }),
  getDepartmentHeadAttendanceReportSummaryHandler
);
departmentHeadRoutes.get(
  '/attendance/monthly-roster',
  validate({ query: attendanceMonthlyRosterQuerySchema }),
  getDepartmentHeadMonthlyAttendanceRosterHandler
);
departmentHeadRoutes.get(
  '/attendance/students/:studentId/summary',
  validate({
    params: attendanceStudentIdParamsSchema,
    query: studentAttendanceSummaryQuerySchema,
  }),
  getDepartmentHeadStudentAttendanceSummaryHandler
);
departmentHeadRoutes.get(
  '/attendance/:attendanceId',
  validate({ params: attendanceIdParamsSchema }),
  getDepartmentHeadAttendanceRecordHandler
);
departmentHeadRoutes.get(
  '/attendance',
  validate({ query: attendanceManagementListQuerySchema }),
  listDepartmentHeadAttendanceHandler
);

departmentHeadRoutes.use(visitsRoutes);

export default departmentHeadRoutes;