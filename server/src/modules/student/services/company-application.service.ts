import { USER_STATUSES } from '../../../shared/constants/roles';
import type { PaginationMeta } from '../../../shared/types/common.types';
import type { AuthenticatedUser } from '../../../shared/types/express';
import { AppError } from '../../../shared/utils/AppError';
import type {
  AvailableCompanyCapacityDTO,
  CompanyCapacityRecord,
  CompanyFilterOptionsDTO,
  CompanyRecord,
  PlacementApplicationRecord,
  StudentApplicationDTO,
  StudentEligibilityDTO,
} from '../types';
import type {
  ApplicationFilterQueryDTO,
  CompanySearchQueryDTO,
  SubmitApplicationDTO,
} from '../validations/company-application.validation';
import {
  COMPANIES,
  COMPANY_CAPACITIES,
  PLACEMENT_APPLICATIONS,
  PLACEMENTS,
  getOrCreateStudentProfile,
} from './student-store';

function getCompanyMap(): Map<string, CompanyRecord> {
  return new Map(COMPANIES.map((company) => [company.id, company]));
}

function getCapacityMap(): Map<string, CompanyCapacityRecord> {
  return new Map(COMPANY_CAPACITIES.map((capacity) => [capacity.id, capacity]));
}

function isApprovedAndAvailableCapacity(
  capacity: CompanyCapacityRecord,
  company: CompanyRecord | undefined
): company is CompanyRecord {
  return Boolean(
    company &&
      company.partnershipStatus === 'ACTIVE' &&
      capacity.status === 'APPROVED' &&
      capacity.remainingSlots > 0
  );
}

function buildStudentApplicationMap(
  studentId: string
): Map<string, PlacementApplicationRecord> {
  const map = new Map<string, PlacementApplicationRecord>();
  for (const application of PLACEMENT_APPLICATIONS) {
    if (application.studentId === studentId) {
      map.set(application.capacityId, application);
    }
  }
  return map;
}

function mapCapacityToDTO(
  capacity: CompanyCapacityRecord,
  company: CompanyRecord,
  existingApplication?: PlacementApplicationRecord
): AvailableCompanyCapacityDTO {
  return {
    capacityId: capacity.id,
    companyId: company.id,
    companyName: company.name,
    industrySector: company.industrySector,
    address: company.address,
    website: company.website,
    contactEmail: company.contactEmail,
    partnershipStatus: company.partnershipStatus,
    academicYear: capacity.academicYear,
    totalSlots: capacity.totalSlots,
    remainingSlots: capacity.remainingSlots,
    criteria: capacity.criteria,
    status: capacity.status,
    approvedAt: capacity.approvedAt,
    createdAt: capacity.createdAt,
    hasApplied: Boolean(
      existingApplication && existingApplication.status !== 'WITHDRAWN'
    ),
    applicationStatus: existingApplication ? existingApplication.status : null,
  };
}

function mapApplicationToDTO(
  application: PlacementApplicationRecord,
  capacity: CompanyCapacityRecord | undefined,
  company: CompanyRecord | undefined
): StudentApplicationDTO {
  return {
    id: application.id,
    studentId: application.studentId,
    capacityId: application.capacityId,
    companyId: company?.id ?? '',
    companyName: company?.name ?? 'Unknown Company',
    industrySector: company?.industrySector ?? 'Unknown',
    address: company?.address ?? '',
    academicYear: capacity?.academicYear ?? '',
    coverNote: application.coverNote,
    status: application.status,
    reviewNote: application.reviewNote,
    reviewedAt: application.reviewedAt,
    createdAt: application.createdAt,
    updatedAt: application.updatedAt,
  };
}

export async function evaluateStudentEligibility(
  user: AuthenticatedUser
): Promise<StudentEligibilityDTO> {
  const profile = await getOrCreateStudentProfile(user);
  const hasActivePlacement = PLACEMENTS.some(
    (placement) =>
      placement.studentId === user.id &&
      (placement.status === 'ACTIVE' || placement.status === 'ASSIGNED')
  );

  const reasons: string[] = [];

  if (user.status === USER_STATUSES.PENDING_PASSWORD_CHANGE) {
    reasons.push('You must complete your initial password setup before applying.');
  } else if (user.status !== USER_STATUSES.ACTIVE) {
    reasons.push('Your student account is currently inactive.');
  }

  if (profile.enrollmentStatus !== 'ACTIVE') {
    reasons.push(`Your enrollment status (${profile.enrollmentStatus}) is not active.`);
  }

  if (!profile.isEligible) {
    reasons.push('You are currently marked as ineligible for internship placement.');
  }

  if (hasActivePlacement) {
    reasons.push('You already have an assigned or active internship placement.');
  }

  const fullName = [profile.firstName, profile.middleName, profile.lastName]
    .filter(Boolean)
    .join(' ');

  return {
    userId: user.id,
    studentId: profile.studentId,
    fullName,
    firstName: profile.firstName,
    middleName: profile.middleName,
    lastName: profile.lastName,
    gender: profile.gender,
    email: profile.email,
    phoneNumber: profile.phoneNumber,
    department: profile.department,
    program: profile.program,
    batch: profile.batch,
    enrollmentStatus: profile.enrollmentStatus,
    academicYear: profile.academicYear,
    cgpa: profile.cgpa,
    isEligible: profile.isEligible,
    accountStatus: user.status,
    hasActivePlacement,
    canApply: reasons.length === 0,
    reasons,
  };
}

