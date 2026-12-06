'use client';

import { useCallback, useEffect, useState } from 'react';
import { fetchStudentProgressOverview } from '../api/mentor.api';
import type {
  ProgressFilterStatus,
  StudentProgressOverviewItem,
} from '../types/mentor.types';

export function useStudentProgressList() {
  const [students, setStudents] = useState<StudentProgressOverviewItem[]>([]);
  const [statusFilter, setStatusFilter] = useState<ProgressFilterStatus>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadList = useCallback(
    async (status: ProgressFilterStatus, search: string) => {
      setIsLoading(true);
      setError(null);
      try {
        const data = await fetchStudentProgressOverview({ status, search });
        setStudents(data);
      } catch (err: unknown) {
        setError(
          err instanceof Error ? err.message : 'Failed to load student progress.'
        );
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    let active = true;

    fetchStudentProgressOverview({ status: statusFilter, search: searchQuery })
      .then((data) => {
        if (active) {
          setStudents(data);
          setError(null);
        }
      })
      .catch((err: unknown) => {
        if (active) {
          setError(
            err instanceof Error ? err.message : 'Failed to load student progress.'
          );
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [statusFilter, searchQuery]);

  return {
    students,
    statusFilter,
    setStatusFilter,
    searchQuery,
    setSearchQuery,
    isLoading,
    error,
    refresh: () => loadList(statusFilter, searchQuery),
  };
}
