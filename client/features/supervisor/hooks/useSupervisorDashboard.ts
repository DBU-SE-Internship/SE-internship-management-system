'use client';

import { useCallback, useEffect, useState } from 'react';
import { fetchSupervisorDashboardSummary } from '../api/supervisor.api';
import type { SupervisorDashboardSummary } from '../types/supervisor.types';

interface UseSupervisorDashboardResult {
  summary: SupervisorDashboardSummary | null;
  isLoading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
}

function getErrorMessage(err: unknown): string {
  return err instanceof Error
    ? err.message
    : 'Failed to load supervisor dashboard summary.';
}

export function useSupervisorDashboard(): UseSupervisorDashboardResult {
  const [summary, setSummary] = useState<SupervisorDashboardSummary | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await fetchSupervisorDashboardSummary();
      setSummary(data);
    } catch (err: unknown) {
      setError(getErrorMessage(err));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;

    fetchSupervisorDashboardSummary()
      .then((data) => {
        if (active) {
          setSummary(data);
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
  }, []);

  return {
    summary,
    isLoading,
    error,
    refresh,
  };
}
