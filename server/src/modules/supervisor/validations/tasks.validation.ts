import { z } from 'zod';
import {
  ALLOWED_FILE_DESCRIPTION,
  ALLOWED_FILE_EXTENSIONS,
  ALLOWED_FILE_MIME_TYPES_SET,
} from '../../../shared/constants/fileTypes';

const taskTypeEnum = z.enum(['TASK', 'PROJECT']);

const taskStatusEnum = z.enum([
  'ASSIGNED',
  'SUBMITTED',
  'REVIEWED',
  'RETURNED',
  'CANCELLED',
]);

const taskSortByEnum = z.enum([
  'updatedAt',
  'createdAt',
  'dueDate',
  'title',
  'status',
  'studentName',
]);

const assignmentScopeEnum = z.enum([
  'SPECIFIC_STUDENT',
  'ALL_ASSIGNED_STUDENTS',
]);

const orderEnum = z.enum(['asc', 'desc']);

export const MAX_ATTACHMENT_SIZE_BYTES = 10 * 1024 * 1024;
export const ALLOWED_ATTACHMENT_MIME_TYPES = new Set([
  ...ALLOWED_FILE_MIME_TYPES_SET,
  'application/octet-stream',
]);

export function hasAllowedAttachmentExtension(fileName: string): boolean {
  const lower = fileName.toLowerCase();
  return ALLOWED_FILE_EXTENSIONS.some((ext) => lower.endsWith(ext));
}

function isSafeHttpUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

const optionalHttpUrlSchema = z
  .string()
  .trim()
  .max(1000, 'URL must be at most 1000 characters')
  .refine(isSafeHttpUrl, {
    message: 'URL must start with http:// or https://',
  })
  .nullable()
  .optional();

const optionalProjectNameSchema = z.preprocess(
  (value) => (typeof value === 'string' && value.trim() === '' ? null : value),
  z
    .string()
    .trim()
    .max(120, 'Project name must be at most 120 characters')
    .nullable()
    .optional()
);

const attachmentMetadataShape = {
  attachmentName: z.string().trim().max(255).nullable().optional(),
  attachmentUrl: z.string().trim().max(1000).nullable().optional(),
  attachmentMimeType: z.string().trim().max(150).nullable().optional(),
  attachmentSizeBytes: z.coerce
    .number()
    .int()
    .min(1)
    .max(MAX_ATTACHMENT_SIZE_BYTES, 'Attachment must not exceed 10 MB')
    .nullable()
    .optional(),
};

function validateAttachmentFields(
  data: {
    attachmentName?: string | null;
    attachmentMimeType?: string | null;
  },
  ctx: z.RefinementCtx
): void {
  if (data.attachmentName && !hasAllowedAttachmentExtension(data.attachmentName)) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['attachmentName'],
      message: `Unsupported file type. Allowed formats: ${ALLOWED_FILE_DESCRIPTION}.`,
    });
  }
  if (
    data.attachmentMimeType &&
    !ALLOWED_ATTACHMENT_MIME_TYPES.has(data.attachmentMimeType.toLowerCase())
  ) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['attachmentMimeType'],
      message: `Unsupported attachment MIME type. Allowed formats: ${ALLOWED_FILE_DESCRIPTION}.`,
    });
  }
}

export const listTasksQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(10),
    studentId: z.string().trim().min(1).optional(),
    status: taskStatusEnum.optional(),
    hasSubmissions: z
      .preprocess((val) => {
        if (val === 'true' || val === true) return true;
        if (val === 'false' || val === false) return false;
        return undefined;
      }, z.boolean().optional()),
    search: z.string().trim().max(100).optional(),
    sortBy: taskSortByEnum.default('updatedAt'),
    order: orderEnum.default('desc'),
  })
  .strict();

export const taskIdParamsSchema = z
  .object({
    taskId: z.string().trim().min(1, 'Task ID is required'),
  })
  .strict();

export const attachmentIdParamsSchema = z
  .object({
    attachmentId: z.string().trim().min(1, 'Attachment ID is required'),
  })
  .strict();

export const createTaskSchema = z
  .object({
    assignmentScope: assignmentScopeEnum.default('SPECIFIC_STUDENT'),
    studentId: z.string().trim().min(1).optional(),
    taskType: taskTypeEnum.default('TASK'),
    projectName: optionalProjectNameSchema,
    title: z
      .string()
      .trim()
      .min(3, 'Title must be at least 3 characters')
      .max(150, 'Title must be at most 150 characters'),
    instructions: z
      .string()
      .trim()
      .min(5, 'Instructions must be at least 5 characters')
      .max(3000, 'Instructions must be at most 3000 characters'),
    dueDate: z
      .string()
      .trim()
      .datetime({ message: 'Due date must be a valid ISO timestamp' })
      .nullable()
      .optional(),
    ...attachmentMetadataShape,
  })
  .strict()
  .superRefine((data, ctx) => {
    if (data.assignmentScope === 'SPECIFIC_STUDENT' && !data.studentId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['studentId'],
        message: 'Assigned student is required when assigning to a specific student.',
      });
    }
    validateAttachmentFields(data, ctx);
  });

export const updateTaskSchema = z
  .object({
    taskType: taskTypeEnum.optional(),
    projectName: optionalProjectNameSchema,
    title: z
      .string()
      .trim()
      .min(3, 'Title must be at least 3 characters')
      .max(150, 'Title must be at most 150 characters')
      .optional(),
    instructions: z
      .string()
      .trim()
      .min(5, 'Instructions must be at least 5 characters')
      .max(3000, 'Instructions must be at most 3000 characters')
      .optional(),
    dueDate: z
      .string()
      .trim()
      .datetime({ message: 'Due date must be a valid ISO timestamp' })
      .nullable()
      .optional(),
    ...attachmentMetadataShape,
  })
  .strict()
  .superRefine((data, ctx) => {
    if (Object.keys(data).length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'At least one task field must be provided for update.',
      });
    }
    validateAttachmentFields(data, ctx);
  });

export const cancelTaskSchema = z
  .object({
    reason: z
      .string()
      .trim()
      .max(500, 'Cancellation reason must be at most 500 characters')
      .optional(),
  })
  .strict();

export const reviewTaskSchema = z
  .object({
    decision: z.enum(['REVIEWED', 'RETURNED']),
    feedback: z
      .string()
      .trim()
      .min(3, 'Review feedback must be at least 3 characters')
      .max(2000, 'Review feedback must be at most 2000 characters'),
  })
  .strict();

export const listStudentTasksQuerySchema = z
  .object({
    status: taskStatusEnum.optional(),
  })
  .strict();

export const submitStudentTaskSchema = z
  .object({
    submissionText: z
      .string()
      .trim()
      .min(5, 'Submission notes must be at least 5 characters')
      .max(5000, 'Submission notes must be at most 5000 characters'),
    ...attachmentMetadataShape,
    repositoryUrl: optionalHttpUrlSchema,
    liveDemoUrl: optionalHttpUrlSchema,
  })
  .strict()
  .superRefine((data, ctx) => {
    validateAttachmentFields(data, ctx);
  });
