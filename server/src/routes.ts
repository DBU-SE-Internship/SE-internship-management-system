import { Router } from 'express';
import mentorRoutes from './modules/mentor/mentor.routes';

const router = Router();

// Module routers will be mounted here as each vertical slice is implemented:
// router.use('/auth', authRoutes);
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

export default router;
