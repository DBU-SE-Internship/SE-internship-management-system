'use client';

import { useCallback, useEffect, useState } from 'react';
import type { PaginationMeta } from '@/types/api.types';
import {
  fetchSupervisorVisits,
  getSupervisorErrorMessage,
  respondToSupervisorVisit,
} from '../api/supervisor.api';
import type {
  RespondToVisitPayload,
  SupervisionVisitStatus,
  SupervisorVisitItem,
  SupervisorVisitsQuery,
} from '../types/supervisor.types';

export function useSupervisorVisits(initialStatus: SupervisionVisitStatus | '' = '') {
  const [visits, setVisits] = useState<SupervisorVisitItem[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta | null>(null);
  const [statusFilter, setStatusFilter] = useState<SupervisionVisitStatus | ''>(
    initialStatus
  );
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadVisits = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    const query: SupervisorVisitsQuery = {
      page,
      limit: 12,
      ...(statusFilter ? { status: statusFilter } : {}),
    };

    try {
      const response = await fetchSupervisorVisits(query);
      setVisits(response.data);
      setPagination(response.pagination);
    } catch (err: unknown) {
      setError(
        getSupervisorErrorMessage(err, 'Failed to load supervision visits.')
      );
    } finally {
      setIsLoading(false);
    }
  }, [page, statusFilter]);

  useEffect(() => {
    let active = true;
    const query: SupervisorVisitsQuery = {
      page,
      limit: 12,
      ...(statusFilter ? { status: statusFilter } : {}),
    };

    fetchSupervisorVisits(query)
      .then((response) => {
        if (active) {
          setVisits(response.data);
          setPagination(response.pagination);
          setError(null);
        }
      })
      .catch((err: unknown) => {
        if (active) {
          setError(
            getSupervisorErrorMessage(err, 'Failed to load supervision visits.')
          );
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
  }, [page, statusFilter]);

  const updateStatusFilter = useCallback(
    (nextStatus: SupervisionVisitStatus | '') => {
      setIsLoading(true);
      setStatusFilter(nextStatus);
      setPage(1);
    },
    []
  );

  const updatePage = useCallback((nextPage: number) => {
    setIsLoading(true);
    setPage(nextPage);
  }, []);

  const submitVisitResponse = useCallback(
    async (visitId: string, payload: RespondToVisitPayload) => {
      const updated = await respondToSupervisorVisit(visitId, payload);
      setVisits((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item))
      );
      return updated;
    },
    []
  );

  return {
    visits,
    pagination,
    statusFilter,
    page,
    isLoading,
    error,
    setStatusFilter: updateStatusFilter,
    setPage: updatePage,
    refreshVisits: loadVisits,
    submitVisitResponse,
  };
}
