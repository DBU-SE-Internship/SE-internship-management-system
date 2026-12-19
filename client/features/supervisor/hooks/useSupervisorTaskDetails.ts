'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  fetchSupervisorProjects,
  fetchSupervisorTaskDetails,
  getSupervisorErrorMessage,
} from '../api/supervisor.api';
import type {
  SupervisorProject,
  SupervisorTaskDetail,
} from '../types/supervisor.types';

export function useSupervisorTaskDetails(taskId: string) {
  const [task, setTask] = useState<SupervisorTaskDetail | null>(null);
  const [projects, setProjects] = useState<SupervisorProject[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!taskId) return;
    setIsLoading(true);
    setError(null);
    try {
      const [data, projectList] = await Promise.all([
        fetchSupervisorTaskDetails(taskId),
        fetchSupervisorProjects().catch(() => [] as SupervisorProject[]),
      ]);
      setTask(data);
      setProjects(projectList);
    } catch (err) {
      setError(getSupervisorErrorMessage(err, 'Failed to load task details.'));
    } finally {
      setIsLoading(false);
    }
  }, [taskId]);

  useEffect(() => {
    if (!taskId) return;
    let active = true;

    Promise.all([
      fetchSupervisorTaskDetails(taskId),
      fetchSupervisorProjects().catch(() => [] as SupervisorProject[]),
    ])
      .then(([data, projectList]) => {
        if (active) {
          setTask(data);
          setProjects(projectList);
          setError(null);
        }
      })
      .catch((err: unknown) => {
        if (active) {
          setError(
            getSupervisorErrorMessage(err, 'Failed to load task details.')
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
  }, [taskId]);

  return {
    task,
    projects,
    setTask,
    isLoading,
    error,
    refresh,
  };
}
