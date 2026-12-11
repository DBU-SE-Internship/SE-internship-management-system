'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  fetchDailyAttendanceSheet,
  fetchMonthlyAttendanceMatrix,
  fetchSupervisorAttendanceSummaries,
  getSupervisorErrorMessage,
  recordSupervisorAttendance,
  updateSupervisorAttendanceRecord,
} from '../api/supervisor.api';
import type {
  AttendanceStatus,
  AttendanceSummariesResponse,
  DailyAttendanceSheet,
  MonthlyAttendanceMatrix,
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

  const [historyDate, setHistoryDate] = useState<string>(getTodayIsoDate);
  const [matrix, setMatrix] = useState<MonthlyAttendanceMatrix | null>(null);
  const [summariesData, setSummariesData] =
    useState<AttendanceSummariesResponse | null>(null);
  const [isLoadingHistory, setIsLoadingHistory] = useState(true);
  const [historyError, setHistoryError] = useState<string | null>(null);

  const [studentFilter, setStudentFilter] = useState(initialStudentFilter);
  const [statusFilter, setStatusFilter] = useState<AttendanceStatus | ''>('');

  const historyMonth =
    /^\d{4}-\d{2}/.test(historyDate)
      ? historyDate.slice(0, 7)
      : getTodayIsoDate().slice(0, 7);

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
    try {
      const [matrixRes, summariesRes] = await Promise.all([
        fetchMonthlyAttendanceMatrix({
          month: historyMonth,
          ...(studentFilter ? { studentId: studentFilter } : {}),
          ...(statusFilter ? { status: statusFilter } : {}),
        }),
        fetchSupervisorAttendanceSummaries(),
      ]);
      setMatrix(matrixRes);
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
  }, [historyMonth, studentFilter, statusFilter]);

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

    Promise.all([
      fetchMonthlyAttendanceMatrix({
        month: historyMonth,
        ...(studentFilter ? { studentId: studentFilter } : {}),
        ...(statusFilter ? { status: statusFilter } : {}),
      }),
      fetchSupervisorAttendanceSummaries(),
    ])
      .then(([matrixRes, summariesRes]) => {
        if (active) {
          setMatrix(matrixRes);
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
  }, [historyMonth, studentFilter, statusFilter]);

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
    historyDate,
    setHistoryDate,
    matrix,
    summariesData,
    isLoadingHistory,
    historyError,
    refreshHistory: loadHistoryAndSummaries,
    studentFilter,
    setStudentFilter,
    statusFilter,
    setStatusFilter,
    submitDailySheet,
    editAttendanceEntry,
  };
}
