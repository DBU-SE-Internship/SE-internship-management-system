import { apiClient } from '@/lib/api-client';
import type { PaginatedResponse } from '@/types/api.types';
import type {
  ApplicationStatus,
  AvailableCompanyCapacityItem,
  CompanyFilterOptions,
  CompanyListResult,
  CompanySearchFilters,
  ReportStatus,
  ReportType,
  ResubmitReportPayload,
  StudentApplicationItem,
  StudentAssignedTaskItem,
  StudentEligibility,
  StudentFeedbackSummary,
  StudentPlacementDetails,
  StudentPlacementTaskItem,
  StudentReportContext,
  StudentReportItem,
  StudentTaskStatus,
  StudentTaskType,
  SubmitApplicationPayload,
  SubmitReportPayload,
  SubmitTaskWorkPayload,
  SupervisorTaskStatus,
  UpdateStudentTaskProgressPayload,
  UploadedReportFileResult,
  UploadedResumeResult,
  UploadedTaskAttachmentResult,
  WeeklyLogFieldsPayload,
} from '../types/student.types';

export const STUDENT_API_ORIGIN = (
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api'
).replace(/\/api$/, '');

function buildQueryString(filters: CompanySearchFilters): string {
  const params = new URLSearchParams();

  if (filters.page) params.set('page', String(filters.page));
  if (filters.limit) params.set('limit', String(filters.limit));
  if (filters.search?.trim()) params.set('search', filters.search.trim());
  if (filters.industrySector) params.set('industrySector', filters.industrySector);
  if (filters.academicYear) params.set('academicYear', filters.academicYear);
  if (filters.minSlots !== undefined && filters.minSlots > 0) {
    params.set('minSlots', String(filters.minSlots));
  }
  if (filters.sortBy) params.set('sortBy', filters.sortBy);
  if (filters.order) params.set('order', filters.order);

  const query = params.toString();
  return query ? `?${query}` : '';
}

export async function fetchAvailableCompanies(
  filters: CompanySearchFilters = {}
): Promise<CompanyListResult> {
  const queryString = buildQueryString(filters);
  const response = (await apiClient<AvailableCompanyCapacityItem[]>(
    `/student/companies${queryString}`
  )) as unknown as PaginatedResponse<AvailableCompanyCapacityItem>;

  return {
    items: response.data,
    pagination: response.pagination,
  };
}

export async function fetchCompanyFilters(): Promise<CompanyFilterOptions> {
  const response = await apiClient<CompanyFilterOptions>('/student/companies/filters');
  return response.data;
}

export async function fetchStudentEligibility(): Promise<StudentEligibility> {
  const response = await apiClient<StudentEligibility>('/student/eligibility');
  return response.data;
}

export async function fetchStudentApplications(
  status?: ApplicationStatus
): Promise<StudentApplicationItem[]> {
  const query = status ? `?status=${encodeURIComponent(status)}` : '';
  const response = await apiClient<StudentApplicationItem[]>(
    `/student/applications${query}`
  );
  return response.data;
}

async function uploadStudentAttachment<TResult = UploadedResumeResult>(
  endpoint:
    | '/student/resumes'
    | '/student/documents'
    | '/student/report-files'
    | '/supervisor/student/tasks/attachments',
  file: File
): Promise<TResult> {
  const response = await apiClient<TResult>(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': file.type || 'application/octet-stream',
      'X-File-Name': encodeURIComponent(file.name),
    },
    body: file,
  });
  return response.data;
}

export async function uploadStudentResume(
  file: File
): Promise<UploadedResumeResult> {
  return uploadStudentAttachment('/student/resumes', file);
}

export async function uploadStudentCertificate(
  file: File
): Promise<UploadedResumeResult> {
  return uploadStudentAttachment('/student/documents', file);
}

