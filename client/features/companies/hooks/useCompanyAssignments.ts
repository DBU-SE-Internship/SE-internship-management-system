'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  fetchCompanyAssignmentHistory,
  fetchCompanyAssignments,
} from '../api/assignments.api';
import type {
  AssignmentsListResult,
  ListAssignmentsQuery,
} from '../types/assignments.types';

export function useCompanyAssignments(query: ListAssignmentsQuery) {
  const { page, limit, status, supervisorId, studentId, academicYear, search } =
    query;
  const [data, setData] = useState<AssignmentsListResult | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);

  const refresh = useCallback(() => {
    setRefreshTick((tick) => tick + 1);
  }, []);

  useEffect(() => {
    let active = true;

    async function load() {
      setIsLoading(true);
      setErrorMessage(null);
      try {
        const result = await fetchCompanyAssignments({
          page,
          limit,
          status,
          supervisorId,
          studentId,
          academicYear,
          search,
        });
        if (!active) return;
        setData(result);
      } catch (error: unknown) {
        if (!active) return;
        setErrorMessage(
          error instanceof Error
            ? error.message
            : 'Unable to load student-supervisor assignments.'
        );
      } finally {
        if (active) setIsLoading(false);
      }
    }

    void load();
    return () => {
      active = false;
    };
  }, [
    page,
    limit,
    status,
    supervisorId,
    studentId,
    academicYear,
    search,
    refreshTick,
  ]);

  return { data, isLoading, errorMessage, refresh };
}

export function useCompanyAssignmentHistory(query: ListAssignmentsQuery) {
  const { page, limit, status, supervisorId, studentId, academicYear, search } =
    query;
  const [data, setData] = useState<AssignmentsListResult | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);

  const refresh = useCallback(() => {
    setRefreshTick((tick) => tick + 1);
  }, []);

  useEffect(() => {
    let active = true;

    async function load() {
      setIsLoading(true);
      setErrorMessage(null);
      try {
        const result = await fetchCompanyAssignmentHistory({
          page,
          limit,
          status,
          supervisorId,
          studentId,
          academicYear,
          search,
        });
        if (!active) return;
        setData(result);
      } catch (error: unknown) {
        if (!active) return;
        setErrorMessage(
          error instanceof Error
            ? error.message
            : 'Unable to load assignment history.'
        );
      } finally {
        if (active) setIsLoading(false);
      }
    }

    void load();
    return () => {
      active = false;
    };
  }, [
    page,
    limit,
    status,
    supervisorId,
    studentId,
    academicYear,
    search,
    refreshTick,
  ]);

  return { data, isLoading, errorMessage, refresh };
}
