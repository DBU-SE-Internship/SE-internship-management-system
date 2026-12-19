import express, { Router, type RequestHandler } from 'express';
import { PORTAL_TYPES, ROLES } from '../../shared/constants/roles';
import { authenticateSession } from '../../shared/middleware/auth.middleware';
import { requirePortal, requireRole } from '../../shared/middleware/rbac.middleware';
import { validate } from '../../shared/middleware/validate';
import { assertStudentCanAccessApplicationCycle } from '../../shared/utils/internship-application-cycle';
import {
  createCapacityHandler,
  deleteMyCapacityDraftHandler,
  getMyCapacityByIdHandler,
  getMyCapacityHistoryHandler,
  listApprovedCapacitiesHandler,
  listDepartmentHeadReviewCapacitiesHandler,
  listMyCapacitiesHandler,
  listPendingReviewCapacitiesHandler,
  resubmitMyCapacityHandler,
  reviewCapacityHandler,
  submitMyCapacityHandler,
  updateMyCapacityDraftHandler,
} from './capacity.controller';
import {
  capacityIdParamsSchema,
  createCapacitySchema,
  listApprovedCapacitiesQuerySchema,
  listCapacitiesQuerySchema,
  listReviewCapacitiesQuerySchema,
  resubmitCapacitySchema,
  reviewCapacitySchema,
  updateCapacityDraftSchema,
} from './capacity.validation';
import {
  checkInternshipAccessHandler,
  completeMyCompanyProfileHandler,
  getCompanyOnboardingStatusHandler,
  getCompanyProfileByIdHandler,
  getMyCompanyProfileHandler,
  getMyCompanyVerificationStatusHandler,
  listCompaniesHandler,
  registerExistingCompanyRepHandler,
  resendCompanyRepInvitationHandler,
  updateMyCompanyProfileHandler,
  updatePartnershipVerificationHandler,
} from './companies.controller';
import { requireVerifiedCompanyAccess } from './companies.middleware';
import {
  companyIdParamsSchema,
  companyRepParamsSchema,
  completeCompanyProfileSchema,
  listCompaniesQuerySchema,
  registerExistingCompanyRepSchema,
  updateCompanyProfileSchema,
  updatePartnershipVerificationSchema,
} from './companies.validation';
import {
  addCertificationsHandler,
  addPrerequisiteCoursesHandler,
  addTechnicalSkillsHandler,
  authorizeAllocationPolicyHandler,
  getApprovedCapacityCriteriaHandler,
  getDepartmentHeadCapacityCriteriaHandler,
  getMyCapacityCriteriaHandler,
  removeCertificationHandler,
  removePrerequisiteCourseHandler,
  removeTechnicalSkillHandler,
  updateAcademicEligibilityHandler,
  updateAllocationPreferenceHandler,
  updateCertificationHandler,
  updatePrerequisiteCourseHandler,
  updateTechnicalSkillHandler,
  updateWorkModalityHandler,
} from './criteria.controller';
import {
  addCertificationsSchema,
  addPrerequisiteCoursesSchema,
  addSkillsSchema,
  authorizeAllocationPolicySchema,
  certificationIdParamsSchema,
  courseIdParamsSchema,
  skillIdParamsSchema,
  updateAcademicEligibilitySchema,
  updateAllocationPreferenceSchema,
  updateCertificationSchema,
  updatePrerequisiteCourseSchema,
  updateSkillSchema,
  updateWorkModalitySchema,
} from './criteria.validation';
import {
  downloadMyCompanyPlacementLetterHandler,
  getMyCompanyPlacementByIdHandler,
  getMyCompanyPlacementFilterOptionsHandler,
  getMyCompanyPlacementHistoryHandler,
  getMyCompanyPlacementLetterMetaHandler,
  listMyCompanyPlacementNotificationsHandler,
  listMyCompanyPlacementsHandler,
  markAllCompanyPlacementNotificationsReadHandler,
  markCompanyPlacementNotificationReadHandler,
} from './placements.controller';
import {
  listCompanyNotificationsQuerySchema,
  listCompanyPlacementsQuerySchema,
  notificationIdParamsSchema,
  placementIdParamsSchema,
} from './placements.validation';
import {
  deactivateMyCompanySupervisorHandler,
  getMyCompanySupervisorByIdHandler,
  listMyCompanySupervisorsHandler,
  reactivateMyCompanySupervisorHandler,
  registerMyCompanySupervisorHandler,
  resetMyCompanySupervisorPasswordHandler,
  updateMyCompanySupervisorHandler,
} from './supervisors.controller';
import {
  listSupervisorsQuerySchema,
  registerSupervisorSchema,
  supervisorIdParamsSchema,
  updateSupervisorSchema,
} from './supervisors.validation';
import { getMyCompanyReportsHandler } from './reports-settings.controller';
import { getCompanyReportsQuerySchema } from './reports-settings.validation';
import {
  assignStudentToSupervisorHandler,
  assignStudentsGroupHandler,
  listAssignmentsByStudentHandler,
  listAssignmentsBySupervisorHandler,
  listCompanyAssignmentHistoryHandler,
  listCompanyAssignmentsHandler,
  reassignStudentSupervisorHandler,
} from './assignments.controller';
import {
  assignStudentToSupervisorSchema,
  assignmentPlacementParamsSchema,
  assignmentStudentParamsSchema,
  assignmentSupervisorParamsSchema,
  groupAssignStudentsSchema,
  listAssignmentsQuerySchema,
  reassignStudentSupervisorSchema,
} from './assignments.validation';
import {
  downloadMyCompanyIssuedRecommendationPdfHandler,
  getIssuedRecommendationAssetHandler,
  getMyCompanyRecommendationTemplateAssetFileHandler,
  getMyCompanyRecommendationTemplateHandler,
  getMyCompanyRecommendationWorkspaceHandler,
  issueMyCompanyRecommendationLetterHandler,
  listEligibleCompletedPlacementsHandler,
  removeMyCompanyRecommendationAssetHandler,
  updateMyCompanyRecommendationTemplateHandler,
  uploadMyCompanyRecommendationAssetHandler,
} from './recommendations.controller';
import {
  assetKindParamsSchema,
  issueRecommendationLetterSchema,
  updateRecommendationTemplateSchema,
} from './recommendations.validation';

