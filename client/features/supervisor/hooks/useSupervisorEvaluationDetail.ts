'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  fetchSupervisorEvaluationDetail,
  getSupervisorErrorMessage,
  saveSupervisorEvaluationDraft,
  saveSupervisorMonthlyEvaluationDraft,
  submitSupervisorEvaluation,
  submitSupervisorMonthlyEvaluation,
} from '../api/supervisor.api';
import type {
  EvaluationActionPayload,
  MonthlyEvaluationActionPayload,
  SupervisorEvaluationDetail,
} from '../types/supervisor.types';

export function useSupervisorEvaluationDetail(studentId: string) {
  const [detail, setDetail] = useState<SupervisorEvaluationDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!studentId) return;
    setIsLoading(true);
    setError(null);
    try {
      const data = await fetchSupervisorEvaluationDetail(studentId);
      setDetail(data);
    } catch (err: unknown) {
      setError(
        getSupervisorErrorMessage(
          err,
          'Failed to load student evaluation breakdown.'
        )
      );
    } finally {
      setIsLoading(false);
    }
  }, [studentId]);

  useEffect(() => {
    if (!studentId) return;
    let active = true;

    fetchSupervisorEvaluationDetail(studentId)
      .then((data) => {
        if (active) {
          setDetail(data);
          setError(null);
        }
      })
      .catch((err: unknown) => {
        if (active) {
          setError(
            getSupervisorErrorMessage(
              err,
              'Failed to load student evaluation breakdown.'
            )
          );
        }
      })
      .finally(() => {
        if (active) {
          setIsLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [studentId]);

  const saveDraft = useCallback(
    async (payload: EvaluationActionPayload) => {
      const updated = await saveSupervisorEvaluationDraft(studentId, payload);
      setDetail(updated);
      return updated;
    },
    [studentId]
  );

  const submitFinal = useCallback(
    async (payload: EvaluationActionPayload) => {
      const submitted = await submitSupervisorEvaluation(studentId, payload);
      setDetail(submitted);
      return submitted;
    },
    [studentId]
  );

  const saveMonthlyDraft = useCallback(
    async (
      monthNumber: 1 | 2 | 3 | 4,
      payload: MonthlyEvaluationActionPayload
    ) => {
      const updated = await saveSupervisorMonthlyEvaluationDraft(
        studentId,
        monthNumber,
        payload
      );
      setDetail(updated);
      return updated;
    },
    [studentId]
  );

  const submitMonthly = useCallback(
    async (
      monthNumber: 1 | 2 | 3 | 4,
      payload: MonthlyEvaluationActionPayload
    ) => {
      const updated = await submitSupervisorMonthlyEvaluation(
        studentId,
        monthNumber,
        payload
      );
      setDetail(updated);
      return updated;
    },
    [studentId]
  );

  return {
    detail,
    isLoading,
    error,
    refresh: load,
    saveDraft,
    submitFinal,
    saveMonthlyDraft,
    submitMonthly,
  };
}
