export const SUPERVISOR_INPUT_LIMITS = {
  studentSearchMax: 100,

  taskSearchMax: 100,
  projectNameMax: 120,
  taskTitleMin: 3,
  taskTitleMax: 150,
  taskInstructionsMin: 5,
  taskInstructionsMax: 3000,
  taskCancelReasonMax: 500,
  taskReviewFeedbackMin: 3,
  taskReviewFeedbackMax: 2000,
  taskAttachmentMaxBytes: 10 * 1024 * 1024,

  attendanceRemarkMax: 500,

  evaluationMonthLabelMin: 1,
  evaluationMonthLabelMax: 60,
  evaluationRemarkMax: 1000,
  evaluationSignatureMin: 2,
  evaluationSignatureMax: 120,
  evaluationOverallCommentMax: 2000,

  finalReportSearchMax: 120,
  completionSummaryMin: 20,
  completionSummaryMax: 5000,
  tasksOverviewMin: 10,
  tasksOverviewMax: 4000,
  attendanceOverviewMin: 10,
  attendanceOverviewMax: 4000,
  strengthsMin: 10,
  strengthsMax: 3000,
  areasForImprovementMax: 3000,
  recommendationMin: 10,
  recommendationMax: 3000,
  organizationBenefitMin: 10,
  organizationBenefitMax: 3000,
  functionalAreaMin: 2,
  functionalAreaMax: 250,
  functionalAreaStrengthsMin: 10,
  functionalAreaStrengthsMax: 3000,
  observedDevelopmentMin: 10,
  observedDevelopmentMax: 3000,
  completedProjectsSummaryMin: 10,
  completedProjectsSummaryMax: 4000,
  employAgainReasonMax: 2000,

  messageSearchMax: 100,
  messageContentMax: 4000,
  messageAttachmentMaxBytes: 10 * 1024 * 1024,

  visitNoteMax: 1000,
} as const;

const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Validates an optional or required YYYY-MM-DD date string and optionally prevents future dates.
 */
export function validateIsoDateField(
  value: string,
  options: { required?: boolean; maxDateIso?: string; label?: string } = {}
): string | null {
  const { required = false, maxDateIso, label = 'Date' } = options;
  const trimmed = value.trim();

  if (!trimmed) {
    return required ? `${label} is required.` : null;
  }

  if (!ISO_DATE_PATTERN.test(trimmed)) {
    return `Enter a valid ${label.toLowerCase()} (YYYY-MM-DD).`;
  }

  const parsed = new Date(`${trimmed}T00:00:00.000Z`);
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== trimmed) {
    return `Enter a valid ${label.toLowerCase()}.`;
  }

  if (maxDateIso && trimmed > maxDateIso) {
    return `${label} cannot be in the future.`;
  }

  return null;
}

/**
 * Validates trimmed string min/max length bounds.
 */
export function validateTextLength(
  value: string,
  options: {
    label: string;
    min?: number;
    max: number;
    required?: boolean;
  }
): string | null {
  const { label, min = 0, max, required = false } = options;
  const trimmed = value.trim();

  if (required && trimmed.length === 0) {
    return `${label} is required.`;
  }

  if (trimmed.length > 0 && min > 0 && trimmed.length < min) {
    return `${label} must be at least ${min} characters.`;
  }

  if (trimmed.length > max) {
    return `${label} must not exceed ${max} characters.`;
  }

  return null;
}