const router = Router();

const requireApplicationCycleAccessForStudent: RequestHandler = (
  req,
  _res,
  next
) => {
  if (req.user?.role !== ROLES.STUDENT) {
    next();
    return;
  }
  void assertStudentCanAccessApplicationCycle(req.user.id)
    .then(() => next())
    .catch(next);
};

// ---------------------------------------------------------------------------
// Company Representative Self-Service Endpoints (OUTSIDER Portal)
// ---------------------------------------------------------------------------

router.get(
  '/me/onboarding-status',
  authenticateSession,
  requirePortal(PORTAL_TYPES.OUTSIDER),
  requireRole([ROLES.COMPANY_REP]),
  getCompanyOnboardingStatusHandler
);

router.get(
  '/me',
  authenticateSession,
  requirePortal(PORTAL_TYPES.OUTSIDER),
  requireRole([ROLES.COMPANY_REP]),
  getMyCompanyProfileHandler
);

router.post(
  '/me/complete-profile',
  authenticateSession,
  requirePortal(PORTAL_TYPES.OUTSIDER),
  requireRole([ROLES.COMPANY_REP]),
  validate({ body: completeCompanyProfileSchema }),
  completeMyCompanyProfileHandler
);

router.patch(
  '/me',
  authenticateSession,
  requirePortal(PORTAL_TYPES.OUTSIDER),
  requireRole([ROLES.COMPANY_REP]),
  validate({ body: updateCompanyProfileSchema }),
  updateMyCompanyProfileHandler
);

router.get(
  '/me/verification-status',
  authenticateSession,
  requirePortal(PORTAL_TYPES.OUTSIDER),
  requireRole([ROLES.COMPANY_REP]),
  getMyCompanyVerificationStatusHandler
);

router.get(
  '/me/internship-access',
  authenticateSession,
  requirePortal(PORTAL_TYPES.OUTSIDER),
  requireRole([ROLES.COMPANY_REP]),
  requireVerifiedCompanyAccess,
  checkInternshipAccessHandler
);

// ---------------------------------------------------------------------------
// Company Representative Reports
// ---------------------------------------------------------------------------

