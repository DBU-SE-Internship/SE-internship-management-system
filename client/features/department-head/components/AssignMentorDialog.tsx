'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { Alert } from '@/components/feedback/alert';
import { EmptyState } from '@/components/feedback/empty-state';
import { LoadingSpinner } from '@/components/feedback/loading-spinner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  assignMentorToStudent,
  reassignMentorForStudent,
} from '../api/student-management.api';
import { useAvailableMentors } from '../hooks/useStudentManagement';
import type { DepartmentHeadStudent } from '../types/student-management.types';

interface AssignMentorDialogProps {
  student: DepartmentHeadStudent;
  mode?: 'assign' | 'reassign';
  onClose: () => void;
  onAssigned: () => void;
}

function availabilityLabel(status: string): string {
  return status === 'NO_LIMIT' ? 'No limit' : 'Available';
}

export function AssignMentorDialog({
  student,
  mode = 'assign',
  onClose,
  onAssigned,
}: AssignMentorDialogProps) {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [selectedMentorId, setSelectedMentorId] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [mutationError, setMutationError] = useState<string | null>(null);
  const { mentors, pagination, isLoading, errorMessage, refresh } =
    useAvailableMentors(search, page, true);
  const selectableMentors = mentors.filter(
    (mentor) =>
      mode !== 'reassign' || mentor.mentorId !== student.assignedMentor?.id
  );
  const selectedMentor = selectableMentors.find(
    (mentor) => mentor.mentorId === selectedMentorId
  );

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape' && !isSubmitting) onClose();
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isSubmitting, onClose]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedMentorId) {
      setMutationError('Select an available mentor to continue.');
      return;
    }

    setMutationError(null);
    setIsSubmitting(true);
    try {
      if (mode === 'reassign') {
        await reassignMentorForStudent(student.studentId, selectedMentorId);
      } else {
        await assignMentorToStudent(student.studentId, selectedMentorId);
      }
      onAssigned();
    } catch (error: unknown) {
      setMutationError(
        error instanceof Error ? error.message : 'Unable to assign this mentor.'
      );
      refresh();
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="assign-mentor-title"
      onClick={(event) => {
        if (event.target === event.currentTarget && !isSubmitting) onClose();
      }}
    >
      <form
        onSubmit={(event) => void handleSubmit(event)}
        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-border bg-background shadow-xl"
      >
        <div className="flex items-start justify-between gap-4 border-b border-border p-5 sm:p-6">
          <div>
            <h2 id="assign-mentor-title" className="text-xl font-semibold text-foreground">
              {mode === 'reassign'
                ? 'Change academic mentor'
                : 'Assign an academic mentor'}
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
            <Alert
              variant="error"
              title={mode === 'reassign' ? 'Reassignment failed' : 'Assignment failed'}
            >
              {mutationError}
            </Alert>
          )}

          <Input
            label="Search available mentors"
            placeholder="Search by name or staff ID"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
              setSelectedMentorId('');
            }}
          />

          {errorMessage ? (
            <Alert variant="error" title="Could not load available mentors">
              <p>{errorMessage}</p>
              <Button
                type="button"
                className="mt-3"
                size="sm"
                variant="outline"
                onClick={refresh}
              >
                Retry
              </Button>
            </Alert>
          ) : isLoading ? (
            <div className="flex min-h-32 items-center justify-center">
              <LoadingSpinner label="Loading available mentors" />
            </div>
          ) : selectableMentors.length === 0 ? (
            <EmptyState
              title={
                mode === 'reassign'
                  ? 'No other available mentors'
                  : 'No available mentors'
              }
              description={
                mode === 'reassign'
                  ? 'No other active mentors match this search or have capacity for another student.'
                  : 'No active mentors match this search or have capacity for another student.'
              }
            />
          ) : (
            <div className="max-h-80 space-y-2 overflow-y-auto">
              {selectableMentors.map((mentor) => (
                <button
                  key={mentor.mentorId}
                  type="button"
                  aria-pressed={selectedMentorId === mentor.mentorId}
                  onClick={() => {
                    setSelectedMentorId(mentor.mentorId);
                    setMutationError(null);
                  }}
                  className={[
                    'w-full rounded-lg border p-4 text-left transition-colors',
                    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    selectedMentorId === mentor.mentorId
                      ? 'border-primary bg-primary-light'
                      : 'border-border hover:bg-accent',
                  ].join(' ')}
                >
                  <span className="flex flex-wrap items-start justify-between gap-3">
                    <span>
                      <span className="block font-medium text-foreground">
                        {mentor.fullName}
                      </span>
                      <span className="mt-1 block text-xs text-muted-foreground">
                        Staff ID: {mentor.staffId}
                      </span>
                    </span>
                    <Badge variant="success">
                      {availabilityLabel(mentor.availabilityStatus)}
                    </Badge>
                  </span>
                  <span className="mt-3 grid gap-2 text-xs text-muted-foreground sm:grid-cols-3">
                    <span>
                      Current workload: {mentor.currentlyAssignedStudents}
                    </span>
                    <span>
                      Capacity: {mentor.workloadCapacity ?? 'No limit'}
                    </span>
                    <span>
                      Remaining:{' '}
                      {mentor.remainingCapacity === null
                        ? 'No limit'
                        : mentor.remainingCapacity}
                    </span>
                  </span>
                </button>
              ))}
            </div>
          )}

          {!isLoading && !errorMessage && pagination && pagination.totalPages > 1 && (
            <div className="flex items-center justify-between gap-3">
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={!pagination.hasPrevPage}
                onClick={() => {
                  setSelectedMentorId('');
                  setPage((current) => current - 1);
                }}
              >
                Previous mentors
              </Button>
              <span className="text-xs text-muted-foreground">
                Page {pagination.page} of {pagination.totalPages}
              </span>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={!pagination.hasNextPage}
                onClick={() => {
                  setSelectedMentorId('');
                  setPage((current) => current + 1);
                }}
              >
                More mentors
              </Button>
            </div>
          )}
        </div>

        <div className="flex flex-col-reverse justify-end gap-2 border-t border-border p-5 sm:flex-row sm:p-6">
          <Button
            type="button"
            variant="outline"
            disabled={isSubmitting}
            onClick={onClose}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            isLoading={isSubmitting}
            disabled={!selectedMentor || isLoading}
          >
            {mode === 'reassign' ? 'Confirm mentor change' : 'Confirm assignment'}
          </Button>
        </div>
      </form>
    </div>
  );
}
