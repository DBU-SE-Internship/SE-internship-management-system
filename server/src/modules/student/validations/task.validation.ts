import { z } from 'zod';

function isValidArtifactUrl(value: string): boolean {
  if (value.startsWith('/api/')) {
    return true;
  }
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export const taskIdParamSchema = z.object({
  taskId: z.string().trim().min(1, 'Task ID is required.'),
});

export const studentTaskFilterQuerySchema = z.object({
  taskType: z.enum(['WORKPLACE', 'ACADEMIC_REVIEW']).optional(),
  status: z
    .enum(['PENDING', 'IN_PROGRESS', 'SUBMITTED', 'COMPLETED'])
    .optional(),
});

export const updateStudentTaskProgressSchema = z
  .object({
    status: z.enum(['PENDING', 'IN_PROGRESS', 'SUBMITTED', 'COMPLETED']),
    studentNote: z
      .string()
      .trim()
      .max(4000, 'Completion note must not exceed 4000 characters.')
      .optional()
      .transform((value) => (value && value.length > 0 ? value : undefined)),
    attachmentUrl: z
      .string()
      .trim()
      .max(1000, 'Artifact URL must not exceed 1000 characters.')
      .optional()
      .transform((value) => (value && value.length > 0 ? value : undefined))
      .refine(
        (value) => !value || isValidArtifactUrl(value),
        'Artifact URL must be a valid http(s):// URL or internal file path.'
      ),
  })
  .strict();

export type TaskIdParamDTO = z.infer<typeof taskIdParamSchema>;
export type StudentTaskFilterQueryDTO = z.infer<
  typeof studentTaskFilterQuerySchema
>;
export type UpdateStudentTaskProgressDTO = z.infer<
  typeof updateStudentTaskProgressSchema
>;
