import type { NextFunction, Request, Response } from 'express';
import { ApiResponse } from '../../shared/utils/apiResponse';
import { AppError } from '../../shared/utils/AppError';
import type { CapacityIdParamsDTO } from './capacity.validation';
import {
  addCertificationRequirements,
  addPrerequisiteCourses,
  addTechnicalSkills,
  authorizeAllocationPreferencePolicy,
  getApprovedCapacitySelectionCriteria,
  getCapacitySelectionCriteriaForDepartmentHead,
  getMyCapacitySelectionCriteria,
  removeCertificationRequirement,
  removePrerequisiteCourse,
  removeTechnicalSkill,
  updateAllocationPreferenceCriteria,
  updateCertificationRequirement,
  updatePrerequisiteCourse,
  updateTechnicalSkill,
  updateWorkModalityCriteria,
  upsertAcademicEligibilityCriteria,
} from './criteria.service';
import type {
  AddCertificationsDTO,
  AddPrerequisiteCoursesDTO,
  AddSkillsDTO,
  AuthorizeAllocationPolicyDTO,
  CertificationIdParamsDTO,
  CourseIdParamsDTO,
  SkillIdParamsDTO,
  UpdateAcademicEligibilityDTO,
  UpdateAllocationPreferenceDTO,
  UpdateCertificationDTO,
  UpdatePrerequisiteCourseDTO,
  UpdateSkillDTO,
  UpdateWorkModalityDTO,
} from './criteria.validation';

export async function getMyCapacityCriteriaHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { capacityId } = req.params as unknown as CapacityIdParamsDTO;
    const result = await getMyCapacitySelectionCriteria(req.user!, capacityId);
    ApiResponse.success(
      res,
      result,
      'Selection criteria retrieved successfully'
    );
  } catch (error) {
    next(error);
  }
}

export async function updateAcademicEligibilityHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { capacityId } = req.params as unknown as CapacityIdParamsDTO;
    const result = await upsertAcademicEligibilityCriteria(
      req.user!,
      capacityId,
      req.body as UpdateAcademicEligibilityDTO
    );
    ApiResponse.success(
      res,
      result,
      'Academic eligibility criteria updated successfully'
    );
  } catch (error) {
    next(error);
  }
}

export async function addTechnicalSkillsHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { capacityId } = req.params as unknown as CapacityIdParamsDTO;
    const result = await addTechnicalSkills(
      req.user!,
      capacityId,
      req.body as AddSkillsDTO
    );
    ApiResponse.created(
      res,
      result,
      'Technical skill criteria added successfully'
    );
  } catch (error) {
    next(error);
  }
}

export async function updateTechnicalSkillHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { capacityId, skillId } = req.params as unknown as SkillIdParamsDTO;
    const result = await updateTechnicalSkill(
      req.user!,
      capacityId,
      skillId,
      req.body as UpdateSkillDTO
    );
    ApiResponse.success(
      res,
      result,
      'Technical skill criteria updated successfully'
    );
  } catch (error) {
    next(error);
  }
}

export async function removeTechnicalSkillHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { capacityId, skillId } = req.params as unknown as SkillIdParamsDTO;
    const result = await removeTechnicalSkill(req.user!, capacityId, skillId);
    ApiResponse.success(
      res,
      result,
      'Technical skill criteria removed successfully'
    );
  } catch (error) {
    next(error);
  }
}

export async function addCertificationsHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { capacityId } = req.params as unknown as CapacityIdParamsDTO;
    const result = await addCertificationRequirements(
      req.user!,
      capacityId,
      req.body as AddCertificationsDTO
    );
    ApiResponse.created(
      res,
      result,
      'Certification requirements added successfully'
    );
  } catch (error) {
    next(error);
  }
}

export async function updateCertificationHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { capacityId, certificationId } =
      req.params as unknown as CertificationIdParamsDTO;
    const result = await updateCertificationRequirement(
      req.user!,
      capacityId,
      certificationId,
      req.body as UpdateCertificationDTO
    );
    ApiResponse.success(
      res,
      result,
      'Certification requirement updated successfully'
    );
  } catch (error) {
    next(error);
  }
}

