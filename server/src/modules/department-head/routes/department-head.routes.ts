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
} from '../controllers/students.controller';
import {
  getMentorManagementOverviewHandler,
  getAcademicMentorHandler,
  getMentorAssignedStudentsHandler,
  listAcademicMentorsHandler,
  listMentorWorkloadsHandler,
  updateMentorCapacityHandler,
} from '../controllers/mentors.controller';
import {
  companyListQuerySchema,
  companyParamsSchema,
  availableMentorListQuerySchema,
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
} from '../validations/department-head.validation';

const departmentHeadRoutes = Router();

departmentHeadRoutes.use(
  authenticateSession,
  requireRole([ROLES.DEPARTMENT_HEAD])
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

export default departmentHeadRoutes;