export function getAvailableCompanyFilters(): CompanyFilterOptionsDTO {
  const companyMap = getCompanyMap();
  const sectors = new Set<string>();
  const academicYears = new Set<string>();

  for (const capacity of COMPANY_CAPACITIES) {
    const company = companyMap.get(capacity.companyId);
    if (isApprovedAndAvailableCapacity(capacity, company)) {
      sectors.add(company.industrySector);
      academicYears.add(capacity.academicYear);
    }
  }

  return {
    sectors: Array.from(sectors).sort((a, b) => a.localeCompare(b)),
    academicYears: Array.from(academicYears).sort((a, b) => b.localeCompare(a)),
  };
}

export function listAvailableCompanyCapacities(
  studentUserId: string,
  query: CompanySearchQueryDTO
): { items: AvailableCompanyCapacityDTO[]; pagination: PaginationMeta } {
  const companyMap = getCompanyMap();
  const studentApplications = buildStudentApplicationMap(studentUserId);

  const searchLower = query.search?.toLowerCase();
  const sectorLower = query.industrySector?.toLowerCase();

  const filtered: AvailableCompanyCapacityDTO[] = [];

  for (const capacity of COMPANY_CAPACITIES) {
    const company = companyMap.get(capacity.companyId);
    if (!isApprovedAndAvailableCapacity(capacity, company)) {
      continue;
    }

    if (sectorLower && company.industrySector.toLowerCase() !== sectorLower) {
      continue;
    }

    if (query.academicYear && capacity.academicYear !== query.academicYear) {
      continue;
    }

    if (query.minSlots !== undefined && capacity.remainingSlots < query.minSlots) {
      continue;
    }

    if (searchLower) {
      const searchable = [
        company.name,
        company.industrySector,
        company.address,
        capacity.criteria,
        capacity.academicYear,
      ]
        .join(' ')
        .toLowerCase();

      if (!searchable.includes(searchLower)) {
        continue;
      }
    }

    filtered.push(
      mapCapacityToDTO(capacity, company, studentApplications.get(capacity.id))
    );
  }

  const direction = query.order === 'asc' ? 1 : -1;
  filtered.sort((a, b) => {
    switch (query.sortBy) {
      case 'companyName':
        return a.companyName.localeCompare(b.companyName) * direction;
      case 'remainingSlots':
        return (a.remainingSlots - b.remainingSlots) * direction;
      case 'academicYear':
        return a.academicYear.localeCompare(b.academicYear) * direction;
      case 'createdAt':
      default:
        return (
          (new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()) *
          direction
        );
    }
  });

  const totalItems = filtered.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / query.limit));
  const currentPage = Math.min(query.page, totalPages);
  const startIndex = (currentPage - 1) * query.limit;
  const items = filtered.slice(startIndex, startIndex + query.limit);

  const pagination: PaginationMeta = {
    page: currentPage,
    limit: query.limit,
    totalItems,
    totalPages,
    hasNextPage: currentPage < totalPages,
    hasPrevPage: currentPage > 1,
  };

  return { items, pagination };
}

export function getAvailableCompanyCapacityById(
  studentUserId: string,
  capacityId: string
): AvailableCompanyCapacityDTO {
  const companyMap = getCompanyMap();
  const capacity = COMPANY_CAPACITIES.find((item) => item.id === capacityId);

  if (!capacity) {
    throw new AppError('Internship capacity post not found.', 404, 'NOT_FOUND');
  }

  const company = companyMap.get(capacity.companyId);
  if (!isApprovedAndAvailableCapacity(capacity, company)) {
    throw new AppError(
      'This internship capacity is not approved or has no available slots.',
      404,
      'NOT_FOUND'
    );
  }

  const existingApplication = PLACEMENT_APPLICATIONS.find(
    (app) => app.studentId === studentUserId && app.capacityId === capacityId
  );

  return mapCapacityToDTO(capacity, company, existingApplication);
}

