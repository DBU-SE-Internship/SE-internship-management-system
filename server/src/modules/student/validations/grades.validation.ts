import { z } from 'zod';

export const evaluationIdParamSchema = z.object({
  evaluationId: z.string().trim().min(1, 'Evaluation ID is required.'),
});

export const gradeIdParamSchema = z.object({
  gradeId: z.string().trim().min(1, 'Departmental grade ID is required.'),
});

export type EvaluationIdParamDTO = z.infer<typeof evaluationIdParamSchema>;
export type GradeIdParamDTO = z.infer<typeof gradeIdParamSchema>;
