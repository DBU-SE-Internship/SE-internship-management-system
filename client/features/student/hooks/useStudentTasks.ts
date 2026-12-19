'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  fetchStudentAssignedTasks,
  fetchStudentPlacement,
  fetchStudentPlacementTasks,
  submitStudentTaskWork,
  updateStudentPlacementTaskProgress,
  uploadStudentTaskAttachment,
} from '../api/student.api';
import type {
  StudentAssignedTaskItem,
  StudentPlacementTaskItem,
  StudentTaskStatus,
  StudentTaskType,
  SubmitTaskWorkPayload,
  SupervisorTaskStatus,
  SupervisorTaskType,
  UpdateStudentTaskProgressPayload,
  UploadedTaskAttachmentResult,
} from '../types/student.types';

export interface ProjectTaskGroup {
  groupKey: string;
  projectTitle: string;
  projectItem: StudentAssignedTaskItem | null;
  subtasks: StudentAssignedTaskItem[];
}

export function useStudentTasks() {
  const [allTasks, setAllTasks] = useState<StudentAssignedTaskItem[]>([]);
  const [allPlacementTasks, setAllPlacementTasks] = useState<
    StudentPlacementTaskItem[]
  >([]);
  const [supervisorName, setSupervisorName] = useState<string | null>(null);
  const [typeFilter, setTypeFilter] = useState<SupervisorTaskType | undefined>(
    undefined
  );
  const [projectFilter, setProjectFilter] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<
    SupervisorTaskStatus | undefined
  >(undefined);
  const [placementTaskTypeFilter, setPlacementTaskTypeFilter] = useState<
    StudentTaskType | undefined
  >(undefined);
  const [placementTaskStatusFilter, setPlacementTaskStatusFilter] = useState<
    StudentTaskStatus | undefined
  >(undefined);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [updatingTaskId, setUpdatingTaskId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [refreshCounter, setRefreshCounter] = useState<number>(0);
  const [referenceNowMs, setReferenceNowMs] = useState<number>(() => Date.now());

  useEffect(() => {
    let active = true;

    async function loadTasks() {
      try {
        const [supervisorTasks, placementTasks, placement] = await Promise.all([
          fetchStudentAssignedTasks(),
          fetchStudentPlacementTasks(),
          fetchStudentPlacement().catch(() => null),
        ]);
        if (!active) return;
        setReferenceNowMs(Date.now());
        setAllTasks(supervisorTasks);
        setAllPlacementTasks(placementTasks);
        setSupervisorName(placement?.supervisor?.fullName ?? null);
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

  const projectNames = useMemo(() => {
    const names = new Set<string>();
    for (const item of allTasks) {
      if (item.taskType === 'PROJECT') {
        names.add(item.title);
      } else if (item.projectName) {
        names.add(item.projectName);
      }
    }
    return Array.from(names).sort((a, b) => a.localeCompare(b));
  }, [allTasks]);

  const filteredTasks = useMemo(() => {
    const normalizedSearch = searchQuery.trim().toLowerCase();
    return allTasks.filter((task) => {
      if (typeFilter && task.taskType !== typeFilter) {
        return false;
      }
      if (projectFilter) {
        const matchesProject =
          (task.taskType === 'PROJECT' && task.title === projectFilter) ||
          task.projectName === projectFilter;
        if (!matchesProject) {
          return false;
        }
      }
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
        supervisorName ?? '',
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(normalizedSearch);
    });
  }, [
    allTasks,
    typeFilter,
    projectFilter,
    statusFilter,
    searchQuery,
    supervisorName,
  ]);

  const filteredPlacementTasks = useMemo(() => {
    const normalizedSearch = searchQuery.trim().toLowerCase();
    return allPlacementTasks.filter((task) => {
      if (
        placementTaskTypeFilter &&
        task.taskType !== placementTaskTypeFilter
      ) {
        return false;
      }
      if (
        placementTaskStatusFilter &&
        task.status !== placementTaskStatusFilter
      ) {
        return false;
      }
      if (!normalizedSearch) {
        return true;
      }
      return [
        task.title,
        task.description,
        task.assignedByName,
        task.assignedByRole,
        task.taskType,
      ]
        .join(' ')
        .toLowerCase()
        .includes(normalizedSearch);
    });
  }, [
    allPlacementTasks,
    placementTaskTypeFilter,
    placementTaskStatusFilter,
    searchQuery,
  ]);

  const groupedByProject = useMemo<{
    projectGroups: ProjectTaskGroup[];
    standaloneTasks: StudentAssignedTaskItem[];
  }>(() => {
    const groupMap = new Map<string, ProjectTaskGroup>();
    const standaloneTasks: StudentAssignedTaskItem[] = [];

    for (const item of filteredTasks) {
      if (item.taskType === 'PROJECT') {
        const key = item.title.trim().toLowerCase();
        const existing = groupMap.get(key);
        if (existing) {
          existing.projectItem = item;
        } else {
          groupMap.set(key, {
            groupKey: key,
            projectTitle: item.title,
            projectItem: item,
            subtasks: [],
          });
        }
      }
    }

    for (const item of filteredTasks) {
      if (item.taskType === 'TASK') {
        const parentName = item.projectName?.trim();
        if (parentName) {
          const key = parentName.toLowerCase();
          const existing = groupMap.get(key);
          if (existing) {
            existing.subtasks.push(item);
          } else {
            groupMap.set(key, {
              groupKey: key,
              projectTitle: parentName,
              projectItem: null,
              subtasks: [item],
            });
          }
        } else {
          standaloneTasks.push(item);
        }
      }
    }

    return {
      projectGroups: Array.from(groupMap.values()),
      standaloneTasks,
    };
  }, [filteredTasks]);

  const stats = useMemo(() => {
    return {
      total: allTasks.length,
      projects: allTasks.filter((t) => t.taskType === 'PROJECT').length,
      subtasks: allTasks.filter((t) => t.taskType === 'TASK').length,
      pending: allTasks.filter(
        (t) => t.status === 'ASSIGNED' || t.status === 'RETURNED'
      ).length,
      submitted: allTasks.filter((t) => t.status === 'SUBMITTED').length,
      reviewed: allTasks.filter((t) => t.status === 'REVIEWED').length,
      placementTasksTotal: allPlacementTasks.length,
    };
  }, [allTasks, allPlacementTasks]);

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

  const updatePlacementTaskProgress = useCallback(
    async (
      taskId: string,
      payload: UpdateStudentTaskProgressPayload
    ): Promise<StudentPlacementTaskItem> => {
      setUpdatingTaskId(taskId);
      try {
        const updated = await updateStudentPlacementTaskProgress(
          taskId,
          payload
        );
        setAllPlacementTasks((prev) =>
          prev.map((item) => (item.id === updated.id ? updated : item))
        );
        return updated;
      } finally {
        setUpdatingTaskId(null);
      }
    },
    []
  );

  return {
    tasks: filteredTasks,
    placementTasks: filteredPlacementTasks,
    groupedByProject,
    projectNames,
    supervisorName,
    stats,
    referenceNowMs,
    typeFilter,
    projectFilter,
    statusFilter,
    placementTaskTypeFilter,
    placementTaskStatusFilter,
    searchQuery,
    isLoading,
    isSubmitting,
    updatingTaskId,
    errorMessage,
    setTypeFilter,
    setProjectFilter,
    setStatusFilter,
    setPlacementTaskTypeFilter,
    setPlacementTaskStatusFilter,
    setSearchQuery,
    uploadAttachment,
    submitTaskWork,
    updatePlacementTaskProgress,
    refresh,
  };
}
