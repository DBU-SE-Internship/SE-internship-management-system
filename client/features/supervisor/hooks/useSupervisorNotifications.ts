'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  fetchSupervisorNotifications,
  getSupervisorErrorMessage,
  getSupervisorNotificationsStreamUrl,
  markAllSupervisorNotificationsRead,
  markSupervisorNotificationRead,
} from '../api/supervisor.api';
import type {
  SupervisorNotificationCategory,
  SupervisorNotificationItem,
} from '../types/supervisor.types';

export function useSupervisorNotifications() {
  const [items, setItems] = useState<SupervisorNotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [totalCount, setTotalCount] = useState(0);
  const [categoryFilter, setCategoryFilter] = useState<
    SupervisorNotificationCategory | ''
  >('');
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [mutatingId, setMutatingId] = useState<string | null>(null);
  const [isMarkingAll, setIsMarkingAll] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadNotifications = useCallback(async () => {
    try {
      const feed = await fetchSupervisorNotifications({
        ...(categoryFilter ? { category: categoryFilter } : {}),
        unreadOnly,
      });
      setItems(feed.items);
      setUnreadCount(feed.unreadCount);
      setTotalCount(feed.totalCount);
      setError(null);
    } catch (err: unknown) {
      setError(
        getSupervisorErrorMessage(err, 'Failed to load notifications.')
      );
    } finally {
      setIsLoading(false);
    }
  }, [categoryFilter, unreadOnly]);

  useEffect(() => {
    let active = true;

    fetchSupervisorNotifications({
      ...(categoryFilter ? { category: categoryFilter } : {}),
      unreadOnly,
    })
      .then((feed) => {
        if (!active) return;
        setItems(feed.items);
        setUnreadCount(feed.unreadCount);
        setTotalCount(feed.totalCount);
        setError(null);
      })
      .catch((err: unknown) => {
        if (active) {
          setError(
            getSupervisorErrorMessage(err, 'Failed to load notifications.')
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
  }, [categoryFilter, unreadOnly]);

  useEffect(() => {
    const source = new EventSource(getSupervisorNotificationsStreamUrl(), {
      withCredentials: true,
    });

    const handleNewNotification = () => {
      void loadNotifications();
    };

    source.addEventListener(
      'notification:new',
      handleNewNotification as EventListener
    );

    const pollInterval = setInterval(() => {
      void loadNotifications();
    }, 15_000);

    return () => {
      source.close();
      clearInterval(pollInterval);
    };
  }, [loadNotifications]);

  const markAsRead = useCallback(
    async (notificationId: string) => {
      setMutatingId(notificationId);
      try {
        await markSupervisorNotificationRead(notificationId);
        setItems((prev) =>
          prev.map((item) =>
            item.id === notificationId ? { ...item, isRead: true } : item
          )
        );
        setUnreadCount((prev) => Math.max(0, prev - 1));
        if (unreadOnly) {
          setItems((prev) => prev.filter((item) => item.id !== notificationId));
        }
        window.dispatchEvent(new Event('supervisor:notifications-updated'));
      } finally {
        setMutatingId(null);
      }
    },
    [unreadOnly]
  );

  const markAllAsRead = useCallback(async () => {
    setIsMarkingAll(true);
    try {
      await markAllSupervisorNotificationsRead();
      setUnreadCount(0);
      setItems((prev) =>
        unreadOnly ? [] : prev.map((item) => ({ ...item, isRead: true }))
      );
      window.dispatchEvent(new Event('supervisor:notifications-updated'));
    } finally {
      setIsMarkingAll(false);
    }
  }, [unreadOnly]);

  return {
    items,
    unreadCount,
    totalCount,
    categoryFilter,
    unreadOnly,
    isLoading,
    mutatingId,
    isMarkingAll,
    error,
    setCategoryFilter: (next: SupervisorNotificationCategory | '') => {
      setIsLoading(true);
      setCategoryFilter(next);
    },
    setUnreadOnly: (next: boolean) => {
      setIsLoading(true);
      setUnreadOnly(next);
    },
    refresh: () => {
      setIsLoading(true);
      void loadNotifications();
    },
    markAsRead,
    markAllAsRead,
  };
}
