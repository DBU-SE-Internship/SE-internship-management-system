import { Router } from 'express';
import { validate } from '../../../shared/middleware/validate';
import {
  getStudentFinalizedEvaluationByIdHandler,
  getStudentGradesOverviewHandler,
  getStudentPublishedDepartmentalGradeByIdHandler,
  getStudentPublishedDepartmentalGradeHandler,
  listStudentFinalizedEvaluationsHandler,
} from '../controllers/grades.controller';
import {
  evaluationIdParamSchema,
  gradeIdParamSchema,
} from '../validations/grades.validation';

const gradesRoutes = Router();

gradesRoutes.get('/grades', getStudentGradesOverviewHandler);
gradesRoutes.get(
  '/grades/evaluations',
  listStudentFinalizedEvaluationsHandler
);
gradesRoutes.get(
  '/grades/evaluations/:evaluationId',
  validate({ params: evaluationIdParamSchema }),
  getStudentFinalizedEvaluationByIdHandler
);
gradesRoutes.get(
  '/grades/departmental',
  getStudentPublishedDepartmentalGradeHandler
);
gradesRoutes.get(
  '/grades/departmental/:gradeId',
  validate({ params: gradeIdParamSchema }),
  getStudentPublishedDepartmentalGradeByIdHandler
);

export default gradesRoutes;
