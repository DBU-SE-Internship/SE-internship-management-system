import { Router } from 'express';
import { PORTAL_TYPES, ROLES } from '../../shared/constants/roles';
import {
  authenticateSession,
  requireActiveAccount,
} from '../../shared/middleware/auth.middleware';
import { requirePortal, requireRole } from '../../shared/middleware/rbac.middleware';
import { validate } from '../../shared/middleware/validate';
import {
  getDefenseAccessHandler,
  getScheduleDeliverablesHandler,
  listActiveRubricHandler,
  listAssignedRoomsHandler,
  listCandidateSchedulesHandler,
  submitDefenseEvaluationHandler,
  updateCandidateAttendanceHandler,
} from './defense-committee.controller';
import {
  scheduleListQuerySchema,
  scheduleParamsSchema,
  submitEvaluationSchema,
  updateAttendanceSchema,
} from './defense-committee.validation';

const defenseCommitteeRoutes = Router();

defenseCommitteeRoutes.use(
  authenticateSession,
  requireActiveAccount,
  requirePortal(PORTAL_TYPES.INSIDER),
  requireRole([ROLES.DEFENSE_COMMITTEE, ROLES.MENTOR])
);

defenseCommitteeRoutes.get('/access', getDefenseAccessHandler);
defenseCommitteeRoutes.get('/rooms', listAssignedRoomsHandler);
defenseCommitteeRoutes.get(
  '/schedules',
  validate({ query: scheduleListQuerySchema }),
  listCandidateSchedulesHandler
);
defenseCommitteeRoutes.get(
  '/schedules/:scheduleId/deliverables',
  validate({ params: scheduleParamsSchema }),
  getScheduleDeliverablesHandler
);
defenseCommitteeRoutes.patch(
  '/schedules/:scheduleId/attendance',
  validate({ params: scheduleParamsSchema, body: updateAttendanceSchema }),
  updateCandidateAttendanceHandler
);
defenseCommitteeRoutes.get('/rubric', listActiveRubricHandler);
defenseCommitteeRoutes.put(
  '/schedules/:scheduleId/evaluation',
  validate({ params: scheduleParamsSchema, body: submitEvaluationSchema }),
  submitDefenseEvaluationHandler
);

export default defenseCommitteeRoutes;
