'use client';

import React, { useMemo, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { RoleGuard } from '@/components/auth/role-guard';
import { Alert } from '@/components/feedback/alert';
import { EmptyState } from '@/components/feedback/empty-state';
import { PageLoader } from '@/components/feedback/loading-spinner';
import { BackLink } from '@/components/ui/back-link';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { SummaryCard } from '@/components/ui/summary-card';
import { cn, formatDate, formatEnum } from '@/lib/utils';
import {
  assignStudentToSupervisor,
  assignStudentsGroupToSupervisor,
  fetchAssignmentsByStudent,
  reassignStudentSupervisor,
} from '../api/assignments.api';
import {
  useCompanyAssignmentHistory,
  useCompanyAssignments,
} from '../hooks/useCompanyAssignments';
import { useCompanyPlacements } from '../hooks/useCompanyPlacements';
import { useCompanySupervisors } from '../hooks/useCompanySupervisors';
import {
  groupAssignmentFormSchema,
  individualAssignmentFormSchema,
  reassignSupervisorFormSchema,
  type GroupAssignmentFormValues,
  type IndividualAssignmentFormValues,
  type ReassignSupervisorFormValues,
} from '../schemas/assignment.schema';
import type {
  StudentAssignmentHistoryResult,
  SupervisorAssignmentView,
} from '../types/assignments.types';
import type { CompanyPlacementSummary } from '../types/placements.types';
import { placementStatusVariant } from './placement-ui.utils';

type WorkspaceTab = 'ASSIGN' | 'CURRENT' | 'HISTORY';

const PAGE_SIZE = 10;

export function AssignmentsManagementWorkspace() {
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('ASSIGN');
  const [page, setPage] = useState(1);
  const [historyPage, setHistoryPage] = useState(1);
  const [searchInput, setSearchInput] = useState('');
  const [searchFilter, setSearchFilter] = useState('');
  const [supervisorFilter, setSupervisorFilter] = useState('ALL');

  const [selectedPlacementIds, setSelectedPlacementIds] = useState<string[]>(
    []
  );
  const [individualTarget, setIndividualTarget] =
    useState<CompanyPlacementSummary | null>(null);
  const [reassignTarget, setReassignTarget] =
    useState<SupervisorAssignmentView | null>(null);
  const [historyModalData, setHistoryModalData] = useState<{
    studentName: string;
    records: StudentAssignmentHistoryResult[];
  } | null>(null);
  const [isLoadingStudentHistory, setIsLoadingStudentHistory] = useState(false);

  const [mutationSuccess, setMutationSuccess] = useState<string | null>(null);
  const [mutationError, setMutationError] = useState<string | null>(null);

  const {
    placements,
    isLoading: isPlacementsLoading,
    errorMessage: placementsError,
    refresh: refreshPlacements,
  } = useCompanyPlacements({ page: 1, limit: 50 });

  const {
    supervisors: activeSupervisors,
    isLoading: isSupervisorsLoading,
  } = useCompanySupervisors({
    page: 1,
    limit: 50,
    serviceStatus: 'ACTIVE',
  });

  const {
    data: currentData,
    isLoading: isCurrentLoading,
    errorMessage: currentError,
    refresh: refreshCurrent,
  } = useCompanyAssignments({
    page,
    limit: PAGE_SIZE,
    status: 'ACTIVE',
    ...(supervisorFilter !== 'ALL' ? { supervisorId: supervisorFilter } : {}),
    ...(searchFilter ? { search: searchFilter } : {}),
  });

  const {
    data: historyData,
    isLoading: isHistoryLoading,
    errorMessage: historyError,
    refresh: refreshHistory,
  } = useCompanyAssignmentHistory({
    page: historyPage,
    limit: PAGE_SIZE,
    status: 'ALL',
    ...(supervisorFilter !== 'ALL' ? { supervisorId: supervisorFilter } : {}),
    ...(searchFilter ? { search: searchFilter } : {}),
  });

  const unassignedPlacements = useMemo(
    () =>
      placements.filter(
        (p) =>
          p.supervisor === null &&
          (p.status === 'ASSIGNED' || p.status === 'ACTIVE')
      ),
    [placements]
  );

  const eligibleSupervisorOptions = useMemo(
    () =>
      activeSupervisors
        .filter((sup) => sup.accountStatus !== 'INACTIVE')
        .map((sup) => ({
          value: sup.userId,
          label: `${sup.fullName} — ${sup.technicalPosition} (${sup.department})`,
        })),
    [activeSupervisors]
  );

  const filterSupervisorOptions = useMemo(
    () => [
      { value: 'ALL', label: 'All supervisors' },
      ...activeSupervisors.map((sup) => ({
        value: sup.userId,
        label: `${sup.fullName} (${sup.department})`,
      })),
    ],
    [activeSupervisors]
  );

  const individualForm = useForm<IndividualAssignmentFormValues>({
    resolver: zodResolver(individualAssignmentFormSchema),
    defaultValues: { supervisorId: '', technicalArea: '' },
  });

  const groupForm = useForm<GroupAssignmentFormValues>({
    resolver: zodResolver(groupAssignmentFormSchema),
    defaultValues: { supervisorId: '', technicalArea: '' },
  });

  const reassignForm = useForm<ReassignSupervisorFormValues>({
    resolver: zodResolver(reassignSupervisorFormSchema),
    defaultValues: {
      supervisorId: '',
      technicalArea: '',
      reassignmentReason: '',
    },
  });

  function refreshAll() {
    refreshPlacements();
    refreshCurrent();
    refreshHistory();
  }

  function togglePlacementSelection(placementId: string) {
    setSelectedPlacementIds((prev) =>
      prev.includes(placementId)
        ? prev.filter((id) => id !== placementId)
        : [...prev, placementId]
    );
  }

  function toggleSelectAllUnassigned() {
    if (selectedPlacementIds.length === unassignedPlacements.length) {
      setSelectedPlacementIds([]);
    } else {
      setSelectedPlacementIds(unassignedPlacements.map((p) => p.id));
    }
  }

  function openIndividualModal(placement: CompanyPlacementSummary) {
    setMutationError(null);
    setMutationSuccess(null);
    individualForm.reset({
      supervisorId: eligibleSupervisorOptions[0]?.value ?? '',
      technicalArea: placement.assignedTechnicalArea ?? '',
    });
    setIndividualTarget(placement);
  }

  function openReassignModal(assignment: SupervisorAssignmentView) {
    setMutationError(null);
    setMutationSuccess(null);
    const replacementDefault =
      eligibleSupervisorOptions.find(
        (opt) => opt.value !== assignment.supervisorId
      )?.value ?? '';
    reassignForm.reset({
      supervisorId: replacementDefault,
      technicalArea: assignment.technicalArea ?? '',
      reassignmentReason: '',
    });
    setReassignTarget(assignment);
  }

  async function openStudentHistoryModal(assignment: SupervisorAssignmentView) {
    setMutationError(null);
    setIsLoadingStudentHistory(true);
    try {
      const records = await fetchAssignmentsByStudent(assignment.studentId);
      setHistoryModalData({
        studentName: assignment.studentName,
        records,
      });
    } catch (error: unknown) {
      setMutationError(
        error instanceof Error
          ? error.message
          : 'Unable to load student assignment history.'
      );
    } finally {
      setIsLoadingStudentHistory(false);
    }
  }

  async function onIndividualSubmit(values: IndividualAssignmentFormValues) {
    if (!individualTarget) return;
    setMutationError(null);
    setMutationSuccess(null);
    try {
      const created = await assignStudentToSupervisor({
        placementId: individualTarget.id,
        supervisorId: values.supervisorId,
        technicalArea: values.technicalArea.trim() || null,
      });
      setMutationSuccess(
        `Assigned ${created.studentName} to ${created.supervisorName}. Supervisor notification sent and student dashboard updated.`
      );
      setSelectedPlacementIds((prev) =>
        prev.filter((id) => id !== individualTarget.id)
      );
      setIndividualTarget(null);
      refreshAll();
    } catch (error: unknown) {
      setMutationError(
        error instanceof Error ? error.message : 'Unable to assign student.'
      );
    }
  }

  async function onGroupSubmit(values: GroupAssignmentFormValues) {
    if (selectedPlacementIds.length === 0) {
      setMutationError('Select at least one placed student for group assignment.');
      return;
    }
    setMutationError(null);
    setMutationSuccess(null);
    try {
      const result = await assignStudentsGroupToSupervisor({
        placementIds: selectedPlacementIds,
        supervisorId: values.supervisorId,
        technicalArea: values.technicalArea.trim() || null,
      });
      setMutationSuccess(
        `Assigned ${result.assignedCount} student(s) as group ${result.groupBatchKey} to ${result.supervisorName}.`
      );
      setSelectedPlacementIds([]);
      groupForm.reset({ supervisorId: '', technicalArea: '' });
      refreshAll();
    } catch (error: unknown) {
      setMutationError(
        error instanceof Error ? error.message : 'Group assignment failed.'
      );
    }
  }

  async function onReassignSubmit(values: ReassignSupervisorFormValues) {
    if (!reassignTarget) return;
    setMutationError(null);
    setMutationSuccess(null);
    try {
      const result = await reassignStudentSupervisor(reassignTarget.placementId, {
        supervisorId: values.supervisorId,
        technicalArea: values.technicalArea.trim() || null,
        reassignmentReason: values.reassignmentReason.trim() || null,
      });
      setMutationSuccess(
        `Reassigned ${result.currentAssignment.studentName} from ${result.previousAssignment.supervisorName} to ${result.currentAssignment.supervisorName}. Historical supervision records were preserved.`
      );
      setReassignTarget(null);
      refreshAll();
    } catch (error: unknown) {
      setMutationError(
        error instanceof Error ? error.message : 'Unable to reassign student.'
      );
    }
  }

  function applySearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPage(1);
    setHistoryPage(1);
    setSearchFilter(searchInput.trim());
  }

  function clearFilters() {
    setSearchInput('');
    setSearchFilter('');
    setSupervisorFilter('ALL');
    setPage(1);
    setHistoryPage(1);
  }

  const hasFilters = Boolean(searchFilter) || supervisorFilter !== 'ALL';
  const summary = currentData?.summary;

  return (
    <RoleGuard
      allowedRoles={['COMPANY_REP']}
      fallback={
        <div className="rounded-xl border border-border bg-card p-6 text-sm text-destructive">
          Access restricted. Company Representative privileges are required.
        </div>
      }
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <BackLink href="/company-rep" label="dashboard" />
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              Student&ndash;Supervisor Assignments
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Assign officially placed interns individually or in groups to
              active industry supervisors, manage reassignments, and review
              assignment history.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/company-rep/students"
              className={buttonVariants({ variant: 'outline', size: 'sm' })}
            >
              Placed students
            </Link>
            <Link
              href="/company-rep/supervisors"
              className={buttonVariants({ variant: 'outline', size: 'sm' })}
            >
              Manage supervisors
            </Link>
          </div>
        </div>

        <section
          aria-label="Assignment metrics"
          className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
        >
          <SummaryCard
            title="Active assignments"
            value={summary?.totalActive}
            isLoading={isCurrentLoading}
          />
          <SummaryCard
            title="Unassigned interns"
            value={summary?.unassignedPlacementsCount}
            isLoading={isCurrentLoading}
          />
          <SummaryCard
            title="Eligible supervisors"
            value={summary?.eligibleSupervisorsCount}
            isLoading={isCurrentLoading}
          />
          <SummaryCard
            title="Historical reassignments"
            value={summary?.totalEnded}
            isLoading={isCurrentLoading}
          />
        </section>

        {mutationError && (
          <Alert variant="error" title="Assignment action failed">
            {mutationError}
          </Alert>
        )}
        {mutationSuccess && (
          <Alert variant="success" title="Assignment updated">
            {mutationSuccess}
          </Alert>
        )}

        <div className="flex flex-wrap gap-2 border-b border-border pb-3">
          {(
            [
              {
                key: 'ASSIGN',
                label: `Assign & Group Assign (${unassignedPlacements.length})`,
              },
              {
                key: 'CURRENT',
                label: `Current Assignments (${summary?.totalActive ?? 0})`,
              },
              {
                key: 'HISTORY',
                label: 'Assignment History',
              },
            ] as const
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={cn(
                'rounded-lg px-4 py-2 text-sm font-medium transition-colors',
                activeTab === tab.key
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-muted/50 text-muted-foreground hover:bg-muted hover:text-foreground'
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {activeTab === 'ASSIGN' ? (
          <div className="space-y-6">
            {eligibleSupervisorOptions.length === 0 && !isSupervisorsLoading && (
              <Alert
                variant="warning"
                title="No eligible active supervisors available"
              >
                <p>
                  Register or reactivate an industry supervisor before assigning
                  students.
                </p>
                <Link
                  href="/company-rep/register"
                  className={buttonVariants({
                    variant: 'outline',
                    size: 'sm',
                    className: 'mt-3',
                  })}
                >
                  Register supervisor
                </Link>
              </Alert>
            )}

            {selectedPlacementIds.length > 0 &&
              eligibleSupervisorOptions.length > 0 && (
                <section className="rounded-xl border border-primary/40 bg-card p-5 shadow-sm space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="text-base font-semibold text-foreground">
                        Group Assignment ({selectedPlacementIds.length} intern
                        {selectedPlacementIds.length === 1 ? '' : 's'} selected)
                      </h2>
                      <p className="text-xs text-muted-foreground">
                        All selected students will be validated together and
                        assigned transactionally to one active supervisor.
                      </p>
                    </div>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => setSelectedPlacementIds([])}
                    >
                      Clear selection
                    </Button>
                  </div>

                  <form
                    onSubmit={groupForm.handleSubmit(onGroupSubmit)}
                    noValidate
                    className="grid items-end gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]"
                  >
                    <Select
                      label="Industry supervisor"
                      required
                      placeholder="Select active supervisor"
                      options={eligibleSupervisorOptions}
                      error={groupForm.formState.errors.supervisorId?.message}
                      {...groupForm.register('supervisorId')}
                    />
                    <Input
                      label="Shared technical area / team (optional)"
                      placeholder="e.g. Backend Engineering"
                      error={groupForm.formState.errors.technicalArea?.message}
                      {...groupForm.register('technicalArea')}
                    />
                    <Button
                      type="submit"
                      isLoading={groupForm.formState.isSubmitting}
                    >
                      Assign selected group
                    </Button>
                  </form>
                </section>
              )}

            {placementsError ? (
              <Alert variant="error" title="Could not load placed students">
                {placementsError}
              </Alert>
            ) : isPlacementsLoading ? (
              <PageLoader message="Loading unassigned placements..." />
            ) : unassignedPlacements.length === 0 ? (
              <Card>
                <CardContent>
                  <EmptyState
                    title="All placed students have active supervisors"
                    description="Any newly placed interns awaiting a company supervisor will appear here for individual or group assignment."
                    action={
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setActiveTab('CURRENT')}
                      >
                        View current assignments
                      </Button>
                    }
                  />
                </CardContent>
              </Card>
            ) : (
              <div className="overflow-x-auto rounded-xl border border-border bg-card shadow-sm">
                <table className="w-full min-w-[820px] text-left text-sm">
                  <thead className="border-b border-border bg-muted/40 text-muted-foreground">
                    <tr>
                      <th scope="col" className="w-10 px-4 py-3">
                        <input
                          type="checkbox"
                          aria-label="Select all unassigned students"
                          checked={
                            unassignedPlacements.length > 0 &&
                            selectedPlacementIds.length ===
                              unassignedPlacements.length
                          }
                          onChange={toggleSelectAllUnassigned}
                          className="h-4 w-4 rounded border-border accent-primary"
                        />
                      </th>
                      <th scope="col" className="px-4 py-3 font-medium">
                        Student
                      </th>
                      <th scope="col" className="px-4 py-3 font-medium">
                        Technical area
                      </th>
                      <th scope="col" className="px-4 py-3 font-medium">
                        Academic year
                      </th>
                      <th scope="col" className="px-4 py-3 font-medium">
                        Placement status
                      </th>
                      <th scope="col" className="px-4 py-3 font-medium">
                        Action
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {unassignedPlacements.map((placement) => (
                      <tr key={placement.id} className="hover:bg-muted/20">
                        <td className="px-4 py-3">
                          <input
                            type="checkbox"
                            aria-label={`Select ${placement.student.fullName}`}
                            checked={selectedPlacementIds.includes(
                              placement.id
                            )}
                            onChange={() =>
                              togglePlacementSelection(placement.id)
                            }
                            className="h-4 w-4 rounded border-border accent-primary"
                          />
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-medium text-foreground">
                            {placement.student.fullName}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {placement.student.studentId ?? 'ID pending'}
                          </p>
                        </td>
                        <td className="px-4 py-3 text-muted-foreground">
                          {placement.assignedTechnicalArea}
                        </td>
                        <td className="px-4 py-3 text-muted-foreground">
                          {placement.academicYear}
                        </td>
                        <td className="px-4 py-3">
                          <Badge
                            variant={placementStatusVariant(placement.status)}
                          >
                            {formatEnum(placement.status)}
                          </Badge>
                        </td>
                        <td className="px-4 py-3">
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={eligibleSupervisorOptions.length === 0}
                            onClick={() => openIndividualModal(placement)}
                          >
                            Assign supervisor
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            <form
              onSubmit={applySearch}
              className="grid items-end gap-4 rounded-xl border border-border bg-card p-4 sm:grid-cols-[minmax(0,1.2fr)_minmax(220px,0.8fr)_auto_auto]"
            >
              <Input
                label="Search student, supervisor, or technical area"
                placeholder="Search by student name, ID, or supervisor"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
              />
              <Select
                label="Filter by supervisor"
                options={filterSupervisorOptions}
                value={supervisorFilter}
                onChange={(e) => {
                  setSupervisorFilter(e.target.value);
                  setPage(1);
                  setHistoryPage(1);
                }}
              />
              <Button type="submit" variant="outline">
                Search
              </Button>
              {hasFilters && (
                <Button type="button" variant="ghost" onClick={clearFilters}>
                  Clear
                </Button>
              )}
            </form>

            {activeTab === 'CURRENT' ? (
              currentError ? (
                <Alert variant="error" title="Could not load assignments">
                  {currentError}
                </Alert>
              ) : isCurrentLoading ? (
                <PageLoader message="Loading active assignments..." />
              ) : !currentData || currentData.items.length === 0 ? (
                <Card>
                  <CardContent>
                    <EmptyState
                      title="No active student-supervisor assignments"
                      description="Use the Assign & Group Assign tab to pair placed students with active supervisors."
                    />
                  </CardContent>
                </Card>
              ) : (
                <>
                  <div className="overflow-x-auto rounded-xl border border-border bg-card shadow-sm">
                    <table className="w-full min-w-[980px] text-left text-sm">
                      <thead className="border-b border-border bg-muted/40 text-muted-foreground">
                        <tr>
                          <th scope="col" className="px-4 py-3 font-medium">
                            Student
                          </th>
                          <th scope="col" className="px-4 py-3 font-medium">
                            Supervisor &amp; role
                          </th>
                          <th scope="col" className="px-4 py-3 font-medium">
                            Technical area
                          </th>
                          <th scope="col" className="px-4 py-3 font-medium">
                            Assigned date
                          </th>
                          <th scope="col" className="px-4 py-3 font-medium">
                            Status
                          </th>
                          <th scope="col" className="px-4 py-3 font-medium">
                            Actions
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {currentData.items.map((item) => (
                          <tr key={item.id} className="hover:bg-muted/20">
                            <td className="px-4 py-3">
                              <p className="font-medium text-foreground">
                                {item.studentName}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                {item.studentIdentifier ?? 'ID pending'} &bull;{' '}
                                {item.academicYear}
                              </p>
                            </td>
                            <td className="px-4 py-3">
                              <p className="font-medium text-foreground">
                                {item.supervisorName}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                {item.supervisorTechnicalPosition ?? 'Supervisor'}
                                {item.supervisorDepartment
                                  ? ` · ${item.supervisorDepartment}`
                                  : ''}
                              </p>
                            </td>
                            <td className="px-4 py-3 text-muted-foreground">
                              {item.technicalArea ?? 'General'}
                            </td>
                            <td className="px-4 py-3 text-muted-foreground">
                              {formatDate(item.assignedAt)}
                            </td>
                            <td className="px-4 py-3">
                              <Badge variant="success">
                                {formatEnum(item.status)}
                              </Badge>
                            </td>
                            <td className="px-4 py-3">
                              <div className="flex flex-wrap gap-2">
                                <Button
                                  size="sm"
                                  variant="outline"
                                  disabled={
                                    eligibleSupervisorOptions.filter(
                                      (opt) => opt.value !== item.supervisorId
                                    ).length === 0
                                  }
                                  onClick={() => openReassignModal(item)}
                                >
                                  Reassign
                                </Button>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  isLoading={isLoadingStudentHistory}
                                  onClick={() =>
                                    void openStudentHistoryModal(item)
                                  }
                                >
                                  History
                                </Button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {currentData.pagination.totalPages > 1 && (
                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                      <span>
                        Page {currentData.pagination.page} of{' '}
                        {currentData.pagination.totalPages}
                      </span>
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={!currentData.pagination.hasPrevPage}
                          onClick={() => setPage((p) => Math.max(1, p - 1))}
                        >
                          Previous
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={!currentData.pagination.hasNextPage}
                          onClick={() => setPage((p) => p + 1)}
                        >
                          Next
                        </Button>
                      </div>
                    </div>
                  )}
                </>
              )
            ) : historyError ? (
              <Alert variant="error" title="Could not load assignment history">
                {historyError}
              </Alert>
            ) : isHistoryLoading ? (
              <PageLoader message="Loading assignment history..." />
            ) : !historyData || historyData.items.length === 0 ? (
              <Card>
                <CardContent>
                  <EmptyState
                    title="No assignment history yet"
                    description="Initial assignments and subsequent supervisor reassignments will be preserved here."
                  />
                </CardContent>
              </Card>
            ) : (
              <>
                <div className="overflow-x-auto rounded-xl border border-border bg-card shadow-sm">
                  <table className="w-full min-w-[980px] text-left text-sm">
                    <thead className="border-b border-border bg-muted/40 text-muted-foreground">
                      <tr>
                        <th scope="col" className="px-4 py-3 font-medium">
                          Student
                        </th>
                        <th scope="col" className="px-4 py-3 font-medium">
                          Supervisor
                        </th>
                        <th scope="col" className="px-4 py-3 font-medium">
                          Technical area
                        </th>
                        <th scope="col" className="px-4 py-3 font-medium">
                          Status
                        </th>
                        <th scope="col" className="px-4 py-3 font-medium">
                          Assigned &rarr; Ended
                        </th>
                        <th scope="col" className="px-4 py-3 font-medium">
                          Reason / batch
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {historyData.items.map((item) => (
                        <tr key={item.id} className="hover:bg-muted/20">
                          <td className="px-4 py-3">
                            <p className="font-medium text-foreground">
                              {item.studentName}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {item.studentIdentifier ?? 'ID pending'}
                            </p>
                          </td>
                          <td className="px-4 py-3">
                            <p className="font-medium text-foreground">
                              {item.supervisorName}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {item.supervisorTechnicalPosition ?? 'Supervisor'}
                            </p>
                          </td>
                          <td className="px-4 py-3 text-muted-foreground">
                            {item.technicalArea ?? 'General'}
                          </td>
                          <td className="px-4 py-3">
                            <Badge
                              variant={
                                item.status === 'ACTIVE'
                                  ? 'success'
                                  : 'secondary'
                              }
                            >
                              {formatEnum(item.status)}
                            </Badge>
                          </td>
                          <td className="px-4 py-3 text-xs text-muted-foreground">
                            {formatDate(item.assignedAt)}
                            {item.endedAt
                              ? ` → ${formatDate(item.endedAt)}`
                              : ' → Present'}
                          </td>
                          <td className="px-4 py-3 text-xs text-muted-foreground">
                            {item.reassignmentReason ||
                              (item.groupBatchKey
                                ? `Group batch ${item.groupBatchKey}`
                                : 'Initial assignment')}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {historyData.pagination.totalPages > 1 && (
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>
                      Page {historyData.pagination.page} of{' '}
                      {historyData.pagination.totalPages}
                    </span>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={!historyData.pagination.hasPrevPage}
                        onClick={() =>
                          setHistoryPage((p) => Math.max(1, p - 1))
                        }
                      >
                        Previous
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={!historyData.pagination.hasNextPage}
                        onClick={() => setHistoryPage((p) => p + 1)}
                      >
                        Next
                      </Button>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* Individual Assignment Modal */}
        {individualTarget && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="individual-assign-title"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          >
            <div className="w-full max-w-lg rounded-xl border border-border bg-card p-6 shadow-xl space-y-4">
              <div className="flex items-start justify-between gap-3 border-b border-border pb-3">
                <div>
                  <h2
                    id="individual-assign-title"
                    className="text-lg font-semibold text-foreground"
                  >
                    Assign Industry Supervisor
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    Student: {individualTarget.student.fullName} (
                    {individualTarget.student.studentId ?? 'ID pending'})
                  </p>
                </div>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setIndividualTarget(null)}
                >
                  Cancel
                </Button>
              </div>

              <form
                onSubmit={individualForm.handleSubmit(onIndividualSubmit)}
                noValidate
                className="space-y-4"
              >
                <Select
                  label="Active industry supervisor"
                  required
                  options={eligibleSupervisorOptions}
                  error={individualForm.formState.errors.supervisorId?.message}
                  {...individualForm.register('supervisorId')}
                />
                <Input
                  label="Assigned technical area / team (optional)"
                  placeholder="e.g. Platform Engineering"
                  error={individualForm.formState.errors.technicalArea?.message}
                  {...individualForm.register('technicalArea')}
                />
                <div className="flex justify-end gap-2 pt-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setIndividualTarget(null)}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    isLoading={individualForm.formState.isSubmitting}
                  >
                    Confirm assignment
                  </Button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Reassignment Modal */}
        {reassignTarget && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="reassign-modal-title"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          >
            <div className="w-full max-w-lg rounded-xl border border-border bg-card p-6 shadow-xl space-y-4">
              <div className="flex items-start justify-between gap-3 border-b border-border pb-3">
                <div>
                  <h2
                    id="reassign-modal-title"
                    className="text-lg font-semibold text-foreground"
                  >
                    Reassign Industry Supervisor
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    {reassignTarget.studentName} &bull; Currently supervised by{' '}
                    {reassignTarget.supervisorName}
                  </p>
                </div>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setReassignTarget(null)}
                >
                  Cancel
                </Button>
              </div>

              <Alert variant="info" title="History preservation">
                Ending the current assignment preserves all previous supervision
                records, tasks, attendance logs, and evaluation history.
              </Alert>

              <form
                onSubmit={reassignForm.handleSubmit(onReassignSubmit)}
                noValidate
                className="space-y-4"
              >
                <Select
                  label="Replacement active supervisor"
                  required
                  options={eligibleSupervisorOptions.filter(
                    (opt) => opt.value !== reassignTarget.supervisorId
                  )}
                  error={reassignForm.formState.errors.supervisorId?.message}
                  {...reassignForm.register('supervisorId')}
                />
                <Input
                  label="Technical area (optional)"
                  placeholder="e.g. Cloud Infrastructure"
                  error={reassignForm.formState.errors.technicalArea?.message}
                  {...reassignForm.register('technicalArea')}
                />
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="reassignment-reason"
                    className="text-sm font-medium text-foreground"
                  >
                    Reason for reassignment (optional)
                  </label>
                  <textarea
                    id="reassignment-reason"
                    rows={3}
                    placeholder="e.g. Workload rebalancing or team shift"
                    className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:border-transparent focus:outline-none focus:ring-2 focus:ring-ring"
                    {...reassignForm.register('reassignmentReason')}
                  />
                  {reassignForm.formState.errors.reassignmentReason
                    ?.message && (
                    <p className="text-xs text-destructive" role="alert">
                      {
                        reassignForm.formState.errors.reassignmentReason
                          .message
                      }
                    </p>
                  )}
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setReassignTarget(null)}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    isLoading={reassignForm.formState.isSubmitting}
                  >
                    Confirm reassignment
                  </Button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Per-Student Assignment History Modal */}
        {historyModalData && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="student-history-title"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          >
            <div className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-border bg-card p-6 shadow-xl space-y-4">
              <div className="flex items-start justify-between gap-3 border-b border-border pb-3">
                <div>
                  <h2
                    id="student-history-title"
                    className="text-lg font-semibold text-foreground"
                  >
                    Supervisor Assignment History &mdash;{' '}
                    {historyModalData.studentName}
                  </h2>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setHistoryModalData(null)}
                >
                  Close
                </Button>
              </div>

              {historyModalData.records.map((placementGroup) => (
                <div
                  key={placementGroup.placementId}
                  className="space-y-3 rounded-lg border border-border p-4"
                >
                  <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                    Cycle {placementGroup.academicYear} &bull;{' '}
                    {placementGroup.history.length} assignment record(s)
                  </p>
                  <div className="space-y-2">
                    {placementGroup.history.map((entry) => (
                      <div
                        key={entry.id}
                        className="flex flex-wrap items-start justify-between gap-2 rounded-md border border-border/70 bg-muted/20 p-3 text-sm"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-foreground">
                              {entry.supervisorName}
                            </span>
                            <Badge
                              variant={
                                entry.status === 'ACTIVE'
                                  ? 'success'
                                  : 'secondary'
                              }
                            >
                              {formatEnum(entry.status)}
                            </Badge>
                          </div>
                          <p className="mt-1 text-xs text-muted-foreground">
                            {entry.supervisorTechnicalPosition ?? 'Supervisor'}{' '}
                            &bull; Area: {entry.technicalArea ?? 'General'}
                          </p>
                          {entry.reassignmentReason && (
                            <p className="mt-1 text-xs text-muted-foreground">
                              Note: {entry.reassignmentReason}
                            </p>
                          )}
                        </div>
                        <div className="text-right text-xs text-muted-foreground">
                          <p>Assigned: {formatDate(entry.assignedAt)}</p>
                          {entry.endedAt && (
                            <p>Ended: {formatDate(entry.endedAt)}</p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </RoleGuard>
  );
}
