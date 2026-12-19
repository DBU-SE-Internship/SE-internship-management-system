'use client';

import { useCallback, useEffect, useState } from 'react';
import { fetchStudentDefenseSchedules } from '../api/student.api';
import type { StudentDefenseScheduleItem } from '../types/student.types';

export function useStudentSchedule() {
  const [schedules, setSchedules] = useState<StudentDefenseScheduleItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [refreshCounter, setRefreshCounter] = useState<number>(0);

  useEffect(() => {
    let active = true;

    async function loadScheduleData() {
      try {
        const schedulesResult = await fetchStudentDefenseSchedules();
        if (!active) return;
        setSchedules(schedulesResult);
        setErrorMessage(null);
      } catch (error) {
        if (!active) return;
        const message =
          error instanceof Error
            ? error.message
            : 'Unable to load your defense schedule.';
        setErrorMessage(message);
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }

    void loadScheduleData();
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
    schedules,
    isLoading,
    errorMessage,
    refresh,
  };
}
