'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { RoleGuard } from '@/components/auth/role-guard';
import { Alert } from '@/components/feedback/alert';
import { EmptyState } from '@/components/feedback/empty-state';
import { PageLoader } from '@/components/feedback/loading-spinner';
import { Badge, type BadgeVariant } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { useDepartmentHeadNotifications } from '../hooks/useDepartmentHeadNotifications';
import type {
  DepartmentHeadNotificationCategory,
  DepartmentHeadNotificationType,
} from '../types/notifications.types';

type CategoryFilter = 'ALL' | DepartmentHeadNotificationCategory;

const CATEGORY_FILTERS: ReadonlyArray<{
  value: CategoryFilter;
  label: string;
}> = [
  { value: 'ALL', label: 'All' },
  { value: 'APPEAL', label: 'Appeals' },
  { value: 'OPPORTUNITY', label: 'Opportunities' },
  { value: 'APPLICATION', label: 'Applications' },
  { value: 'CAPACITY', label: 'Capacity updates' },
  { value: 'PLACEMENT', label: 'Placements' },
];

const CATEGORY_LABELS: Record<DepartmentHeadNotificationCategory, string> = {
  APPEAL: 'Student appeal',
  OPPORTUNITY: 'Opportunity',
  APPLICATION: 'Application',
  CAPACITY: 'Capacity update',
  PLACEMENT: 'Placement',
};

const CATEGORY_VARIANTS: Record<
  DepartmentHeadNotificationCategory,
  BadgeVariant
> = {
  APPEAL: 'warning',
  OPPORTUNITY: 'primary',
  APPLICATION: 'secondary',
  CAPACITY: 'outline',
  PLACEMENT: 'success',
};

const ACTION_LABELS: Record<DepartmentHeadNotificationType, string> = {
  NEW_STUDENT_APPEAL: 'Review appeal',
  INTERNSHIP_OPPORTUNITY_SUBMITTED: 'Review opportunity',
  INTERNSHIP_APPLICATION_SUBMITTED: 'View applications',
  COMPANY_CAPACITY_UPDATED: 'Review capacity',
  AUTOMATED_PLACEMENT_COMPLETED: 'Review placement run',
};

function formatDateTime(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'Date unavailable' : date.toLocaleString();
}

export function DepartmentHeadNotificationsPage() {
  const {
    items,
    unreadCount,
    totalCount,
    isLoading,
    isMarkingAll,
    markingNotificationId,
    error,
    refresh,
    markAsRead,
    markAllAsRead,
  } = useDepartmentHeadNotifications();
  const [category, setCategory] = useState<CategoryFilter>('ALL');
  const [unreadOnly, setUnreadOnly] = useState(false);

  const visibleItems = useMemo(
    () =>
      items.filter((item) => {
        if (category !== 'ALL' && item.category !== category) return false;
        if (unreadOnly && item.isRead) return false;
        return true;
      }),
    [category, items, unreadOnly]
  );

  return (
    <RoleGuard allowedRoles={['DEPARTMENT_HEAD']}>
      <div className="space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              Notifications
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {unreadCount} unread of {totalCount} recent notifications
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void refresh()}
              disabled={isLoading}
            >
              Refresh
            </Button>
            <Button
              type="button"
              variant="primary"
              size="sm"
              onClick={() => void markAllAsRead()}
              disabled={unreadCount === 0 || isMarkingAll}
              isLoading={isMarkingAll}
            >
              Mark all read
            </Button>
          </div>
        </div>

        {error && (
          <Alert variant="error" title="Could not update notifications">
            {error}
          </Alert>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {CATEGORY_FILTERS.map((filter) => (
              <Button
                key={filter.value}
                type="button"
                size="sm"
                variant={category === filter.value ? 'primary' : 'outline'}
                onClick={() => setCategory(filter.value)}
              >
                {filter.label}
              </Button>
            ))}
          </div>
          <Button
            type="button"
            size="sm"
            variant={unreadOnly ? 'secondary' : 'outline'}
            onClick={() => setUnreadOnly((current) => !current)}
          >
            {unreadOnly ? 'Showing unread' : 'Unread only'}
          </Button>
        </div>

        {isLoading ? (
          <PageLoader message="Loading Department Head notifications..." />
        ) : visibleItems.length === 0 ? (
          <Card className="p-6">
            <EmptyState
              title="No notifications found"
              description={
                unreadOnly
                  ? 'There are no unread notifications in this filter.'
                  : 'New appeals, company submissions, applications, capacity changes, and completed placement runs will appear here.'
              }
            />
          </Card>
        ) : (
          <div className="space-y-3">
            {visibleItems.map((item) => (
              <Card
                key={item.id}
                className={cn(
                  'flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between',
                  !item.isRead && 'border-l-4 border-l-primary bg-primary-light/20'
                )}
              >
                <div className="min-w-0 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant={CATEGORY_VARIANTS[item.category]}>
                      {CATEGORY_LABELS[item.category]}
                    </Badge>
                    <Badge variant={item.isRead ? 'outline' : 'primary'}>
                      {item.isRead ? 'Read' : 'New'}
                    </Badge>
                    <span className="text-xs text-muted-foreground">
                      {formatDateTime(item.createdAt)}
                    </span>
                  </div>
                  <h2 className="font-semibold text-foreground">{item.title}</h2>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {item.message}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  {!item.isRead && (
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      disabled={markingNotificationId === item.id}
                      onClick={() => void markAsRead(item.id)}
                    >
                      Mark read
                    </Button>
                  )}
                  <Link
                    className={buttonVariants({
                      variant: 'outline',
                      size: 'sm',
                    })}
                    href={item.actionUrl}
                    onClick={() => {
                      if (!item.isRead) void markAsRead(item.id);
                    }}
                  >
                    {ACTION_LABELS[item.type]}
                  </Link>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </RoleGuard>
  );
}
