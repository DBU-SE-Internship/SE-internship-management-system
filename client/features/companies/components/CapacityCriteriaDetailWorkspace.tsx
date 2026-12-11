'use client';

import React, { useState, type FormEvent } from 'react';
import { RoleGuard } from '@/components/auth/role-guard';
import { Alert } from '@/components/feedback/alert';
import { PageLoader } from '@/components/feedback/loading-spinner';
import { BackLink } from '@/components/ui/back-link';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { formatDate, formatEnum } from '@/lib/utils';
import {
  resubmitMyCapacity,
  submitMyCapacity,
  updateMyCapacityDraft,
} from '../api/capacity.api';
import { useCompanyCapacityDetail } from '../hooks/useCompanyCapacities';
import { useCapacityCriteria } from '../hooks/useCapacityCriteria';
import { optionalMeaningfulTextField } from '../schemas/validation.helpers';
import type { CapacityStatus } from '../types/capacity.types';
import { AcademicEligibilitySection } from './AcademicEligibilitySection';
import { ModalityAndAllocationSection } from './ModalityAndAllocationSection';
import { QualificationsCriteriaSection } from './QualificationsCriteriaSection';

const resubmitNoteSchema = optionalMeaningfulTextField('Resubmission note', 500);

interface CapacityCriteriaDetailWorkspaceProps {
  capacityId: string;
}

function statusBadgeVariant(
  status: CapacityStatus
): 'success' | 'warning' | 'secondary' | 'outline' {
  if (status === 'APPROVED') return 'success';
  if (status === 'SUBMITTED' || status === 'REVISION_REQUESTED') return 'secondary';
  if (status === 'CLOSED') return 'warning';
  return 'outline';
}

