export const ALLOWED_FILE_EXTENSIONS = [
  '.pdf',
  '.ppt',
  '.pptx',
  '.doc',
  '.docx',
  '.png',
  '.jpg',
  '.jpeg',
] as const;

export const ALLOWED_FILE_ACCEPT =
  '.pdf,.ppt,.pptx,.doc,.docx,.png,.jpg,.jpeg,application/pdf,application/vnd.ms-powerpoint,application/vnd.openxmlformats-officedocument.presentationml.presentation,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,image/png,image/jpeg';

const ALLOWED_MIME_TYPES = new Set<string>([
  'application/pdf',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'image/png',
  'image/jpeg',
  'image/jpg',
]);

export const ALLOWED_FILE_LABEL =
  'PDF, PPT/PPTX, DOC/DOCX, PNG, or JPG/JPEG';

export function validateSelectedFile(
  file: File,
  maxBytes: number = 10 * 1024 * 1024
): string | null {
  const lowerName = file.name.toLowerCase();
  const hasAllowedExtension = ALLOWED_FILE_EXTENSIONS.some((ext) =>
    lowerName.endsWith(ext)
  );

  if (!hasAllowedExtension) {
    return `Unsupported file type. Allowed formats: ${ALLOWED_FILE_LABEL}.`;
  }

  const normalizedMime = file.type.split(';')[0].trim().toLowerCase();
  if (
    normalizedMime &&
    normalizedMime !== 'application/octet-stream' &&
    !ALLOWED_MIME_TYPES.has(normalizedMime)
  ) {
    return `Unsupported file MIME type. Allowed formats: ${ALLOWED_FILE_LABEL}.`;
  }

  if (file.size <= 0) {
    return 'Uploaded file cannot be empty.';
  }

  if (file.size > maxBytes) {
    const maxMb = Math.max(1, Math.round(maxBytes / (1024 * 1024)));
    return `File size exceeds the ${maxMb} MB limit.`;
  }

  return null;
}