'use client';

import { useCallback, useEffect, useState } from 'react';
import type { UserStatus } from '@/types/auth.types';
import {
  getCompanySupervisorById,
  listCompanySupervisors,
} from '../api/supervisors.api';
import type {
  CompanySupervisorDetail,
  CompanySupervisorsListResult,
  SupervisorServiceStatus,
} from '../types/supervisors.types';

interface UseCompanySupervisorsFilters {
  page: number;
  limit: number;
  serviceStatus?: SupervisorServiceStatus;
  accountStatus?: UserStatus;
  search?: string;
}

export function useCompanySupervisors(filters: UseCompanySupervisorsFilters) {
  const [result, setResult] = useState<CompanySupervisorsListResult | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);

  const requestKey = `${filters.page}|${filters.limit}|${filters.serviceStatus ?? ''}|${filters.accountStatus ?? ''}|${filters.search ?? ''}|${reloadNonce}`;
  const [settledKey, setSettledKey] = useState('');

  const refresh = useCallback(() => {
    setReloadNonce((n) => n + 1);
  }, []);

  useEffect(() => {
    let active = true;

    listCompanySupervisors({
      page: filters.page,
      limit: filters.limit,
      serviceStatus: filters.serviceStatus,
      accountStatus: filters.accountStatus,
      search: filters.search,
    })
      .then((data) => {
        if (active) {
          setResult(data);
          setErrorMessage(null);
        }
      })
      .catch((err: unknown) => {
        if (active) {
          setErrorMessage(
            err instanceof Error
              ? err.message
              : 'Unable to load industry supervisors.'
          );
        }
      })
      .finally(() => {
        if (active) {
          setSettledKey(requestKey);
        }
      });

    return () => {
      active = false;
    };
  }, [
    filters.page,
    filters.limit,
    filters.serviceStatus,
    filters.accountStatus,
    filters.search,
    requestKey,
  ]);

  return {
    supervisors: result?.items ?? [],
    summary: result?.summary ?? null,
    pagination: result?.pagination ?? null,
    isLoading: settledKey !== requestKey,
    errorMessage,
    refresh,
  };
}

export function useCompanySupervisorDetail(supervisorId: string) {
  const [supervisor, setSupervisor] = useState<CompanySupervisorDetail | null>(
    null
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);

  const requestKey = `${supervisorId}|${reloadNonce}`;
  const [settledKey, setSettledKey] = useState('');

  const refresh = useCallback(() => {
    setReloadNonce((n) => n + 1);
  }, []);

  useEffect(() => {
    let active = true;

    getCompanySupervisorById(supervisorId)
      .then((data) => {
        if (active) {
          setSupervisor(data);
          setErrorMessage(null);
        }
      })
      .catch((err: unknown) => {
        if (active) {
          setErrorMessage(
            err instanceof Error
              ? err.message
              : 'Unable to load supervisor details.'
          );
        }
      })
      .finally(() => {
        if (active) {
          setSettledKey(requestKey);
        }
      });

    return () => {
      active = false;
    };
  }, [supervisorId, requestKey]);

  return {
    supervisor,
    isLoading: settledKey !== requestKey,
    errorMessage,
    refresh,
  };
}
