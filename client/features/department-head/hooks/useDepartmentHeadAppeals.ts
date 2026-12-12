'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  fetchDepartmentHeadAppeals,
  fetchDepartmentHeadAppealsOverview,
  reviewDepartmentHeadAppeal,
} from '../api/appeals.api';
import type {
  AppealCategory,
  AppealStatus,
  DepartmentHeadAppealListResult,
  DepartmentHeadAppealsOverview,
  PaginatedDepartmentHeadAppealFilters,
  ReviewDepartmentHeadAppealPayload,
} from '../types/appeals.types';

function getErrorMessage(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}

interface QueryState<T> {
  key: string;
  status: 'loading' | 'success' | 'error';
  data?: T;
  errorMessage?: string;
}

export function useDepartmentHeadAppeals() {
  const [filters, setFilters] = useState<PaginatedDepartmentHeadAppealFilters>({
    page: 1,
    limit: 10,
    status: 'ALL',
    category: 'ALL',
    search: '',
  });
  const requestKey = [
    filters.page,
    filters.limit,
    filters.status,
    filters.category,
    filters.search,
  ].join('|');
  const [state, setState] = useState<
    QueryState<DepartmentHeadAppealListResult>
  >({ key: '', status: 'loading' });
  const [isMutating, setIsMutating] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let active = true;

    void fetchDepartmentHeadAppeals({
      page: filters.page,
      limit: filters.limit,
      ...(filters.status !== 'ALL' ? { status: filters.status } : {}),
      ...(filters.category !== 'ALL' ? { category: filters.category } : {}),
      ...(filters.search ? { search: filters.search } : {}),
    })
      .then((response) => {
        if (active) {
          setState({ key: requestKey, status: 'success', data: response });
        }
      })
      .catch((error: unknown) => {
        if (active) {
          setState({
            key: requestKey,
            status: 'error',
            errorMessage: getErrorMessage(
              error,
              'Unable to load Department Head appeals.'
            ),
          });
        }
      });

    return () => {
      active = false;
    };
  }, [
    filters.page,
    filters.limit,
    filters.status,
    filters.category,
    filters.search,
    requestKey,
    refreshKey,
  ]);

  const updateFilters = useCallback(
    (updates: {
      status?: AppealStatus | 'ALL';
      category?: AppealCategory | 'ALL';
      search?: string;
    }) => {
      setFilters((current) => ({ ...current, ...updates, page: 1 }));
    },
    []
  );

  const setPage = useCallback((page: number) => {
    setFilters((current) => ({ ...current, page }));
  }, []);

  const refresh = useCallback(() => {
    setState({ key: requestKey, status: 'loading' });
    setRefreshKey((current) => current + 1);
  }, [requestKey]);

  const review = useCallback(
    async (
      appealId: string,
      payload: ReviewDepartmentHeadAppealPayload
    ): Promise<void> => {
      setIsMutating(appealId);
      try {
        await reviewDepartmentHeadAppeal(appealId, payload);
        refresh();
      } finally {
        setIsMutating(null);
      }
    },
    [refresh]
  );

  return {
    filters,
    appeals:
      state.key === requestKey && state.status === 'success'
        ? state.data?.items ?? []
        : [],
    summary:
      state.key === requestKey && state.status === 'success'
        ? state.data?.summary ?? null
        : null,
    pagination:
      state.key === requestKey && state.status === 'success'
        ? state.data?.pagination ?? null
        : null,
    isLoading: state.key !== requestKey || state.status === 'loading',
    isMutating,
    errorMessage:
      state.key === requestKey && state.status === 'error'
        ? state.errorMessage ?? null
        : null,
    updateFilters,
    setPage,
    refresh,
    review,
  };
}

export function useDepartmentHeadAppealsOverview() {
  const [state, setState] = useState<
    QueryState<DepartmentHeadAppealsOverview>
  >({ key: 'overview', status: 'loading' });
  const [refreshKey, setRefreshKey] = useState(0);

  const refresh = useCallback(() => {
    setState({ key: 'overview', status: 'loading' });
    setRefreshKey((current) => current + 1);
  }, []);

  useEffect(() => {
    let active = true;
    void fetchDepartmentHeadAppealsOverview()
      .then((response) => {
        if (active) {
          setState({ key: 'overview', status: 'success', data: response });
        }
      })
      .catch((error: unknown) => {
        if (active) {
          setState({
            key: 'overview',
            status: 'error',
            errorMessage: getErrorMessage(
              error,
              'Unable to load the appeals overview.'
            ),
          });
        }
      });

    return () => {
      active = false;
    };
  }, [refreshKey]);

  return {
    overview: state.status === 'success' ? state.data ?? null : null,
    isLoading: state.status === 'loading',
    errorMessage:
      state.status === 'error' ? state.errorMessage ?? null : null,
    refresh,
  };
}
