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

export function personNameField(label: string, min = 2, max = 120) {
  return z
    .string()
    .trim()
    .min(min, `${label} must have at least ${min} characters.`)
    .max(max, `${label} cannot exceed ${max} characters.`)
    .superRefine((value, ctx) => {
      if (!hasNoDigits(value)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `${label} cannot contain numbers.`,
        });
        return;
      }
      if (!isValidPersonName(value)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `${label} must contain only valid letters, spaces, hyphens, or apostrophes.`,
        });
      }
    });
}

export function noDigitTextField(label: string, min = 2, max = 120) {
  return z
    .string()
    .trim()
    .min(
      min,
      `${label} must have at least ${min} character${min === 1 ? '' : 's'}.`
    )
    .max(max, `${label} cannot exceed ${max} characters.`)
    .superRefine((value, ctx) => {
      if (!hasNoDigits(value)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `${label} cannot contain numbers.`,
        });
        return;
      }
      if (!isValidNoDigitLabel(value)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `${label} must contain valid text without unsupported symbols.`,
        });
      }
    });
}

export function optionalNoDigitTextField(label: string, max = 120, min = 2) {
  return z
    .string()
    .trim()
    .max(max, `${label} cannot exceed ${max} characters.`)
    .superRefine((value, ctx) => {
      if (!value) return;
      if (value.length < min) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `${label} must have at least ${min} characters.`,
        });
        return;
      }
      if (!hasNoDigits(value)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `${label} cannot contain numbers.`,
        });
        return;
      }
      if (!isValidNoDigitLabel(value)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `${label} must contain valid text without unsupported symbols.`,
        });
      }
    });
}

export function meaningfulTextField(label: string, min = 2, max = 255) {
  return z
    .string()
    .trim()
    .min(min, `${label} must have at least ${min} characters.`)
    .max(max, `${label} cannot exceed ${max} characters.`)
    .refine(
      (value) => TWO_LETTERS_REGEX.test(value),
      `${label} must include descriptive text (cannot be only numbers or symbols).`
    );
}

export function optionalMeaningfulTextField(label: string, max = 1000) {
  return z
    .string()
    .trim()
    .max(max, `${label} cannot exceed ${max} characters.`)
    .refine(
      (value) => value === '' || TWO_LETTERS_REGEX.test(value),
      `${label} must include descriptive text (cannot be only numbers or symbols).`
    );
}

export function phoneField(label = 'Phone number') {
  return z
    .string()
    .trim()
    .refine(
      isValidPhoneNumber,
      `Enter a valid ${label.toLowerCase()} (7–15 digits).`
    );
}

export function optionalPhoneField(label = 'Phone number') {
  return z
    .string()
    .trim()
    .refine(
      (value) => value === '' || isValidPhoneNumber(value),
      `Enter a valid ${label.toLowerCase()} (7–15 digits).`
    );
}

export function optionalEthiopianPhoneField(label = 'Phone number') {
  return z
    .string()
    .trim()
    .refine(
      (value) => value === '' || isValidEthiopianMobilePhone(value),
      `Enter a valid Ethiopian ${label.toLowerCase()} (09..., 07..., +2519..., or +2517...).`
    );
}

export function tinNumberField() {
  return z
    .string()
    .trim()
    .min(3, 'TIN / registration number must be at least 3 characters.')
    .max(50, 'TIN / registration number cannot exceed 50 characters.')
    .refine(
      (value) => TIN_ALLOWED_REGEX.test(value),
      'TIN / registration number may contain only letters, numbers, and hyphens.'
    );
}

export function courseCodeField() {
  return z
    .string()
    .trim()
    .max(24, 'Course code cannot exceed 24 characters.')
    .refine(
      (value) => value === '' || COURSE_CODE_ALLOWED_REGEX.test(value),
      'Course code must start with a letter and use letters, digits, spaces, or hyphens (e.g. SE-301).'
    );
}

export function websiteUrlField() {
  return z
    .string()
    .trim()
    .refine(
      isValidHttpUrl,
      'Enter a valid official website URL (including http:// or https://).'
    );
}

export function optionalWebsiteUrlField() {
  return z
    .string()
    .trim()
    .refine(
      (value) => value === '' || isValidHttpUrl(value),
      'Enter a valid official website URL (including http:// or https://).'
    );
}
