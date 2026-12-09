'use client';

import React, { useState } from 'react';
import { RoleGuard } from '@/components/auth/role-guard';
import { EmptyState } from '@/components/feedback/empty-state';
import { PageLoader } from '@/components/feedback/loading-spinner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { useStudentTasks } from '../hooks/useStudentTasks';
import type {
  StudentAssignedTaskItem,
  SupervisorTaskStatus,
  SupervisorTaskType,
} from '../types/student.types';
import { PlacementTasksPanel } from './PlacementTasksPanel';
import { StudentTaskCard } from './StudentTaskCard';
import { TaskSubmissionModal } from './TaskSubmissionModal';

type SectionTab = 'supervisor_projects' | 'placement_tasks';
type ViewMode = 'grouped' | 'flat';

const TYPE_FILTERS: Array<{
  label: string;
  value: SupervisorTaskType | undefined;
}> = [
  { label: 'All Types', value: undefined },
  { label: 'Projects Only', value: 'PROJECT' },
  { label: 'Tasks / Subtasks', value: 'TASK' },
];

const STATUS_OPTIONS = [
  { value: '', label: 'All Statuses' },
  { value: 'ASSIGNED', label: 'Assigned (Pending)' },
  { value: 'SUBMITTED', label: 'Submitted (In Review)' },
  { value: 'RETURNED', label: 'Returned for Revision' },
  { value: 'REVIEWED', label: 'Reviewed & Graded' },
  { value: 'CANCELLED', label: 'Cancelled' },
];

