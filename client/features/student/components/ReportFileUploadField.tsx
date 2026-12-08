'use client';

import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import type { UploadedReportFileResult } from '../types/student.types';

const MAX_REPORT_BYTES = 5 * 1024 * 1024;

interface ReportFileUploadFieldProps {
  id: string;
  label: string;
  uploadedFile: UploadedReportFileResult | null;
  disabled?: boolean;
  onUploaded: (result: UploadedReportFileResult | null) => void;
  onUploadFile: (file: File) => Promise<UploadedReportFileResult>;
  onValidationError?: (message: string | null) => void;
}

export function ReportFileUploadField({
  id,
  label,
  uploadedFile,
  disabled = false,
  onUploaded,
  onUploadFile,
  onValidationError,
}: ReportFileUploadFieldProps) {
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
    if (!lower.endsWith('.pdf') && !lower.endsWith('.docx')) {
      reportError(
        'INVALID_FILE_TYPE: Only PDF (.pdf) and Word (.docx) files are accepted.'
      );
      event.target.value = '';
      return;
    }

    if (file.size === 0) {
      reportError('Uploaded file cannot be empty.');
      event.target.value = '';
      return;
    }

    if (file.size > MAX_REPORT_BYTES) {
      reportError('FILE_TOO_LARGE: File size must not exceed 5 MB.');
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
        {label} <span className="text-destructive">*</span>{' '}
        <span className="text-xs font-normal text-muted-foreground">
          (PDF or DOCX only, max 5 MB)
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
          accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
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
