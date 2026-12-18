'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import React, { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Select } from '@/components/ui/select';
import type {
  AvailableCompanyCapacityItem,
  StudentEligibility,
  SubmitApplicationPayload,
} from '../types/student.types';

interface ApplicationSubmitModalProps {
  company: AvailableCompanyCapacityItem;
  eligibility: StudentEligibility;
  usedPriorities: number[];
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: (payload: SubmitApplicationPayload) => Promise<void>;
}

const PRIORITY_OPTIONS = [
  { value: 1, label: '1st Choice (Highest Priority)' },
  { value: 2, label: '2nd Choice' },
  { value: 3, label: '3rd Choice' },
  { value: 4, label: '4th Choice' },
  { value: 5, label: '5th Choice' },
];

const applicationFormSchema = z.object({
  preferredPosition: z
    .string()
    .trim()
    .min(1, 'Please select an internship position.')
    .max(120, 'Position must not exceed 120 characters.'),
  priority: z
    .number()
    .int('Priority must be a whole number.')
    .min(1, 'Priority must be between 1 and 5.')
    .max(5, 'Priority must be between 1 and 5.'),
});

type ApplicationFormValues = z.infer<typeof applicationFormSchema>;

export function ApplicationSubmitModal({
  company,
  eligibility,
  usedPriorities,
  isSubmitting,
  onClose,
  onSubmit,
}: ApplicationSubmitModalProps) {
  const positionOptions = useMemo(() => {
    const positions =
      company.availablePositions.length > 0
        ? company.availablePositions
        : [company.title || company.specialization || 'Software Engineering Intern'];
    return positions.map((pos) => ({ value: pos, label: pos }));
  }, [company.availablePositions, company.specialization, company.title]);

  const defaultPriority = useMemo(() => {
    const firstAvailable = PRIORITY_OPTIONS.find(
      (opt) => !usedPriorities.includes(opt.value)
    );
    return firstAvailable?.value ?? 1;
  }, [usedPriorities]);

  const [submitError, setSubmitError] = useState<string | null>(null);

  const belowMinimumGpa =
    company.minimumGpa !== null &&
    eligibility.cgpa !== null &&
    eligibility.cgpa < company.minimumGpa;

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ApplicationFormValues>({
    resolver: zodResolver(applicationFormSchema),
    defaultValues: {
      preferredPosition: positionOptions[0]?.value ?? '',
      priority: defaultPriority,
    },
  });

  const handleFormSubmit = async (values: ApplicationFormValues) => {
    setSubmitError(null);

    if (belowMinimumGpa && company.minimumGpa !== null) {
      setSubmitError(
        `This opportunity requires a minimum CGPA of ${company.minimumGpa.toFixed(2)}.`
      );
      return;
    }

    try {
      await onSubmit({
        capacityId: company.capacityId,
        priority: values.priority,
        preferredPosition: values.preferredPosition,
      });
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'Failed to submit internship application.';
      setSubmitError(message);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="application-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/50 p-4"
    >
      <div className="w-full max-w-lg rounded-lg border border-border bg-card shadow-lg">
        <div className="flex items-start justify-between gap-3 border-b border-border p-5">
          <div className="space-y-1">
            <h2
              id="application-modal-title"
              className="text-lg font-semibold text-foreground"
            >
              Submit Application
            </h2>
            <p className="text-xs text-muted-foreground">
              {company.companyName} · {company.title}
            </p>
          </div>
          <Badge variant="primary">{company.remainingSlots} slots left</Badge>
        </div>

        <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-4 p-5">
          {belowMinimumGpa && company.minimumGpa !== null && (
            <div
              role="alert"
              className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive"
            >
              Your profile CGPA does not meet this opportunity&apos;s minimum GPA requirement of{' '}
              {company.minimumGpa.toFixed(2)}.
            </div>
          )}

          <Select
            id="preferredPositionSelect"
            label="Position"
            options={positionOptions}
            error={errors.preferredPosition?.message}
            required
            {...register('preferredPosition')}
          />

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="prioritySelect"
              className="text-sm font-medium text-foreground"
            >
              Priority <span className="ml-1 text-destructive">*</span>
            </label>
            <select
              id="prioritySelect"
              aria-invalid={Boolean(errors.priority)}
              className="h-10 w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground focus:border-transparent focus:outline-none focus:ring-2 focus:ring-ring"
              {...register('priority', { valueAsNumber: true })}
            >
              {PRIORITY_OPTIONS.map((opt) => {
                const isUsed = usedPriorities.includes(opt.value);
                return (
                  <option key={opt.value} value={opt.value} disabled={isUsed}>
                    {opt.label}
                    {isUsed ? ' (Already used)' : ''}
                  </option>
                );
              })}
            </select>
            {errors.priority && (
              <p className="text-xs text-destructive">{errors.priority.message}</p>
            )}
          </div>

          {submitError && (
            <div
              role="alert"
              className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive"
            >
              {submitError}
            </div>
          )}

          <div className="flex items-center justify-end gap-2 border-t border-border pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              isLoading={isSubmitting}
              disabled={belowMinimumGpa}
            >
              Submit Application
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