router.get(
  '/me/reports',
  authenticateSession,
  requirePortal(PORTAL_TYPES.OUTSIDER),
  requireRole([ROLES.COMPANY_REP]),
  requireVerifiedCompanyAccess,
  validate({ query: getCompanyReportsQuerySchema }),
  getMyCompanyReportsHandler
);

// ---------------------------------------------------------------------------
// Company Representative Capacity Announcements (Verified Companies Only)
// ---------------------------------------------------------------------------

router.post(
  '/me/capacities',
  authenticateSession,
  requirePortal(PORTAL_TYPES.OUTSIDER),
  requireRole([ROLES.COMPANY_REP]),
  requireVerifiedCompanyAccess,
  validate({ body: createCapacitySchema }),
  createCapacityHandler
);

router.get(
  '/me/capacities',
  authenticateSession,
  requirePortal(PORTAL_TYPES.OUTSIDER),
  requireRole([ROLES.COMPANY_REP]),
  requireVerifiedCompanyAccess,
  validate({ query: listCapacitiesQuerySchema }),
  listMyCapacitiesHandler
);

router.get(
  '/me/capacities/:capacityId',
  authenticateSession,
  requirePortal(PORTAL_TYPES.OUTSIDER),
  requireRole([ROLES.COMPANY_REP]),
  requireVerifiedCompanyAccess,
  validate({ params: capacityIdParamsSchema }),
  getMyCapacityByIdHandler
);

router.patch(
  '/me/capacities/:capacityId',
  authenticateSession,
  requirePortal(PORTAL_TYPES.OUTSIDER),
  requireRole([ROLES.COMPANY_REP]),
  requireVerifiedCompanyAccess,
  validate({
    params: capacityIdParamsSchema,
    body: updateCapacityDraftSchema,
  }),
  updateMyCapacityDraftHandler
);

router.delete(
  '/me/capacities/:capacityId',
  authenticateSession,
  requirePortal(PORTAL_TYPES.OUTSIDER),
  requireRole([ROLES.COMPANY_REP]),
  requireVerifiedCompanyAccess,
  validate({ params: capacityIdParamsSchema }),
  deleteMyCapacityDraftHandler
);

router.post(
  '/me/capacities/:capacityId/submit',
  authenticateSession,
  requirePortal(PORTAL_TYPES.OUTSIDER),
  requireRole([ROLES.COMPANY_REP]),
  requireVerifiedCompanyAccess,
  validate({ params: capacityIdParamsSchema }),
  submitMyCapacityHandler
);

router.post(
  '/me/capacities/:capacityId/resubmit',
  authenticateSession,
  requirePortal(PORTAL_TYPES.OUTSIDER),
  requireRole([ROLES.COMPANY_REP]),
  requireVerifiedCompanyAccess,
  validate({
    params: capacityIdParamsSchema,
    body: resubmitCapacitySchema,
  }),
  resubmitMyCapacityHandler
);

router.get(
  '/me/capacities/:capacityId/history',
  authenticateSession,
  requirePortal(PORTAL_TYPES.OUTSIDER),
  requireRole([ROLES.COMPANY_REP]),
  requireVerifiedCompanyAccess,
  validate({ params: capacityIdParamsSchema }),
  getMyCapacityHistoryHandler
);

// ---------------------------------------------------------------------------
// Student Selection Criteria Management (#376–#383 — OUTSIDER Portal)
// ---------------------------------------------------------------------------

router.get(
  '/me/capacities/:capacityId/criteria',
  authenticateSession,
  requirePortal(PORTAL_TYPES.OUTSIDER),
  requireRole([ROLES.COMPANY_REP]),
  requireVerifiedCompanyAccess,
  validate({ params: capacityIdParamsSchema }),
  getMyCapacityCriteriaHandler
);

router.put(
  '/me/capacities/:capacityId/criteria/academic',
  authenticateSession,
  requirePortal(PORTAL_TYPES.OUTSIDER),
  requireRole([ROLES.COMPANY_REP]),
  requireVerifiedCompanyAccess,
  validate({
    params: capacityIdParamsSchema,
    body: updateAcademicEligibilitySchema,
  }),
  updateAcademicEligibilityHandler
);

