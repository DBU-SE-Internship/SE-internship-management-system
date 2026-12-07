import { z } from 'zod';

/**
 * Query validation for Mentor dashboard endpoints.
 * Strictly forbids client-supplied mentorId overrides; identity comes from session.
 */
export const dashboardQuerySchema = z.object({}).strict();

export const studentIdParamSchema = z.object({
  studentId: z.string().trim().min(1, 'Student ID is required.'),
});

export const progressListQuerySchema = z.object({
  status: z.enum(['ALL', 'ON_TRACK', 'DELAYED', 'INSUFFICIENT']).optional(),
  search: z.string().trim().max(100).optional(),
});

export const createProgressFeedbackSchema = z.object({
  comment: z
    .string()
    .trim()
    .min(5, 'Feedback must be at least 5 characters.')
    .max(1000, 'Feedback cannot exceed 1000 characters.'),
  rating: z.enum(['EXCELLENT', 'SATISFACTORY', 'NEEDS_IMPROVEMENT']).default('SATISFACTORY'),
});

export const createInfoRequestSchema = z.object({
  target: z.enum(['STUDENT', 'SUPERVISOR']),
  message: z
    .string()
    .trim()
    .min(5, 'Request message must be at least 5 characters.')
    .max(1000, 'Request message cannot exceed 1000 characters.'),
});

export const visitIdParamSchema = z.object({
  visitId: z.string().trim().min(1, 'Visit ID is required.'),
});

export const visitsListQuerySchema = z.object({
  status: z
    .enum([
      'ALL',
      'SCHEDULED',
      'CONFIRMED',
      'RESCHEDULE_REQUESTED',
      'COMPLETED',
      'CANCELLED',
    ])
    .optional(),
  studentId: z.string().trim().min(1).optional(),
});

export const createSupervisionVisitSchema = z.object({
  studentId: z.string().trim().min(1, 'Assigned student is required.'),
  scheduledAt: z.string().trim().min(1, 'Visit date and time is required.'),
  purpose: z
    .string()
    .trim()
    .min(5, 'Purpose must be at least 5 characters.')
    .max(500, 'Purpose cannot exceed 500 characters.'),
  location: z
    .string()
    .trim()
    .min(2, 'Location must be at least 2 characters.')
    .max(250, 'Location cannot exceed 250 characters.'),
});

export const updateSupervisionVisitSchema = z
  .object({
    action: z.enum(['RESCHEDULE', 'CANCEL']),
    scheduledAt: z.string().trim().optional(),
    purpose: z.string().trim().min(5).max(500).optional(),
    location: z.string().trim().min(2).max(250).optional(),
  })
  .superRefine((val, ctx) => {
    if (val.action === 'RESCHEDULE' && !val.scheduledAt) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['scheduledAt'],
        message: 'New date and time is required to reschedule a visit.',
      });
    }
  });

export const completeSupervisionVisitSchema = z.object({
  observations: z
    .string()
    .trim()
    .min(10, 'Observations must be at least 10 characters.')
    .max(3000, 'Observations cannot exceed 3000 characters.'),
  recommendations: z
    .string()
    .trim()
    .min(5, 'Recommendations must be at least 5 characters.')
    .max(3000, 'Recommendations cannot exceed 3000 characters.'),
});

export const conversationIdParamSchema = z.object({
  conversationId: z.string().trim().min(1, 'Conversation ID is required.'),
});

export const messageIdParamSchema = z.object({
  messageId: z.string().trim().min(1, 'Message ID is required.'),
});

export const openConversationSchema = z.object({
  peerId: z.string().trim().min(1, 'Recipient user ID is required.'),
  placementId: z.string().trim().min(1).optional(),
});

export const sendMessageSchema = z.object({
  content: z.string().max(4000).optional(),
  replyToId: z.string().trim().min(1).optional(),
  attachment: z
    .object({
      attachmentName: z.string().trim().min(1),
      attachmentUrl: z.string().trim().min(1),
      attachmentType: z.string().trim().min(1),
      attachmentSize: z.number().int().positive(),
    })
    .optional(),
});

export const editMessageSchema = z.object({
  content: z
    .string()
    .trim()
    .min(1, 'Message content cannot be empty.')
    .max(4000, 'Message cannot exceed 4000 characters.'),
});

export const deleteMessageSchema = z.object({
  mode: z.enum(['FOR_ME', 'FOR_BOTH']),
});

export const forwardMessageSchema = z.object({
  targetPeerId: z.string().trim().min(1, 'Target recipient is required.'),
});

export const typingIndicatorSchema = z.object({
  isTyping: z.boolean(),
});

export type DashboardQueryDTO = z.infer<typeof dashboardQuerySchema>;
export type ProgressListQueryDTO = z.infer<typeof progressListQuerySchema>;
export type CreateProgressFeedbackDTO = z.infer<typeof createProgressFeedbackSchema>;
export type CreateInfoRequestDTO = z.infer<typeof createInfoRequestSchema>;
export type VisitsListQueryDTO = z.infer<typeof visitsListQuerySchema>;
export type CreateSupervisionVisitDTO = z.infer<typeof createSupervisionVisitSchema>;
export type UpdateSupervisionVisitDTO = z.infer<typeof updateSupervisionVisitSchema>;
export type CompleteSupervisionVisitDTO = z.infer<typeof completeSupervisionVisitSchema>;
export type OpenConversationDTO = z.infer<typeof openConversationSchema>;
export type SendMessageDTO = z.infer<typeof sendMessageSchema>;
export type EditMessageDTO = z.infer<typeof editMessageSchema>;
export type DeleteMessageDTO = z.infer<typeof deleteMessageSchema>;
export type ForwardMessageDTO = z.infer<typeof forwardMessageSchema>;
export type TypingIndicatorDTO = z.infer<typeof typingIndicatorSchema>;
