import { z } from 'zod';

const DIGIT_REGEX = /\d/;
const LETTER_REGEX = /\p{L}/u;
const TWO_LETTERS_REGEX = /\p{L}.*\p{L}/u;
const PERSON_NAME_ALLOWED_REGEX = /^[\p{L}][\p{L}\s'.-]*$/u;
const LABEL_TEXT_ALLOWED_REGEX = /^[\p{L}.][\p{L}\s'.&#+/():,-]*$/u;
const PHONE_ALLOWED_REGEX = /^\+?[0-9\s()-]{7,20}$/;
const ETHIOPIAN_MOBILE_REGEX = /^(?:\+251[79]\d{8}|0[79]\d{8})$/;
const ETHIOPIAN_PHONE_CHARS_REGEX = /^[+0-9\s()-]+$/;
const TIN_ALLOWED_REGEX = /^[A-Za-z0-9-]{3,50}$/;
const COURSE_CODE_ALLOWED_REGEX = /^[A-Za-z][A-Za-z0-9\s-]{1,23}$/;

export function hasNoDigits(value: string): boolean {
  return !DIGIT_REGEX.test(value);
}

export function isValidPersonName(value: string): boolean {
  return (
    hasNoDigits(value) &&
    TWO_LETTERS_REGEX.test(value) &&
    PERSON_NAME_ALLOWED_REGEX.test(value)
  );
}

export function isValidNoDigitLabel(value: string): boolean {
  return (
    hasNoDigits(value) &&
    LETTER_REGEX.test(value) &&
    LABEL_TEXT_ALLOWED_REGEX.test(value)
  );
}

export function isValidPhoneNumber(value: string): boolean {
  if (!PHONE_ALLOWED_REGEX.test(value)) {
    return false;
  }
  const digitCount = value.replace(/\D/g, '').length;
  return digitCount >= 7 && digitCount <= 15;
}

export function isValidEthiopianMobilePhone(value: string): boolean {
  if (!ETHIOPIAN_PHONE_CHARS_REGEX.test(value)) {
    return false;
  }
  const normalized = value.replace(/[\s()-]/g, '');
  return ETHIOPIAN_MOBILE_REGEX.test(normalized);
}

export function isValidHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return (
      (url.protocol === 'http:' || url.protocol === 'https:') &&
      url.hostname.includes('.')
    );
  } catch {
    return false;
  }
}

export function requiredPersonNameSchema(
  label: string,
  min = 2,
  max = 120
): z.ZodEffects<z.ZodString, string, string> {
  return z
    .string({ required_error: `${label} is required` })
    .trim()
    .min(min, `${label} must be at least ${min} characters`)
    .max(max, `${label} cannot exceed ${max} characters`)
    .superRefine((value, ctx) => {
      if (!hasNoDigits(value)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `${label} cannot contain numbers`,
        });
        return;
      }
      if (!isValidPersonName(value)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `${label} must contain only valid letters, spaces, hyphens, or apostrophes`,
        });
      }
    });
}

export function optionalPersonNameSchema(label: string, min = 1, max = 100) {
  return z.preprocess(
    (value) =>
      typeof value === 'string' && value.trim() === '' ? undefined : value,
    z
      .string()
      .trim()
      .min(min, `${label} must be at least ${min} character`)
      .max(max, `${label} cannot exceed ${max} characters`)
      .refine(hasNoDigits, `${label} cannot contain numbers`)
      .refine(
        (val) => LETTER_REGEX.test(val) && PERSON_NAME_ALLOWED_REGEX.test(val),
        `${label} must contain only valid letters, spaces, hyphens, or apostrophes`
      )
      .optional()
  );
}

export function requiredNoDigitTextSchema(
  label: string,
  min = 2,
  max = 120
): z.ZodEffects<z.ZodString, string, string> {
  return z
    .string({ required_error: `${label} is required` })
    .trim()
    .min(min, `${label} must be at least ${min} character${min === 1 ? '' : 's'}`)
    .max(max, `${label} cannot exceed ${max} characters`)
    .superRefine((value, ctx) => {
      if (!hasNoDigits(value)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `${label} cannot contain numbers`,
        });
        return;
      }
      if (!isValidNoDigitLabel(value)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `${label} must contain valid text without unsupported symbols`,
        });
      }
    });
}

export function optionalNoDigitTextUndefined(
  label: string,
  max = 120,
  min = 2
) {
  return z.preprocess(
    (value) =>
      typeof value === 'string' && value.trim() === '' ? undefined : value,
    z
      .string()
      .trim()
      .min(min, `${label} must be at least ${min} characters`)
      .max(max, `${label} cannot exceed ${max} characters`)
      .refine(hasNoDigits, `${label} cannot contain numbers`)
      .refine(
        isValidNoDigitLabel,
        `${label} must contain valid text without unsupported symbols`
      )
      .optional()
  );
}

