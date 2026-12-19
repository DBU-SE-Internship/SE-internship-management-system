'use client';

import { useCallback, useEffect, useState } from 'react';
import { fetchMyCompanyReports } from '../api/reports-settings.api';
import type {
  CompanyReportsQuery,
  CompanyReportsResult,
} from '../types/reports-settings.types';

export function useCompanyReports(query: CompanyReportsQuery) {
  const { academicYear, placementStatus, supervisorId, search } = query;
  const [data, setData] = useState<CompanyReportsResult | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);

  const refresh = useCallback(() => {
    setRefreshTick((tick) => tick + 1);
  }, []);

  useEffect(() => {
    let active = true;

    async function load() {
      setIsLoading(true);
      setErrorMessage(null);
      try {
        const result = await fetchMyCompanyReports({
          academicYear,
          placementStatus,
          supervisorId,
          search,
        });
        if (!active) return;
        setData(result);
      } catch (error: unknown) {
        if (!active) return;
        setErrorMessage(
          error instanceof Error
            ? error.message
            : 'Unable to load company internship reports.'
        );
      } finally {
        if (active) setIsLoading(false);
      }
    }

    void load();
    return () => {
      active = false;
    };
  }, [academicYear, placementStatus, supervisorId, search, refreshTick]);

  return { data, isLoading, errorMessage, refresh };
}
