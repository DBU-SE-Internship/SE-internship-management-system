'use client';

import { useCallback, useEffect, useState } from 'react';
import type { PaginationMeta } from '@/types/api.types';
import {
  fetchDailyAttendanceSheet,
  fetchSupervisorAttendanceHistory,
  fetchSupervisorAttendanceSummaries,
  getSupervisorErrorMessage,
  recordSupervisorAttendance,
  updateSupervisorAttendanceRecord,
} from '../api/supervisor.api';
import type {
  AttendanceHistoryItem,
  AttendanceHistoryQuery,
  AttendanceStatus,
  AttendanceSummariesResponse,
  DailyAttendanceSheet,
  RecordAttendancePayload,
  UpdateAttendancePayload,
} from '../types/supervisor.types';

function getTodayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

export function useSupervisorAttendance(initialStudentFilter = '') {
  const [sheetDate, setSheetDate] = useState<string>(getTodayIsoDate);
  const [sheet, setSheet] = useState<DailyAttendanceSheet | null>(null);
  const [isLoadingSheet, setIsLoadingSheet] = useState(true);
  const [sheetError, setSheetError] = useState<string | null>(null);

  const [historyItems, setHistoryItems] = useState<AttendanceHistoryItem[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta | null>(null);
  const [summariesData, setSummariesData] =
    useState<AttendanceSummariesResponse | null>(null);
  const [isLoadingHistory, setIsLoadingHistory] = useState(true);
  const [historyError, setHistoryError] = useState<string | null>(null);

  const [studentFilter, setStudentFilter] = useState(initialStudentFilter);
  const [statusFilter, setStatusFilter] = useState<AttendanceStatus | ''>('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [page, setPage] = useState(1);

  const loadSheet = useCallback(async (targetDate: string) => {
    setIsLoadingSheet(true);
    setSheetError(null);
    try {
      const data = await fetchDailyAttendanceSheet(targetDate);
      setSheet(data);
    } catch (err: unknown) {
      setSheetError(
        getSupervisorErrorMessage(err, 'Failed to load daily attendance sheet.')
      );
    } finally {
      setIsLoadingSheet(false);
    }
  }, []);

  const loadHistoryAndSummaries = useCallback(async () => {
    setIsLoadingHistory(true);
    setHistoryError(null);
    const query: AttendanceHistoryQuery = {
      page,
      limit: 12,
      ...(studentFilter ? { studentId: studentFilter } : {}),
      ...(statusFilter ? { status: statusFilter } : {}),
      ...(fromDate ? { from: fromDate } : {}),
      ...(toDate ? { to: toDate } : {}),
      order: 'desc',
    };

    try {
      const [historyRes, summariesRes] = await Promise.all([
        fetchSupervisorAttendanceHistory(query),
        fetchSupervisorAttendanceSummaries(),
      ]);
      setHistoryItems(historyRes.data);
      setPagination(historyRes.pagination);
      setSummariesData(summariesRes);
    } catch (err: unknown) {
      setHistoryError(
        getSupervisorErrorMessage(
          err,
          'Failed to load attendance history and summaries.'
        )
      );
    } finally {
      setIsLoadingHistory(false);
    }
  }, [page, studentFilter, statusFilter, fromDate, toDate]);

  useEffect(() => {
    let active = true;

    fetchDailyAttendanceSheet(sheetDate)
      .then((data) => {
        if (active) {
          setSheet(data);
          setSheetError(null);
        }
      })
      .catch((err: unknown) => {
        if (active) {
          setSheetError(
            getSupervisorErrorMessage(
              err,
              'Failed to load daily attendance sheet.'
            )
          );
        }
      })
      .finally(() => {
        if (active) {
          setIsLoadingSheet(false);
        }
      });

    return () => {
      active = false;
    };
  }, [sheetDate]);

  useEffect(() => {
    let active = true;
    const query: AttendanceHistoryQuery = {
      page,
      limit: 12,
      ...(studentFilter ? { studentId: studentFilter } : {}),
      ...(statusFilter ? { status: statusFilter } : {}),
      ...(fromDate ? { from: fromDate } : {}),
      ...(toDate ? { to: toDate } : {}),
      order: 'desc',
    };

    Promise.all([
      fetchSupervisorAttendanceHistory(query),
      fetchSupervisorAttendanceSummaries(),
    ])
      .then(([historyRes, summariesRes]) => {
        if (active) {
          setHistoryItems(historyRes.data);
          setPagination(historyRes.pagination);
          setSummariesData(summariesRes);
          setHistoryError(null);
        }
      })
      .catch((err: unknown) => {
        if (active) {
          setHistoryError(
            getSupervisorErrorMessage(
              err,
              'Failed to load attendance history and summaries.'
            )
          );
        }
      })
      .finally(() => {
        if (active) {
          setIsLoadingHistory(false);
        }
      });

    return () => {
      active = false;
    };
  }, [page, studentFilter, statusFilter, fromDate, toDate]);

  const submitDailySheet = useCallback(
    async (payload: RecordAttendancePayload) => {
      const result = await recordSupervisorAttendance(payload);
      await Promise.all([loadSheet(payload.date), loadHistoryAndSummaries()]);
      return result;
    },
    [loadSheet, loadHistoryAndSummaries]
  );

  const editAttendanceEntry = useCallback(
    async (attendanceId: string, payload: UpdateAttendancePayload) => {
      const result = await updateSupervisorAttendanceRecord(
        attendanceId,
        payload
      );
      await Promise.all([loadSheet(sheetDate), loadHistoryAndSummaries()]);
      return result;
    },
    [sheetDate, loadSheet, loadHistoryAndSummaries]
  );

  return {
    sheetDate,
    setSheetDate: (next: string) => {
      setIsLoadingSheet(true);
      setSheetDate(next);
    },
    sheet,
    isLoadingSheet,
    sheetError,
    refreshSheet: () => loadSheet(sheetDate),
    historyItems,
    pagination,
    summariesData,
    isLoadingHistory,
    historyError,
    refreshHistory: loadHistoryAndSummaries,
    studentFilter,
    setStudentFilter: (val: string) => {
      setPage(1);
      setStudentFilter(val);
    },
    statusFilter,
    setStatusFilter: (val: AttendanceStatus | '') => {
      setPage(1);
      setStatusFilter(val);
    },
    fromDate,
    setFromDate: (val: string) => {
      setPage(1);
      setFromDate(val);
    },
    toDate,
    setToDate: (val: string) => {
      setPage(1);
      setToDate(val);
    },
    page,
    setPage,
    submitDailySheet,
    editAttendanceEntry,
  };
}
