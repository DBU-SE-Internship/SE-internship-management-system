'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  fetchDepartmentHeadNotifications,
  markAllDepartmentHeadNotificationsAsRead,
  markDepartmentHeadNotificationAsRead,
} from '../api/notifications.api';
import type {
  DepartmentHeadNotificationItem,
  DepartmentHeadNotificationsFeed,
} from '../types/notifications.types';

function getErrorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : 'The notifications request could not be completed.';
}

export function useDepartmentHeadNotifications() {
  const [feed, setFeed] = useState<DepartmentHeadNotificationsFeed>({
    items: [],
    unreadCount: 0,
    totalCount: 0,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [isMarkingAll, setIsMarkingAll] = useState(false);
  const [markingNotificationId, setMarkingNotificationId] = useState<
    string | null
  >(null);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setIsLoading(true);
    try {
      setFeed(await fetchDepartmentHeadNotifications());
      setError(null);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let isCurrent = true;
    void fetchDepartmentHeadNotifications()
      .then((nextFeed) => {
        if (isCurrent) {
          setFeed(nextFeed);
          setError(null);
        }
      })
      .catch((requestError: unknown) => {
        if (isCurrent) setError(getErrorMessage(requestError));
      })
      .finally(() => {
        if (isCurrent) setIsLoading(false);
      });

    return () => {
      isCurrent = false;
    };
  }, []);

  const markAsRead = useCallback(
    async (notificationId: string) => {
      const currentItem = feed.items.find((item) => item.id === notificationId);
      if (!currentItem || currentItem.isRead) return;

      const previousFeed = feed;
      const nextItems: DepartmentHeadNotificationItem[] = feed.items.map(
        (item) =>
          item.id === notificationId ? { ...item, isRead: true } : item
      );
      setFeed({
        ...feed,
        items: nextItems,
        unreadCount: Math.max(0, feed.unreadCount - 1),
      });
      setMarkingNotificationId(notificationId);

      try {
        await markDepartmentHeadNotificationAsRead(notificationId);
        setError(null);
      } catch (requestError) {
        setFeed(previousFeed);
        setError(getErrorMessage(requestError));
      } finally {
        setMarkingNotificationId(null);
      }
    },
    [feed]
  );

  const markAllAsRead = useCallback(async () => {
    if (feed.unreadCount === 0) return;
    const previousFeed = feed;
    setIsMarkingAll(true);
    setFeed({
      ...feed,
      items: feed.items.map((item) => ({ ...item, isRead: true })),
      unreadCount: 0,
    });

    try {
      await markAllDepartmentHeadNotificationsAsRead();
      setError(null);
    } catch (requestError) {
      setFeed(previousFeed);
      setError(getErrorMessage(requestError));
    } finally {
      setIsMarkingAll(false);
    }
  }, [feed]);

  return {
    ...feed,
    isLoading,
    isMarkingAll,
    markingNotificationId,
    error,
    refresh,
    markAsRead,
    markAllAsRead,
  };
}
