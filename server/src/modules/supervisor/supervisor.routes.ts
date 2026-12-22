import { Router } from 'express';
import { PORTAL_TYPES, ROLES } from '../../shared/constants/roles';
import {
  authenticateSession,
  requireActiveAccount,
} from '../../shared/middleware/auth.middleware';
import { requirePortal, requireRole } from '../../shared/middleware/rbac.middleware';
import { validate } from '../../shared/middleware/validate';
import {
  getFlaggedAttendanceForDepartmentHeadHandler,
  getMentorStudentProgressHandler,
} from './controllers/attendance.controller';
import {
  downloadDepartmentHeadMonthlyReportPdfHandler,
  getDepartmentHeadMonthlyReportDetailHandler,
  listDepartmentHeadMonthlyReportsHandler,
} from './controllers/evaluations.controller';
import {
  downloadDepartmentHeadFinalReportPdfHandler,
  listSubmittedFinalReportsForDepartmentHeadHandler,
} from './controllers/final-reports.controller';
import { downloadSupervisorChatAttachmentHandler } from './controllers/messages.controller';
import { downloadTaskAttachmentHandler } from './controllers/tasks.controller';
import attendanceRoutes from './routes/attendance.routes';
import dashboardRoutes from './routes/dashboard.routes';
import evaluationsRoutes from './routes/evaluations.routes';
import finalReportsRoutes from './routes/final-reports.routes';
import messagesRoutes from './routes/messages.routes';
import notificationsRoutes from './routes/notifications.routes';
import studentTasksRoutes from './routes/student-tasks.routes';
import studentsRoutes from './routes/students.routes';
import tasksRoutes from './routes/tasks.routes';
import visitsRoutes from './routes/visits.routes';
import { listSubmittedReportsQuerySchema } from './validations/final-reports.validation';
import {
  listDepartmentHeadMonthlyReportsQuerySchema,
  monthlyEvaluationParamsSchema,
} from './validations/evaluations.validation';
import { chatAttachmentParamsSchema } from './validations/messages.validation';
import { studentIdParamsSchema } from './validations/students.validation';
import { attachmentIdParamsSchema } from './validations/tasks.validation';

const supervisorRoutes = Router();

// All /api/supervisor endpoints require an authenticated, ACTIVE session
supervisorRoutes.use(authenticateSession);
supervisorRoutes.use(requireActiveAccount);

// Download task brief or student submission documents
supervisorRoutes.get(
  '/attachments/:attachmentId',
  requireRole([
    ROLES.SUPERVISOR,
    ROLES.STUDENT,
    ROLES.MENTOR,
    ROLES.DEPARTMENT_HEAD,
  ]),
  validate({ params: attachmentIdParamsSchema }),
  downloadTaskAttachmentHandler
);

// Download supervisor-mentor chat attachments
supervisorRoutes.get(
  '/messages/attachments/:fileName',
  requireRole([ROLES.SUPERVISOR, ROLES.MENTOR]),
  validate({ params: chatAttachmentParamsSchema }),
  downloadSupervisorChatAttachmentHandler
);

// FR-3.5 (#120, #121): Student-facing supervisor task retrieval & submissions
supervisorRoutes.use(
  '/student',
  requirePortal(PORTAL_TYPES.INSIDER),
  requireRole([ROLES.STUDENT]),
  studentTasksRoutes
);

// FR-7.1 & FR-5.5 (#156): Academic Advisor read-only workplace progress & attendance
supervisorRoutes.get(
  '/mentor/students/:studentId/progress',
  requirePortal(PORTAL_TYPES.INSIDER),
  requireRole([ROLES.MENTOR]),
  validate({ params: studentIdParamsSchema }),
  getMentorStudentProgressHandler
);

// FR-5.4 (#154): Department Head flagged 5-day ABSENT students list
supervisorRoutes.get(
  '/department-head/attendance/flagged',
  requirePortal(PORTAL_TYPES.INSIDER),
  requireRole([ROLES.DEPARTMENT_HEAD]),
  getFlaggedAttendanceForDepartmentHeadHandler
);

// Department Head read-only list & detail of submitted Combined Monthly Reports (Attendance + Evaluation)
supervisorRoutes.get(
  '/department-head/monthly-reports',
  requirePortal(PORTAL_TYPES.INSIDER),
  requireRole([ROLES.DEPARTMENT_HEAD]),
  validate({ query: listDepartmentHeadMonthlyReportsQuerySchema }),
  listDepartmentHeadMonthlyReportsHandler
);

supervisorRoutes.get(
  '/department-head/monthly-reports/:studentId/:monthNumber',
  requirePortal(PORTAL_TYPES.INSIDER),
  requireRole([ROLES.DEPARTMENT_HEAD]),
  validate({ params: monthlyEvaluationParamsSchema }),
  getDepartmentHeadMonthlyReportDetailHandler
);

supervisorRoutes.get(
  '/department-head/monthly-reports/:studentId/:monthNumber/pdf',
  requirePortal(PORTAL_TYPES.INSIDER),
  requireRole([ROLES.DEPARTMENT_HEAD]),
  validate({ params: monthlyEvaluationParamsSchema }),
  downloadDepartmentHeadMonthlyReportPdfHandler
);

// FR-6.4: Department Head read-only list of submitted Final Internship Reports
supervisorRoutes.get(
  '/final-reports/submitted',
  requirePortal(PORTAL_TYPES.INSIDER),
  requireRole([ROLES.DEPARTMENT_HEAD]),
  validate({ query: listSubmittedReportsQuerySchema }),
  listSubmittedFinalReportsForDepartmentHeadHandler
);

supervisorRoutes.get(
  '/department-head/final-reports/:studentId/pdf',
  requirePortal(PORTAL_TYPES.INSIDER),
  requireRole([ROLES.DEPARTMENT_HEAD]),
  validate({ params: studentIdParamsSchema }),
  downloadDepartmentHeadFinalReportPdfHandler
);

// Workplace Supervisor portal routes
const supervisorPortalRoutes = Router();
supervisorPortalRoutes.use(requirePortal(PORTAL_TYPES.OUTSIDER));
supervisorPortalRoutes.use(requireRole([ROLES.SUPERVISOR]));

supervisorPortalRoutes.use('/dashboard', dashboardRoutes);
supervisorPortalRoutes.use('/students', studentsRoutes);
supervisorPortalRoutes.use('/tasks', tasksRoutes);
supervisorPortalRoutes.use('/evaluations', evaluationsRoutes);
supervisorPortalRoutes.use('/attendance', attendanceRoutes);
supervisorPortalRoutes.use('/visits', visitsRoutes);
supervisorPortalRoutes.use('/messages', messagesRoutes);
supervisorPortalRoutes.use('/final-reports', finalReportsRoutes);
supervisorPortalRoutes.use('/notifications', notificationsRoutes);

supervisorRoutes.use('/', supervisorPortalRoutes);

export default supervisorRoutes;