export function StudentTasksView() {
  const {
    tasks,
    placementTasks,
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
  } = useStudentTasks();

  const [activeTab, setActiveTab] = useState<SectionTab>('supervisor_projects');
  const [viewMode, setViewMode] = useState<ViewMode>('grouped');
  const [selectedTask, setSelectedTask] =
    useState<StudentAssignedTaskItem | null>(null);

  const projectOptions = [
    { value: '', label: 'All Projects' },
    ...projectNames.map((name) => ({ value: name, label: name })),
  ];

  const hasFilters = Boolean(
    typeFilter || projectFilter || statusFilter || searchQuery.trim()
  );

  return (
    <RoleGuard
      allowedRoles={['STUDENT']}
      fallback={
        <Card>
          <CardContent className="p-6 text-sm text-destructive">
            Only authenticated students can access assigned internship tasks.
          </CardContent>
        </Card>
      }
    >
      <div className="space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              Assigned Projects &amp; Tasks
            </h1>
            <p className="text-sm text-muted-foreground">
              View Projects and Tasks/Subtasks assigned by your Industry
              Supervisor, submit deliverables with repository or demo links, and
              track scores and feedback.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {activeTab === 'supervisor_projects' && (
              <>
                <Button
                  type="button"
                  size="sm"
                  variant={viewMode === 'grouped' ? 'primary' : 'outline'}
                  onClick={() => setViewMode('grouped')}
                >
                  Group by Project
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={viewMode === 'flat' ? 'primary' : 'outline'}
                  onClick={() => setViewMode('flat')}
                >
                  All Items List
                </Button>
              </>
            )}
            <Button type="button" variant="outline" size="sm" onClick={refresh}>
              Refresh
            </Button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 border-b border-border pb-3">
          <Button
            type="button"
            variant={activeTab === 'supervisor_projects' ? 'primary' : 'outline'}
            onClick={() => setActiveTab('supervisor_projects')}
          >
            Supervisor Projects &amp; Subtasks
            <span className="ml-2 rounded-full bg-background/20 px-2 py-0.5 text-xs">
              {stats.total}
            </span>
          </Button>
          <Button
            type="button"
            variant={activeTab === 'placement_tasks' ? 'primary' : 'outline'}
            onClick={() => setActiveTab('placement_tasks')}
          >
            Mentor &amp; Workplace Tasks (#235)
            <span className="ml-2 rounded-full bg-background/20 px-2 py-0.5 text-xs">
              {stats.placementTasksTotal}
            </span>
          </Button>
        </div>

        {activeTab === 'supervisor_projects' && (
          <>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <Card>
            <CardContent className="p-4">
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Projects
              </p>
              <p className="mt-1 text-2xl font-bold text-foreground">
                {stats.projects}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Tasks / Subtasks
              </p>
              <p className="mt-1 text-2xl font-bold text-foreground">
                {stats.subtasks}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Action Required
              </p>
              <p className="mt-1 text-2xl font-bold text-primary">
                {stats.pending}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Submitted
              </p>
              <p className="mt-1 text-2xl font-bold text-foreground">
                {stats.submitted}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Reviewed &amp; Graded
              </p>
              <p className="mt-1 text-2xl font-bold text-foreground">
                {stats.reviewed}
              </p>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-3 rounded-lg border border-border bg-card p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              {TYPE_FILTERS.map((item) => (
                <Button
                  key={item.label}
                  type="button"
                  size="sm"
                  variant={typeFilter === item.value ? 'primary' : 'outline'}
                  onClick={() => setTypeFilter(item.value)}
                >
                  {item.label}
                </Button>
              ))}
            </div>

            {hasFilters && (
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => {
                  setTypeFilter(undefined);
                  setProjectFilter('');
                  setStatusFilter(undefined);
                  setSearchQuery('');
                }}
              >
                Clear Filters
              </Button>
            )}
          </div>

          <div className="grid gap-3 md:grid-cols-3">
            <Input
              aria-label="Search tasks and projects"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search title, project, or instructions..."
            />
            <Select
              aria-label="Filter by project"
              options={projectOptions}
              value={projectFilter}
              onChange={(e) => setProjectFilter(e.target.value)}
            />
            <Select
              aria-label="Filter by task status"
              options={STATUS_OPTIONS}
              value={statusFilter ?? ''}
              onChange={(e) =>
                setStatusFilter(
                  (e.target.value || undefined) as SupervisorTaskStatus | undefined
                )
              }
            />
          </div>
        </div>
          </>
        )}

        {isLoading && (
          <PageLoader message="Loading your assigned projects and tasks..." />
        )}

        {!isLoading && errorMessage && (
          <Card>
            <CardContent className="flex flex-col items-start justify-between gap-3 p-6 sm:flex-row sm:items-center">
              <p className="text-sm text-destructive">{errorMessage}</p>
              <Button variant="outline" size="sm" onClick={refresh}>
                Retry
              </Button>
            </CardContent>
          </Card>
        )}

        {!isLoading &&
          !errorMessage &&
          activeTab === 'supervisor_projects' &&
          tasks.length === 0 && (
          <Card>
            <CardContent className="p-6">
              <EmptyState
                title="No Assigned Projects or Tasks Found"
                description={
                  hasFilters
                    ? 'No items match your active filters or search query.'
                    : 'Your Industry Supervisor has not assigned any projects or workplace tasks yet.'
                }
              />
            </CardContent>
          </Card>
        )}

        {!isLoading &&
          !errorMessage &&
          activeTab === 'supervisor_projects' &&
          tasks.length > 0 &&
          viewMode === 'grouped' && (
            <div className="space-y-6">
              {groupedByProject.projectGroups.map((group) => (
                <section
                  key={group.groupKey}
                  className="space-y-3 rounded-xl border border-border bg-muted/20 p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="secondary">Project Workspace</Badge>
                      <h2 className="text-base font-bold text-foreground">
                        {group.projectTitle}
                      </h2>
                    </div>
                    <span className="text-xs text-muted-foreground">
                      {group.projectItem ? '1 Project' : 'Project Group'} ·{' '}
                      {group.subtasks.length} Subtask
                      {group.subtasks.length === 1 ? '' : 's'}
                    </span>
                  </div>

                  {group.projectItem && (
                    <StudentTaskCard
                      task={group.projectItem}
                      supervisorName={supervisorName}
                      referenceNowMs={referenceNowMs}
                      onSelectForSubmit={setSelectedTask}
                    />
                  )}

                  {group.subtasks.length > 0 && (
                    <div className="space-y-3 pl-2 sm:pl-6">
                      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        Subtasks under {group.projectTitle}
                      </p>
                      {group.subtasks.map((subtask) => (
                        <StudentTaskCard
                          key={subtask.id}
                          task={subtask}
                          supervisorName={supervisorName}
                          referenceNowMs={referenceNowMs}
                          isNestedSubtask
                          onSelectForSubmit={setSelectedTask}
                        />
                      ))}
                    </div>
                  )}
                </section>
              ))}

              {groupedByProject.standaloneTasks.length > 0 && (
                <section className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
                      Individual Workplace Tasks (
                      {groupedByProject.standaloneTasks.length})
                    </h2>
                  </div>
                  {groupedByProject.standaloneTasks.map((task) => (
                    <StudentTaskCard
                      key={task.id}
                      task={task}
                      supervisorName={supervisorName}
                      referenceNowMs={referenceNowMs}
                      onSelectForSubmit={setSelectedTask}
                    />
                  ))}
                </section>
              )}
            </div>
          )}

        {!isLoading &&
          !errorMessage &&
          activeTab === 'supervisor_projects' &&
          tasks.length > 0 &&
          viewMode === 'flat' && (
            <div className="space-y-4">
              {tasks.map((task) => (
                <StudentTaskCard
                  key={task.id}
                  task={task}
                  supervisorName={supervisorName}
                  referenceNowMs={referenceNowMs}
                  onSelectForSubmit={setSelectedTask}
                />
              ))}
            </div>
          )}

        {!isLoading && !errorMessage && activeTab === 'placement_tasks' && (
          <PlacementTasksPanel
            tasks={placementTasks}
            typeFilter={placementTaskTypeFilter}
            statusFilter={placementTaskStatusFilter}
            searchQuery={searchQuery}
            referenceNowMs={referenceNowMs}
            updatingTaskId={updatingTaskId}
            onTypeFilterChange={setPlacementTaskTypeFilter}
            onStatusFilterChange={setPlacementTaskStatusFilter}
            onSearchChange={setSearchQuery}
            onUpdateProgress={updatePlacementTaskProgress}
          />
        )}

        {selectedTask && (
          <TaskSubmissionModal
            task={selectedTask}
            isSubmitting={isSubmitting}
            onClose={() => setSelectedTask(null)}
            onUploadAttachment={uploadAttachment}
            onSubmitWork={async (taskId, payload) => {
              await submitTaskWork(taskId, payload);
            }}
          />
        )}
      </div>
    </RoleGuard>
  );
}
