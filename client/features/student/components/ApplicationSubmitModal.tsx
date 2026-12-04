'use client';

import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import type { AvailableCompanyCapacityItem } from '../types/student.types';

interface ApplicationSubmitModalProps {
  company: AvailableCompanyCapacityItem;
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: (capacityId: string, coverNote?: string) => Promise<void>;
}

const MAX_COVER_NOTE_LENGTH = 1000;

export function ApplicationSubmitModal({
  company,
  isSubmitting,
  onClose,
  onSubmit,
}: ApplicationSubmitModalProps) {
  const [coverNote, setCoverNote] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);
    setSubmitError(null);

    const trimmed = coverNote.trim();
    if (trimmed.length > MAX_COVER_NOTE_LENGTH) {
      setValidationError(
        `Cover note must not exceed ${MAX_COVER_NOTE_LENGTH} characters.`
      );
      return;
    }

    try {
      await onSubmit(company.capacityId, trimmed || undefined);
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
        <div className="flex items-start justify-between border-b border-border p-5">
          <div className="space-y-1">
            <h2
              id="application-modal-title"
              className="text-lg font-semibold text-foreground"
            >
              Apply for Internship Placement
            </h2>
            <p className="text-xs text-muted-foreground">
              {company.companyName} · {company.academicYear}
            </p>
          </div>
          <Badge variant="primary">{company.remainingSlots} slots left</Badge>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          <div className="rounded-md bg-muted/60 p-3 text-xs">
            <p className="font-medium text-foreground">Qualification Criteria</p>
            <p className="mt-1 text-muted-foreground">{company.criteria}</p>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label
                htmlFor="coverNote"
                className="text-sm font-medium text-foreground"
              >
                Cover Note <span className="text-xs text-muted-foreground">(Optional)</span>
              </label>
              <span className="text-xs text-muted-foreground">
                {coverNote.length} / {MAX_COVER_NOTE_LENGTH}
              </span>
            </div>
            <textarea
              id="coverNote"
              rows={4}
              value={coverNote}
              onChange={(e) => setCoverNote(e.target.value)}
              placeholder="Briefly highlight your relevant skills, projects, or interest in this placement..."
              className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
            {validationError && (
              <p className="text-xs text-destructive">{validationError}</p>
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
            <Button type="submit" isLoading={isSubmitting}>
              Submit Application
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
