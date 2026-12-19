'use client';

import { useCallback, useEffect, useState } from 'react';
import { fetchAssignedStudentDetails } from '../api/supervisor.api';
import type { StudentDetails } from '../types/supervisor.types';

interface UseStudentDetailsResult {
  details: StudentDetails | null;
  isLoading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
}

function getErrorMessage(err: unknown): string {
  return err instanceof Error ? err.message : 'Failed to load student details.';
}

export function useStudentDetails(studentId: string): UseStudentDetailsResult {
  const [details, setDetails] = useState<StudentDetails | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await fetchAssignedStudentDetails(studentId);
      setDetails(data);
    } catch (err: unknown) {
      setError(getErrorMessage(err));
    } finally {
      setIsLoading(false);
    }
  }, [studentId]);

  useEffect(() => {
    let active = true;

    fetchAssignedStudentDetails(studentId)
      .then((data) => {
        if (active) {
          setDetails(data);
          setError(null);
        }
      })
      .catch((err: unknown) => {
        if (active) {
          setError(getErrorMessage(err));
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

  return {
    details,
    isLoading,
    error,
    refresh,
  };
}