router.post(
  '/me/capacities/:capacityId/criteria/skills',
  authenticateSession,
  requirePortal(PORTAL_TYPES.OUTSIDER),
  requireRole([ROLES.COMPANY_REP]),
  requireVerifiedCompanyAccess,
  validate({
    params: capacityIdParamsSchema,
    body: addSkillsSchema,
  }),
  addTechnicalSkillsHandler
);

router.patch(
  '/me/capacities/:capacityId/criteria/skills/:skillId',
  authenticateSession,
  requirePortal(PORTAL_TYPES.OUTSIDER),
  requireRole([ROLES.COMPANY_REP]),
  requireVerifiedCompanyAccess,
  validate({
    params: skillIdParamsSchema,
    body: updateSkillSchema,
  }),
  updateTechnicalSkillHandler
);

router.delete(
  '/me/capacities/:capacityId/criteria/skills/:skillId',
  authenticateSession,
  requirePortal(PORTAL_TYPES.OUTSIDER),
  requireRole([ROLES.COMPANY_REP]),
  requireVerifiedCompanyAccess,
  validate({ params: skillIdParamsSchema }),
  removeTechnicalSkillHandler
);

router.post(
  '/me/capacities/:capacityId/criteria/certifications',
  authenticateSession,
  requirePortal(PORTAL_TYPES.OUTSIDER),
  requireRole([ROLES.COMPANY_REP]),
  requireVerifiedCompanyAccess,
  validate({
    params: capacityIdParamsSchema,
    body: addCertificationsSchema,
  }),
  addCertificationsHandler
);

router.patch(
  '/me/capacities/:capacityId/criteria/certifications/:certificationId',
  authenticateSession,
  requirePortal(PORTAL_TYPES.OUTSIDER),
  requireRole([ROLES.COMPANY_REP]),
  requireVerifiedCompanyAccess,
  validate({
    params: certificationIdParamsSchema,
    body: updateCertificationSchema,
  }),
  updateCertificationHandler
);

router.delete(
  '/me/capacities/:capacityId/criteria/certifications/:certificationId',
  authenticateSession,
  requirePortal(PORTAL_TYPES.OUTSIDER),
  requireRole([ROLES.COMPANY_REP]),
  requireVerifiedCompanyAccess,
  validate({ params: certificationIdParamsSchema }),
  removeCertificationHandler
);

router.post(
  '/me/capacities/:capacityId/criteria/courses',
  authenticateSession,
  requirePortal(PORTAL_TYPES.OUTSIDER),
  requireRole([ROLES.COMPANY_REP]),
  requireVerifiedCompanyAccess,
  validate({
    params: capacityIdParamsSchema,
    body: addPrerequisiteCoursesSchema,
  }),
  addPrerequisiteCoursesHandler
);

router.patch(
  '/me/capacities/:capacityId/criteria/courses/:courseId',
  authenticateSession,
  requirePortal(PORTAL_TYPES.OUTSIDER),
  requireRole([ROLES.COMPANY_REP]),
  requireVerifiedCompanyAccess,
  validate({
    params: courseIdParamsSchema,
    body: updatePrerequisiteCourseSchema,
  }),
  updatePrerequisiteCourseHandler
);

router.delete(
  '/me/capacities/:capacityId/criteria/courses/:courseId',
  authenticateSession,
  requirePortal(PORTAL_TYPES.OUTSIDER),
  requireRole([ROLES.COMPANY_REP]),
  requireVerifiedCompanyAccess,
  validate({ params: courseIdParamsSchema }),
  removePrerequisiteCourseHandler
);

router.put(
  '/me/capacities/:capacityId/criteria/work-modality',
  authenticateSession,
  requirePortal(PORTAL_TYPES.OUTSIDER),
  requireRole([ROLES.COMPANY_REP]),
  requireVerifiedCompanyAccess,
  validate({
    params: capacityIdParamsSchema,
    body: updateWorkModalitySchema,
  }),
  updateWorkModalityHandler
);

router.put(
  '/me/capacities/:capacityId/criteria/allocation-preference',
  authenticateSession,
  requirePortal(PORTAL_TYPES.OUTSIDER),
  requireRole([ROLES.COMPANY_REP]),
  requireVerifiedCompanyAccess,
  validate({
    params: capacityIdParamsSchema,
    body: updateAllocationPreferenceSchema,
  }),
  updateAllocationPreferenceHandler
);

