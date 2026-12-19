'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  fetchStudentFinalizedEvaluations,
  fetchStudentPublishedDepartmentalGrade,
} from '../api/student.api';
import type { StudentGradesOverview } from '../types/student.types';

export function useStudentGrades() {
  const [overview, setOverview] = useState<StudentGradesOverview | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [refreshCounter, setRefreshCounter] = useState<number>(0);

  useEffect(() => {
    let active = true;

    async function loadGrades() {
      try {
        const [finalizedEvaluations, departmentalGrade] = await Promise.all([
          fetchStudentFinalizedEvaluations(),
          fetchStudentPublishedDepartmentalGrade(),
        ]);
        if (!active) return;
        setOverview({
          finalizedEvaluations,
          departmentalGrade,
          isDepartmentalResultPublished: departmentalGrade !== null,
          hasFinalizedEvaluations: finalizedEvaluations.length > 0,
        });
        setErrorMessage(null);
      } catch (error) {
        if (!active) return;
        const message =
          error instanceof Error
            ? error.message
            : 'Unable to load your evaluation results and grades.';
        setErrorMessage(message);
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }

    void loadGrades();
    return () => {
      active = false;
    };
  }, [refreshCounter]);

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

  return {
    overview,
    isLoading,
    errorMessage,
    refresh,
  };
}
