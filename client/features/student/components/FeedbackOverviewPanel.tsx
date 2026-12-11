'use client';

import React, { useMemo, useState } from 'react';
import { EmptyState } from '@/components/feedback/empty-state';
import { Badge, type BadgeVariant } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { formatEnum } from '@/lib/utils';
import type {
  FeedbackSourceType,
  StudentFeedbackSummary,
} from '../types/student.types';

interface FeedbackOverviewPanelProps {
  summary: StudentFeedbackSummary | null;
}

type RoleFilter = 'ALL' | 'MENTOR' | 'SUPERVISOR';

const SOURCE_LABELS: Record<FeedbackSourceType, string> = {
  REPORT_COMMENT: 'Report Comment',
  TASK_FEEDBACK: 'Task Review',
  TASK_EVALUATION: 'Task Score & Feedback',
  SUPERVISION_VISIT: 'Supervision Visit',
  FINAL_EVALUATION: 'Performance Evaluation',
  FINAL_REPORT: 'Final Assessment',
  DIRECT_MESSAGE: 'Direct Communication',
};

const SOURCE_VARIANTS: Record<FeedbackSourceType, BadgeVariant> = {
  REPORT_COMMENT: 'primary',
  TASK_FEEDBACK: 'secondary',
  TASK_EVALUATION: 'success',
  SUPERVISION_VISIT: 'warning',
  FINAL_EVALUATION: 'success',
  FINAL_REPORT: 'primary',
  DIRECT_MESSAGE: 'outline',
};

export function FeedbackOverviewPanel({ summary }: FeedbackOverviewPanelProps) {
  const [roleFilter, setRoleFilter] = useState<RoleFilter>('ALL');

  const items = useMemo(() => summary?.items ?? [], [summary]);
  const mentorCount = useMemo(
    () => items.filter((item) => item.authorRole === 'MENTOR').length,
    [items]
  );
  const supervisorCount = useMemo(
    () => items.filter((item) => item.authorRole === 'SUPERVISOR').length,
    [items]
  );

  const filteredItems = useMemo(() => {
    if (roleFilter === 'ALL') return items;
    return items.filter((item) => item.authorRole === roleFilter);
  }, [items, roleFilter]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2 border-b border-border pb-3">
        {(
          [
            { label: 'All Feedback', value: 'ALL', count: items.length },
            { label: 'Mentor', value: 'MENTOR', count: mentorCount },
            { label: 'Supervisor', value: 'SUPERVISOR', count: supervisorCount },
          ] as const
        ).map((tab) => (
          <Button
            key={tab.value}
            type="button"
            variant={roleFilter === tab.value ? 'primary' : 'outline'}
            onClick={() => setRoleFilter(tab.value)}
          >
            {tab.label}
            <span className="ml-2 rounded-full bg-background/20 px-2 py-0.5 text-xs">
              {tab.count}
            </span>
          </Button>
        ))}
      </div>

      {filteredItems.length === 0 ? (
        <Card>
          <CardContent className="p-6">
            <EmptyState title="No Feedback Recorded Yet" />
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {filteredItems.map((item) => (
            <Card key={item.id}>
              <CardHeader className="pb-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant={SOURCE_VARIANTS[item.sourceType]}>
                      {SOURCE_LABELS[item.sourceType]}
                    </Badge>
                    <Badge variant="outline">
                      {item.authorRole === 'MENTOR'
                        ? 'Academic Mentor'
                        : item.authorRole === 'SUPERVISOR'
                          ? 'Industry Supervisor'
                          : formatEnum(item.authorRole)}
                    </Badge>
                    {item.ratingOrScore && (
                      <Badge variant="secondary">{item.ratingOrScore}</Badge>
                    )}
                  </div>
                  <span className="text-xs text-muted-foreground">
                    {new Date(item.createdAt).toLocaleString('en-US', {
                      year: 'numeric',
                      month: 'short',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
                <CardTitle className="pt-1 text-sm">{item.sourceTitle}</CardTitle>
                <CardDescription className="text-xs">
                  By {item.authorName}
                </CardDescription>
              </CardHeader>
              <CardContent className="text-sm leading-relaxed text-foreground">
                {item.comment}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
