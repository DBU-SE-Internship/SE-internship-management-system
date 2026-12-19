import companyRoutes from './companies.routes';

export { companyRoutes };
export { requireVerifiedCompanyAccess } from './companies.middleware';
export {
  registerCapacityNotificationHandler,
  type CapacityNotificationHandler,
} from './capacity.notifications';
export {
  listApprovedCapacityAnnouncements,
  listCapacitiesForDepartmentHeadReview,
  reviewCapacityAnnouncement,
} from './capacity.service';
export {
  authorizeAllocationPreferencePolicy,
  configureUniversityCriteriaPolicy,
  getApprovedCapacitySelectionCriteria,
  getApprovedSelectionCriteriaByCapacityIds,
  getCapacitySelectionCriteriaForDepartmentHead,
  getDepartmentHeadCriteriaSummariesByCapacityIds,
  getUniversityCriteriaPolicy,
} from './criteria.service';
export type {
  AcademicEligibilityDTO,
  AllocationPreferenceDTO,
  CapacitySelectionCriteriaDetail,
  CertificationRequirementItemDTO,
  CriteriaHistoryEntryDTO,
  DepartmentHeadSelectionCriteriaSummary,
  PrerequisiteCourseItemDTO,
  PublicSelectionCriteriaSummary,
  TechnicalSkillItemDTO,
  WorkModality,
} from './criteria.types';
export {
  assertCompanyInternshipAccess,
  assertVerifiedCompanyPartnership,
  buildCompanyRepInvitationPayload,
  createCompanyRepProfileAndAuditInTx,
  evaluatePartnershipValidity,
  markCompanyRepActivatedIfApplicable,
  validateVerifiedCompanyPartnership,
} from './companies.service';
export { recordFinalizedCompanyPlacements } from './placements.service';
export {
  assertSupervisorEligibleForAssignment,
  listEligibleActiveSupervisorsForCompany,
} from './supervisors.service';
