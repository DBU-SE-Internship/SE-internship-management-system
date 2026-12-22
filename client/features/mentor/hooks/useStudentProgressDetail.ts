'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  fetchStudentProgressDetail,
  requestAdditionalProgressInfo,
  submitProgressFeedback,
} from '../api/mentor.api';
import type {
  CreateInfoRequestPayload,
  CreateProgressFeedbackPayload,
  StudentProgressDetail,
} from '../types/mentor.types';

export function useStudentProgressDetail(studentId: string) {
  const [detail, setDetail] = useState<StudentProgressDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await fetchStudentProgressDetail(studentId);
      setDetail(data);
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : 'Failed to load student progress detail.'
      );
    } finally {
      setIsLoading(false);
    }
  }, [studentId]);

  useEffect(() => {
    let active = true;

    fetchStudentProgressDetail(studentId)
      .then((data) => {
        if (active) {
          setDetail(data);
          setError(null);
        }
      })
      .catch((err: unknown) => {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : 'Failed to load student progress detail.'
          );
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [studentId]);

  const addFeedback = async (payload: CreateProgressFeedbackPayload) => {
    const created = await submitProgressFeedback(studentId, payload);
    setDetail((prev) =>
      prev
        ? { ...prev, feedbackHistory: [created, ...prev.feedbackHistory] }
        : prev
    );
    return created;
  };

  const sendInfoRequest = async (payload: CreateInfoRequestPayload) => {
    const created = await requestAdditionalProgressInfo(studentId, payload);
    setDetail((prev) =>
      prev ? { ...prev, infoRequests: [created, ...prev.infoRequests] } : prev
    );
    return created;
  };

  return {
    detail,
    isLoading,
    error,
    refresh,
    addFeedback,
    sendInfoRequest,
  };
}
