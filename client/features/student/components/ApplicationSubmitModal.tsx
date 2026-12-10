'use client';

import React, { useMemo, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { formatDate } from '@/lib/utils';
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

const MAX_COVER_NOTE_LENGTH = 1000;
const PRIORITY_OPTIONS = [
  { value: 1, label: '1st Choice (Highest Priority)' },
  { value: 2, label: '2nd Choice' },
  { value: 3, label: '3rd Choice' },
  { value: 4, label: '4th Choice' },
  { value: 5, label: '5th Choice' },
];

export function ApplicationSubmitModal({
  company,
  eligibility,
  usedPriorities,
  isSubmitting,
  onClose,
  onSubmit,
}: ApplicationSubmitModalProps) {
  const defaultPriority = useMemo(() => {
    const firstAvailable = PRIORITY_OPTIONS.find(
      (opt) => !usedPriorities.includes(opt.value)
    );
    return firstAvailable?.value ?? 1;
  }, [usedPriorities]);

  const [priority, setPriority] = useState<number>(defaultPriority);
  const [preferredPosition, setPreferredPosition] = useState<string>(
    company.availablePositions[0] ?? ''
  );
  const [preferredLocation, setPreferredLocation] = useState<string>(
    company.location || company.address
  );
  const [skills, setSkills] = useState<string[]>(
    eligibility.skills.length > 0 ? eligibility.skills : ['TypeScript']
  );
  const [skillInput, setSkillInput] = useState('');
  const [coverNote, setCoverNote] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const missingProfileCgpa = company.minimumGpa !== null && eligibility.cgpa === null;
  const belowMinimumGpa =
    company.minimumGpa !== null &&
    eligibility.cgpa !== null &&
    eligibility.cgpa < company.minimumGpa;

  const missingRequiredSkills = useMemo(() => {
    const selectedSet = new Set(skills.map((item) => item.toLowerCase()));
    return company.requiredSkills.filter(
      (reqSkill) => !selectedSet.has(reqSkill.toLowerCase())
    );
  }, [company.requiredSkills, skills]);

  const addSkillValue = (rawValue: string) => {
    const trimmed = rawValue.trim();
    if (!trimmed) return;
    if (skills.some((item) => item.toLowerCase() === trimmed.toLowerCase())) {
      setSkillInput('');
      return;
    }
    if (skills.length >= 15) {
      setValidationError('You can include up to 15 skills.');
      return;
    }
    setSkills((prev) => [...prev, trimmed]);
    setSkillInput('');
    setValidationError(null);
  };

  const handleRemoveSkill = (skillToRemove: string) => {
    setSkills((prev) => prev.filter((item) => item !== skillToRemove));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);
    setSubmitError(null);

    if (belowMinimumGpa && company.minimumGpa !== null) {
      setValidationError(
        `This opportunity requires a minimum CGPA of ${company.minimumGpa.toFixed(2)}.`
      );
      return;
    }

    if (skills.length === 0) {
      setValidationError('Please include at least one skill for placement matching.');
      return;
    }

    const trimmedLocation = preferredLocation.trim();
    if (trimmedLocation.length < 2) {
      setValidationError('Please enter your preferred internship location.');
      return;
    }

    const trimmedNote = coverNote.trim();
    if (trimmedNote.length > MAX_COVER_NOTE_LENGTH) {
      setValidationError(
        `Cover note must not exceed ${MAX_COVER_NOTE_LENGTH} characters.`
      );
      return;
    }

    try {
      await onSubmit({
        capacityId: company.capacityId,
        priority,
        preferredPosition: preferredPosition.trim() || undefined,
        preferredLocation: trimmedLocation,
        skills,
        coverNote: trimmedNote || undefined,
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
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-lg border border-border bg-card shadow-lg">
        <div className="flex items-start justify-between gap-3 border-b border-border p-5">
          <div className="space-y-1">
            <h2
              id="application-modal-title"
              className="text-lg font-semibold text-foreground"
            >
              {company.title || company.companyName}
            </h2>
            <p className="text-xs text-muted-foreground">
              {company.companyName} · {company.location || company.address} ·{' '}
              {company.academicYear} · Deadline {formatDate(company.applicationDeadline)}
            </p>
          </div>
          <Badge variant="primary">{company.remainingSlots} slots left</Badge>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          <div className="grid grid-cols-1 gap-3 rounded-md bg-muted/60 p-3.5 text-xs sm:grid-cols-2">
            <div>
              <p className="font-semibold text-foreground">
                Student Profile (Auto-fetched)
              </p>
              <p className="mt-1 text-muted-foreground">
                {eligibility.fullName} ({eligibility.studentId})
              </p>
              <p className="text-muted-foreground">
                Dept: {eligibility.department} · Batch: {eligibility.batch}
              </p>
            </div>
            <div className="sm:text-right">
              <p className="font-semibold text-foreground">Verified Academic CGPA</p>
              <p
                className={
                  belowMinimumGpa
                    ? 'mt-1 text-base font-bold text-destructive'
                    : 'mt-1 text-base font-bold text-primary'
                }
              >
                {eligibility.cgpa !== null
                  ? eligibility.cgpa.toFixed(2)
                  : 'Not recorded'}
              </p>
              <p className="text-[11px] text-muted-foreground">
                {company.minimumGpa !== null
                  ? `Opportunity minimum GPA: ${company.minimumGpa.toFixed(2)}`
                  : 'Auto-attached from student profile (no minimum GPA)'}
              </p>
            </div>
          </div>

          <div className="rounded-md border border-border bg-primary-light/50 px-3.5 py-2.5 text-xs text-foreground">
            Department Head placement matching evaluates your{' '}
            <span className="font-semibold">Priority rank</span> alongside your
            auto-fetched <span className="font-semibold">CGPA</span> (including
            minimum GPA eligibility), <span className="font-semibold">Required Skills</span>{' '}
            overlap, and <span className="font-semibold">Preferred Location</span>.
          </div>

          {belowMinimumGpa && company.minimumGpa !== null && (
            <div
              role="alert"
              className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive"
            >
              Your verified profile CGPA does not meet this opportunity&apos;s minimum GPA requirement of{' '}
              {company.minimumGpa.toFixed(2)}.
            </div>
          )}

          {missingProfileCgpa && company.minimumGpa !== null && (
            <div className="rounded-md border border-border bg-secondary-light px-3 py-2 text-xs text-foreground">
              Your student profile does not have a recorded CGPA yet. You can still submit this application, and the Department Head will verify the {company.minimumGpa.toFixed(2)} minimum GPA during matching review.
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label
                htmlFor="prioritySelect"
                className="block text-sm font-medium text-foreground"
              >
                Application Priority
              </label>
              <select
                id="prioritySelect"
                value={priority}
                onChange={(e) => setPriority(Number(e.target.value))}
                className="flex h-10 w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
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
            </div>

            {company.availablePositions.length > 0 ? (
              <div className="space-y-1.5">
                <label
                  htmlFor="preferredPositionSelect"
                  className="block text-sm font-medium text-foreground"
                >
                  Preferred Position
                </label>
                <select
                  id="preferredPositionSelect"
                  value={preferredPosition}
                  onChange={(e) => setPreferredPosition(e.target.value)}
                  className="flex h-10 w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {company.availablePositions.map((pos) => (
                    <option key={pos} value={pos}>
                      {pos}
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <Input
                label="Preferred Position (Optional)"
                name="preferredPosition"
                value={preferredPosition}
                onChange={(e) => setPreferredPosition(e.target.value)}
                placeholder="e.g. Software Engineering Intern"
              />
            )}
          </div>

          <Input
            label="Preferred Location"
            name="preferredLocation"
            value={preferredLocation}
            onChange={(e) => setPreferredLocation(e.target.value)}
            placeholder="e.g. Addis Ababa or Debre Birhan"
            required
          />

          <div className="space-y-2">
            <label
              htmlFor="skillTagInput"
              className="block text-sm font-medium text-foreground"
            >
              Your Technical Skills
            </label>
            <div className="flex gap-2">
              <input
                id="skillTagInput"
                type="text"
                value={skillInput}
                onChange={(e) => setSkillInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addSkillValue(skillInput);
                  }
                }}
                placeholder="Add a skill (e.g. React, TypeScript, PostgreSQL) and press Add"
                className="flex h-10 flex-1 rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
              <Button
                type="button"
                variant="outline"
                onClick={() => addSkillValue(skillInput)}
              >
                Add
              </Button>
            </div>

            {missingRequiredSkills.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                <span className="text-muted-foreground">Opportunity skills:</span>
                {missingRequiredSkills.map((reqSkill) => (
                  <button
                    key={reqSkill}
                    type="button"
                    onClick={() => addSkillValue(reqSkill)}
                    className="rounded-full border border-border bg-background px-2.5 py-0.5 text-[11px] font-medium text-foreground transition-colors hover:border-primary hover:text-primary"
                  >
                    + {reqSkill}
                  </button>
                ))}
              </div>
            )}

            <div className="flex flex-wrap gap-1.5">
              {skills.map((skill) => (
                <span
                  key={skill}
                  className="inline-flex items-center gap-1.5 rounded-full bg-primary-light px-2.5 py-1 text-xs font-medium text-primary"
                >
                  {skill}
                  <button
                    type="button"
                    aria-label={`Remove ${skill}`}
                    onClick={() => handleRemoveSkill(skill)}
                    className="rounded-full px-1 hover:bg-primary/20"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label
                htmlFor="coverNote"
                className="text-sm font-medium text-foreground"
              >
                Cover Note{' '}
                <span className="text-xs text-muted-foreground">(Optional)</span>
              </label>
              <span className="text-xs text-muted-foreground">
                {coverNote.length} / {MAX_COVER_NOTE_LENGTH}
              </span>
            </div>
            <textarea
              id="coverNote"
              rows={3}
              value={coverNote}
              onChange={(e) => setCoverNote(e.target.value)}
              placeholder="Briefly highlight your relevant projects or interest in this opportunity..."
              className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>

          {validationError && (
            <p className="text-xs text-destructive">{validationError}</p>
          )}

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
