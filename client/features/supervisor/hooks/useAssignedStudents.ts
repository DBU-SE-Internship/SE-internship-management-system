'use client';

import { useCallback, useEffect, useState } from 'react';
import type { PaginationMeta } from '@/types/api.types';
import { fetchAssignedStudents } from '../api/supervisor.api';
import type {
  AssignedStudentListItem,
  PlacementStatus,
} from '../types/supervisor.types';

interface UseAssignedStudentsResult {
  students: AssignedStudentListItem[];
  pagination: PaginationMeta | null;
  search: string;
  statusFilter: PlacementStatus | '';
  page: number;
  isLoading: boolean;
  error: string | null;
  setSearch: (value: string) => void;
  setStatusFilter: (value: PlacementStatus | '') => void;
  setPage: (page: number) => void;
  refresh: () => Promise<void>;
}

function getErrorMessage(err: unknown): string {
  return err instanceof Error ? err.message : 'Failed to load assigned students.';
}

export function useAssignedStudents(): UseAssignedStudentsResult {
  const [students, setStudents] = useState<AssignedStudentListItem[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta | null>(null);
  const [search, setSearchState] = useState<string>('');
  const [statusFilter, setStatusFilterState] = useState<PlacementStatus | ''>('');
  const [page, setPage] = useState<number>(1);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const setSearch = useCallback((value: string) => {
    setSearchState(value);
    setPage(1);
    setIsLoading(true);
  }, []);

  const setStatusFilter = useCallback((value: PlacementStatus | '') => {
    setStatusFilterState(value);
    setPage(1);
    setIsLoading(true);
  }, []);

  const handleSetPage = useCallback((nextPage: number) => {
    setPage(nextPage);
    setIsLoading(true);
  }, []);

  const refresh = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await fetchAssignedStudents({
        page,
        limit: 10,
        search,
        status: statusFilter,
      });
      setStudents(response.data);
      setPagination(response.pagination);
    } catch (err: unknown) {
      setError(getErrorMessage(err));
    } finally {
      setIsLoading(false);
    }
  }, [page, search, statusFilter]);

  useEffect(() => {
    let active = true;

    fetchAssignedStudents({
      page,
      limit: 10,
      search,
      status: statusFilter,
    })
      .then((response) => {
        if (active) {
          setStudents(response.data);
          setPagination(response.pagination);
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
  }, [page, search, statusFilter]);

  return {
    students,
    pagination,
    search,
    statusFilter,
    page,
    isLoading,
    error,
    setSearch,
    setStatusFilter,
    setPage: handleSetPage,
    refresh,
  };
}
