'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useWatch } from 'react-hook-form';
import { Alert } from '@/components/feedback/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { formatEnum } from '@/lib/utils';
import {
  createAllocationPreferenceFormSchema,
  workModalityFormSchema,
  type AllocationPreferenceFormValues,
  type WorkModalityFormValues,
} from '../schemas/criteria.schema';
import type {
  CapacitySelectionCriteriaDetail,
  PolicyAuthorizationStatus,
  UpdateAllocationPreferencePayload,
  UpdateWorkModalityPayload,
} from '../types/criteria.types';

interface ModalityAndAllocationSectionProps {
  criteria: CapacitySelectionCriteriaDetail;
  isSaving: boolean;
  onSaveModality: (
    payload: UpdateWorkModalityPayload
  ) => Promise<CapacitySelectionCriteriaDetail>;
  onSaveAllocation: (
    payload: UpdateAllocationPreferencePayload
  ) => Promise<CapacitySelectionCriteriaDetail>;
}

const WORK_MODALITY_OPTIONS = [
  {
    value: 'ON_SITE' as const,
    label: 'On-site',
    description: 'Intern works physically at your company office.',
  },
  {
    value: 'HYBRID' as const,
    label: 'Hybrid',
    description: 'Combination of in-office and remote collaboration days.',
  },
  {
    value: 'REMOTE' as const,
    label: 'Remote',
    description: 'Intern completes placement duties fully remotely.',
  },
];

const ALLOCATION_OPTIONS = [
  { value: 'NONE', label: 'Standard open allocation (no reserved gender slots)' },
  {
    value: 'FEMALE_RESERVED_SLOTS',
    label: 'Request female reserved slots (university policy affirmative action)',
  },
];

function policyStatusVariant(
  status: PolicyAuthorizationStatus
): 'success' | 'warning' | 'destructive' | 'outline' {
  if (status === 'APPROVED') return 'success';
  if (status === 'PENDING_APPROVAL') return 'warning';
  if (status === 'REJECTED') return 'destructive';
  return 'outline';
}