export async function removeCertificationHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { capacityId, certificationId } =
      req.params as unknown as CertificationIdParamsDTO;
    const result = await removeCertificationRequirement(
      req.user!,
      capacityId,
      certificationId
    );
    ApiResponse.success(
      res,
      result,
      'Certification requirement removed successfully'
    );
  } catch (error) {
    next(error);
  }
}

export async function addPrerequisiteCoursesHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { capacityId } = req.params as unknown as CapacityIdParamsDTO;
    const result = await addPrerequisiteCourses(
      req.user!,
      capacityId,
      req.body as AddPrerequisiteCoursesDTO
    );
    ApiResponse.created(
      res,
      result,
      'Prerequisite courses added successfully'
    );
  } catch (error) {
    next(error);
  }
}

export async function updatePrerequisiteCourseHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { capacityId, courseId } = req.params as unknown as CourseIdParamsDTO;
    const result = await updatePrerequisiteCourse(
      req.user!,
      capacityId,
      courseId,
      req.body as UpdatePrerequisiteCourseDTO
    );
    ApiResponse.success(
      res,
      result,
      'Prerequisite course updated successfully'
    );
  } catch (error) {
    next(error);
  }
}

export async function removePrerequisiteCourseHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { capacityId, courseId } = req.params as unknown as CourseIdParamsDTO;
    const result = await removePrerequisiteCourse(req.user!, capacityId, courseId);
    ApiResponse.success(
      res,
      result,
      'Prerequisite course removed successfully'
    );
  } catch (error) {
    next(error);
  }
}

export async function updateWorkModalityHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { capacityId } = req.params as unknown as CapacityIdParamsDTO;
    const result = await updateWorkModalityCriteria(
      req.user!,
      capacityId,
      req.body as UpdateWorkModalityDTO
    );
    ApiResponse.success(res, result, 'Work modality updated successfully');
  } catch (error) {
    next(error);
  }
}

export async function updateAllocationPreferenceHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { capacityId } = req.params as unknown as CapacityIdParamsDTO;
    const result = await updateAllocationPreferenceCriteria(
      req.user!,
      capacityId,
      req.body as UpdateAllocationPreferenceDTO
    );
    ApiResponse.success(
      res,
      result,
      'Allocation preference configuration saved successfully'
    );
  } catch (error) {
    next(error);
  }
}

export async function authorizeAllocationPolicyHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { capacityId } = req.params as unknown as CapacityIdParamsDTO;
    const result = await authorizeAllocationPreferencePolicy(
      capacityId,
      req.body as AuthorizeAllocationPolicyDTO,
      req.user!.id
    );
    ApiResponse.success(
      res,
      result,
      result.allocationPreference.allocationAuthorizationStatus === 'APPROVED'
        ? 'Allocation preference authorized under university policy'
        : 'Allocation preference request rejected'
    );
  } catch (error) {
    next(error);
  }
}

export async function getDepartmentHeadCapacityCriteriaHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { capacityId } = req.params as unknown as CapacityIdParamsDTO;
    const result = await getCapacitySelectionCriteriaForDepartmentHead(capacityId);
    ApiResponse.success(
      res,
      result,
      'Department Head selection criteria retrieved successfully'
    );
  } catch (error) {
    next(error);
  }
}

export async function getApprovedCapacityCriteriaHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { capacityId } = req.params as unknown as CapacityIdParamsDTO;
    const result = await getApprovedCapacitySelectionCriteria(capacityId);
    if (!result) {
      throw new AppError(
        'Approved capacity selection criteria not found.',
        404,
        'NOT_FOUND'
      );
    }
    ApiResponse.success(
      res,
      result,
      'Approved selection criteria retrieved successfully'
    );
  } catch (error) {
    next(error);
  }
}