// ---------------------------------------------------------------------------
// Company Representative Assigned Student Placements & Letters (FR-04 — Read-Only)
// ---------------------------------------------------------------------------

router.get(
  '/me/placements',
  authenticateSession,
  requirePortal(PORTAL_TYPES.OUTSIDER),
  requireRole([ROLES.COMPANY_REP]),
  requireVerifiedCompanyAccess,
  validate({ query: listCompanyPlacementsQuerySchema }),
  listMyCompanyPlacementsHandler
);

router.get(
  '/me/placements/filter-options',
  authenticateSession,
  requirePortal(PORTAL_TYPES.OUTSIDER),
  requireRole([ROLES.COMPANY_REP]),
  requireVerifiedCompanyAccess,
  getMyCompanyPlacementFilterOptionsHandler
);

// ---------------------------------------------------------------------------
// Company Representative Recommendation Letter Management
// ---------------------------------------------------------------------------

router.get(
  '/me/recommendations/template',
  authenticateSession,
  requirePortal(PORTAL_TYPES.OUTSIDER),
  requireRole([ROLES.COMPANY_REP]),
  requireVerifiedCompanyAccess,
  getMyCompanyRecommendationTemplateHandler
);

router.patch(
  '/me/recommendations/template',
  authenticateSession,
  requirePortal(PORTAL_TYPES.OUTSIDER),
  requireRole([ROLES.COMPANY_REP]),
  requireVerifiedCompanyAccess,
  validate({ body: updateRecommendationTemplateSchema }),
  updateMyCompanyRecommendationTemplateHandler
);

router.post(
  '/me/recommendations/assets/:assetKind',
  authenticateSession,
  requirePortal(PORTAL_TYPES.OUTSIDER),
  requireRole([ROLES.COMPANY_REP]),
  requireVerifiedCompanyAccess,
  validate({ params: assetKindParamsSchema }),
  express.raw({
    type: () => true,
    limit: '10mb',
  }),
  uploadMyCompanyRecommendationAssetHandler
);

router.delete(
  '/me/recommendations/assets/:assetKind',
  authenticateSession,
  requirePortal(PORTAL_TYPES.OUTSIDER),
  requireRole([ROLES.COMPANY_REP]),
  requireVerifiedCompanyAccess,
  validate({ params: assetKindParamsSchema }),
  removeMyCompanyRecommendationAssetHandler
);

router.get(
  '/me/recommendations/assets/:assetKind',
  authenticateSession,
  requirePortal(PORTAL_TYPES.OUTSIDER),
  requireRole([ROLES.COMPANY_REP]),
  requireVerifiedCompanyAccess,
  validate({ params: assetKindParamsSchema }),
  getMyCompanyRecommendationTemplateAssetFileHandler
);

router.get(
  '/me/recommendations/eligible-students',
  authenticateSession,
  requirePortal(PORTAL_TYPES.OUTSIDER),
  requireRole([ROLES.COMPANY_REP]),
  requireVerifiedCompanyAccess,
  listEligibleCompletedPlacementsHandler
);

router.get(
  '/me/recommendations/:placementId',
  authenticateSession,
  requirePortal(PORTAL_TYPES.OUTSIDER),
  requireRole([ROLES.COMPANY_REP]),
  requireVerifiedCompanyAccess,
  validate({ params: placementIdParamsSchema }),
  getMyCompanyRecommendationWorkspaceHandler
);

router.post(
  '/me/recommendations/:placementId/issue',
  authenticateSession,
  requirePortal(PORTAL_TYPES.OUTSIDER),
  requireRole([ROLES.COMPANY_REP]),
  requireVerifiedCompanyAccess,
  validate({
    params: placementIdParamsSchema,
    body: issueRecommendationLetterSchema,
  }),
  issueMyCompanyRecommendationLetterHandler
);

router.get(
  '/me/recommendations/:placementId/download',
  authenticateSession,
  requirePortal(PORTAL_TYPES.OUTSIDER),
  requireRole([ROLES.COMPANY_REP]),
  requireVerifiedCompanyAccess,
  validate({ params: placementIdParamsSchema }),
  downloadMyCompanyIssuedRecommendationPdfHandler
);

