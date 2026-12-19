export interface RecommendationPlaceholderContext {
  studentName: string;
  studentIdentifier?: string | null;
  department?: string | null;
  companyName: string;
  startDate: string | Date;
  endDate: string | Date;
  academicYear?: string | null;
  assignedTechnicalArea?: string | null;
  supervisorName?: string | null;
  evaluationPercentage?: number | null;
  issueDateText?: string | null;
  signerName?: string | null;
  signerTitle?: string | null;
}

export interface RecommendationPlaceholderOption {
  token: string;
  label: string;
}

export const RECOMMENDATION_TEMPLATE_PLACEHOLDERS: RecommendationPlaceholderOption[] =
  [
    { token: '{{student.full_name}}', label: 'Student Name' },
    { token: '{{student.id}}', label: 'Student ID' },
    { token: '{{student.department}}', label: 'Department' },
    { token: '{{company.name}}', label: 'Company Name' },
    { token: '{{internship.start_date}}', label: 'Start Date' },
    { token: '{{internship.end_date}}', label: 'End Date' },
    { token: '{{internship.technical_area}}', label: 'Technical Area' },
    { token: '{{internship.academic_year}}', label: 'Academic Year' },
    { token: '{{supervisor.name}}', label: 'Supervisor' },
    { token: '{{evaluation.score}}', label: 'Evaluation %' },
    { token: '{{issue.date}}', label: 'Issue Date' },
  ];

function formatReadableUtcDate(value: string | Date): string {
  const date = typeof value === 'string' ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) {
    return typeof value === 'string' ? value : '';
  }
  return new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}

export function resolveRecommendationPlaceholders(
  text: string,
  context: RecommendationPlaceholderContext
): string {
  if (!text || !text.includes('{{')) {
    return text;
  }

  const startDateText = formatReadableUtcDate(context.startDate);
  const endDateText = formatReadableUtcDate(context.endDate);
  const issueDateText =
    context.issueDateText?.trim() || formatReadableUtcDate(new Date());
  const scoreText =
    context.evaluationPercentage !== null &&
    context.evaluationPercentage !== undefined
      ? `${context.evaluationPercentage.toFixed(1)}%`
      : 'Completed';

  const lookup: Record<string, string> = {
    'student.full_name': context.studentName,
    'student.fullname': context.studentName,
    'student.name': context.studentName,
    'student.id': context.studentIdentifier?.trim() || 'ID pending',
    'student.identifier': context.studentIdentifier?.trim() || 'ID pending',
    'student.student_id': context.studentIdentifier?.trim() || 'ID pending',
    'student.department': context.department?.trim() || 'Software Engineering',
    'company.name': context.companyName,
    'internship.start_date': startDateText,
    'internship.startdate': startDateText,
    'internship.end_date': endDateText,
    'internship.enddate': endDateText,
    'internship.technical_area':
      context.assignedTechnicalArea?.trim() || 'Software Engineering Internship',
    'internship.area':
      context.assignedTechnicalArea?.trim() || 'Software Engineering Internship',
    'internship.role':
      context.assignedTechnicalArea?.trim() || 'Software Engineering Internship',
    'internship.academic_year': context.academicYear?.trim() || '',
    'internship.academicyear': context.academicYear?.trim() || '',
    'supervisor.name': context.supervisorName?.trim() || 'Industry Supervisor',
    'evaluation.score': scoreText,
    'evaluation.percentage': scoreText,
    'issue.date': issueDateText,
    'issue.date_text': issueDateText,
    'signer.name': context.signerName?.trim() || '',
    'signer.title': context.signerTitle?.trim() || '',
  };

  return text.replace(/\{\{\s*([a-zA-Z0-9_.]+)\s*\}\}/g, (match, rawKey) => {
    const key = String(rawKey).toLowerCase();
    return Object.prototype.hasOwnProperty.call(lookup, key)
      ? lookup[key]
      : match;
  });
}
