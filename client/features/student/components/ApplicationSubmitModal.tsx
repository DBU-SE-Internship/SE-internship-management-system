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
  UploadedResumeResult,
} from '../types/student.types';

interface ApplicationSubmitModalProps {
  company: AvailableCompanyCapacityItem;
  eligibility: StudentEligibility;
  usedPriorities: number[];
  isSubmitting: boolean;
  onClose: () => void;
  onUploadResume: (file: File) => Promise<UploadedResumeResult>;
  onUploadCertificate: (file: File) => Promise<UploadedResumeResult>;
  onSubmit: (payload: SubmitApplicationPayload) => Promise<void>;
}

const MAX_EXPERIENCE_LENGTH = 500;
const MAX_COVER_NOTE_LENGTH = 1000;
const MAX_FILE_BYTES = 5 * 1024 * 1024;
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
  onUploadResume,
  onUploadCertificate,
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
    company.address
  );
  const [skills, setSkills] = useState<string[]>(
    eligibility.skills.length > 0 ? eligibility.skills : ['TypeScript']
  );
  const [skillInput, setSkillInput] = useState('');
  const [uploadedResume, setUploadedResume] =
    useState<UploadedResumeResult | null>(null);
  const [isUploadingResume, setIsUploadingResume] = useState(false);
  const [previousExperience, setPreviousExperience] = useState('');
  const [uploadedCertificate, setUploadedCertificate] =
    useState<UploadedResumeResult | null>(null);
  const [isUploadingCertificate, setIsUploadingCertificate] = useState(false);
  const [coverNote, setCoverNote] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const handleAddSkill = () => {
    const trimmed = skillInput.trim();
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

  const validateDocumentFile = (file: File, label: string): string | null => {
    const lowerName = file.name.toLowerCase();
    if (!lowerName.endsWith('.pdf') && !lowerName.endsWith('.docx')) {
      return `Only PDF (.pdf) or Word (.docx) files are supported for ${label}.`;
    }
    if (file.size === 0) {
      return 'The selected file is empty.';
    }
    if (file.size > MAX_FILE_BYTES) {
      return `${label} file size exceeds the 5MB maximum limit.`;
    }
    return null;
  };

  const handleAttachmentSelect = async (
    event: React.ChangeEvent<HTMLInputElement>,
    label: string,
    uploader: (file: File) => Promise<UploadedResumeResult>,
    setUploading: React.Dispatch<React.SetStateAction<boolean>>,
    onSuccess: (result: UploadedResumeResult) => void
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setValidationError(null);
    setSubmitError(null);

    const fileError = validateDocumentFile(file, label);
    if (fileError) {
      setValidationError(fileError);
      event.target.value = '';
      return;
    }

    setUploading(true);
    try {
      const result = await uploader(file);
      onSuccess(result);
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : `Failed to upload ${label.toLowerCase()}.`;
      setValidationError(message);
      event.target.value = '';
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);
    setSubmitError(null);

    if (skills.length === 0) {
      setValidationError('Please include at least one skill for placement matching.');
      return;
    }

    const trimmedLocation = preferredLocation.trim();
    if (trimmedLocation.length < 2) {
      setValidationError('Please enter your preferred internship location.');
      return;
    }

    const trimmedExperience = previousExperience.trim();
    if (trimmedExperience.length > MAX_EXPERIENCE_LENGTH) {
      setValidationError(
        `Previous experience summary must not exceed ${MAX_EXPERIENCE_LENGTH} characters.`
      );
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
        preferredPosition: preferredPosition || undefined,
        preferredLocation: trimmedLocation,
        skills,
        resumeUrl: uploadedResume?.fileUrl,
        resumeFileName: uploadedResume?.originalName,
        previousExperience: trimmedExperience || undefined,
        certificateUrl: uploadedCertificate?.fileUrl,
        certificateFileName: uploadedCertificate?.originalName,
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
        <div className="flex items-start justify-between border-b border-border p-5">
          <div className="space-y-1">
            <h2
              id="application-modal-title"
              className="text-lg font-semibold text-foreground"
            >
              Apply for Internship Placement
            </h2>
            <p className="text-xs text-muted-foreground">
              {company.companyName} · {company.academicYear} · Deadline{' '}
              {formatDate(company.applicationDeadline)}
            </p>
          </div>
          <Badge variant="primary">{company.remainingSlots} slots left</Badge>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          <div className="grid grid-cols-1 gap-3 rounded-md bg-muted/60 p-3.5 text-xs sm:grid-cols-2">
            <div>
              <p className="font-semibold text-foreground">Applicant Profile (Auto-filled)</p>
              <p className="mt-1 text-muted-foreground">
                {eligibility.fullName} ({eligibility.studentId})
              </p>
              <p className="text-muted-foreground">
                Dept: {eligibility.department} · Batch: {eligibility.batch}
              </p>
            </div>
            <div className="sm:text-right">
              <p className="font-semibold text-foreground">Academic CGPA</p>
              <p className="mt-1 text-base font-bold text-primary">
                {eligibility.cgpa !== null ? eligibility.cgpa.toFixed(2) : 'N/A'}
              </p>
              <p className="text-[11px] text-muted-foreground">
                Verified from student profile
              </p>
            </div>
          </div>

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
          </div>

          <Input
            label="Preferred Location"
            name="preferredLocation"
            value={preferredLocation}
            onChange={(e) => setPreferredLocation(e.target.value)}
            placeholder="e.g. Addis Ababa, Bole, or Debre Birhan"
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
                    handleAddSkill();
                  }
                }}
                placeholder="Add a skill (e.g. Python, Docker, Next.js) and press Add"
                className="flex h-10 flex-1 rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
              <Button type="button" variant="outline" onClick={handleAddSkill}>
                Add
              </Button>
            </div>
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
            <label
              htmlFor="resumeUpload"
              className="block text-sm font-medium text-foreground"
            >
              Resume / CV{' '}
              <span className="text-xs text-muted-foreground">
                (Optional · PDF or DOCX, max 5MB)
              </span>
            </label>

            {uploadedResume ? (
              <div className="flex items-center justify-between rounded-md border border-border bg-muted/40 px-3 py-2 text-xs">
                <div className="min-w-0">
                  <p className="truncate font-medium text-foreground">
                    {uploadedResume.originalName}
                  </p>
                  <p className="text-muted-foreground">
                    {(uploadedResume.sizeBytes / 1024).toFixed(1)} KB uploaded
                  </p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => setUploadedResume(null)}
                >
                  Remove
                </Button>
              </div>
            ) : (
              <input
                id="resumeUpload"
                type="file"
                accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                disabled={isUploadingResume}
                onChange={(e) =>
                  void handleAttachmentSelect(
                    e,
                    'Resume',
                    onUploadResume,
                    setIsUploadingResume,
                    setUploadedResume
                  )
                }
                className="block w-full cursor-pointer rounded-md border border-border bg-background px-3 py-2 text-xs text-foreground file:mr-3 file:rounded file:border-0 file:bg-primary-light file:px-3 file:py-1 file:text-xs file:font-medium file:text-primary"
              />
            )}
            {isUploadingResume && (
              <p className="text-xs text-primary">Uploading resume...</p>
            )}
          </div>

          <div className="space-y-2 rounded-lg border border-border bg-muted/20 p-3">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="previousExperience"
                  className="text-sm font-medium text-foreground"
                >
                  Previous Internship / Experience{' '}
                  <span className="text-xs text-muted-foreground">(Optional)</span>
                </label>
                <span className="text-xs text-muted-foreground">
                  {previousExperience.length} / {MAX_EXPERIENCE_LENGTH}
                </span>
              </div>
              <textarea
                id="previousExperience"
                rows={2}
                value={previousExperience}
                onChange={(e) => setPreviousExperience(e.target.value)}
                placeholder="Briefly describe any past internship, bootcamp, or relevant experience..."
                className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="certificateUpload"
                className="block text-sm font-medium text-foreground"
              >
                Experience / Training Certificate{' '}
                <span className="text-xs text-muted-foreground">
                  (Optional · PDF or DOCX, max 5MB)
                </span>
              </label>

              {uploadedCertificate ? (
                <div className="flex items-center justify-between rounded-md border border-border bg-background px-3 py-2 text-xs">
                  <div className="min-w-0">
                    <p className="truncate font-medium text-foreground">
                      {uploadedCertificate.originalName}
                    </p>
                    <p className="text-muted-foreground">
                      {(uploadedCertificate.sizeBytes / 1024).toFixed(1)} KB uploaded
                    </p>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => setUploadedCertificate(null)}
                  >
                    Remove
                  </Button>
                </div>
              ) : (
                <input
                  id="certificateUpload"
                  type="file"
                  accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                  disabled={isUploadingCertificate}
                  onChange={(e) =>
                    void handleAttachmentSelect(
                      e,
                      'Certificate',
                      onUploadCertificate,
                      setIsUploadingCertificate,
                      setUploadedCertificate
                    )
                  }
                  className="block w-full cursor-pointer rounded-md border border-border bg-background px-3 py-2 text-xs text-foreground file:mr-3 file:rounded file:border-0 file:bg-primary-light file:px-3 file:py-1 file:text-xs file:font-medium file:text-primary"
                />
              )}
              {isUploadingCertificate && (
                <p className="text-xs text-primary">Uploading certificate...</p>
              )}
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
              placeholder="Briefly highlight your relevant experience, projects, or interest in this placement..."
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
              disabled={isSubmitting || isUploadingResume || isUploadingCertificate}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              isLoading={isSubmitting}
              disabled={isUploadingResume}
            >
              Submit Application
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