export function ModalityAndAllocationSection({
  criteria,
  isSaving,
  onSaveModality,
  onSaveAllocation,
}: ModalityAndAllocationSectionProps) {
  const [modalityError, setModalityError] = useState<string | null>(null);
  const [modalitySuccess, setModalitySuccess] = useState<string | null>(null);
  const [allocationError, setAllocationError] = useState<string | null>(null);
  const [allocationSuccess, setAllocationSuccess] = useState<string | null>(null);

  const modalityForm = useForm<WorkModalityFormValues>({
    resolver: zodResolver(workModalityFormSchema),
    defaultValues: {
      workModality: criteria.workModality ?? 'ON_SITE',
    },
  });

  useEffect(() => {
    modalityForm.reset({
      workModality: criteria.workModality ?? 'ON_SITE',
    });
  }, [criteria.workModality, modalityForm]);

  const allocationSchema = useMemo(
    () => createAllocationPreferenceFormSchema(criteria.totalSlots),
    [criteria.totalSlots]
  );

  const allocationForm = useForm<AllocationPreferenceFormValues>({
    resolver: zodResolver(allocationSchema),
    defaultValues: {
      allocationPreferenceType: criteria.allocationPreference.allocationPreferenceType,
      reservedSlotsCount:
        criteria.allocationPreference.reservedSlotsCount !== null
          ? String(criteria.allocationPreference.reservedSlotsCount)
          : '',
      allocationPolicyCode:
        criteria.allocationPreference.allocationPolicyCode ?? '',
      allocationPolicyJustification:
        criteria.allocationPreference.allocationPolicyJustification ?? '',
    },
  });

  useEffect(() => {
    allocationForm.reset({
      allocationPreferenceType: criteria.allocationPreference.allocationPreferenceType,
      reservedSlotsCount:
        criteria.allocationPreference.reservedSlotsCount !== null
          ? String(criteria.allocationPreference.reservedSlotsCount)
          : '',
      allocationPolicyCode:
        criteria.allocationPreference.allocationPolicyCode ?? '',
      allocationPolicyJustification:
        criteria.allocationPreference.allocationPolicyJustification ?? '',
    });
  }, [criteria.allocationPreference, allocationForm]);

  const selectedModality = useWatch({
    control: modalityForm.control,
    name: 'workModality',
  });
  const selectedAllocationType = useWatch({
    control: allocationForm.control,
    name: 'allocationPreferenceType',
  });

  async function handleModalitySubmit(values: WorkModalityFormValues) {
    setModalityError(null);
    setModalitySuccess(null);
    try {
      await onSaveModality({ workModality: values.workModality });
      setModalitySuccess(`Work modality updated to ${formatEnum(values.workModality)}.`);
    } catch (error: unknown) {
      setModalityError(
        error instanceof Error ? error.message : 'Unable to save work modality.'
      );
    }
  }

  async function handleAllocationSubmit(values: AllocationPreferenceFormValues) {
    setAllocationError(null);
    setAllocationSuccess(null);
    try {
      const isNone = values.allocationPreferenceType === 'NONE';
      await onSaveAllocation({
        allocationPreferenceType: values.allocationPreferenceType,
        reservedSlotsCount: isNone ? null : Number(values.reservedSlotsCount),
        allocationPolicyCode: isNone
          ? null
          : values.allocationPolicyCode.trim(),
        allocationPolicyJustification: isNone
          ? null
          : values.allocationPolicyJustification.trim(),
      });
      setAllocationSuccess(
        isNone
          ? 'Allocation preference reset to standard open allocation.'
          : 'Allocation preference submitted for Department Head university policy authorization.'
      );
    } catch (error: unknown) {
      setAllocationError(
        error instanceof Error
          ? error.message
          : 'Unable to save allocation preference.'
      );
    }
  }

  return (
    <div className="space-y-6">
      {/* Work Modality (#388) */}
      <section
        aria-labelledby="work-modality-heading"
        className="space-y-5 rounded-xl border border-border bg-card p-5 sm:p-6"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2
              id="work-modality-heading"
              className="text-lg font-semibold text-foreground"
            >
              Internship work modality
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Indicate whether the internship is conducted on-site, hybrid, or remote.
            </p>
          </div>
          <Badge variant={criteria.workModality ? 'primary' : 'outline'}>
            {criteria.workModality
              ? formatEnum(criteria.workModality)
              : 'Not configured'}
          </Badge>
        </div>

        {modalityError && (
          <Alert variant="error" title="Could not update work modality">
            {modalityError}
          </Alert>
        )}
        {modalitySuccess && (
          <Alert variant="success" title="Work modality updated">
            {modalitySuccess}
          </Alert>
        )}

        {!criteria.isEditable ? (
          <dl>
            <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Selected modality
            </dt>
            <dd className="mt-1 text-sm text-foreground">
              {criteria.workModality
                ? formatEnum(criteria.workModality)
                : 'Not specified'}
            </dd>
          </dl>
        ) : (
          <form
            onSubmit={modalityForm.handleSubmit(handleModalitySubmit)}
            noValidate
            className="space-y-4"
          >
            <div className="grid gap-4 sm:grid-cols-3">
              {WORK_MODALITY_OPTIONS.map((option) => {
                const isSelected = selectedModality === option.value;
                return (
                  <label
                    key={option.value}
                    className={[
                      'flex cursor-pointer flex-col gap-1 rounded-xl border p-4 transition-colors',
                      isSelected
                        ? 'border-primary bg-primary-light/50'
                        : 'border-border bg-background hover:bg-muted/40',
                    ].join(' ')}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-foreground">
                        {option.label}
                      </span>
                      <input
                        type="radio"
                        value={option.value}
                        disabled={isSaving}
                        className="h-4 w-4 accent-primary"
                        {...modalityForm.register('workModality')}
                      />
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {option.description}
                    </p>
                  </label>
                );
              })}
            </div>
            {modalityForm.formState.errors.workModality && (
              <p className="text-xs text-destructive">
                {modalityForm.formState.errors.workModality.message}
              </p>
            )}

            <div className="flex justify-end gap-3 border-t border-border pt-4">
              <Button type="submit" isLoading={isSaving}>
                Save work modality
              </Button>
            </div>
          </form>
        )}
      </section>

      {/* Policy-Authorized Allocation Preferences (#388) */}
      <section
        aria-labelledby="allocation-preference-heading"
        className="space-y-5 rounded-xl border border-border bg-card p-5 sm:p-6"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2
              id="allocation-preference-heading"
              className="text-lg font-semibold text-foreground"
            >
              Gender-related allocation preferences
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Reserved-slot configurations are permitted only under university affirmative
              action policy and require Department Head authorization.
            </p>
          </div>
          <Badge
            variant={policyStatusVariant(
              criteria.allocationPreference.allocationAuthorizationStatus
            )}
          >
            {formatEnum(
              criteria.allocationPreference.allocationAuthorizationStatus
            )}
          </Badge>
        </div>

        {criteria.allocationPreference.allocationAuthorizationNote && (
          <Alert
            variant={
              criteria.allocationPreference.allocationAuthorizationStatus === 'REJECTED'
                ? 'error'
                : 'info'
            }
            title="Department Head policy review note"
          >
            {criteria.allocationPreference.allocationAuthorizationNote}
          </Alert>
        )}

        {allocationError && (
          <Alert variant="error" title="Could not update allocation preference">
            {allocationError}
          </Alert>
        )}
        {allocationSuccess && (
          <Alert variant="success" title="Allocation preference updated">
            {allocationSuccess}
          </Alert>
        )}

        {!criteria.isEditable ? (
          <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Preference type
              </dt>
              <dd className="mt-1 text-sm text-foreground">
                {formatEnum(criteria.allocationPreference.allocationPreferenceType)}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Reserved slots
              </dt>
              <dd className="mt-1 text-sm text-foreground">
                {criteria.allocationPreference.reservedSlotsCount ?? 'None'}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Policy code
              </dt>
              <dd className="mt-1 text-sm text-foreground">
                {criteria.allocationPreference.allocationPolicyCode || 'Not applicable'}
              </dd>
            </div>
          </dl>
        ) : (
          <form
            onSubmit={allocationForm.handleSubmit(handleAllocationSubmit)}
            noValidate
            className="space-y-4"
          >
            <Select
              label="Allocation configuration"
              options={ALLOCATION_OPTIONS}
              disabled={isSaving}
              error={
                allocationForm.formState.errors.allocationPreferenceType?.message
              }
              {...allocationForm.register('allocationPreferenceType')}
            />

            {selectedAllocationType === 'FEMALE_RESERVED_SLOTS' && (
              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label={`Female reserved slots (1 – ${criteria.totalSlots})`}
                  type="number"
                  min={1}
                  max={criteria.totalSlots}
                  placeholder="e.g. 2"
                  required
                  disabled={isSaving}
                  error={
                    allocationForm.formState.errors.reservedSlotsCount?.message
                  }
                  {...allocationForm.register('reservedSlotsCount')}
                />
                <Input
                  label="University policy code"
                  placeholder="e.g. DBU-AA-2026"
                  required
                  disabled={isSaving}
                  error={
                    allocationForm.formState.errors.allocationPolicyCode?.message
                  }
                  {...allocationForm.register('allocationPolicyCode')}
                />
                <div className="sm:col-span-2 flex flex-col gap-1.5">
                  <label
                    htmlFor="allocation-justification"
                    className="text-sm font-medium text-foreground"
                  >
                    Policy justification<span className="ml-1 text-destructive">*</span>
                  </label>
                  <textarea
                    id="allocation-justification"
                    rows={3}
                    disabled={isSaving}
                    placeholder="Explain how these reserved seats align with approved university inclusion guidelines..."
                    className={[
                      'w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:border-transparent focus:outline-none focus:ring-2 focus:ring-ring',
                      allocationForm.formState.errors.allocationPolicyJustification
                        ? 'border-destructive focus:ring-destructive'
                        : '',
                    ].join(' ')}
                    {...allocationForm.register('allocationPolicyJustification')}
                  />
                  {allocationForm.formState.errors.allocationPolicyJustification && (
                    <p className="text-xs text-destructive">
                      {
                        allocationForm.formState.errors.allocationPolicyJustification
                          .message
                      }
                    </p>
                  )}
                </div>
              </div>
            )}

            <div className="flex justify-end gap-3 border-t border-border pt-4">
              <Button type="submit" isLoading={isSaving}>
                Save allocation preference
              </Button>
            </div>
          </form>
        )}
      </section>
    </div>
  );
}
