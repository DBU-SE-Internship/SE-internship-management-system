'use client';

import { useEffect, useState } from 'react';
import { Alert } from '@/components/feedback/alert';
import { EmptyState } from '@/components/feedback/empty-state';
import { LoadingSpinner } from '@/components/feedback/loading-spinner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  assignStudentPlacement,
  fetchStudentPlacementOptions,
  unassignStudentPlacement,
} from '../api/student-management.api';
import type {
  DepartmentHeadStudent,
  StudentPlacementCapacityOption,
} from '../types/student-management.types';

export type PlacementAdjustmentMode = 'change' | 'assign' | 'unassign';

interface PlacementAdjustmentDialogProps {
  student: DepartmentHeadStudent;
  mode: PlacementAdjustmentMode;
  onClose: () => void;
  onComplete: (message: string) => void;
}

type OptionsState =
  | { status: 'loading' }
  | { status: 'success'; options: StudentPlacementCapacityOption[] }
  | { status: 'error'; message: string };

function isAllocated(student: DepartmentHeadStudent): boolean {
  return (
    student.placement?.status === 'ASSIGNED' ||
    student.placement?.status === 'ACTIVE'
  );
}

function currentAssignmentLabel(student: DepartmentHeadStudent): string {
  if (!student.placement) return 'Not allocated';
  return `${student.placement.companyName} — ${
    student.placement.internshipTitle ?? 'Internship title unavailable'
  }`;
}

