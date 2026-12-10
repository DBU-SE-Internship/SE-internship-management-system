'use client';

import { useCallback, useEffect, useState } from 'react';
import { fetchStudentDashboard } from '../api/student.api';
import type { StudentDashboardSummary } from '../types/student.types';

export function useStudentDashboard() {
  const [dashboard, setDashboard] = useState<StudentDashboardSummary | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [refreshCounter, setRefreshCounter] = useState<number>(0);

  useEffect(() => {
    let active = true;

    async function loadDashboard() {
      try {
        const result = await fetchStudentDashboard();
        if (!active) return;
        setDashboard(result);
        setErrorMessage(null);
      } catch (error) {
        if (!active) return;
        const message =
          error instanceof Error
            ? error.message
            : 'Unable to load student dashboard summary.';
        setErrorMessage(message);
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }

    void loadDashboard();
    return () => {
      active = false;
    };
  }, [refreshCounter]);

  const refresh = useCallback(() => {
    setIsLoading(true);
    setErrorMessage(null);
    setRefreshCounter((prev) => prev + 1);
  }, []);

  return {
    dashboard,
    isLoading,
    errorMessage,
    refresh,
  };
}
