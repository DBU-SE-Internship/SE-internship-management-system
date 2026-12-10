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
type CategoryFilter =
  | 'ALL'
  | 'REPORTS'
  | 'TASKS'
  | 'PERFORMANCE'
  | 'VISITS'
  | 'MESSAGES';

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

function matchesCategory(
  sourceType: FeedbackSourceType,
  category: CategoryFilter
): boolean {
  if (category === 'ALL') return true;
  if (category === 'REPORTS') return sourceType === 'REPORT_COMMENT';
  if (category === 'TASKS') {
    return sourceType === 'TASK_FEEDBACK' || sourceType === 'TASK_EVALUATION';
  }
  if (category === 'PERFORMANCE') {
    return sourceType === 'FINAL_EVALUATION' || sourceType === 'FINAL_REPORT';
  }
  if (category === 'VISITS') return sourceType === 'SUPERVISION_VISIT';
  return sourceType === 'DIRECT_MESSAGE';
}

export function FeedbackOverviewPanel({ summary }: FeedbackOverviewPanelProps) {
  const [roleFilter, setRoleFilter] = useState<RoleFilter>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('ALL');

  const filteredItems = useMemo(() => {
    const items = summary?.items ?? [];
    return items.filter((item) => {
      if (roleFilter !== 'ALL' && item.authorRole !== roleFilter) {
        return false;
      }
      return matchesCategory(item.sourceType, categoryFilter);
    });
  }, [summary, roleFilter, categoryFilter]);

  return (
    <div className="space-y-4">
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Academic Mentor</CardTitle>
            <CardDescription className="text-xs">
              Reviews weekly &amp; final reports, visits, and academic progress.
            </CardDescription>
          </CardHeader>
          <CardContent className="text-sm">
            <p className="font-semibold text-foreground">
              {summary?.mentorName || 'Pending Mentor Assignment'}
            </p>
            {summary?.mentorEmail && (
              <p className="text-xs text-muted-foreground">
                {summary.mentorEmail}
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Industry Supervisor</CardTitle>
            <CardDescription className="text-xs">
              Provides task reviews, workplace performance ratings, and notes.
            </CardDescription>
          </CardHeader>
          <CardContent className="text-sm">
            <p className="font-semibold text-foreground">
              {summary?.supervisorName || 'Pending Supervisor Assignment'}
            </p>
            {summary?.supervisorEmail && (
              <p className="text-xs text-muted-foreground">
                {summary.supervisorEmail}
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="space-y-3 rounded-lg border border-border bg-card p-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-muted-foreground">
            Reviewer:
          </span>
          {(
            [
              { label: 'All Reviewers', value: 'ALL' },
              { label: 'Academic Mentor', value: 'MENTOR' },
              { label: 'Industry Supervisor', value: 'SUPERVISOR' },
            ] as const
          ).map((item) => (
            <Button
              key={item.value}
              type="button"
              size="sm"
              variant={roleFilter === item.value ? 'primary' : 'outline'}
              onClick={() => setRoleFilter(item.value)}
            >
              {item.label}
            </Button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-muted-foreground">
            Source:
          </span>
          {(
            [
              { label: 'All Feedback', value: 'ALL' },
              { label: 'Reports', value: 'REPORTS' },
              { label: 'Tasks & Scores', value: 'TASKS' },
              { label: 'Performance', value: 'PERFORMANCE' },
              { label: 'Visits', value: 'VISITS' },
              { label: 'Messages', value: 'MESSAGES' },
            ] as const
          ).map((item) => (
            <Button
              key={item.value}
              type="button"
              size="sm"
              variant={categoryFilter === item.value ? 'primary' : 'outline'}
              onClick={() => setCategoryFilter(item.value)}
            >
              {item.label}
            </Button>
          ))}
        </div>
      </div>

      {filteredItems.length === 0 ? (
        <Card>
          <CardContent className="p-6">
            <EmptyState
              title="No Feedback Recorded Yet"
              description="Comments from your Academic Mentor and Industry Supervisor on reports, assigned tasks, visits, workplace evaluations, and messages will appear here chronologically."
            />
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
