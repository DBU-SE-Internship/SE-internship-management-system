'use client';

import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import type { UploadedReportFileResult } from '../types/student.types';

const BYTES_PER_MB = 1024 * 1024;

type FilePolicyPreset = 'report' | 'appealEvidence';

const FILE_POLICY_PRESETS: Record<
  FilePolicyPreset,
  {
    extensions: string[];
    accept: string;
    formatLabel: string;
    errorMessage: string;
  }
> = {
  report: {
    extensions: ['.pdf', '.docx'],
    accept:
      '.pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    formatLabel: 'PDF or DOCX only',
    errorMessage:
      'INVALID_FILE_TYPE: Only PDF (.pdf) and Word (.docx) files are accepted.',
  },
  appealEvidence: {
    extensions: ['.pdf', '.png', '.jpg', '.jpeg'],
    accept: '.pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg',
    formatLabel: 'PDF, PNG, or JPG/JPEG only',
    errorMessage:
      'INVALID_FILE_TYPE: Only PDF (.pdf), PNG (.png), and JPEG (.jpg, .jpeg) files are accepted.',
  },
};

interface ReportFileUploadFieldProps {
  id: string;
  label: string;
  uploadedFile: UploadedReportFileResult | null;
  disabled?: boolean;
  required?: boolean;
  maxSizeMb?: number;
  preset?: FilePolicyPreset;
  onUploaded: (result: UploadedReportFileResult | null) => void;
  onUploadFile: (file: File) => Promise<UploadedReportFileResult>;
  onValidationError?: (message: string | null) => void;
}

export function ReportFileUploadField({
  id,
  label,
  uploadedFile,
  disabled = false,
  required = true,
  maxSizeMb = 5,
  preset = 'report',
  onUploaded,
  onUploadFile,
  onValidationError,
}: ReportFileUploadFieldProps) {
  const maxReportBytes = maxSizeMb * BYTES_PER_MB;
  const policy = FILE_POLICY_PRESETS[preset];
  const [isUploading, setIsUploading] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const reportError = (msg: string | null) => {
    setLocalError(msg);
    onValidationError?.(msg);
  };

  const handleFileChange = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;

    reportError(null);

    const lower = file.name.toLowerCase();
    const hasAllowedExt = policy.extensions.some((ext) => lower.endsWith(ext));
    if (!hasAllowedExt) {
      reportError(policy.errorMessage);
      event.target.value = '';
      return;
    }

    if (file.size === 0) {
      reportError('Uploaded file cannot be empty.');
      event.target.value = '';
      return;
    }

    if (file.size > maxReportBytes) {
      reportError(
        `FILE_TOO_LARGE: File size must not exceed ${maxSizeMb} MB.`
      );
      event.target.value = '';
      return;
    }

    setIsUploading(true);
    try {
      const result = await onUploadFile(file);
      onUploaded(result);
    } catch (error) {
      const msg =
        error instanceof Error ? error.message : 'Failed to upload file.';
      reportError(msg);
      event.target.value = '';
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-sm font-medium text-foreground">
        {label}{' '}
        {required ? (
          <span className="text-destructive">*</span>
        ) : (
          <span className="text-xs font-normal text-muted-foreground">
            (Optional)
          </span>
        )}{' '}
        <span className="text-xs font-normal text-muted-foreground">
          ({policy.formatLabel}, max {maxSizeMb} MB)
        </span>
      </label>

      {uploadedFile ? (
        <div className="flex items-center justify-between rounded-md border border-border bg-muted/40 px-3 py-2 text-xs">
          <div className="min-w-0">
            <p className="truncate font-medium text-foreground">
              {uploadedFile.originalName}
            </p>
            <p className="text-muted-foreground">
              {(uploadedFile.sizeBytes / 1024).toFixed(1)} KB uploaded
            </p>
          </div>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            disabled={disabled || isUploading}
            onClick={() => onUploaded(null)}
          >
            Remove
          </Button>
        </div>
      ) : (
        <input
          id={id}
          type="file"
          accept={policy.accept}
          disabled={disabled || isUploading}
          onChange={(e) => void handleFileChange(e)}
          className="block w-full cursor-pointer rounded-md border border-border bg-background px-3 py-2 text-xs text-foreground file:mr-3 file:rounded file:border-0 file:bg-primary-light file:px-3 file:py-1 file:text-xs file:font-medium file:text-primary"
        />
      )}

      {isUploading && (
        <p className="text-xs text-primary">Validating and uploading file...</p>
      )}
      {localError && <p className="text-xs text-destructive">{localError}</p>}
    </div>
  );
}
