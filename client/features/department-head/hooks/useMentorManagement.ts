'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  fetchMentor,
  fetchMentorAssignedStudents,
  fetchMentorManagementOverview,
  fetchMentors,
  fetchMentorWorkloads,
} from '../api/mentor-management.api';
import type {
  MentorAssignedStudent,
  MentorAssignedStudentsFilters,
  MentorDetails,
  MentorListFilters,
  MentorListItem,
  MentorManagementOverview,
  MentorWorkload,
  PaginatedResult,
} from '../types/mentor-management.types';

interface QueryState<T> {
  key: string;
  status: 'loading' | 'success' | 'error';
  data?: T;
  errorMessage?: string;
}

function errorMessage(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}

export function useMentors(filters: MentorListFilters) {
  const { page, limit, search, status } = filters;
  const requestKey = [page, limit, search ?? '', status ?? ''].join('|');
  const [state, setState] = useState<
    QueryState<{
      mentors: MentorListItem[];
      workloads: MentorWorkload[];
      result: PaginatedResult<MentorListItem>;
    }>
  >({ key: '', status: 'loading' });
  const [reloadKey, setReloadKey] = useState(0);

  const refresh = useCallback(() => {
    setState({ key: requestKey, status: 'loading' });
    setReloadKey((current) => current + 1);
  }, [requestKey]);

  useEffect(() => {
    let active = true;
    const requestFilters = {
      page,
      limit,
      ...(search ? { search } : {}),
      ...(status ? { status } : {}),
    };

    void Promise.all([
      fetchMentors(requestFilters),
      fetchMentorWorkloads({
        page,
        limit,
        ...(search ? { search } : {}),
        ...(status ? { accountStatus: status } : {}),
      }),
    ])
      .then(([result, workloadResult]) => {
        if (active) {
          const workloadIds = new Set(
            workloadResult.items.map((workload) => workload.mentorId)
          );
          if (result.items.some((mentor) => !workloadIds.has(mentor.id))) {
            throw new Error('Workload data did not match the mentor results.');
          }
          setState({
            key: requestKey,
            status: 'success',
            data: {
              mentors: result.items,
              workloads: workloadResult.items,
              result,
            },
          });
        }
      })
      .catch((error: unknown) => {
        if (active) {
          setState({
            key: requestKey,
            status: 'error',
            errorMessage: errorMessage(error, 'Unable to load mentors.'),
          });
        }
      });

    return () => {
      active = false;
    };
  }, [page, limit, search, status, requestKey, reloadKey]);

  const isCurrentRequest = state.key === requestKey;
  const data = isCurrentRequest && state.status === 'success' ? state.data : undefined;
  return {
    mentors: data?.mentors ?? [],
    workloads: data?.workloads ?? [],
    pagination: data?.result.pagination ?? null,
    isLoading: !isCurrentRequest || state.status === 'loading',
    errorMessage:
      isCurrentRequest && state.status === 'error'
        ? state.errorMessage ?? null
        : null,
    refresh,
  };
}