export function optionalNoDigitTextNullable(
  label: string,
  max = 120,
  min = 2
) {
  return z
    .string()
    .trim()
    .max(max, `${label} cannot exceed ${max} characters`)
    .nullable()
    .optional()
    .superRefine((val, ctx) => {
      if (!val) return;
      if (val.length < min) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `${label} must be at least ${min} characters`,
        });
        return;
      }
      if (!hasNoDigits(val)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `${label} cannot contain numbers`,
        });
        return;
      }
      if (!isValidNoDigitLabel(val)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `${label} must contain valid text without unsupported symbols`,
        });
      }
    })
    .transform((val) => (val && val.length > 0 ? val : null));
}

export function requiredMeaningfulTextSchema(
  label: string,
  min = 2,
  max = 255
) {
  return z
    .string({ required_error: `${label} is required` })
    .trim()
    .min(min, `${label} must be at least ${min} characters`)
    .max(max, `${label} cannot exceed ${max} characters`)
    .refine(
      (val) => TWO_LETTERS_REGEX.test(val),
      `${label} must include descriptive text (cannot be only numbers or symbols)`
    );
}

export function optionalMeaningfulTextUndefined(label: string, max = 1000) {
  return z.preprocess(
    (value) =>
      typeof value === 'string' && value.trim() === '' ? undefined : value,
    z
      .string()
      .trim()
      .max(max, `${label} cannot exceed ${max} characters`)
      .refine(
        (val) => TWO_LETTERS_REGEX.test(val),
        `${label} must include descriptive text (cannot be only numbers or symbols)`
      )
      .optional()
  );
}

export function optionalMeaningfulTextNullable(label: string, max = 500) {
  return z
    .string()
    .trim()
    .max(max, `${label} cannot exceed ${max} characters`)
    .nullable()
    .optional()
    .refine(
      (val) => !val || TWO_LETTERS_REGEX.test(val),
      `${label} must include descriptive text (cannot be only numbers or symbols)`
    )
    .transform((val) => (val && val.length > 0 ? val : null));
}

export function requiredPhoneSchema(label = 'Phone number') {
  return z
    .string({ required_error: `${label} is required` })
    .trim()
    .refine(
      isValidPhoneNumber,
      `${label} must be a valid phone number (7–15 digits)`
    );
}

export function optionalPhoneUndefined(label = 'Phone number') {
  return z.preprocess(
    (value) =>
      typeof value === 'string' && value.trim() === '' ? undefined : value,
    z
      .string()
      .trim()
      .refine(
        isValidPhoneNumber,
        `${label} must be a valid phone number (7–15 digits)`
      )
      .optional()
  );
}

export function optionalPhoneNullable(label = 'Phone number') {
  return z.preprocess(
    (value) =>
      typeof value === 'string' && value.trim() === '' ? undefined : value,
    z
      .string()
      .trim()
      .refine(
        isValidPhoneNumber,
        `${label} must be a valid phone number (7–15 digits)`
      )
      .nullable()
      .optional()
  );
}

export function optionalEthiopianPhoneNullable(label = 'Phone number') {
  return z.preprocess(
    (value) =>
      typeof value === 'string' && value.trim() === '' ? undefined : value,
    z
      .string()
      .trim()
      .refine(
        isValidEthiopianMobilePhone,
        `${label} must be a valid Ethiopian phone number (09..., 07..., +2519..., or +2517...)`
      )
      .nullable()
      .optional()
  );
}

export function requiredTinNumberSchema() {
  return z
    .string({
      required_error: 'Commercial registration / TIN number is required',
    })
    .trim()
    .min(3, 'TIN / registration number must be at least 3 characters')
    .max(50, 'TIN / registration number cannot exceed 50 characters')
    .refine(
      (val) => TIN_ALLOWED_REGEX.test(val),
      'TIN / registration number may contain only letters, numbers, and hyphens'
    )
    .transform((val) => val.toUpperCase());
}

export function optionalCourseCodeNullable() {
  return z
    .string()
    .trim()
    .max(24, 'Course code cannot exceed 24 characters')
    .nullable()
    .optional()
    .refine(
      (val) => !val || COURSE_CODE_ALLOWED_REGEX.test(val),
      'Course code must start with a letter and use letters, digits, spaces, or hyphens (e.g. SE-301)'
    )
    .transform((val) => (val && val.length > 0 ? val : null));
}

export function requiredWebsiteUrlSchema() {
  return z
    .string({ required_error: 'Official website URL is required' })
    .trim()
    .refine(
      isValidHttpUrl,
      'Please provide a valid official website URL (including http:// or https://)'
    );
}