router.get(
  '/me/recommendations/:placementId/assets/:assetKind',
  authenticateSession,
  requirePortal(PORTAL_TYPES.OUTSIDER),
  requireRole([ROLES.COMPANY_REP]),
  requireVerifiedCompanyAccess,
  validate({
    params: placementIdParamsSchema.merge(assetKindParamsSchema),
  }),
  getIssuedRecommendationAssetHandler
);

router.get(
  '/me/placements/:placementId',
  authenticateSession,
  requirePortal(PORTAL_TYPES.OUTSIDER),
  requireRole([ROLES.COMPANY_REP]),
  requireVerifiedCompanyAccess,
  validate({ params: placementIdParamsSchema }),
  getMyCompanyPlacementByIdHandler
);

router.get(
  '/me/placements/:placementId/history',
  authenticateSession,
  requirePortal(PORTAL_TYPES.OUTSIDER),
  requireRole([ROLES.COMPANY_REP]),
  requireVerifiedCompanyAccess,
  validate({ params: placementIdParamsSchema }),
  getMyCompanyPlacementHistoryHandler
);

router.get(
  '/me/placements/:placementId/letter',
  authenticateSession,
  requirePortal(PORTAL_TYPES.OUTSIDER),
  requireRole([ROLES.COMPANY_REP]),
  requireVerifiedCompanyAccess,
  validate({ params: placementIdParamsSchema }),
  getMyCompanyPlacementLetterMetaHandler
);

router.get(
  '/me/placements/:placementId/letter/download',
  authenticateSession,
  requirePortal(PORTAL_TYPES.OUTSIDER),
  requireRole([ROLES.COMPANY_REP]),
  requireVerifiedCompanyAccess,
  validate({ params: placementIdParamsSchema }),
  downloadMyCompanyPlacementLetterHandler
);

router.get(
  '/me/notifications',
  authenticateSession,
  requirePortal(PORTAL_TYPES.OUTSIDER),
  requireRole([ROLES.COMPANY_REP]),
  requireVerifiedCompanyAccess,
  validate({ query: listCompanyNotificationsQuerySchema }),
  listMyCompanyPlacementNotificationsHandler
);

router.patch(
  '/me/notifications/read-all',
  authenticateSession,
  requirePortal(PORTAL_TYPES.OUTSIDER),
  requireRole([ROLES.COMPANY_REP]),
  requireVerifiedCompanyAccess,
  markAllCompanyPlacementNotificationsReadHandler
);

router.patch(
  '/me/notifications/:notificationId/read',
  authenticateSession,
  requirePortal(PORTAL_TYPES.OUTSIDER),
  requireRole([ROLES.COMPANY_REP]),
  requireVerifiedCompanyAccess,
  validate({ params: notificationIdParamsSchema }),
  markCompanyPlacementNotificationReadHandler
);

// ---------------------------------------------------------------------------
// Industry Supervisor Management (FR-05 — OUTSIDER Portal)
// ---------------------------------------------------------------------------

router.post(
  '/me/supervisors',
  authenticateSession,
  requirePortal(PORTAL_TYPES.OUTSIDER),
  requireRole([ROLES.COMPANY_REP]),
  requireVerifiedCompanyAccess,
  validate({ body: registerSupervisorSchema }),
  registerMyCompanySupervisorHandler
);

router.get(
  '/me/supervisors',
  authenticateSession,
  requirePortal(PORTAL_TYPES.OUTSIDER),
  requireRole([ROLES.COMPANY_REP]),
  requireVerifiedCompanyAccess,
  validate({ query: listSupervisorsQuerySchema }),
  listMyCompanySupervisorsHandler
);

router.get(
  '/me/supervisors/:supervisorId',
  authenticateSession,
  requirePortal(PORTAL_TYPES.OUTSIDER),
  requireRole([ROLES.COMPANY_REP]),
  requireVerifiedCompanyAccess,
  validate({ params: supervisorIdParamsSchema }),
  getMyCompanySupervisorByIdHandler
);

router.patch(
  '/me/supervisors/:supervisorId',
  authenticateSession,
  requirePortal(PORTAL_TYPES.OUTSIDER),
  requireRole([ROLES.COMPANY_REP]),
  requireVerifiedCompanyAccess,
  validate({
    params: supervisorIdParamsSchema,
    body: updateSupervisorSchema,
  }),
  updateMyCompanySupervisorHandler
);

