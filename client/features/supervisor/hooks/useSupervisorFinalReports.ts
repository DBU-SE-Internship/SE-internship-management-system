'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  fetchSupervisorFinalReportDetail,
  fetchSupervisorFinalReports,
  getSupervisorErrorMessage,
  saveSupervisorFinalReportDraft,
  submitSupervisorFinalReport,
} from '../api/supervisor.api';
import type {
  FinalReportStatus,
  SaveFinalReportDraftPayload,
  SubmitFinalReportPayload,
  SupervisorFinalReportDetail,
  SupervisorFinalReportListItem,
} from '../types/supervisor.types';

export function useSupervisorFinalReports() {
  const [items, setItems] = useState<SupervisorFinalReportListItem[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<FinalReportStatus | ''>('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadReports = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await fetchSupervisorFinalReports({
        ...(search.trim() ? { search: search.trim() } : {}),
        ...(statusFilter ? { status: statusFilter } : {}),
      });
      setItems(data);
    } catch (err: unknown) {
      setError(
        getSupervisorErrorMessage(
          err,
          'Failed to load supervisor final internship reports.'
        )
      );
    } finally {
      setIsLoading(false);
    }
  }, [search, statusFilter]);

  useEffect(() => {
    let active = true;
    fetchSupervisorFinalReports({
      ...(search.trim() ? { search: search.trim() } : {}),
      ...(statusFilter ? { status: statusFilter } : {}),
    })
      .then((data) => {
        if (active) {
          setItems(data);
          setError(null);
        }
      })
      .catch((err: unknown) => {
        if (active) {
          setError(
            getSupervisorErrorMessage(
              err,
              'Failed to load supervisor final internship reports.'
            )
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
  }, [search, statusFilter]);

  return {
    items,
    search,
    statusFilter,
    isLoading,
    error,
    setSearch: (value: string) => {
      setIsLoading(true);
      setSearch(value);
    },
    setStatusFilter: (value: FinalReportStatus | '') => {
      setIsLoading(true);
      setStatusFilter(value);
    },
    refresh: loadReports,
  };
}

export function useSupervisorFinalReportDetail(studentId: string) {
  const [detail, setDetail] = useState<SupervisorFinalReportDetail | null>(
    null
  );
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadDetail = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await fetchSupervisorFinalReportDetail(studentId);
      setDetail(data);
    } catch (err: unknown) {
      setError(
        getSupervisorErrorMessage(
          err,
          'Failed to load final internship report.'
        )
      );
    } finally {
      setIsLoading(false);
    }
  }, [studentId]);

  useEffect(() => {
    let active = true;
    fetchSupervisorFinalReportDetail(studentId)
      .then((data) => {
        if (active) {
          setDetail(data);
          setError(null);
        }
      })
      .catch((err: unknown) => {
        if (active) {
          setError(
            getSupervisorErrorMessage(
              err,
              'Failed to load final internship report.'
            )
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
  }, [studentId]);

  const saveDraft = useCallback(
    async (payload: SaveFinalReportDraftPayload) => {
      const updated = await saveSupervisorFinalReportDraft(studentId, payload);
      setDetail(updated);
      return updated;
    },
    [studentId]
  );

  const submitFinalReport = useCallback(
    async (payload: SubmitFinalReportPayload) => {
      const submitted = await submitSupervisorFinalReport(studentId, payload);
      setDetail(submitted);
      return submitted;
    },
    [studentId]
  );

  return {
    detail,
    isLoading,
    error,
    refresh: loadDetail,
    saveDraft,
    submitFinalReport,
  };
}
