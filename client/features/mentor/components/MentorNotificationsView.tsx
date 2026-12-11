'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
  fetchMentorNotifications,
  markAllMentorNotificationsRead,
  markMentorNotificationRead,
} from '../api/mentor.api';
import type {
  MentorNotificationCategory,
  MentorNotificationItem,
  MentorNotificationSeverity,
} from '../types/mentor.types';

const PAGE_SIZE = 6;

const CATEGORY_TABS: ReadonlyArray<{
  id: 'ALL' | MentorNotificationCategory;
  label: string;
}> = [
  { id: 'ALL', label: 'All' },
  { id: 'REPORT', label: 'Reports' },
  { id: 'ATTENDANCE', label: 'Attendance' },
  { id: 'VISIT', label: 'Visits' },
  { id: 'MESSAGE', label: 'Messages' },
  { id: 'ACTIVITY', label: 'Progress' },
  { id: 'DEFENSE', label: 'Defense' },
];

const SEVERITY_BADGE: Record<
  MentorNotificationSeverity,
  { label: string; variant: 'destructive' | 'secondary' | 'outline' }
> = {
  ACTION_REQUIRED: { label: 'Action Required', variant: 'destructive' },
  WARNING: { label: 'Warning', variant: 'secondary' },
  INFO: { label: 'Update', variant: 'outline' },
};

const CATEGORY_META: Record<
  MentorNotificationCategory,
  { label: string; bg: string; text: string }
> = {
  REPORT: { label: 'Report', bg: 'bg-blue-500/10', text: 'text-blue-600' },
  ATTENDANCE: { label: 'Attendance', bg: 'bg-amber-500/10', text: 'text-amber-600' },
  VISIT: { label: 'Supervision Visit', bg: 'bg-purple-500/10', text: 'text-purple-600' },
  MESSAGE: { label: 'Message', bg: 'bg-emerald-500/10', text: 'text-emerald-600' },
  ACTIVITY: { label: 'Student Progress', bg: 'bg-sky-500/10', text: 'text-sky-600' },
  DEFENSE: { label: 'Defense Schedule', bg: 'bg-indigo-500/10', text: 'text-indigo-600' },
};

