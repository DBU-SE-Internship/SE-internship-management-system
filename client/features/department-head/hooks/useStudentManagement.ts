'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  fetchAvailableMentors,
  fetchDepartmentHeadStudent,
  fetchDepartmentHeadStudents,
  fetchStudentManagementOverview,
} from '../api/student-management.api';
import type {
  AvailableMentor,
  DepartmentHeadStudent,
  DepartmentHeadStudentProfile,
  PaginatedResult,
  StudentListFilters,
  StudentManagementOverview,
} from '../types/student-management.types';

function getErrorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : 'Unable to load student management data.';
}

interface QueryState<T> {
  key: string;
  status: 'loading' | 'success' | 'error';
  data?: T;
  errorMessage?: string;
}

export function useDepartmentHeadStudents(filters: StudentListFilters) {
  const { page, limit, search, academicYear, mentorAssignmentStatus } = filters;
  const requestKey = [
    page,
    limit,
    search ?? '',
    academicYear ?? '',
    mentorAssignmentStatus,
  ].join('|');
  const [state, setState] = useState<
    QueryState<{
      students: PaginatedResult<DepartmentHeadStudent>;
      overview: StudentManagementOverview;
    }>
  >({ key: '', status: 'loading' });
  const [reloadKey, setReloadKey] = useState(0);

  const refresh = useCallback(() => {
    setState({ key: requestKey, status: 'loading' });
    setReloadKey((current) => current + 1);
  }, [requestKey]);

  useEffect(() => {
    let active = true;
    const listFilters: StudentListFilters = {
      page,
      limit,
      mentorAssignmentStatus,
      ...(search ? { search } : {}),
      ...(academicYear ? { academicYear } : {}),
    };

    void Promise.all([
      fetchDepartmentHeadStudents(listFilters),
      fetchStudentManagementOverview(),
    ])
      .then(([students, overview]) => {
        if (active) {
          setState({
            key: requestKey,
            status: 'success',
            data: { students, overview },
          });
        }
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
  }, [
    page,
    limit,
    search,
    academicYear,
    mentorAssignmentStatus,
    requestKey,
    reloadKey,
  ]);

  const isCurrentRequest = state.key === requestKey;
  const data = isCurrentRequest && state.status === 'success' ? state.data : null;
  return {
    students: data?.students.items ?? [],
    pagination: data?.students.pagination ?? null,
    overview: data?.overview ?? null,
    isLoading: !isCurrentRequest || state.status === 'loading',
    errorMessage:
      isCurrentRequest && state.status === 'error'
        ? state.errorMessage ?? null
        : null,
    refresh,
  };
}

export function useDepartmentHeadStudent(studentId: string) {
  const [state, setState] = useState<QueryState<DepartmentHeadStudentProfile>>({
    key: '',
    status: 'loading',
  });
  const [reloadKey, setReloadKey] = useState(0);

  const refresh = useCallback(() => {
    setState({ key: studentId, status: 'loading' });
    setReloadKey((current) => current + 1);
  }, [studentId]);

  useEffect(() => {
    let active = true;
    void fetchDepartmentHeadStudent(studentId)
      .then((student) => {
        if (active) {
          setState({ key: studentId, status: 'success', data: student });
        }
      })
      .catch((error: unknown) => {
        if (active) {
          setState({
            key: studentId,
            status: 'error',
            errorMessage: getErrorMessage(error),
          });
        }
      });
    return () => {
      active = false;
    };
  }, [studentId, reloadKey]);

  const isCurrentRequest = state.key === studentId;
  return {
    student:
      isCurrentRequest && state.status === 'success' ? state.data ?? null : null,
    isLoading: !isCurrentRequest || state.status === 'loading',
    errorMessage:
      isCurrentRequest && state.status === 'error'
        ? state.errorMessage ?? null
        : null,
    refresh,
  };
}

export function useAvailableMentors(
  search: string,
  page: number,
  enabled: boolean
) {
  const searchTerm = search.trim();
  const requestKey = `${searchTerm}|${page}`;
  const [state, setState] = useState<
    QueryState<PaginatedResult<AvailableMentor>>
  >({
    key: '',
    status: 'loading',
  });
  const [reloadKey, setReloadKey] = useState(0);

  const refresh = useCallback(() => {
    setState({ key: requestKey, status: 'loading' });
    setReloadKey((current) => current + 1);
  }, [requestKey]);

  useEffect(() => {
    if (!enabled) return;
    let active = true;
    const timeout = window.setTimeout(() => {
      void fetchAvailableMentors({
        page,
        limit: 20,
        ...(searchTerm ? { search: searchTerm } : {}),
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
              errorMessage: getErrorMessage(error),
            });
          }
        });
    }, 200);

    return () => {
      active = false;
      window.clearTimeout(timeout);
    };
  }, [enabled, page, requestKey, reloadKey, searchTerm]);

  const isCurrentRequest = state.key === requestKey;
  return {
    mentors:
      isCurrentRequest && state.status === 'success'
        ? state.data?.items ?? []
        : [],
    pagination:
      isCurrentRequest && state.status === 'success'
        ? state.data?.pagination ?? null
        : null,
    isLoading: enabled && (!isCurrentRequest || state.status === 'loading'),
    errorMessage:
      enabled && isCurrentRequest && state.status === 'error'
        ? state.errorMessage ?? null
        : null,
    refresh,
  };
}

export function useUnassignedStudents(search: string, page: number) {
  const searchTerm = search.trim();
  const requestKey = `${searchTerm}|${page}`;
  const [state, setState] = useState<
    QueryState<PaginatedResult<DepartmentHeadStudent>>
  >({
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
    const timeout = window.setTimeout(() => {
      void fetchDepartmentHeadStudents({
        page,
        limit: 20,
        mentorAssignmentStatus: 'NOT_ASSIGNED',
        ...(searchTerm ? { search: searchTerm } : {}),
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
              errorMessage: getErrorMessage(error),
            });
          }
        });
    }, 200);

    return () => {
      active = false;
      window.clearTimeout(timeout);
    };
  }, [page, requestKey, reloadKey, searchTerm]);

  const isCurrentRequest = state.key === requestKey;
  return {
    students:
      isCurrentRequest && state.status === 'success'
        ? state.data?.items ?? []
        : [],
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