export async function submitInternshipApplication(
  payload: SubmitApplicationPayload
): Promise<StudentApplicationItem> {
  const response = await apiClient<StudentApplicationItem>('/student/applications', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return response.data;
}

export async function withdrawInternshipApplication(
  applicationId: string
): Promise<StudentApplicationItem> {
  const response = await apiClient<StudentApplicationItem>(
    `/student/applications/${encodeURIComponent(applicationId)}/withdraw`,
    {
      method: 'PATCH',
    }
  );
  return response.data;
}

export async function fetchStudentPlacement(): Promise<StudentPlacementDetails | null> {
  const response = await apiClient<StudentPlacementDetails | null>(
    '/student/placement'
  );
  return response.data;
}

export async function fetchStudentReportContext(): Promise<StudentReportContext> {
  const response = await apiClient<StudentReportContext>(
    '/student/reports/context'
  );
  return response.data;
}

export async function uploadStudentReportFile(
  file: File
): Promise<UploadedReportFileResult> {
  return uploadStudentAttachment<UploadedReportFileResult>(
    '/student/report-files',
    file
  );
}

export async function submitStudentReportRequest(
  payload: SubmitReportPayload
): Promise<StudentReportItem> {
  const response = await apiClient<StudentReportItem>('/student/reports', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return response.data;
}

export async function fetchStudentReports(filters?: {
  reportType?: ReportType;
  status?: ReportStatus;
}): Promise<StudentReportItem[]> {
  const params = new URLSearchParams();
  if (filters?.reportType) params.set('reportType', filters.reportType);
  if (filters?.status) params.set('status', filters.status);
  const query = params.toString();
  const response = await apiClient<StudentReportItem[]>(
    `/student/reports${query ? `?${query}` : ''}`
  );
  return response.data;
}

export async function resubmitStudentReportRequest(
  reportId: string,
  payload: ResubmitReportPayload
): Promise<StudentReportItem> {
  const response = await apiClient<StudentReportItem>(
    `/student/reports/${encodeURIComponent(reportId)}/resubmit`,
    {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }
  );
  return response.data;
}

export async function downloadWeeklyReportTemplatePdf(
  payload: WeeklyLogFieldsPayload & {
    weekNumber?: number;
    title?: string;
    summary?: string;
  }
): Promise<Blob> {
  const response = await fetch(
    `${STUDENT_API_ORIGIN}/api/student/reports/weekly-template-pdf`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(payload),
    }
  );

  if (!response.ok) {
    throw new Error('Unable to generate weekly internship report PDF.');
  }

  return response.blob();
}

export async function fetchStudentFeedbackOverview(): Promise<StudentFeedbackSummary> {
  const response = await apiClient<StudentFeedbackSummary>('/student/feedback');
  return response.data;
}

export async function fetchStudentAssignedTasks(
  status?: SupervisorTaskStatus
): Promise<StudentAssignedTaskItem[]> {
  const query = status ? `?status=${encodeURIComponent(status)}` : '';
  const response = await apiClient<StudentAssignedTaskItem[]>(
    `/supervisor/student/tasks${query}`
  );
  return response.data;
}

export async function uploadStudentTaskAttachment(
  file: File
): Promise<UploadedTaskAttachmentResult> {
  return uploadStudentAttachment<UploadedTaskAttachmentResult>(
    '/supervisor/student/tasks/attachments',
    file
  );
}

export async function submitStudentTaskWork(
  taskId: string,
  payload: SubmitTaskWorkPayload
): Promise<StudentAssignedTaskItem> {
  const response = await apiClient<StudentAssignedTaskItem>(
    `/supervisor/student/tasks/${encodeURIComponent(taskId)}/submissions`,
    {
      method: 'POST',
      body: JSON.stringify(payload),
    }
  );
  return response.data;
}

export async function fetchStudentPlacementTasks(filters?: {
  taskType?: StudentTaskType;
  status?: StudentTaskStatus;
}): Promise<StudentPlacementTaskItem[]> {
  const params = new URLSearchParams();
  if (filters?.taskType) params.set('taskType', filters.taskType);
  if (filters?.status) params.set('status', filters.status);
  const query = params.toString();
  const response = await apiClient<StudentPlacementTaskItem[]>(
    `/student/tasks${query ? `?${query}` : ''}`
  );
  return response.data;
}

export async function updateStudentPlacementTaskProgress(
  taskId: string,
  payload: UpdateStudentTaskProgressPayload
): Promise<StudentPlacementTaskItem> {
  const response = await apiClient<StudentPlacementTaskItem>(
    `/student/tasks/${encodeURIComponent(taskId)}/progress`,
    {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }
  );
  return response.data;
}