function CategoryIcon({ category }: { category: MentorNotificationCategory }) {
  const meta = CATEGORY_META[category];
  return (
    <div
      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${meta.bg} ${meta.text}`}
    >
      {category === 'REPORT' && (
        <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
          <polyline points="14 2 14 8 20 8" />
          <line x1="16" y1="13" x2="8" y2="13" />
          <line x1="16" y1="17" x2="8" y2="17" />
        </svg>
      )}
      {category === 'ATTENDANCE' && (
        <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <rect x="3" y="4" width="18" height="18" rx="2" />
          <line x1="16" y1="2" x2="16" y2="6" />
          <line x1="8" y1="2" x2="8" y2="6" />
          <line x1="3" y1="10" x2="21" y2="10" />
        </svg>
      )}
      {category === 'VISIT' && (
        <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
          <circle cx="12" cy="10" r="3" />
        </svg>
      )}
      {category === 'MESSAGE' && (
        <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
        </svg>
      )}
      {category === 'ACTIVITY' && (
        <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
        </svg>
      )}
      {category === 'DEFENSE' && (
        <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <rect x="3" y="4" width="18" height="18" rx="2" />
          <line x1="16" y1="2" x2="16" y2="6" />
          <line x1="8" y1="2" x2="8" y2="6" />
          <path d="M9 16l2 2 4-4" />
        </svg>
      )}
    </div>
  );
}

function formatNotificationTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function MentorNotificationsView() {
  const [items, setItems] = useState<MentorNotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [totalCount, setTotalCount] = useState(0);
  const [category, setCategory] = useState<'ALL' | MentorNotificationCategory>('ALL');
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [isMarkingAll, setIsMarkingAll] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadNotifications = useCallback(async () => {
    try {
      setIsLoading(true);
      const data = await fetchMentorNotifications({ category, unreadOnly });
      setItems(data.items);
      setUnreadCount(data.unreadCount);
      setTotalCount(data.totalCount);
      setError(null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to load notifications.'
      );
    } finally {
      setIsLoading(false);
    }
  }, [category, unreadOnly]);

  useEffect(() => {
    setPage(1);
    void loadNotifications();
  }, [loadNotifications]);

  const totalPages = Math.max(1, Math.ceil(items.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedItems = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return items.slice(start, start + PAGE_SIZE);
  }, [items, safePage]);

  const handleMarkRead = async (id: string) => {
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, isRead: true } : item))
    );
    setUnreadCount((prev) => Math.max(0, prev - 1));
    try {
      await markMentorNotificationRead(id);
    } catch {
      void loadNotifications();
    }
  };

  const handleMarkAllRead = async () => {
    if (unreadCount === 0) return;
    setIsMarkingAll(true);
    try {
      await markAllMentorNotificationsRead();
      setItems((prev) => prev.map((item) => ({ ...item, isRead: true })));
      setUnreadCount(0);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to mark all as read.'
      );
    } finally {
      setIsMarkingAll(false);
    }
  };

  const summaryText = useMemo(() => {
    if (totalCount === 0) return 'You are all caught up.';
    if (unreadCount === 0) return `${totalCount} notifications · All read`;
    return `${unreadCount} unread of ${totalCount} notifications`;
  }, [totalCount, unreadCount]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Notifications
          </h1>
          <p className="text-sm text-muted-foreground">{summaryText}</p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant={unreadOnly ? 'primary' : 'outline'}
            size="sm"
            onClick={() => setUnreadOnly((prev) => !prev)}
          >
            {unreadOnly ? 'Showing Unread' : 'Unread Only'}
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={unreadCount === 0 || isMarkingAll}
            onClick={() => void handleMarkAllRead()}
          >
            {isMarkingAll ? 'Marking...' : 'Mark All Read'}
          </Button>
        </div>
      </div>

      {/* Category Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {CATEGORY_TABS.map((tab) => {
          const active = category === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setCategory(tab.id)}
              className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                active
                  ? 'bg-primary text-primary-foreground shadow-xs'
                  : 'border border-border bg-card text-muted-foreground hover:bg-muted/60 hover:text-foreground'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {error && (
        <Card className="border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive">
          {error}
        </Card>
      )}

      {isLoading ? (
        <Card className="p-8 text-center text-sm text-muted-foreground">
          Loading notifications...
        </Card>
      ) : items.length === 0 ? (
        <Card className="p-10 text-center">
          <p className="text-sm font-medium text-foreground">
            No notifications found
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {unreadOnly
              ? 'You have no unread notifications in this category.'
              : 'New report submissions, attendance alerts, visit updates, and messages will appear here.'}
          </p>
        </Card>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
          <div className="divide-y divide-border/60">
            {paginatedItems.map((item) => {
              const sev = SEVERITY_BADGE[item.severity];
              const meta = CATEGORY_META[item.category];
              return (
                <div
                  key={item.id}
                  className={`group flex flex-col justify-between gap-4 p-4 transition-all duration-150 hover:bg-muted/40 sm:flex-row sm:items-center sm:px-5 ${
                    item.isRead
                      ? 'bg-card opacity-80'
                      : 'border-l-4 border-l-primary bg-primary/[0.02]'
                  }`}
                >
                  <div className="flex min-w-0 flex-1 items-start gap-3.5">
                    <CategoryIcon category={item.category} />
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        {!item.isRead && (
                          <span
                            title="Unread"
                            className="h-2 w-2 rounded-full bg-primary"
                          />
                        )}
                        <Badge variant={sev.variant}>{sev.label}</Badge>
                        <span className={`text-[11px] font-semibold ${meta.text}`}>
                          {meta.label}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          &middot; {formatNotificationTime(item.createdAt)}
                        </span>
                      </div>

                      <h3 className="text-sm font-semibold text-foreground group-hover:text-primary transition-colors">
                        {item.title}
                      </h3>
                      <p className="text-xs leading-relaxed text-muted-foreground">
                        {item.message}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2 sm:pl-4">
                    {!item.isRead && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => void handleMarkRead(item.id)}
                      >
                        Mark Read
                      </Button>
                    )}
                    <Link href={item.actionHref}>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          if (!item.isRead) void handleMarkRead(item.id);
                        }}
                      >
                        {item.actionLabel}
                      </Button>
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Pagination Footer */}
          {totalPages > 1 && (
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border bg-muted/20 px-5 py-3">
              <p className="text-xs text-muted-foreground">
                Showing {(safePage - 1) * PAGE_SIZE + 1}–
                {Math.min(safePage * PAGE_SIZE, items.length)} of {items.length}
              </p>

              <div className="flex items-center gap-1.5">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  Previous
                </Button>
                {Array.from({ length: totalPages }, (_, idx) => idx + 1).map(
                  (pageNum) => (
                    <button
                      key={pageNum}
                      type="button"
                      onClick={() => setPage(pageNum)}
                      className={`h-8 min-w-8 rounded-md px-2 text-xs font-semibold transition ${
                        pageNum === safePage
                          ? 'bg-primary text-primary-foreground'
                          : 'border border-border bg-card text-muted-foreground hover:bg-muted/60 hover:text-foreground'
                      }`}
                    >
                      {pageNum}
                    </button>
                  )
                )}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
