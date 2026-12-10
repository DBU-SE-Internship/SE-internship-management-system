'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  deleteStudentAppeal,
  fetchStudentAppeals,
  submitStudentAppeal,
  updateStudentAppeal,
  uploadAppealEvidence,
} from '../api/student.api';
import type {
  AppealCategoryType,
  AppealStatusType,
  StudentAppealItem,
  SubmitAppealPayload,
  UpdateAppealPayload,
  UploadedAppealEvidenceResult,
} from '../types/student.types';

export function useStudentAppeals() {
  const [appeals, setAppeals] = useState<StudentAppealItem[]>([]);
  const [statusFilter, setStatusFilter] = useState<AppealStatusType | 'ALL'>(
    'ALL'
  );
  const [categoryFilter, setCategoryFilter] = useState<
    AppealCategoryType | 'ALL'
  >('ALL');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [isUploadingEvidence, setIsUploadingEvidence] =
    useState<boolean>(false);
  const [mutatingId, setMutatingId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [refreshCounter, setRefreshCounter] = useState<number>(0);

  useEffect(() => {
    let active = true;

    async function loadAppeals() {
      try {
        const result = await fetchStudentAppeals({
          status: statusFilter === 'ALL' ? undefined : statusFilter,
          category: categoryFilter === 'ALL' ? undefined : categoryFilter,
        });
        if (!active) return;
        setAppeals(result);
        setErrorMessage(null);
      } catch (error) {
        if (!active) return;
        const message =
          error instanceof Error
            ? error.message
            : 'Unable to load your appeal history.';
        setErrorMessage(message);
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }

    void loadAppeals();
    return () => {
      active = false;
    };
  }, [statusFilter, categoryFilter, refreshCounter]);

  useEffect(() => {
    const handleFocus = () => {
      setRefreshCounter((prev) => prev + 1);
    };
    window.addEventListener('focus', handleFocus);
    return () => {
      window.removeEventListener('focus', handleFocus);
    };
  }, []);

  const refresh = useCallback(() => {
    setIsLoading(true);
    setErrorMessage(null);
    setRefreshCounter((prev) => prev + 1);
  }, []);

  const updateFilters = useCallback(
    (next: {
      status?: AppealStatusType | 'ALL';
      category?: AppealCategoryType | 'ALL';
    }) => {
      setIsLoading(true);
      if (next.status !== undefined) {
        setStatusFilter(next.status);
      }
      if (next.category !== undefined) {
        setCategoryFilter(next.category);
      }
    },
    []
  );

  const uploadEvidence = useCallback(
    async (file: File): Promise<UploadedAppealEvidenceResult> => {
      setIsUploadingEvidence(true);
      try {
        return await uploadAppealEvidence(file);
      } finally {
        setIsUploadingEvidence(false);
      }
    },
    []
  );

  const submitAppeal = useCallback(
    async (payload: SubmitAppealPayload): Promise<StudentAppealItem> => {
      setIsSubmitting(true);
      try {
        const created = await submitStudentAppeal(payload);
        setRefreshCounter((prev) => prev + 1);
        return created;
      } finally {
        setIsSubmitting(false);
      }
    },
    []
  );

  const updateAppeal = useCallback(
    async (
      appealId: string,
      payload: UpdateAppealPayload
    ): Promise<StudentAppealItem> => {
      setMutatingId(appealId);
      try {
        const updated = await updateStudentAppeal(appealId, payload);
        setRefreshCounter((prev) => prev + 1);
        return updated;
      } finally {
        setMutatingId(null);
      }
    },
    []
  );

  const deleteAppeal = useCallback(async (appealId: string): Promise<void> => {
    setMutatingId(appealId);
    try {
      await deleteStudentAppeal(appealId);
      setRefreshCounter((prev) => prev + 1);
    } finally {
      setMutatingId(null);
    }
  }, []);

  return {
    appeals,
    statusFilter,
    categoryFilter,
    isLoading,
    isSubmitting,
    isUploadingEvidence,
    mutatingId,
    errorMessage,
    uploadEvidence,
    submitAppeal,
    updateAppeal,
    deleteAppeal,
    updateFilters,
    refresh,
  };
}
