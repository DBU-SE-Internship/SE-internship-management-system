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
    void refresh();
  }, [refresh]);

  return { status, isLoading, error, refresh };
}
