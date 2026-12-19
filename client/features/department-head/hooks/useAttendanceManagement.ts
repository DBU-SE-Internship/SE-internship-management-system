'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  fetchDepartmentHeadAttendance,
  fetchDepartmentHeadAttendanceRecord,
  fetchDepartmentHeadAttendanceReportSummary,
  fetchDepartmentHeadMonthlyAttendanceRoster,
  fetchDepartmentHeadStudentAttendanceSummary,
} from '../api/attendance-management.api';
import type {
  AttendanceFilters,
  AttendanceRecord,
  AttendanceReportSummary,
  MonthlyAttendanceRoster,
  PaginatedAttendance,
  StudentAttendanceSummary,
} from '../types/attendance-management.types';

interface QueryState<T> {
  key: string;
  status: 'loading' | 'success' | 'error';
  data?: T;
  errorMessage?: string;
}

function getErrorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : 'Unable to load attendance information.';
}

export function useDepartmentHeadAttendance(filters: AttendanceFilters) {
  const { page, limit, student, studentId, company, date, from, to, status, order } =
    filters;
  const requestKey = JSON.stringify([
    page,
    limit,
    student,
    studentId,
    company,
    date,
    from,
    to,
    status,
    order,
  ]);
  const [state, setState] = useState<
    QueryState<{
      attendance: PaginatedAttendance;
      reportSummary: AttendanceReportSummary;
    }>
  >({ key: '', status: 'loading' });
  const [reloadKey, setReloadKey] = useState(0);

  const refresh = useCallback(() => {
    setState({ key: requestKey, status: 'loading' });
    setReloadKey((current) => current + 1);
  }, [requestKey]);

  useEffect(() => {
    let active = true;
    const requestFilters: AttendanceFilters = {
      page,
      limit,
      order,
      ...(student ? { student } : {}),
      ...(studentId ? { studentId } : {}),
      ...(company ? { company } : {}),
      ...(date ? { date } : {}),
      ...(from ? { from } : {}),
      ...(to ? { to } : {}),
      ...(status ? { status } : {}),
    };
    void Promise.all([
      fetchDepartmentHeadAttendance(requestFilters),
      fetchDepartmentHeadAttendanceReportSummary(requestFilters),
    ])
      .then(([attendance, reportSummary]) => {
        if (active) {
          setState({
            key: requestKey,
            status: 'success',
            data: { attendance, reportSummary },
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
    company,
    date,
    from,
    limit,
    order,
    page,
    requestKey,
    reloadKey,
    status,
    student,
    studentId,
    to,
  ]);

  const isCurrentRequest = state.key === requestKey;
  const data = isCurrentRequest && state.status === 'success' ? state.data : null;
  return {
    attendance: data?.attendance.items ?? [],
    pagination: data?.attendance.pagination ?? null,
    reportSummary: data?.reportSummary ?? null,
    isLoading: !isCurrentRequest || state.status === 'loading',
    errorMessage:
      isCurrentRequest && state.status === 'error'
        ? state.errorMessage ?? null
        : null,
    refresh,
  };
}

export function useDepartmentHeadStudentAttendanceSummary(studentId: string) {
  const [state, setState] = useState<QueryState<StudentAttendanceSummary>>({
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
    void fetchDepartmentHeadStudentAttendanceSummary(studentId)
      .then((summary) => {
        if (active) {
          setState({ key: studentId, status: 'success', data: summary });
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
    summary:
      isCurrentRequest && state.status === 'success' ? state.data ?? null : null,
    isLoading: !isCurrentRequest || state.status === 'loading',
    errorMessage:
      isCurrentRequest && state.status === 'error'
        ? state.errorMessage ?? null
        : null,
    refresh,
  };
}

export function useDepartmentHeadMonthlyAttendanceRoster(
  month: string,
  search: string
) {
  const requestKey = `${month}|${search}`;
  const [state, setState] = useState<QueryState<MonthlyAttendanceRoster>>({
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
    void fetchDepartmentHeadMonthlyAttendanceRoster(month, search)
      .then((roster) => {
        if (active) {
          setState({ key: requestKey, status: 'success', data: roster });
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
  }, [month, requestKey, reloadKey, search]);

  const isCurrentRequest = state.key === requestKey;
  return {
    roster:
      isCurrentRequest && state.status === 'success' ? state.data ?? null : null,
    isLoading: !isCurrentRequest || state.status === 'loading',
    errorMessage:
      isCurrentRequest && state.status === 'error'
        ? state.errorMessage ?? null
        : null,
    refresh,
  };
}

export function useDepartmentHeadAttendanceRecord(attendanceId: string) {
  const [state, setState] = useState<QueryState<AttendanceRecord>>({
    key: '',
    status: 'loading',
  });
  const [reloadKey, setReloadKey] = useState(0);

  const refresh = useCallback(() => {
    setState({ key: attendanceId, status: 'loading' });
    setReloadKey((current) => current + 1);
  }, [attendanceId]);

  useEffect(() => {
    let active = true;
    void fetchDepartmentHeadAttendanceRecord(attendanceId)
      .then((record) => {
        if (active) {
          setState({ key: attendanceId, status: 'success', data: record });
        }
      })
      .catch((error: unknown) => {
        if (active) {
          setState({
            key: attendanceId,
            status: 'error',
            errorMessage: getErrorMessage(error),
          });
        }
      });

    return () => {
      active = false;
    };
  }, [attendanceId, reloadKey]);

  const isCurrentRequest = state.key === attendanceId;
  return {
    record:
      isCurrentRequest && state.status === 'success' ? state.data ?? null : null,
    isLoading: !isCurrentRequest || state.status === 'loading',
    errorMessage:
      isCurrentRequest && state.status === 'error'
        ? state.errorMessage ?? null
        : null,
    refresh,
  };
}