router.patch(
  '/me/supervisors/:supervisorId/deactivate',
  authenticateSession,
  requirePortal(PORTAL_TYPES.OUTSIDER),
  requireRole([ROLES.COMPANY_REP]),
  requireVerifiedCompanyAccess,
  validate({ params: supervisorIdParamsSchema }),
  deactivateMyCompanySupervisorHandler
);

router.patch(
  '/me/supervisors/:supervisorId/reactivate',
  authenticateSession,
  requirePortal(PORTAL_TYPES.OUTSIDER),
  requireRole([ROLES.COMPANY_REP]),
  requireVerifiedCompanyAccess,
  validate({ params: supervisorIdParamsSchema }),
  reactivateMyCompanySupervisorHandler
);

router.post(
  '/me/supervisors/:supervisorId/reset-password',
  authenticateSession,
  requirePortal(PORTAL_TYPES.OUTSIDER),
  requireRole([ROLES.COMPANY_REP]),
  requireVerifiedCompanyAccess,
  validate({ params: supervisorIdParamsSchema }),
  resetMyCompanySupervisorPasswordHandler
);

// ---------------------------------------------------------------------------
// Student-Supervisor Assignment Management (FR-06 — OUTSIDER Portal)
// ---------------------------------------------------------------------------

router.post(
  '/me/assignments',
  authenticateSession,
  requirePortal(PORTAL_TYPES.OUTSIDER),
  requireRole([ROLES.COMPANY_REP]),
  requireVerifiedCompanyAccess,
  validate({ body: assignStudentToSupervisorSchema }),
  assignStudentToSupervisorHandler
);

router.post(
  '/me/assignments/group',
  authenticateSession,
  requirePortal(PORTAL_TYPES.OUTSIDER),
  requireRole([ROLES.COMPANY_REP]),
  requireVerifiedCompanyAccess,
  validate({ body: groupAssignStudentsSchema }),
  assignStudentsGroupHandler
);

router.get(
  '/me/assignments',
  authenticateSession,
  requirePortal(PORTAL_TYPES.OUTSIDER),
  requireRole([ROLES.COMPANY_REP]),
  requireVerifiedCompanyAccess,
  validate({ query: listAssignmentsQuerySchema }),
  listCompanyAssignmentsHandler
);

router.get(
  '/me/assignments/history',
  authenticateSession,
  requirePortal(PORTAL_TYPES.OUTSIDER),
  requireRole([ROLES.COMPANY_REP]),
  requireVerifiedCompanyAccess,
  validate({ query: listAssignmentsQuerySchema }),
  listCompanyAssignmentHistoryHandler
);

router.get(
  '/me/assignments/by-supervisor/:supervisorId',
  authenticateSession,
  requirePortal(PORTAL_TYPES.OUTSIDER),
  requireRole([ROLES.COMPANY_REP]),
  requireVerifiedCompanyAccess,
  validate({ params: assignmentSupervisorParamsSchema }),
  listAssignmentsBySupervisorHandler
);

router.get(
  '/me/assignments/by-student/:studentId',
  authenticateSession,
  requirePortal(PORTAL_TYPES.OUTSIDER),
  requireRole([ROLES.COMPANY_REP]),
  requireVerifiedCompanyAccess,
  validate({ params: assignmentStudentParamsSchema }),
  listAssignmentsByStudentHandler
);

router.patch(
  '/me/assignments/:placementId/reassign',
  authenticateSession,
  requirePortal(PORTAL_TYPES.OUTSIDER),
  requireRole([ROLES.COMPANY_REP]),
  requireVerifiedCompanyAccess,
  validate({
    params: assignmentPlacementParamsSchema,
    body: reassignStudentSupervisorSchema,
  }),
  reassignStudentSupervisorHandler
);

// ---------------------------------------------------------------------------
// Student-Facing Approved Capacity Announcements (#369 — INSIDER Portal)
// ---------------------------------------------------------------------------

router.get(
  '/approved-capacities',
  authenticateSession,
  requirePortal(PORTAL_TYPES.INSIDER),
  requireRole([ROLES.STUDENT, ROLES.DEPARTMENT_HEAD, ROLES.MENTOR]),
  requireApplicationCycleAccessForStudent,
  validate({ query: listApprovedCapacitiesQuerySchema }),
  listApprovedCapacitiesHandler
);

