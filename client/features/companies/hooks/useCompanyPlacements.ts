'use client';

import { useCallback, useEffect, useState } from 'react';
import type { PaginationMeta } from '@/types/api.types';
import {
  getMyCompanyPlacementById,
  getMyCompanyPlacementFilterOptions,
  listMyCompanyNotifications,
  listMyCompanyPlacements,
  markAllCompanyNotificationsRead,
  markCompanyNotificationRead,
} from '../api/placements.api';
import type {
  CompanyPlacementDetail,
  CompanyPlacementNotificationItem,
  CompanyPlacementStatus,
  CompanyPlacementSummary,
  SupervisorAssignmentFilter,
} from '../types/placements.types';

export const COMPANY_NOTIFICATIONS_UPDATED_EVENT =
  'company:notifications-updated';

interface UseCompanyPlacementsFilters {
  page: number;
  limit: number;
  academicYear?: string;
  status?: CompanyPlacementStatus;
  supervisorAssignment?: SupervisorAssignmentFilter;
  search?: string;
}

export function useCompanyPlacements(filters: UseCompanyPlacementsFilters) {
  const [placements, setPlacements] = useState<CompanyPlacementSummary[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);

  const requestKey = `${filters.page}|${filters.limit}|${filters.academicYear ?? ''}|${filters.status ?? ''}|${filters.supervisorAssignment ?? ''}|${filters.search ?? ''}|${reloadNonce}`;
  const [settledKey, setSettledKey] = useState('');

  const refresh = useCallback(() => {
    setReloadNonce((n) => n + 1);
  }, []);

  useEffect(() => {
    let active = true;

    listMyCompanyPlacements({
      page: filters.page,
      limit: filters.limit,
      academicYear: filters.academicYear,
      status: filters.status,
      supervisorAssignment: filters.supervisorAssignment,
      search: filters.search,
    })
      .then((res) => {
        if (active) {
          setPlacements(res.data);
          setPagination(res.pagination);
          setErrorMessage(null);
        }
      })
      .catch((err: unknown) => {
        if (active) {
          setErrorMessage(
            err instanceof Error
              ? err.message
              : 'Unable to load assigned students.'
          );
        }
      })
      .finally(() => {
        if (active) {
          setSettledKey(requestKey);
        }
      });

    return () => {
      active = false;
    };
  }, [
    filters.page,
    filters.limit,
    filters.academicYear,
    filters.status,
    filters.supervisorAssignment,
    filters.search,
    requestKey,
  ]);

  return {
    placements,
    pagination,
    isLoading: settledKey !== requestKey,
    errorMessage,
    refresh,
  };
}

export function useCompanyPlacementFilterOptions() {
  const [academicYears, setAcademicYears] = useState<string[]>([]);

  useEffect(() => {
    let active = true;

    getMyCompanyPlacementFilterOptions()
      .then((res) => {
        if (active) {
          setAcademicYears(res.academicYears);
        }
      })
      .catch(() => {
        if (active) {
          setAcademicYears([]);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  return { academicYears };
}

export function useCompanyPlacementDetail(placementId: string) {
  const [placement, setPlacement] = useState<CompanyPlacementDetail | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);

  const requestKey = `${placementId}|${reloadNonce}`;
  const [settledKey, setSettledKey] = useState('');

  const refresh = useCallback(() => {
    setReloadNonce((n) => n + 1);
  }, []);

  useEffect(() => {
    let active = true;

    getMyCompanyPlacementById(placementId)
      .then((data) => {
        if (active) {
          setPlacement(data);
          setErrorMessage(null);
        }
      })
      .catch((err: unknown) => {
        if (active) {
          setErrorMessage(
            err instanceof Error
              ? err.message
              : 'Unable to load placement details.'
          );
        }
      })
      .finally(() => {
        if (active) {
          setSettledKey(requestKey);
        }
      });

    return () => {
      active = false;
    };
  }, [placementId, requestKey]);

  return {
    placement,
    isLoading: settledKey !== requestKey,
    errorMessage,
    refresh,
  };
}

export function useCompanyNotifications(
  page: number,
  limit: number,
  unreadOnly: boolean
) {
  const [notifications, setNotifications] = useState<
    CompanyPlacementNotificationItem[]
  >([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [pagination, setPagination] = useState<PaginationMeta | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);

  const requestKey = `${page}|${limit}|${unreadOnly}|${reloadNonce}`;
  const [settledKey, setSettledKey] = useState('');

  const refresh = useCallback(() => {
    setReloadNonce((n) => n + 1);
  }, []);

  useEffect(() => {
    let active = true;

    listMyCompanyNotifications({ page, limit, unreadOnly })
      .then((feed) => {
        if (active) {
          setNotifications(feed.items);
          setUnreadCount(feed.unreadCount);
          setPagination(feed.pagination);
          setErrorMessage(null);
        }
      })
      .catch((err: unknown) => {
        if (active) {
          setErrorMessage(
            err instanceof Error
              ? err.message
              : 'Unable to load placement notifications.'
          );
        }
      })
      .finally(() => {
        if (active) {
          setSettledKey(requestKey);
        }
      });

    return () => {
      active = false;
    };
  }, [page, limit, unreadOnly, requestKey]);

  const markRead = useCallback(async (notificationId: string) => {
    const updated = await markCompanyNotificationRead(notificationId);
    setNotifications((prev) =>
      prev.map((item) => (item.id === notificationId ? updated : item))
    );
    setUnreadCount((count) => Math.max(0, count - 1));
    window.dispatchEvent(new Event(COMPANY_NOTIFICATIONS_UPDATED_EVENT));
    return updated;
  }, []);

  const markAllRead = useCallback(async () => {
    const res = await markAllCompanyNotificationsRead();
    const nowIso = new Date().toISOString();
    setNotifications((prev) =>
      prev.map((item) =>
        item.isRead ? item : { ...item, isRead: true, readAt: nowIso }
      )
    );
    setUnreadCount(0);
    window.dispatchEvent(new Event(COMPANY_NOTIFICATIONS_UPDATED_EVENT));
    return res;
  }, []);

  return {
    notifications,
    unreadCount,
    pagination,
    isLoading: settledKey !== requestKey,
    errorMessage,
    refresh,
    markRead,
    markAllRead,
  };
}
