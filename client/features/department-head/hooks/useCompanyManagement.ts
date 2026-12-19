'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  fetchManagedCompanies,
  fetchManagedCompany,
} from '../api/company-management.api';
import type {
  CompanyListFilters,
  CompanyListResult,
  ManagedCompanyDetails,
} from '../types/company-management.types';

function getErrorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : 'Unable to load company management data.';
}

interface QueryState<T> {
  key: string;
  status: 'loading' | 'success' | 'error';
  data?: T;
  errorMessage?: string;
}

export function useManagedCompanies(filters: CompanyListFilters) {
  const { page, limit, search, status } = filters;
  const requestKey = [
    page,
    limit,
    search ?? '',
    status ?? '',
  ].join('|');
  const [state, setState] = useState<QueryState<CompanyListResult>>({
    key: '',
    status: 'loading',
  });
  const [reloadKey, setReloadKey] = useState(0);

  const refresh = useCallback(() => {
    setState({ key: requestKey, status: 'loading' });
    setReloadKey((current) => current + 1);
  }, [requestKey]);

  useEffect(() => {
    let active = true;

    void fetchManagedCompanies({
      page,
      limit,
      ...(search ? { search } : {}),
      ...(status ? { status } : {}),
    })
      .then((result) => {
        if (active) setState({ key: requestKey, status: 'success', data: result });
      })
      .catch((error: unknown) => {
        if (active) {
          setState({
            key: requestKey,
            status: 'error',
            errorMessage: getErrorMessage(error),
          });
        }
      });

    return () => {
      active = false;
    };
  }, [page, limit, search, status, requestKey, reloadKey]);

  const isCurrentRequest = state.key === requestKey;
  return {
    companies:
      isCurrentRequest && state.status === 'success' ? state.data?.items ?? [] : [],
    pagination:
      isCurrentRequest && state.status === 'success'
        ? state.data?.pagination ?? null
        : null,
    isLoading: !isCurrentRequest || state.status === 'loading',
    errorMessage:
      isCurrentRequest && state.status === 'error'
        ? state.errorMessage ?? null
        : null,
    refresh,
  };
}

export function useManagedCompany(companyId: string) {
  const [state, setState] = useState<QueryState<ManagedCompanyDetails>>({
    key: '',
    status: 'loading',
  });
  const [reloadKey, setReloadKey] = useState(0);

  const refresh = useCallback(() => {
    setState({ key: companyId, status: 'loading' });
    setReloadKey((current) => current + 1);
  }, [companyId]);

  useEffect(() => {
    let active = true;

    void fetchManagedCompany(companyId)
      .then((result) => {
        if (active) {
          setState({ key: companyId, status: 'success', data: result });
        }
      })
      .catch((error: unknown) => {
        if (active) {
          setState({
            key: companyId,
            status: 'error',
            errorMessage: getErrorMessage(error),
          });
        }
      });

    return () => {
      active = false;
    };
  }, [companyId, reloadKey]);

  const isCurrentRequest = state.key === companyId;
  return {
    company:
      isCurrentRequest && state.status === 'success' ? state.data ?? null : null,
    isLoading: !isCurrentRequest || state.status === 'loading',
    errorMessage:
      isCurrentRequest && state.status === 'error'
        ? state.errorMessage ?? null
        : null,
    refresh,
  };
}
