'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  clearAllStudentNotifications,
  clearStudentNotification,
  fetchStudentNotifications,
  markAllStudentNotificationsRead,
  markStudentNotificationRead,
} from '../api/student.api';
import type {
  NotificationCategoryType,
  StudentNotificationItem,
} from '../types/student.types';

export const STUDENT_NOTIFICATIONS_UPDATED_EVENT =
  'seims:student-notifications-updated';

export function useStudentNotifications() {
  const [items, setItems] = useState<StudentNotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [typeFilter, setTypeFilter] = useState<
    NotificationCategoryType | 'ALL'
  >('ALL');
  const [unreadOnly, setUnreadOnly] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [mutatingId, setMutatingId] = useState<string | null>(null);
  const [isMarkingAll, setIsMarkingAll] = useState<boolean>(false);
  const [isClearingAll, setIsClearingAll] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [refreshCounter, setRefreshCounter] = useState<number>(0);

  useEffect(() => {
    let active = true;

    async function loadNotifications() {
      try {
        const result = await fetchStudentNotifications({
          type: typeFilter === 'ALL' ? undefined : typeFilter,
          unreadOnly,
        });
        if (!active) return;
        setItems(result.items);
        setUnreadCount(result.unreadCount);
        setTotalCount(result.totalCount);
        setErrorMessage(null);
      } catch (error) {
        if (!active) return;
        const message =
          error instanceof Error
            ? error.message
            : 'Unable to load notifications.';
        setErrorMessage(message);
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }

    void loadNotifications();
    return () => {
      active = false;
    };
  }, [typeFilter, unreadOnly, refreshCounter]);

  useEffect(() => {
    const handleSync = () => {
      setRefreshCounter((prev) => prev + 1);
    };
    window.addEventListener('focus', handleSync);
    window.addEventListener(STUDENT_NOTIFICATIONS_UPDATED_EVENT, handleSync);
    return () => {
      window.removeEventListener('focus', handleSync);
      window.removeEventListener(
        STUDENT_NOTIFICATIONS_UPDATED_EVENT,
        handleSync
      );
    };
  }, []);

  const refresh = useCallback(() => {
    setIsLoading(true);
    setErrorMessage(null);
    setRefreshCounter((prev) => prev + 1);
  }, []);

  const updateTypeFilter = useCallback(
    (nextType: NotificationCategoryType | 'ALL') => {
      setIsLoading(true);
      setTypeFilter(nextType);
    },
    []
  );

  const toggleUnreadOnly = useCallback((nextUnreadOnly: boolean) => {
    setIsLoading(true);
    setUnreadOnly(nextUnreadOnly);
  }, []);

  const markAsRead = useCallback(async (notificationId: string) => {
    setMutatingId(notificationId);
    try {
      const result = await markStudentNotificationRead(notificationId);
      setUnreadCount(result.unreadCount);
      setItems((prev) =>
        prev.map((item) =>
          item.id === notificationId ? result.notification : item
        )
      );
      window.dispatchEvent(
        new CustomEvent(STUDENT_NOTIFICATIONS_UPDATED_EVENT)
      );
    } finally {
      setMutatingId(null);
    }
  }, []);

  const markAllAsRead = useCallback(async () => {
    setIsMarkingAll(true);
    try {
      await markAllStudentNotificationsRead();
      const nowIso = new Date().toISOString();
      setUnreadCount(0);
      setItems((prev) =>
        prev.map((item) =>
          item.isRead ? item : { ...item, isRead: true, readAt: nowIso }
        )
      );
      window.dispatchEvent(
        new CustomEvent(STUDENT_NOTIFICATIONS_UPDATED_EVENT)
      );
    } finally {
      setIsMarkingAll(false);
    }
  }, []);

  const clearNotification = useCallback(async (notificationId: string) => {
    setMutatingId(notificationId);
    try {
      const result = await clearStudentNotification(notificationId);
      setUnreadCount(result.unreadCount);
      setTotalCount(result.totalCount);
      setItems((prev) => prev.filter((item) => item.id !== notificationId));
      window.dispatchEvent(
        new CustomEvent(STUDENT_NOTIFICATIONS_UPDATED_EVENT)
      );
    } finally {
      setMutatingId(null);
    }
  }, []);

  const clearAllNotifications = useCallback(async () => {
    setIsClearingAll(true);
    try {
      await clearAllStudentNotifications();
      setUnreadCount(0);
      setTotalCount(0);
      setItems([]);
      window.dispatchEvent(
        new CustomEvent(STUDENT_NOTIFICATIONS_UPDATED_EVENT)
      );
    } finally {
      setIsClearingAll(false);
    }
  }, []);

  return {
    items,
    unreadCount,
    totalCount,
    typeFilter,
    unreadOnly,
    isLoading,
    mutatingId,
    isMarkingAll,
    isClearingAll,
    errorMessage,
    updateTypeFilter,
    toggleUnreadOnly,
    markAsRead,
    markAllAsRead,
    clearNotification,
    clearAllNotifications,
    refresh,
  };
}