export function CapacityCriteriaDetailWorkspace({
  capacityId,
}: CapacityCriteriaDetailWorkspaceProps) {
  const {
    capacity,
    isLoading: isCapacityLoading,
    errorMessage: capacityError,
    refresh: refreshCapacity,
  } = useCompanyCapacityDetail(capacityId);

  const {
    criteria,
    isLoading: isCriteriaLoading,
    isMutating,
    errorMessage: criteriaError,
    refresh: refreshCriteria,
    saveAcademicEligibility,
    createTechnicalSkill,
    editTechnicalSkill,
    deleteTechnicalSkill,
    createCertification,
    editCertification,
    deleteCertification,
    createPrerequisiteCourse,
    editPrerequisiteCourse,
    deletePrerequisiteCourse,
    saveWorkModality,
    saveAllocationPreference,
  } = useCapacityCriteria(capacityId);

  const [isUpdatingCapacity, setIsUpdatingCapacity] = useState(false);
  const [capacityActionError, setCapacityActionError] = useState<string | null>(null);
  const [capacityActionSuccess, setCapacityActionSuccess] = useState<string | null>(null);

  const [isEditingSlots, setIsEditingSlots] = useState(false);
  const [slotInput, setSlotInput] = useState('');
  const [resubmitNote, setResubmitNote] = useState('');

  const isLoading = isCapacityLoading || isCriteriaLoading;
  const errorMessage = capacityError ?? criteriaError;

  function refreshAll() {
    refreshCapacity();
    refreshCriteria();
  }

  async function handleSaveSlots(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = Number(slotInput);
    if (!Number.isInteger(parsed) || parsed < 1 || parsed > 1000) {
      setCapacityActionError('Total capacity must be a whole integer between 1 and 1000.');
      return;
    }

    setCapacityActionError(null);
    setCapacityActionSuccess(null);
    setIsUpdatingCapacity(true);
    try {
      await updateMyCapacityDraft(capacityId, { totalCapacity: parsed });
      setCapacityActionSuccess(`Total capacity updated to ${parsed} slots.`);
      setIsEditingSlots(false);
      refreshAll();
    } catch (error: unknown) {
      setCapacityActionError(
        error instanceof Error ? error.message : 'Unable to update total capacity.'
      );
    } finally {
      setIsUpdatingCapacity(false);
    }
  }

  async function handleSubmitAnnouncement() {
    setCapacityActionError(null);
    setCapacityActionSuccess(null);
    setIsUpdatingCapacity(true);
    try {
      await submitMyCapacity(capacityId);
      setCapacityActionSuccess(
        'Capacity announcement and selection criteria submitted for Department Head review.'
      );
      refreshAll();
    } catch (error: unknown) {
      setCapacityActionError(
        error instanceof Error ? error.message : 'Unable to submit announcement.'
      );
    } finally {
      setIsUpdatingCapacity(false);
    }
  }

  async function handleResubmitAnnouncement() {
    const parsedNote = resubmitNoteSchema.safeParse(resubmitNote);
    if (!parsedNote.success) {
      setCapacityActionError(
        parsedNote.error.issues[0]?.message ?? 'Invalid resubmission note.'
      );
      return;
    }

    setCapacityActionError(null);
    setCapacityActionSuccess(null);
    setIsUpdatingCapacity(true);
    try {
      await resubmitMyCapacity(capacityId, parsedNote.data);
      setResubmitNote('');
      setCapacityActionSuccess(
        'Revised capacity announcement and criteria resubmitted to Department Head.'
      );
      refreshAll();
    } catch (error: unknown) {
      setCapacityActionError(
        error instanceof Error ? error.message : 'Unable to resubmit announcement.'
      );
    } finally {
      setIsUpdatingCapacity(false);
    }
  }

  return (
    <RoleGuard
      allowedRoles={['COMPANY_REP']}
      fallback={
        <div className="rounded-xl border border-border bg-card p-6 text-sm text-destructive">
          Access restricted. Company Representative privileges are required.
        </div>
      }
    >
      {isLoading ? (
        <PageLoader message="Loading capacity announcement and selection criteria..." />
      ) : errorMessage || !capacity || !criteria ? (
        <div className="space-y-4">
          <BackLink href="/company-rep/capacities" label="capacities" />
          <Alert variant="error" title="Could not load selection criteria">
            <p>{errorMessage ?? 'The requested capacity announcement was not found.'}</p>
            <Button className="mt-3" size="sm" variant="outline" onClick={refreshAll}>
              Retry
            </Button>
          </Alert>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Page Header */}
          <div>
            <BackLink href="/company-rep/capacities" label="capacities" />
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h1 className="text-2xl font-bold tracking-tight text-foreground">
                  {capacity.academicYear} ({formatEnum(capacity.semester)} Semester)
                </h1>
                <p className="mt-1 text-sm text-muted-foreground">
                  Manage announcement slots and define student selection criteria.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant={statusBadgeVariant(capacity.status)}>
                  {formatEnum(capacity.status)}
                </Badge>
                {capacity.status === 'DRAFT' && (
                  <Button
                    size="sm"
                    isLoading={isUpdatingCapacity}
                    onClick={() => void handleSubmitAnnouncement()}
                  >
                    Submit for review
                  </Button>
                )}
              </div>
            </div>
          </div>

          {capacityActionError && (
            <Alert variant="error" title="Announcement update failed">
              {capacityActionError}
            </Alert>
          )}
          {capacityActionSuccess && (
            <Alert variant="success" title="Announcement updated">
              {capacityActionSuccess}
            </Alert>
          )}

          {/* Status & Edit Lock Feedback (#383) */}
          {!criteria.isEditable && (
            <Alert variant="info" title="Selection criteria locked">
              This announcement is currently <strong>{formatEnum(capacity.status)}</strong>.
              Selection criteria cannot be modified unless the Department Head returns the
              announcement for revision.
            </Alert>
          )}

          {capacity.reviewFeedback && (
            <Alert
              variant={
                capacity.status === 'REVISION_REQUESTED' ? 'warning' : 'info'
              }
              title="Department Head review feedback"
            >
              {capacity.reviewFeedback}
            </Alert>
          )}

          {/* Capacity Announcement Summary Section */}
          <section
            aria-labelledby="announcement-summary-heading"
            className="space-y-4 rounded-xl border border-border bg-card p-5 sm:p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2
                id="announcement-summary-heading"
                className="text-lg font-semibold text-foreground"
              >
                Announcement overview
              </h2>
              {criteria.isEditable && !isEditingSlots && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setSlotInput(String(capacity.totalCapacity));
                    setIsEditingSlots(true);
                  }}
                >
                  Edit total slots
                </Button>
              )}
            </div>

            {isEditingSlots ? (
              <form
                onSubmit={handleSaveSlots}
                className="flex flex-wrap items-end gap-3"
              >
                <div className="w-56">
                  <Input
                    label="Total student slots"
                    type="number"
                    min={1}
                    max={1000}
                    required
                    value={slotInput}
                    onChange={(event) => setSlotInput(event.target.value)}
                  />
                </div>
                <Button type="submit" isLoading={isUpdatingCapacity}>
                  Save slots
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsEditingSlots(false)}
                >
                  Cancel
                </Button>
              </form>
            ) : (
              <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                    Academic year
                  </dt>
                  <dd className="mt-1 text-sm text-foreground">
                    {capacity.academicYear}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                    Semester
                  </dt>
                  <dd className="mt-1 text-sm text-foreground">
                    {formatEnum(capacity.semester)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                    Total capacity
                  </dt>
                  <dd className="mt-1 text-sm text-foreground">
                    {capacity.totalCapacity} slots ({capacity.remainingSlots} available)
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                    Submitted at
                  </dt>
                  <dd className="mt-1 text-sm text-foreground">
                    {capacity.submittedAt
                      ? formatDate(capacity.submittedAt)
                      : 'Not submitted'}
                  </dd>
                </div>
              </dl>
            )}

            {capacity.status === 'REVISION_REQUESTED' && (
              <div className="flex flex-wrap items-end gap-3 border-t border-border pt-4">
                <div className="min-w-[260px] flex-1">
                  <Input
                    label="Resubmission note (optional)"
                    placeholder="Summarize the criteria adjustments made for Department Head review"
                    value={resubmitNote}
                    onChange={(event) => setResubmitNote(event.target.value)}
                  />
                </div>
                <Button
                  isLoading={isUpdatingCapacity}
                  onClick={() => void handleResubmitAnnouncement()}
                >
                  Resubmit announcement
                </Button>
              </div>
            )}
          </section>

          {/* #386 Academic Eligibility */}
          <AcademicEligibilitySection
            criteria={criteria}
            isSaving={isMutating}
            onSave={saveAcademicEligibility}
          />

          {/* #388 Work Modality & Allocation Preferences */}
          <ModalityAndAllocationSection
            criteria={criteria}
            isSaving={isMutating}
            onSaveModality={saveWorkModality}
            onSaveAllocation={saveAllocationPreference}
          />

          {/* #387 Technical Skills, Certifications, Prerequisite Courses & History */}
          <QualificationsCriteriaSection
            criteria={criteria}
            isSaving={isMutating}
            onAddSkill={createTechnicalSkill}
            onUpdateSkill={editTechnicalSkill}
            onRemoveSkill={deleteTechnicalSkill}
            onAddCertification={createCertification}
            onUpdateCertification={editCertification}
            onRemoveCertification={deleteCertification}
            onAddCourse={createPrerequisiteCourse}
            onUpdateCourse={editPrerequisiteCourse}
            onRemoveCourse={deletePrerequisiteCourse}
          />
        </div>
      )}
    </RoleGuard>
  );
}