router.get(
  '/approved-capacities/:capacityId/criteria',
  authenticateSession,
  requirePortal(PORTAL_TYPES.INSIDER),
  requireRole([ROLES.STUDENT, ROLES.DEPARTMENT_HEAD, ROLES.MENTOR]),
  requireApplicationCycleAccessForStudent,
  validate({ params: capacityIdParamsSchema }),
  getApprovedCapacityCriteriaHandler
);

// ---------------------------------------------------------------------------
// Department Head Capacity Review Workflow (#366 — INSIDER Portal)
// ---------------------------------------------------------------------------

router.get(
  '/capacities/pending',
  authenticateSession,
  requirePortal(PORTAL_TYPES.INSIDER),
  requireRole([ROLES.DEPARTMENT_HEAD]),
  validate({ query: listReviewCapacitiesQuerySchema }),
  listPendingReviewCapacitiesHandler
);

router.get(
  '/capacities',
  authenticateSession,
  requirePortal(PORTAL_TYPES.INSIDER),
  requireRole([ROLES.DEPARTMENT_HEAD]),
  validate({ query: listReviewCapacitiesQuerySchema }),
  listDepartmentHeadReviewCapacitiesHandler
);

router.patch(
  '/capacities/:capacityId/review',
  authenticateSession,
  requirePortal(PORTAL_TYPES.INSIDER),
  requireRole([ROLES.DEPARTMENT_HEAD]),
  validate({
    params: capacityIdParamsSchema,
    body: reviewCapacitySchema,
  }),
  reviewCapacityHandler
);

router.get(
  '/capacities/:capacityId/criteria',
  authenticateSession,
  requirePortal(PORTAL_TYPES.INSIDER),
  requireRole([ROLES.DEPARTMENT_HEAD]),
  validate({ params: capacityIdParamsSchema }),
  getDepartmentHeadCapacityCriteriaHandler
);

router.patch(
  '/capacities/:capacityId/criteria/allocation-policy',
  authenticateSession,
  requirePortal(PORTAL_TYPES.INSIDER),
  requireRole([ROLES.DEPARTMENT_HEAD]),
  validate({
    params: capacityIdParamsSchema,
    body: authorizeAllocationPolicySchema,
  }),
  authorizeAllocationPolicyHandler
);

// ---------------------------------------------------------------------------
// Department Head Partnership & Provisioning Endpoints (INSIDER Portal)
// ---------------------------------------------------------------------------

router.get(
  '/',
  authenticateSession,
  requirePortal(PORTAL_TYPES.INSIDER),
  requireRole([ROLES.DEPARTMENT_HEAD]),
  validate({ query: listCompaniesQuerySchema }),
  listCompaniesHandler
);

router.post(
  '/:companyId/representatives',
  authenticateSession,
  requirePortal(PORTAL_TYPES.INSIDER),
  requireRole([ROLES.DEPARTMENT_HEAD]),
  validate({
    params: companyIdParamsSchema,
    body: registerExistingCompanyRepSchema,
  }),
  registerExistingCompanyRepHandler
);

router.post(
  '/:companyId/representatives/:userId/resend-invitation',
  authenticateSession,
  requirePortal(PORTAL_TYPES.INSIDER),
  requireRole([ROLES.DEPARTMENT_HEAD]),
  validate({ params: companyRepParamsSchema }),
  resendCompanyRepInvitationHandler
);

router.patch(
  '/:companyId/partnership',
  authenticateSession,
  requirePortal(PORTAL_TYPES.INSIDER),
  requireRole([ROLES.DEPARTMENT_HEAD]),
  validate({
    params: companyIdParamsSchema,
    body: updatePartnershipVerificationSchema,
  }),
  updatePartnershipVerificationHandler
);

// ---------------------------------------------------------------------------
// Scoped Company Detail Retrieval (Department Head or Owning Company Rep)
// ---------------------------------------------------------------------------

router.get(
  '/:companyId',
  authenticateSession,
  requireRole([ROLES.DEPARTMENT_HEAD, ROLES.COMPANY_REP]),
  validate({ params: companyIdParamsSchema }),
  getCompanyProfileByIdHandler
);

export default router;
