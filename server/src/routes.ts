import { Router } from 'express';
import { authRoutes } from './modules/auth';
import mentorRoutes from './modules/mentor/mentor.routes';
import { supervisorRoutes } from './modules/supervisor';

const router = Router();

// Module routers
router.use('/portal-auth', authRoutes);
// router.use('/users', userRoutes);
// router.use('/companies', companyRoutes);
// router.use('/placements', placementRoutes);
// router.use('/reports', reportRoutes);
// router.use('/tasks', taskRoutes);
// router.use('/attendance', attendanceRoutes);
// router.use('/defense', defenseRoutes);
// router.use('/appeals', appealRoutes);
// router.use('/notifications', notificationRoutes);
router.use('/mentor', mentorRoutes);
router.use('/supervisor', supervisorRoutes);

export default router;
