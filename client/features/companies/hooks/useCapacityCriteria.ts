'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  addCertification,
  addPrerequisiteCourse,
  addTechnicalSkill,
  getCapacitySelectionCriteria,
  removeCertification,
  removePrerequisiteCourse,
  removeTechnicalSkill,
  updateAcademicEligibility,
  updateAllocationPreference,
  updateCertification,
  updatePrerequisiteCourse,
  updateTechnicalSkill,
  updateWorkModality,
} from '../api/criteria.api';
import type {
  AddCertificationPayload,
  AddPrerequisiteCoursePayload,
  AddTechnicalSkillPayload,
  CapacitySelectionCriteriaDetail,
  UpdateAcademicEligibilityPayload,
  UpdateAllocationPreferencePayload,
  UpdateCertificationPayload,
  UpdatePrerequisiteCoursePayload,
  UpdateTechnicalSkillPayload,
  UpdateWorkModalityPayload,
} from '../types/criteria.types';

interface QueryState<T> {
  key: string;
  status: 'loading' | 'success' | 'error';
  data?: T;
  errorMessage?: string;
}

export function useCapacityCriteria(capacityId: string) {
  const [state, setState] = useState<QueryState<CapacitySelectionCriteriaDetail>>({
    key: '',
    status: 'loading',
  });
  const [isMutating, setIsMutating] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  const refresh = useCallback(() => {
    setState({ key: capacityId, status: 'loading' });
    setReloadKey((current) => current + 1);
  }, [capacityId]);

  useEffect(() => {
    let active = true;

    void getCapacitySelectionCriteria(capacityId)
      .then((result) => {
        if (active) {
          setState({ key: capacityId, status: 'success', data: result });
        }
      })
      .catch((error: unknown) => {
        if (active) {
          setState({
            key: capacityId,
            status: 'error',
            errorMessage:
              error instanceof Error
                ? error.message
                : 'Unable to load selection criteria.',
          });
        }
      });

    return () => {
      active = false;
    };
  }, [capacityId, reloadKey]);

  const runMutation = useCallback(
    async (
      fn: () => Promise<CapacitySelectionCriteriaDetail>
    ): Promise<CapacitySelectionCriteriaDetail> => {
      setIsMutating(true);
      try {
        const updated = await fn();
        setState({ key: capacityId, status: 'success', data: updated });
        return updated;
      } finally {
        setIsMutating(false);
      }
    },
    [capacityId]
  );

  const isCurrent = state.key === capacityId;

  return {
    criteria:
      isCurrent && state.status === 'success' ? state.data ?? null : null,
    isLoading: !isCurrent || state.status === 'loading',
    isMutating,
    errorMessage:
      isCurrent && state.status === 'error'
        ? state.errorMessage ?? null
        : null,
    refresh,
    saveAcademicEligibility: (payload: UpdateAcademicEligibilityPayload) =>
      runMutation(() => updateAcademicEligibility(capacityId, payload)),
    createTechnicalSkill: (payload: AddTechnicalSkillPayload) =>
      runMutation(() => addTechnicalSkill(capacityId, payload)),
    editTechnicalSkill: (skillId: string, payload: UpdateTechnicalSkillPayload) =>
      runMutation(() => updateTechnicalSkill(capacityId, skillId, payload)),
    deleteTechnicalSkill: (skillId: string) =>
      runMutation(() => removeTechnicalSkill(capacityId, skillId)),
    createCertification: (payload: AddCertificationPayload) =>
      runMutation(() => addCertification(capacityId, payload)),
    editCertification: (
      certificationId: string,
      payload: UpdateCertificationPayload
    ) =>
      runMutation(() =>
        updateCertification(capacityId, certificationId, payload)
      ),
    deleteCertification: (certificationId: string) =>
      runMutation(() => removeCertification(capacityId, certificationId)),
    createPrerequisiteCourse: (payload: AddPrerequisiteCoursePayload) =>
      runMutation(() => addPrerequisiteCourse(capacityId, payload)),
    editPrerequisiteCourse: (
      courseId: string,
      payload: UpdatePrerequisiteCoursePayload
    ) =>
      runMutation(() =>
        updatePrerequisiteCourse(capacityId, courseId, payload)
      ),
    deletePrerequisiteCourse: (courseId: string) =>
      runMutation(() => removePrerequisiteCourse(capacityId, courseId)),
    saveWorkModality: (payload: UpdateWorkModalityPayload) =>
      runMutation(() => updateWorkModality(capacityId, payload)),
    saveAllocationPreference: (payload: UpdateAllocationPreferencePayload) =>
      runMutation(() => updateAllocationPreference(capacityId, payload)),
  };
}
