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

export const ALLOWED_FILE_EXTENSIONS_SET = new Set<string>(
  ALLOWED_FILE_EXTENSIONS
);

export const ALLOWED_FILE_MIME_MAP: Record<string, string[]> = {
  '.pdf': ['application/pdf'],
  '.ppt': ['application/vnd.ms-powerpoint'],
  '.pptx': [
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  ],
  '.doc': ['application/msword'],
  '.docx': [
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  ],
  '.png': ['image/png'],
  '.jpg': ['image/jpeg', 'image/jpg'],
  '.jpeg': ['image/jpeg', 'image/jpg'],
};

export const ALLOWED_FILE_MIME_TYPES_SET = new Set<string>(
  Object.values(ALLOWED_FILE_MIME_MAP).flat()
);

export const ALLOWED_FILE_DESCRIPTION =
  'PDF (.pdf), PowerPoint (.ppt, .pptx), Word (.doc, .docx), PNG (.png), and JPG/JPEG (.jpg, .jpeg)';
