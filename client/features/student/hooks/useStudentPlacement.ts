'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  fetchStudentApplications,
  fetchStudentAssignedMentor,
  fetchStudentAssignedSupervisor,
  fetchStudentPlacement,
  fetchStudentPlacementRunStatus,
} from '../api/student.api';
import type {
  StudentApplicationItem,
  StudentAssignedMentorDetails,
  StudentAssignedSupervisorDetails,
  StudentPlacementDetails,
  StudentPlacementRunSummary,
} from '../types/student.types';

const EMPTY_MENTOR_DETAILS: StudentAssignedMentorDetails = {
  mentor: null,
  assignedAt: null,
  source: null,
};

const EMPTY_SUPERVISOR_DETAILS: StudentAssignedSupervisorDetails = {
  supervisor: null,
  company: null,
  placementId: null,
  placementStatus: null,
};

export function useStudentPlacement() {
  const [placement, setPlacement] = useState<StudentPlacementDetails | null>(
    null
  );
  const [applications, setApplications] = useState<StudentApplicationItem[]>([]);
  const [latestPlacementRun, setLatestPlacementRun] =
    useState<StudentPlacementRunSummary | null>(null);
  const [mentorDetails, setMentorDetails] =
    useState<StudentAssignedMentorDetails>(EMPTY_MENTOR_DETAILS);
  const [supervisorDetails, setSupervisorDetails] =
    useState<StudentAssignedSupervisorDetails>(EMPTY_SUPERVISOR_DETAILS);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [refreshCounter, setRefreshCounter] = useState<number>(0);

  useEffect(() => {
    let active = true;

    async function loadPlacement() {
      try {
        const [
          placementResult,
          applicationsResult,
          runStatusResult,
          mentorResult,
          supervisorResult,
        ] = await Promise.all([
          fetchStudentPlacement(),
          fetchStudentApplications(),
          fetchStudentPlacementRunStatus(),
          fetchStudentAssignedMentor(),
          fetchStudentAssignedSupervisor(),
        ]);
        if (!active) return;
        setPlacement(placementResult);
        setApplications(applicationsResult);
        setLatestPlacementRun(runStatusResult);
        setMentorDetails(mentorResult);
        setSupervisorDetails(supervisorResult);
        setErrorMessage(null);
      } catch (error) {
        if (!active) return;
        const message =
          error instanceof Error
            ? error.message
            : 'Unable to load your internship placement details.';
        setErrorMessage(message);
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }

    void loadPlacement();
    return () => {
      active = false;
    };
  }, [refreshCounter]);

  useEffect(() => {
    const handleFocus = () => {
      setRefreshCounter((prev) => prev + 1);
    };
    window.addEventListener('focus', handleFocus);
    return () => {
      window.removeEventListener('focus', handleFocus);
    };
  }, []);

  const refresh = useCallback(() => {
    setIsLoading(true);
    setErrorMessage(null);
    setRefreshCounter((prev) => prev + 1);
  }, []);

  return {
    placement,
    applications,
    latestPlacementRun,
    mentorDetails,
    supervisorDetails,
    isLoading,
    errorMessage,
    refresh,
  };
}
