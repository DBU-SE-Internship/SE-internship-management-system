'use client';

import { useCallback, useEffect, useState } from 'react';
import { fetchMentorDashboardSummary } from '../api/mentor.api';
import type { MentorDashboardSummary } from '../types/mentor.types';

interface UseMentorDashboardResult {
  summary: MentorDashboardSummary | null;
  isLoading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
}

export function useMentorDashboard(): UseMentorDashboardResult {
  const [summary, setSummary] = useState<MentorDashboardSummary | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const loadDashboard = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await fetchMentorDashboardSummary();
      setSummary(data);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Failed to load mentor dashboard summary.';
      setError(message);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;

    fetchMentorDashboardSummary()
      .then((data) => {
        if (active) {
          setSummary(data);
          setError(null);
        }
      })
      .catch((err: unknown) => {
        if (active) {
          const message =
            err instanceof Error ? err.message : 'Failed to load mentor dashboard summary.';
          setError(message);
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
    refresh: loadDashboard,
  };
}
