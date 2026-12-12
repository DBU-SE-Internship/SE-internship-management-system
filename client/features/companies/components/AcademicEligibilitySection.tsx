'use client';

import React, { useEffect, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useWatch } from 'react-hook-form';
import { Alert } from '@/components/feedback/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  academicEligibilityFormSchema,
  type AcademicEligibilityFormValues,
} from '../schemas/criteria.schema';
import type {
  CapacitySelectionCriteriaDetail,
  UpdateAcademicEligibilityPayload,
} from '../types/criteria.types';

interface AcademicEligibilitySectionProps {
  criteria: CapacitySelectionCriteriaDetail;
  isSaving: boolean;
  onSave: (
    payload: UpdateAcademicEligibilityPayload
  ) => Promise<CapacitySelectionCriteriaDetail>;
}

export function AcademicEligibilitySection({
  criteria,
  isSaving,
  onSave,
}: AcademicEligibilitySectionProps) {
  const [serverError, setServerError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const {
    control,
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors },
  } = useForm<AcademicEligibilityFormValues>({
    resolver: zodResolver(academicEligibilityFormSchema),
    defaultValues: {
      noMinimumCgpa: criteria.academicEligibility.minimumCgpa === null,
      minimumCgpa:
        criteria.academicEligibility.minimumCgpa !== null
          ? criteria.academicEligibility.minimumCgpa.toFixed(2)
          : '',
      academicEligibilityNote:
        criteria.academicEligibility.academicEligibilityNote ?? '',
    },
  });

  useEffect(() => {
    reset({
      noMinimumCgpa: criteria.academicEligibility.minimumCgpa === null,
      minimumCgpa:
        criteria.academicEligibility.minimumCgpa !== null
          ? criteria.academicEligibility.minimumCgpa.toFixed(2)
          : '',
      academicEligibilityNote:
        criteria.academicEligibility.academicEligibilityNote ?? '',
    });
  }, [criteria.academicEligibility, reset]);

  const noMinimumCgpa = useWatch({ control, name: 'noMinimumCgpa' });

  async function onSubmit(values: AcademicEligibilityFormValues) {
    setServerError(null);
    setSuccessMessage(null);
    try {
      await onSave({
        minimumCgpa: values.noMinimumCgpa ? null : Number(values.minimumCgpa),
        academicEligibilityNote: values.academicEligibilityNote.trim() || null,
      });
      setSuccessMessage('Academic eligibility criteria saved.');
    } catch (error: unknown) {
      setServerError(
        error instanceof Error
          ? error.message
          : 'Unable to save academic eligibility criteria.'
      );
    }
  }

  return (
    <section
      aria-labelledby="academic-eligibility-heading"
      className="space-y-5 rounded-xl border border-border bg-card p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2
            id="academic-eligibility-heading"
            className="text-lg font-semibold text-foreground"
          >
            Academic eligibility criteria
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Specify a minimum CGPA on the university&apos;s{' '}
            {criteria.academicEligibility.gradingScaleMax.toFixed(2)} scale, or leave
            unspecified when no minimum is required.
          </p>
        </div>
        <Badge
          variant={
            criteria.academicEligibility.minimumCgpa !== null
              ? 'primary'
              : 'outline'
          }
        >
          {criteria.academicEligibility.minimumCgpa !== null
            ? `Min CGPA: ${criteria.academicEligibility.minimumCgpa.toFixed(2)} / ${criteria.academicEligibility.gradingScaleMax.toFixed(2)}`
            : 'No minimum CGPA'}
        </Badge>
      </div>

      {serverError && (
        <Alert variant="error" title="Could not update academic eligibility">
          {serverError}
        </Alert>
      )}
      {successMessage && (
        <Alert variant="success" title="Academic eligibility updated">
          {successMessage}
        </Alert>
      )}

      {!criteria.isEditable ? (
        <dl className="grid gap-4 sm:grid-cols-2">
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Minimum CGPA requirement
            </dt>
            <dd className="mt-1 text-sm text-foreground">
              {criteria.academicEligibility.minimumCgpa !== null
                ? `${criteria.academicEligibility.minimumCgpa.toFixed(2)} / ${criteria.academicEligibility.gradingScaleMax.toFixed(2)}`
                : 'Unspecified (any eligible student)'}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Academic eligibility note
            </dt>
            <dd className="mt-1 text-sm text-foreground">
              {criteria.academicEligibility.academicEligibilityNote || 'Not provided'}
            </dd>
          </div>
        </dl>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
          <label className="flex cursor-pointer items-center gap-2.5 text-sm font-medium text-foreground">
            <input
              type="checkbox"
              className="h-4 w-4 rounded border-border accent-primary"
              {...register('noMinimumCgpa', {
                onChange: (event) => {
                  if (event.target.checked) {
                    setValue('minimumCgpa', '', { shouldValidate: true });
                  }
                },
              })}
            />
            No minimum CGPA required (leave unspecified)
          </label>

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label={`Minimum CGPA (0.00 – ${criteria.academicEligibility.gradingScaleMax.toFixed(2)})`}
              placeholder="e.g. 2.75"
              disabled={noMinimumCgpa || isSaving}
              hint={
                noMinimumCgpa
                  ? 'Cleared — open to all university-eligible applicants.'
                  : 'Validated against the DBU 4.00 grading scale.'
              }
              error={errors.minimumCgpa?.message}
              {...register('minimumCgpa')}
            />
            <Input
              label="Academic eligibility note (optional)"
              placeholder="e.g. Good standing in core software engineering courses"
              disabled={isSaving}
              error={errors.academicEligibilityNote?.message}
              {...register('academicEligibilityNote')}
            />
          </div>

          <div className="flex justify-end gap-3 border-t border-border pt-4">
            <Button type="submit" isLoading={isSaving}>
              Save academic eligibility
            </Button>
          </div>
        </form>
      )}
    </section>
  );
}
