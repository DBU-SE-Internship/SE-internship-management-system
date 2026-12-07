import { z } from 'zod';

const ETHIOPIAN_PHONE_REGEX = /^(\+251|0)[79]\d{8}$/;

const optionalEthiopianPhoneSchema = z.preprocess(
  (value) => (typeof value === 'string' && value.trim() === '' ? undefined : value),
  z
    .string()
    .trim()
    .regex(
      ETHIOPIAN_PHONE_REGEX,
      'Phone number must start with +2519, +2517, 09, or 07'
    )
    .optional()
);

const optionalExpirySchema = z.preprocess(
  (value) => (typeof value === 'string' && value.trim() === '' ? null : value),
  z
    .string()
    .datetime({ message: 'Expiration date must be a valid ISO datetime' })
    .nullable()
    .optional()
);

export const createExternalEvaluatorSchema = z.object({
  title: z.enum(['Dr', 'Prof', 'Mr', 'Ms', 'Mrs'], {
    required_error: 'Title is required',
  }),
  firstName: z
    .string()
    .trim()
    .min(1, 'First name is required')
    .max(100, 'First name is too long'),
  middleName: z
    .string()
    .trim()
    .min(1, 'Middle name is required')
    .max(100, 'Middle name is too long'),
  lastName: z
    .string()
    .trim()
    .min(1, 'Last name is required')
    .max(100, 'Last name is too long'),
  email: z
    .string()
    .trim()
    .max(254, 'Email address is too long')
    .email('Please provide a valid email address')
    .transform((val) => val.toLowerCase()),
  phoneNumber: optionalEthiopianPhoneSchema,
  accessExpiresAt: optionalExpirySchema,
});

export const updateExternalEvaluatorLifecycleSchema = z.object({
  status: z.enum(['ACTIVE', 'INACTIVE', 'PENDING_PASSWORD_CHANGE']).optional(),
  accessExpiresAt: optionalExpirySchema,
});

export const createDefenseRoomSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Room name is required')
    .max(100, 'Room name is too long'),
  buildingLocation: z
    .string()
    .trim()
    .min(1, 'Building or campus location is required')
    .max(150, 'Location is too long'),
  date: z.string().datetime({ message: 'Defense date must be a valid ISO datetime' }),
  sessionWindow: z
    .string()
    .trim()
    .min(1, 'Session window is required')
    .max(100, 'Session window is too long'),
});

export const assignDefensePanelSchema = z.object({
  members: z
    .array(
      z.object({
        userId: z.string().trim().min(1, 'Evaluator ID is required'),
        panelRole: z.enum(['CHAIR', 'MEMBER', 'SECRETARY']).default('MEMBER'),
        accessExpiresAt: optionalExpirySchema,
      })
    )
    .min(1, 'At least one panel member is required'),
});

export const createDefenseScheduleSchema = z
  .object({
    roomId: z.string().trim().min(1, 'Defense room is required'),
    studentId: z.string().trim().min(1, 'Student is required'),
    projectTitle: z
      .string()
      .trim()
      .min(3, 'Project title must be at least 3 characters')
      .max(200, 'Project title is too long'),
    scheduledStartTime: z
      .string()
      .datetime({ message: 'Start time must be a valid ISO datetime' }),
    scheduledEndTime: z
      .string()
      .datetime({ message: 'End time must be a valid ISO datetime' }),
  })
  .refine(
    (data) => new Date(data.scheduledEndTime) > new Date(data.scheduledStartTime),
    {
      message: 'End time must be after start time',
      path: ['scheduledEndTime'],
    }
  );

export const createRubricCriterionSchema = z.object({
  name: z.string().trim().min(2, 'Criterion name is required').max(120),
  description: z.string().trim().min(2, 'Description is required').max(500),
  maxScore: z.number().positive('Max score must be greater than 0').max(100),
  displayOrder: z.number().int().min(0).optional(),
});

export const updateRubricCriterionSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  description: z.string().trim().min(2).max(500).optional(),
  maxScore: z.number().positive().max(100).optional(),
  displayOrder: z.number().int().min(0).optional(),
  isActive: z.boolean().optional(),
});

export const roomParamsSchema = z.object({
  roomId: z.string().trim().min(1, 'Room ID is required'),
});

export const evaluatorParamsSchema = z.object({
  userId: z.string().trim().min(1, 'User ID is required'),
});

export const criterionParamsSchema = z.object({
  criterionId: z.string().trim().min(1, 'Criterion ID is required'),
});

export const evaluationParamsSchema = z.object({
  evaluationId: z.string().trim().min(1, 'Evaluation ID is required'),
});

export type CreateExternalEvaluatorDTO = z.infer<typeof createExternalEvaluatorSchema>;
export type UpdateExternalEvaluatorLifecycleDTO = z.infer<
  typeof updateExternalEvaluatorLifecycleSchema
>;
export type CreateDefenseRoomDTO = z.infer<typeof createDefenseRoomSchema>;
export type AssignDefensePanelDTO = z.infer<typeof assignDefensePanelSchema>;
export type CreateDefenseScheduleDTO = z.infer<typeof createDefenseScheduleSchema>;
export type CreateRubricCriterionDTO = z.infer<typeof createRubricCriterionSchema>;
export type UpdateRubricCriterionDTO = z.infer<typeof updateRubricCriterionSchema>;
