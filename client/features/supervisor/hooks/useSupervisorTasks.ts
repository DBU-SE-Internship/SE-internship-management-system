'use client';

import { useCallback, useEffect, useState } from 'react';
import type { PaginationMeta } from '@/types/api.types';
import {
  fetchSupervisorTasks,
  getSupervisorErrorMessage,
} from '../api/supervisor.api';
import type {
  SupervisorTaskListItem,
  SupervisorTaskStatus,
} from '../types/supervisor.types';

export interface UseSupervisorTasksOptions {
  hasSubmissions?: boolean;
  initialStatus?: SupervisorTaskStatus | '';
}

export function useSupervisorTasks(
  initialStudentId = '',
  options: UseSupervisorTasksOptions = {}
) {
  const { hasSubmissions, initialStatus = '' } = options;
  const [tasks, setTasks] = useState<SupervisorTaskListItem[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta | null>(null);
  const [search, setSearch] = useState('');
  const [studentFilter, setStudentFilter] = useState(initialStudentId);
  const [statusFilter, setStatusFilter] = useState<SupervisorTaskStatus | ''>(
    initialStatus
  );
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const result = await fetchSupervisorTasks({
        page,
        limit: 10,
        search,
        studentId: studentFilter || undefined,
        status: statusFilter,
        ...(hasSubmissions !== undefined ? { hasSubmissions } : {}),
        sortBy: 'updatedAt',
        order: 'desc',
      });
      setTasks(result.data);
      setPagination(result.pagination);
    } catch (err) {
      setError(
        getSupervisorErrorMessage(err, 'Failed to load workplace tasks.')
      );
    } finally {
      setIsLoading(false);
    }
  }, [page, search, studentFilter, statusFilter, hasSubmissions]);

  useEffect(() => {
    let active = true;

    fetchSupervisorTasks({
      page,
      limit: 10,
      search,
      studentId: studentFilter || undefined,
      status: statusFilter,
      ...(hasSubmissions !== undefined ? { hasSubmissions } : {}),
      sortBy: 'updatedAt',
      order: 'desc',
    })
      .then((result) => {
        if (active) {
          setTasks(result.data);
          setPagination(result.pagination);
          setError(null);
        }
      })
      .catch((err: unknown) => {
        if (active) {
          setError(
            getSupervisorErrorMessage(err, 'Failed to load workplace tasks.')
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
  }, [page, search, studentFilter, statusFilter, hasSubmissions]);

  const handleSetPage = useCallback((nextPage: number) => {
    setPage(nextPage);
    setIsLoading(true);
  }, []);

  const handleSearchChange = useCallback((value: string) => {
    setSearch(value);
    setPage(1);
    setIsLoading(true);
  }, []);

  const handleStudentFilterChange = useCallback((value: string) => {
    setStudentFilter(value);
    setPage(1);
    setIsLoading(true);
  }, []);

  const handleStatusFilterChange = useCallback(
    (value: SupervisorTaskStatus | '') => {
      setStatusFilter(value);
      setPage(1);
      setIsLoading(true);
    },
    []
  );

  return {
    tasks,
    pagination,
    search,
    studentFilter,
    statusFilter,
    isLoading,
    error,
    setPage: handleSetPage,
    handleSearchChange,
    handleStudentFilterChange,
    handleStatusFilterChange,
    refresh,
  };
}
