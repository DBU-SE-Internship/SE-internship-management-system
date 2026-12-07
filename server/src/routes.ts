import { Router } from 'express';
import { studentRoutes } from './modules/student';
import { authRoutes } from './modules/auth';
import { mentorRoutes } from './modules/mentor';
import { userRoutes } from './modules/users';
import departmentHeadRoutes from './modules/department-head/routes/department-head.routes';
import companyCapacityRoutes from './modules/department-head/routes/company-capacities.routes';
import { supervisorRoutes } from './modules/supervisor';
import { defenseCommitteeRoutes } from './modules/defense-committee';

const router = Router();

// Module routers
router.use('/portal-auth', authRoutes);
router.use('/users', userRoutes);
router.use('/department-head', departmentHeadRoutes);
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

router.use('/student', studentRoutes);

export default router;