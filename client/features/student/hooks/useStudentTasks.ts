'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  fetchStudentAssignedTasks,
  submitStudentTaskWork,
  uploadStudentTaskAttachment,
} from '../api/student.api';
import type {
  StudentAssignedTaskItem,
  SubmitTaskWorkPayload,
  SupervisorTaskStatus,
  UploadedTaskAttachmentResult,
} from '../types/student.types';

export function useStudentTasks() {
  const [allTasks, setAllTasks] = useState<StudentAssignedTaskItem[]>([]);
  const [statusFilter, setStatusFilter] = useState<
    SupervisorTaskStatus | undefined
  >(undefined);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [refreshCounter, setRefreshCounter] = useState<number>(0);

  useEffect(() => {
    let active = true;

    async function loadTasks() {
      try {
        const result = await fetchStudentAssignedTasks();
        if (!active) return;
        setAllTasks(result);
        setErrorMessage(null);
      } catch (error) {
        if (!active) return;
        const message =
          error instanceof Error
            ? error.message
            : 'Unable to load assigned workplace tasks.';
        setErrorMessage(message);
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }

    void loadTasks();
    return () => {
      active = false;
    };
  }, [refreshCounter]);

  const filteredTasks = useMemo(() => {
    const normalizedSearch = searchQuery.trim().toLowerCase();
    return allTasks.filter((task) => {
      if (statusFilter && task.status !== statusFilter) {
        return false;
      }
      if (!normalizedSearch) {
        return true;
      }
      const haystack = [
        task.title,
        task.instructions,
        task.projectName ?? '',
        task.taskType,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(normalizedSearch);
    });
  }, [allTasks, statusFilter, searchQuery]);

  const stats = useMemo(() => {
    return {
      total: allTasks.length,
      pending: allTasks.filter(
        (t) => t.status === 'ASSIGNED' || t.status === 'RETURNED'
      ).length,
      submitted: allTasks.filter((t) => t.status === 'SUBMITTED').length,
      reviewed: allTasks.filter((t) => t.status === 'REVIEWED').length,
    };
  }, [allTasks]);

  const refresh = useCallback(() => {
    setIsLoading(true);
    setRefreshCounter((prev) => prev + 1);
  }, []);

  const uploadAttachment = useCallback(
    async (file: File): Promise<UploadedTaskAttachmentResult> => {
      return uploadStudentTaskAttachment(file);
    },
    []
  );

  const submitTaskWork = useCallback(
    async (
      taskId: string,
      payload: SubmitTaskWorkPayload
    ): Promise<StudentAssignedTaskItem> => {
      setIsSubmitting(true);
      try {
        const updatedTask = await submitStudentTaskWork(taskId, payload);
        setAllTasks((prev) =>
          prev.map((item) => (item.id === updatedTask.id ? updatedTask : item))
        );
        return updatedTask;
      } finally {
        setIsSubmitting(false);
      }
    },
    []
  );

  return {
    tasks: filteredTasks,
    stats,
    statusFilter,
    searchQuery,
    isLoading,
    isSubmitting,
    errorMessage,
    setStatusFilter,
    setSearchQuery,
    uploadAttachment,
    submitTaskWork,
    refresh,
  };
}
