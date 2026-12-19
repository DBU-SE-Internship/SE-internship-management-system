'use client';

import { useCallback, useEffect, useState } from 'react';
import { getMyCompanyOnboardingStatus } from '../api/companies.api';
import type { CompanyOnboardingStatus } from '../types/companies.types';

interface UseCompanyOnboardingStatusResult {
  status: CompanyOnboardingStatus | null;
  isLoading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
}

export function useCompanyOnboardingStatus(): UseCompanyOnboardingStatusResult {
  const [status, setStatus] = useState<CompanyOnboardingStatus | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await getMyCompanyOnboardingStatus();
      setStatus(data);
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : 'Unable to load company onboarding status.';
      setError(message);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function loadInitial(): Promise<void> {
      try {
        const data = await getMyCompanyOnboardingStatus();
        if (!cancelled) {
          setStatus(data);
          setError(null);
        }
      } catch (err: unknown) {
        if (!cancelled) {
          const message =
            err instanceof Error
              ? err.message
              : 'Unable to load company onboarding status.';
          setError(message);
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    void loadInitial();

    return () => {
      cancelled = true;
    };
  }, []);

  return { status, isLoading, error, refresh };
}
