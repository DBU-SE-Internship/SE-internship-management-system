'use client';

import { useCallback, useEffect, useState } from 'react';
import { fetchStudentPlacement } from '../api/student.api';
import type { StudentPlacementDetails } from '../types/student.types';

export function useStudentPlacement() {
  const [placement, setPlacement] = useState<StudentPlacementDetails | null>(
    null
  );
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [refreshCounter, setRefreshCounter] = useState<number>(0);

  useEffect(() => {
    let active = true;

    async function loadPlacement() {
      try {
        const result = await fetchStudentPlacement();
        if (!active) return;
        setPlacement(result);
        setErrorMessage(null);
      } catch (error) {
        if (!active) return;
        const message =
          error instanceof Error
            ? error.message
            : 'Unable to load your internship placement details.';
        setErrorMessage(message);
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }

    void loadPlacement();
    return () => {
      active = false;
    };
  }, [refreshCounter]);

  const refresh = useCallback(() => {
    setIsLoading(true);
    setRefreshCounter((prev) => prev + 1);
  }, []);

  return {
    placement,
    isLoading,
    errorMessage,
    refresh,
  };
}
