import { Router } from 'express';
import { authRoutes } from './modules/auth';
import { companyRoutes } from './modules/companies';
import companyCapacityRoutes from './modules/department-head/routes/company-capacities.routes';
import departmentHeadRoutes from './modules/department-head/routes/department-head.routes';
import { mentorRoutes } from './modules/mentor';
import { studentRoutes } from './modules/student';
import { supervisorRoutes } from './modules/supervisor';
import { userRoutes } from './modules/users';
import { defenseCommitteeRoutes } from './modules/defense-committee';
import { gradingRoutes } from './modules/grading';
import { systemAdminRoutes } from './modules/system-admin';

const router = Router();

// Module routers
router.use('/portal-auth', authRoutes);
router.use('/users', userRoutes);
router.use('/department-head', departmentHeadRoutes);
// Mount companyRoutes before companyCapacityRoutes so /me/* and /approved-capacities
// are matched before companyCapacityRoutes's DH/COMPANY_REP middleware runs.
router.use('/companies', companyRoutes);
router.use('/companies', companyCapacityRoutes);
// router.use('/placements', placementRoutes);
// router.use('/reports', reportRoutes);
// router.use('/tasks', taskRoutes);
// router.use('/attendance', attendanceRoutes);
// router.use('/defense', defenseRoutes);
// router.use('/appeals', appealRoutes);
// router.use('/notifications', notificationRoutes);
router.use('/mentor', mentorRoutes);
router.use('/supervisor', supervisorRoutes);
router.use('/defense-committee', defenseCommitteeRoutes);
router.use('/grading', gradingRoutes);
router.use('/student', studentRoutes);
router.use('/admin', systemAdminRoutes);

export default router;