export function useMentorDetails(mentorId: string) {
  const [state, setState] = useState<
    QueryState<{ mentor: MentorDetails; workload: MentorWorkload | null }>
  >({ key: '', status: 'loading' });
  const [reloadKey, setReloadKey] = useState(0);

  const refresh = useCallback(() => {
    setState({ key: mentorId, status: 'loading' });
    setReloadKey((current) => current + 1);
  }, [mentorId]);

  useEffect(() => {
    let active = true;

    void fetchMentor(mentorId)
      .then(async (mentor) => {
        if (active) {
          setState({
            key: mentorId,
            status: 'success',
            data: { mentor, workload: null },
          });
        }
        try {
          const workloadResult = await fetchMentorWorkloads({
            page: 1,
            limit: 10,
            search: mentor.staffId,
          });
          const workload =
            workloadResult.items.find((item) => item.mentorId === mentor.id) ?? null;
          if (!workload) {
            throw new Error('Mentor workload information was not returned.');
          }
          if (active) {
            setState({
              key: mentorId,
              status: 'success',
              data: { mentor, workload },
            });
          }
        } catch (error: unknown) {
          if (active) {
            setState({
              key: mentorId,
              status: 'error',
              data: { mentor, workload: null },
              errorMessage: errorMessage(error, 'Unable to load the mentor workload.'),
            });
          }
        }
      })
      .catch((error: unknown) => {
        if (active) {
          setState({
            key: mentorId,
            status: 'error',
            errorMessage: errorMessage(error, 'Unable to load mentor details.'),
          });
        }
      });

    return () => {
      active = false;
    };
  }, [mentorId, reloadKey]);

  const isCurrentRequest = state.key === mentorId;
  return {
    mentor:
      isCurrentRequest && (state.status === 'success' || state.data)
        ? state.data?.mentor ?? null
        : null,
    workload:
      isCurrentRequest && state.status === 'success'
        ? state.data?.workload ?? null
        : null,
    isLoading: !isCurrentRequest || state.status === 'loading',
    errorMessage:
      isCurrentRequest && state.status === 'error'
        ? state.errorMessage ?? null
        : null,
    refresh,
  };
}

export function useMentorAssignedStudents(
  mentorId: string,
  filters: MentorAssignedStudentsFilters
) {
  const { page, limit, search, academicYear, status, currentOnly } = filters;
  const requestKey = [
    mentorId,
    page,
    limit,
    search ?? '',
    academicYear ?? '',
    status ?? '',
    currentOnly ? 'current' : 'all',
  ].join('|');
  const [state, setState] = useState<
    QueryState<PaginatedResult<MentorAssignedStudent>>
  >({ key: '', status: 'loading' });
  const [reloadKey, setReloadKey] = useState(0);

  const refresh = useCallback(() => {
    setState({ key: requestKey, status: 'loading' });
    setReloadKey((current) => current + 1);
  }, [requestKey]);

  useEffect(() => {
    let active = true;
    void fetchMentorAssignedStudents(mentorId, {
      page,
      limit,
      ...(search ? { search } : {}),
      ...(academicYear ? { academicYear } : {}),
      ...(status ? { status } : {}),
      ...(currentOnly ? { currentOnly } : {}),
    })
      .then((result) => {
        if (active) setState({ key: requestKey, status: 'success', data: result });
      })
      .catch((error: unknown) => {
        if (active) {
          setState({
            key: requestKey,
            status: 'error',
            errorMessage: errorMessage(error, 'Unable to load assigned students.'),
          });
        }
      });

    return () => {
      active = false;
    };
  }, [
    mentorId,
    page,
    limit,
    search,
    academicYear,
    status,
    currentOnly,
    requestKey,
    reloadKey,
  ]);

  const isCurrentRequest = state.key === requestKey;
  return {
    assignments:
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

export function useMentorDashboardOverview() {
  const [state, setState] = useState<QueryState<MentorManagementOverview>>({
    key: 'overview',
    status: 'loading',
  });
  const [reloadKey, setReloadKey] = useState(0);

  const refresh = useCallback(() => {
    setState({ key: 'overview', status: 'loading' });
    setReloadKey((current) => current + 1);
  }, []);

  useEffect(() => {
    let active = true;
    void fetchMentorManagementOverview()
      .then((overview) => {
        if (active) setState({ key: 'overview', status: 'success', data: overview });
      })
      .catch((error: unknown) => {
        if (active) {
          setState({
            key: 'overview',
            status: 'error',
            errorMessage: errorMessage(error, 'Unable to load mentor overview.'),
          });
        }
      });

    return () => {
      active = false;
    };
  }, [reloadKey]);

  return {
    overview: state.status === 'success' ? state.data ?? null : null,
    isLoading: state.status === 'loading',
    errorMessage: state.status === 'error' ? state.errorMessage ?? null : null,
    refresh,
  };
}
