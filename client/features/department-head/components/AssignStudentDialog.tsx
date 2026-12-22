'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { Alert } from '@/components/feedback/alert';
import { EmptyState } from '@/components/feedback/empty-state';
import { LoadingSpinner } from '@/components/feedback/loading-spinner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { formatEnum } from '@/lib/utils';
import { assignMentorToStudent } from '../api/student-management.api';
import { useUnassignedStudents } from '../hooks/useStudentManagement';
import type { MentorListItem } from '../types/mentor-management.types';

interface AssignStudentDialogProps {
  mentor: MentorListItem;
  onClose: () => void;
  onAssigned: () => void;
}

export function AssignStudentDialog({
  mentor,
  onClose,
  onAssigned,
}: AssignStudentDialogProps) {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [mutationError, setMutationError] = useState<string | null>(null);
  const { students, pagination, isLoading, errorMessage, refresh } =
    useUnassignedStudents(search, page);
  const selectedStudent = students.find(
    (student) => student.studentId === selectedStudentId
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
    if (!selectedStudent) {
      setMutationError('Select an unassigned student to continue.');
      return;
    }

    setMutationError(null);
    setIsSubmitting(true);
    try {
      await assignMentorToStudent(selectedStudent.studentId, mentor.id);
      onAssigned();
    } catch (error: unknown) {
      setMutationError(
        error instanceof Error ? error.message : 'Unable to assign this student.'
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
      aria-labelledby="assign-student-title"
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
            <h2 id="assign-student-title" className="text-xl font-semibold text-foreground">
              Assign an unassigned student
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {mentor.name} · Staff ID: {mentor.staffId}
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
            <Alert variant="error" title="Assignment failed">
              {mutationError}
            </Alert>
          )}

          <Input
            label="Search unassigned students"
            placeholder="Search by student name or ID"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
              setSelectedStudentId('');
            }}
          />

          {errorMessage ? (
            <Alert variant="error" title="Could not load unassigned students">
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
              <LoadingSpinner label="Loading unassigned students" />
            </div>
          ) : students.length === 0 ? (
            <EmptyState
              title="No unassigned students"
              description="No unassigned students match this search."
            />
          ) : (
            <div className="max-h-80 space-y-2 overflow-y-auto">
              {students.map((student) => (
                <button
                  key={student.id}
                  type="button"
                  aria-pressed={selectedStudentId === student.studentId}
                  onClick={() => {
                    setSelectedStudentId(student.studentId);
                    setMutationError(null);
                  }}
                  className={[
                    'w-full rounded-lg border p-4 text-left transition-colors',
                    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    selectedStudentId === student.studentId
                      ? 'border-primary bg-primary-light'
                      : 'border-border hover:bg-accent',
                  ].join(' ')}
                >
                  <span className="flex flex-wrap items-start justify-between gap-3">
                    <span>
                      <span className="block font-medium text-foreground">
                        {student.fullName}
                      </span>
                      <span className="mt-1 block text-xs text-muted-foreground">
                        Student ID: {student.studentId}
                      </span>
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {formatEnum(student.studentStatus)}
                    </span>
                  </span>
                  <span className="mt-3 block text-xs text-muted-foreground">
                    Year / batch: {student.academicYear || 'Not recorded'}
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
                  setSelectedStudentId('');
                  setPage((current) => current - 1);
                }}
              >
                Previous students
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
                  setSelectedStudentId('');
                  setPage((current) => current + 1);
                }}
              >
                More students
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
            disabled={!selectedStudent || isLoading}
          >
            Assign student
          </Button>
        </div>
      </form>
    </div>
  );
}
