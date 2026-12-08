'use client';

import { useCallback, useEffect, useState } from 'react';
import { getMyCapacityById, listMyCapacities } from '../api/capacity.api';
import type {
  CompanyCapacityDetail,
  CompanyCapacityListResult,
  ListCapacitiesParams,
} from '../types/capacity.types';

interface QueryState<T> {
  key: string;
  status: 'loading' | 'success' | 'error';
  data?: T;
  errorMessage?: string;
}

export function useCompanyCapacities(params: ListCapacitiesParams) {
  const { page = 1, limit = 10, status, academicYear, semester } = params;
  const requestKey = [
    page,
    limit,
    status ?? '',
    academicYear ?? '',
    semester ?? '',
  ].join('|');

  const [state, setState] = useState<QueryState<CompanyCapacityListResult>>({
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

    void listMyCapacities({
      page,
      limit,
      ...(status ? { status } : {}),
      ...(academicYear ? { academicYear } : {}),
      ...(semester ? { semester } : {}),
    })
      .then((result) => {
        if (active) {
          setState({ key: requestKey, status: 'success', data: result });
        }
      })
      .catch((error: unknown) => {
        if (active) {
          setState({
            key: requestKey,
            status: 'error',
            errorMessage:
              error instanceof Error
                ? error.message
                : 'Unable to load capacity announcements.',
          });
        }
      });

    return () => {
      active = false;
    };
  }, [page, limit, status, academicYear, semester, requestKey, reloadKey]);

  const isCurrent = state.key === requestKey;

  return {
    capacities:
      isCurrent && state.status === 'success' ? state.data?.items ?? [] : [],
    pagination:
      isCurrent && state.status === 'success'
        ? state.data?.pagination ?? null
        : null,
    isLoading: !isCurrent || state.status === 'loading',
    errorMessage:
      isCurrent && state.status === 'error'
        ? state.errorMessage ?? null
        : null,
    refresh,
  };
}

export function useCompanyCapacityDetail(capacityId: string) {
  const [state, setState] = useState<QueryState<CompanyCapacityDetail>>({
    key: '',
    status: 'loading',
  });
  const [reloadKey, setReloadKey] = useState(0);

  const refresh = useCallback(() => {
    setState({ key: capacityId, status: 'loading' });
    setReloadKey((current) => current + 1);
  }, [capacityId]);

  useEffect(() => {
    let active = true;

    void getMyCapacityById(capacityId)
      .then((result) => {
        if (active) {
          setState({ key: capacityId, status: 'success', data: result });
        }
      })
      .catch((error: unknown) => {
        if (active) {
          setState({
            key: capacityId,
            status: 'error',
            errorMessage:
              error instanceof Error
                ? error.message
                : 'Unable to load capacity announcement details.',
          });
        }
      });

    return () => {
      active = false;
    };
  }, [capacityId, reloadKey]);

  const isCurrent = state.key === capacityId;

  return {
    capacity:
      isCurrent && state.status === 'success' ? state.data ?? null : null,
    isLoading: !isCurrent || state.status === 'loading',
    errorMessage:
      isCurrent && state.status === 'error'
        ? state.errorMessage ?? null
        : null,
    refresh,
  };
}