export async function submitStudentApplication(
  user: AuthenticatedUser,
  payload: SubmitApplicationDTO
): Promise<StudentApplicationDTO> {
  const eligibility = await evaluateStudentEligibility(user);

  if (eligibility.accountStatus === USER_STATUSES.PENDING_PASSWORD_CHANGE) {
    throw new AppError(
      'Password setup is required before submitting internship applications.',
      403,
      'FORBIDDEN'
    );
  }

  if (!eligibility.isEligible || eligibility.enrollmentStatus !== 'ACTIVE') {
    throw new AppError(
      eligibility.reasons[0] ||
        'You are not eligible to submit an internship application.',
      403,
      'FORBIDDEN'
    );
  }

  if (eligibility.hasActivePlacement) {
    throw new AppError(
      'Students with an active or assigned placement cannot submit new applications.',
      409,
      'CONFLICT'
    );
  }

  const companyMap = getCompanyMap();
  const capacity = COMPANY_CAPACITIES.find((item) => item.id === payload.capacityId);
  const company = capacity ? companyMap.get(capacity.companyId) : undefined;

  if (
    !capacity ||
    !company ||
    company.partnershipStatus !== 'ACTIVE' ||
    capacity.status !== 'APPROVED'
  ) {
    throw new AppError(
      'Selected company capacity is unavailable or not approved by the Department Head.',
      404,
      'NOT_FOUND'
    );
  }

  if (capacity.remainingSlots <= 0) {
    throw new AppError(
      'This company capacity currently has no remaining internship slots.',
      409,
      'CONFLICT'
    );
  }

  const existingRecord = PLACEMENT_APPLICATIONS.find(
    (application) =>
      application.studentId === user.id &&
      application.capacityId === payload.capacityId
  );

  if (existingRecord && existingRecord.status !== 'WITHDRAWN') {
    throw new AppError(
      'You have already submitted an application for this company capacity.',
      409,
      'CONFLICT'
    );
  }

  const now = new Date().toISOString();

  if (existingRecord && existingRecord.status === 'WITHDRAWN') {
    existingRecord.coverNote = payload.coverNote ?? null;
    existingRecord.status = 'PENDING';
    existingRecord.reviewedById = null;
    existingRecord.reviewedAt = null;
    existingRecord.reviewNote = null;
    existingRecord.updatedAt = now;

    return mapApplicationToDTO(existingRecord, capacity, company);
  }

  const created: PlacementApplicationRecord = {
    id: `app-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    studentId: user.id,
    capacityId: capacity.id,
    coverNote: payload.coverNote ?? null,
    status: 'PENDING',
    reviewedById: null,
    reviewedAt: null,
    reviewNote: null,
    createdAt: now,
    updatedAt: now,
  };

  PLACEMENT_APPLICATIONS.push(created);

  return mapApplicationToDTO(created, capacity, company);
}

export function listStudentApplications(
  studentUserId: string,
  filter: ApplicationFilterQueryDTO = {}
): StudentApplicationDTO[] {
  const companyMap = getCompanyMap();
  const capacityMap = getCapacityMap();

  return PLACEMENT_APPLICATIONS.filter((app) => {
    if (app.studentId !== studentUserId) return false;
    if (filter.status && app.status !== filter.status) return false;
    return true;
  })
    .sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    )
    .map((app) => {
      const capacity = capacityMap.get(app.capacityId);
      const company = capacity ? companyMap.get(capacity.companyId) : undefined;
      return mapApplicationToDTO(app, capacity, company);
    });
}

export function getStudentApplicationById(
  studentUserId: string,
  applicationId: string
): StudentApplicationDTO {
  const application = PLACEMENT_APPLICATIONS.find(
    (app) => app.id === applicationId
  );

  if (!application) {
    throw new AppError('Internship application not found.', 404, 'NOT_FOUND');
  }

  if (application.studentId !== studentUserId) {
    throw new AppError(
      'You are not authorized to access another student’s application.',
      403,
      'FORBIDDEN'
    );
  }

  const capacity = getCapacityMap().get(application.capacityId);
  const company = capacity ? getCompanyMap().get(capacity.companyId) : undefined;

  return mapApplicationToDTO(application, capacity, company);
}

export function withdrawStudentApplication(
  studentUserId: string,
  applicationId: string
): StudentApplicationDTO {
  const application = PLACEMENT_APPLICATIONS.find(
    (app) => app.id === applicationId
  );

  if (!application) {
    throw new AppError('Internship application not found.', 404, 'NOT_FOUND');
  }

  if (application.studentId !== studentUserId) {
    throw new AppError(
      'You are not authorized to withdraw another student’s application.',
      403,
      'FORBIDDEN'
    );
  }

  if (application.status !== 'PENDING') {
    throw new AppError(
      `Cannot withdraw an application with status ${application.status}. Only PENDING applications can be withdrawn.`,
      409,
      'CONFLICT'
    );
  }

  application.status = 'WITHDRAWN';
  application.updatedAt = new Date().toISOString();

  const capacity = getCapacityMap().get(application.capacityId);
  const company = capacity ? getCompanyMap().get(capacity.companyId) : undefined;

  return mapApplicationToDTO(application, capacity, company);
}
