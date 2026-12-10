import path from 'node:path';
import { AppError } from '../../../shared/utils/AppError';

export const MAX_STUDENT_DOCUMENT_BYTES = 5 * 1024 * 1024; // 5 MB
export const MAX_APPEAL_EVIDENCE_BYTES = 10 * 1024 * 1024; // 10 MB

export const PDF_MIME = 'application/pdf';
export const DOCX_MIME =
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
export const PNG_MIME = 'image/png';
export const JPEG_MIME = 'image/jpeg';

export interface AllowedDocumentPolicy {
  extensions: Record<string, string[]>;
  description: string;
}

export const REPORT_DOCUMENT_POLICY: AllowedDocumentPolicy = {
  extensions: {
    '.pdf': [PDF_MIME],
    '.docx': [DOCX_MIME],
  },
  description: 'PDF (.pdf) and Word (.docx)',
};

export const APPEAL_EVIDENCE_DOCUMENT_POLICY: AllowedDocumentPolicy = {
  extensions: {
    '.pdf': [PDF_MIME],
    '.png': [PNG_MIME],
    '.jpg': [JPEG_MIME, 'image/jpg'],
    '.jpeg': [JPEG_MIME, 'image/jpg'],
  },
  description: 'PDF (.pdf), PNG (.png), and JPEG (.jpg, .jpeg)',
};

export function resolveValidatedDocumentMetadata(
  rawFileName: string,
  contentTypeHeader: string,
  contentLength: number,
  label = 'document',
  maxBytes = MAX_STUDENT_DOCUMENT_BYTES,
  policy: AllowedDocumentPolicy = REPORT_DOCUMENT_POLICY
): {
  originalName: string;
  mimeType: string;
} {
  const sanitizedName = path
    .basename(rawFileName || '')
    .replace(/[\r\n"\\]/g, '_')
    .trim();

  if (!sanitizedName) {
    throw new AppError(
      `A valid ${policy.description} filename is required.`,
      400,
      'INVALID_FILE_TYPE'
    );
  }

  const ext = path.extname(sanitizedName).toLowerCase();
  const normalizedMime = contentTypeHeader.split(';')[0].trim().toLowerCase();
  const acceptedMimes = policy.extensions[ext];

  let resolvedMime: string | null = null;
  if (acceptedMimes && acceptedMimes.length > 0) {
    if (
      normalizedMime === '' ||
      normalizedMime === 'application/octet-stream' ||
      acceptedMimes.includes(normalizedMime)
    ) {
      resolvedMime = acceptedMimes[0];
    }
  }

  if (!resolvedMime) {
    throw new AppError(
      `Unsupported file type. Only ${policy.description} ${label} files are accepted.`,
      415,
      'INVALID_FILE_TYPE'
    );
  }

  if (contentLength <= 0) {
    throw new AppError(
      `Uploaded ${label} file cannot be empty.`,
      400,
      'VALIDATION_ERROR'
    );
  }

  if (contentLength > maxBytes) {
    const maxMb = Math.max(1, Math.round(maxBytes / (1024 * 1024)));
    throw new AppError(
      `${label.charAt(0).toUpperCase() + label.slice(1)} file size exceeds the ${maxMb} MB maximum limit.`,
      413,
      'FILE_TOO_LARGE'
    );
  }

  return {
    originalName: sanitizedName,
    mimeType: resolvedMime,
  };
}