export function PlacementAdjustmentDialog({
  student,
  mode,
  onClose,
  onComplete,
}: PlacementAdjustmentDialogProps) {
  const [optionsState, setOptionsState] = useState<OptionsState>({
    status: 'loading',
  });
  const [selectedCapacityId, setSelectedCapacityId] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [mutationError, setMutationError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const options = optionsState.status === 'success' ? optionsState.options : [];
  const selectedOption = options.find(
    (option) => option.capacityId === selectedCapacityId
  );
  const title =
    mode === 'change'
      ? 'Change assigned internship'
      : mode === 'unassign'
        ? 'Unassign student'
        : 'Assign internship';

  useEffect(() => {
    if (mode === 'unassign') return;
    let active = true;
    void fetchStudentPlacementOptions(student.studentId)
      .then((items) => {
        if (active) setOptionsState({ status: 'success', options: items });
      })
      .catch((error: unknown) => {
        if (!active) return;
        setOptionsState({
          status: 'error',
          message:
            error instanceof Error
              ? error.message
              : 'Unable to load available internships.',
        });
      });
    return () => {
      active = false;
    };
  }, [mode, reloadKey, student.studentId]);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape' && !isSubmitting) onClose();
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isSubmitting, onClose]);

  async function handleSubmit() {
    setMutationError(null);
    setIsSubmitting(true);
    try {
      if (mode === 'unassign') {
        await unassignStudentPlacement(student.studentId);
        onComplete(
          `${student.fullName} was unassigned. The internship capacity has been released.`
        );
        return;
      }
      if (!selectedCapacityId || !selectedOption) {
        setMutationError('Select an available internship before continuing.');
        return;
      }
      await assignStudentPlacement(student.studentId, selectedCapacityId);
      onComplete(
        `${student.fullName} was assigned to ${selectedOption.companyName} — ${selectedOption.title}.`
      );
    } catch (error: unknown) {
      setMutationError(
        error instanceof Error
          ? error.message
          : 'Unable to update this internship placement.'
      );
      if (mode !== 'unassign') setOptionsState({ status: 'loading' });
      setReloadKey((current) => current + 1);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="placement-adjustment-title"
      onClick={(event) => {
        if (event.target === event.currentTarget && !isSubmitting) onClose();
      }}
    >
      <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-xl border border-border bg-background shadow-xl">
        <div className="flex items-start justify-between gap-4 border-b border-border p-5 sm:p-6">
          <div>
            <h2
              id="placement-adjustment-title"
              className="text-xl font-semibold text-foreground"
            >
              {title}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {student.fullName} · {student.studentId}
            </p>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={isSubmitting}
            aria-label="Close dialog"
            onClick={onClose}
          >
            Close
          </Button>
        </div>

        <div className="space-y-4 p-5 sm:p-6">
          {mutationError && (
            <Alert variant="error" title="Placement adjustment failed">
              {mutationError}
            </Alert>
          )}

          {mode === 'unassign' ? (
            <>
              <div className="rounded-lg border border-border bg-card p-4">
                <p className="text-xs font-medium text-muted-foreground">
                  Current internship
                </p>
                <p className="mt-1 font-medium text-foreground">
                  {currentAssignmentLabel(student)}
                </p>
                <p className="mt-3 text-sm text-muted-foreground">
                  Confirming will terminate this assignment, preserve its
                  placement record, and release one internship slot.
                </p>
              </div>
              <Button
                type="button"
                variant="destructive"
                disabled={isSubmitting || !isAllocated(student)}
                onClick={() => void handleSubmit()}
              >
                {isSubmitting ? 'Unassigning...' : 'Confirm unassignment'}
              </Button>
            </>
          ) : (
            <>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-lg border border-border bg-card p-4">
                  <p className="text-xs font-medium text-muted-foreground">
                    Current assignment
                  </p>
                  <p className="mt-1 font-medium text-foreground">
                    {!student.placement
                      ? 'No previous placement'
                      : isAllocated(student)
                        ? currentAssignmentLabel(student)
                        : 'Unassigned'}
                  </p>
                </div>
                <div className="rounded-lg border border-border bg-card p-4">
                  <p className="text-xs font-medium text-muted-foreground">
                    Proposed assignment
                  </p>
                  <p className="mt-1 font-medium text-foreground">
                    {selectedOption
                      ? `${selectedOption.companyName} — ${selectedOption.title} (${selectedOption.academicYear})`
                      : 'Select an internship below'}
                  </p>
                </div>
              </div>

              {optionsState.status === 'error' ? (
                <Alert variant="error" title="Could not load available internships">
                  <p>{optionsState.message}</p>
                  <Button
                    type="button"
                    className="mt-3"
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setOptionsState({ status: 'loading' });
                      setReloadKey((current) => current + 1);
                    }}
                  >
                    Retry
                  </Button>
                </Alert>
              ) : optionsState.status === 'loading' ? (
                <div className="flex min-h-32 items-center justify-center">
                  <LoadingSpinner label="Loading available internships" />
                </div>
              ) : options.length === 0 ? (
                <EmptyState
                  title="No internships with remaining capacity"
                  description={
                    student.placement
                      ? `There are no approved internships with open places for academic year ${student.placement.academicYear}.`
                      : 'There are no approved internships with open places.'
                  }
                />
              ) : (
                <div className="max-h-80 space-y-2 overflow-y-auto">
                  {options.map((option) => (
                    <button
                      key={option.capacityId}
                      type="button"
                      aria-pressed={selectedCapacityId === option.capacityId}
                      onClick={() => {
                        setSelectedCapacityId(option.capacityId);
                        setMutationError(null);
                      }}
                      className={[
                        'w-full rounded-lg border p-4 text-left transition-colors',
                        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                        selectedCapacityId === option.capacityId
                          ? 'border-primary bg-primary-light'
                          : 'border-border hover:bg-accent',
                      ].join(' ')}
                    >
                      <span className="flex flex-wrap items-start justify-between gap-3">
                        <span>
                          <span className="block font-medium text-foreground">
                            {option.companyName}
                          </span>
                          <span className="mt-1 block text-sm text-muted-foreground">
                            {option.title} · {option.academicYear}
                          </span>
                        </span>
                        <Badge variant="success">
                          {option.remainingCapacity} places available
                        </Badge>
                      </span>
                      <span className="mt-3 grid gap-2 text-xs text-muted-foreground sm:grid-cols-3">
                        <span>Total capacity: {option.totalCapacity}</span>
                        <span>
                          Currently assigned: {option.currentlyAssignedStudents}
                        </span>
                        <span>Remaining: {option.remainingCapacity}</span>
                      </span>
                    </button>
                  ))}
                </div>
              )}

              {selectedOption && (
                <div className="rounded-lg border border-primary/30 bg-primary-light/30 p-4">
                  <p className="text-sm font-medium text-foreground">
                    Confirm this placement change
                  </p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {isAllocated(student)
                      ? `${currentAssignmentLabel(student)} will be closed and `
                      : ''}
                    {student.fullName} will be assigned to{' '}
                    {selectedOption.companyName} — {selectedOption.title} (
                    {selectedOption.academicYear}).
                  </p>
                </div>
              )}

              <Button
                type="button"
                disabled={isSubmitting || !selectedOption}
                onClick={() => void handleSubmit()}
              >
                {isSubmitting
                  ? 'Saving placement...'
                  : mode === 'change'
                    ? 'Confirm internship change'
                    : 'Confirm internship assignment'}
              </Button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
