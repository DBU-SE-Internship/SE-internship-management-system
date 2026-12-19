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

export const attendanceQuerySchema = z.object({
  studentId: z.string().trim().min(1).optional(),
  status: z.enum(['ALL', 'PRESENT', 'ABSENT', 'LATE', 'EXCUSED']).optional(),
  dateFrom: z.string().trim().optional(),
  dateTo: z.string().trim().optional(),
});

export const reportIdParamSchema = z.object({
  reportId: z.string().trim().min(1, 'Report ID is required.'),
});

export const reportsListQuerySchema = z.object({
  category: z.enum(['ALL', 'WEEKLY', 'MIDTERM', 'FINAL']).optional(),
  status: z
    .enum([
      'ALL',
      'SUBMITTED',
      'REVISION_REQUESTED',
      'APPROVED',
      'SUBMITTED_TO_DEPARTMENT',
    ])
    .optional(),
  studentId: z.string().trim().min(1).optional(),
});

export const addReportCommentSchema = z.object({
  comment: z
    .string()
    .trim()
    .min(3, 'Comment must be at least 3 characters.')
    .max(2000, 'Comment cannot exceed 2000 characters.'),
});

export const reviewReportSchema = z
  .object({
    action: z.enum(['APPROVE', 'REQUEST_REVISION', 'REOPEN']),
    comment: z.string().trim().max(2000).optional(),
  })
  .superRefine((val, ctx) => {
    if (
      val.action === 'REQUEST_REVISION' &&
      (!val.comment || val.comment.trim().length < 5)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['comment'],
        message: 'Revision feedback (at least 5 characters) is required.',
      });
    }
  });

export const finalReportActionSchema = z
  .object({
    action: z.enum(['SIGN', 'SUBMIT_TO_DEPARTMENT']),
    signatureName: z.string().trim().max(150).optional(),
  })
  .superRefine((val, ctx) => {
    if (
      val.action === 'SIGN' &&
      (!val.signatureName || val.signatureName.trim().length < 3)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['signatureName'],
        message: 'Please type your full name to digitally sign the final report.',
      });
    }
  });

export const notificationIdParamSchema = z.object({
  notificationId: z.string().trim().min(1, 'Invalid notification ID.').max(200),
});

export const notificationsQuerySchema = z.object({
  category: z
    .enum(['ALL', 'REPORT', 'ATTENDANCE', 'VISIT', 'MESSAGE', 'ACTIVITY', 'DEFENSE'])
    .optional(),
  unreadOnly: z
    .enum(['true', 'false'])
    .optional()
    .transform((v) => v === 'true'),
});

export const saveMentorEvaluationSchema = z.object({
  awardedScore: z
    .number()
    .min(0, 'Score must be at least 0.')
    .max(25, 'Mentor evaluation score cannot exceed 25.'),
  comment: z.string().trim().max(2000).optional(),
  action: z.enum(['SAVE_DRAFT', 'SUBMIT']),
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
export type AttendanceQueryDTO = z.infer<typeof attendanceQuerySchema>;
export type ReportsListQueryDTO = z.infer<typeof reportsListQuerySchema>;
export type AddReportCommentDTO = z.infer<typeof addReportCommentSchema>;
export type ReviewReportDTO = z.infer<typeof reviewReportSchema>;
export type FinalReportActionDTO = z.infer<typeof finalReportActionSchema>;
export type NotificationsQueryDTO = z.infer<typeof notificationsQuerySchema>;
export type SaveMentorEvaluationDTO = z.infer<typeof saveMentorEvaluationSchema>;
