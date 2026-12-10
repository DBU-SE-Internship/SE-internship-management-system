import { prisma } from '../../../config/prisma';
import type { AuthenticatedUser } from '../../../shared/types/express';
import { AppError } from '../../../shared/utils/AppError';
import { buildSinglePagePdf } from '../utils/pdf-builder';
import type {
  AssignedMentorDTO,
  AssignedSupervisorDTO,
  PlacementCompanySummaryDTO,
  PlacementRecord,
  PlacementStatus,
  StudentAssignedMentorDetailsDTO,
  StudentAssignedSupervisorDetailsDTO,
  StudentPlacementDTO,
  StudentPlacementRunSummaryDTO,
  StudentProfileRecord,
} from '../types';
import {
  ASSIGNED_MENTORS,
  ASSIGNED_SUPERVISORS,
  ASSIGNMENT_LETTERS,
  PLACEMENTS,
  getOrCreateStudentProfile,
} from './student-store';

const FINALIZED_PRIORITY: Record<PlacementStatus, number> = {
  ACTIVE: 3,
  ASSIGNED: 2,
  COMPLETED: 1,
  TERMINATED: 0,
};

function buildOfficialAssignmentLetterPdf(
  placement: StudentPlacementDTO,
  student: StudentProfileRecord
): Buffer {
  const fullStudentName = [student.firstName, student.middleName, student.lastName]
    .filter(Boolean)
    .join(' ');

  const lines = [
    'DEBRE BIRHAN UNIVERSITY - DEPARTMENT OF SOFTWARE ENGINEERING',
    'SEIMS OFFICIAL INTERNSHIP PLACEMENT ASSIGNMENT LETTER',
    '------------------------------------------------------------------------',
    `Placement ID: ${placement.id}`,
    `Academic Year: ${placement.academicYear}     Status: ${placement.status}`,
    `Issued Date: ${new Date().toISOString().slice(0, 10)}`,
    '',
    'STUDENT INFORMATION',
    `Full Name: ${fullStudentName}`,
    `Student ID: ${student.studentId}`,
    `Department / Program: ${student.department} (${student.program}, Batch ${student.batch})`,
    '',
    'HOSTING INDUSTRY PARTNER',
    `Company Name: ${placement.company.name}`,
    `Industry Sector: ${placement.company.industrySector}`,
    `Office Address: ${placement.company.address}`,
    `Contact Email: ${placement.company.contactEmail ?? 'N/A'}`,
    `Contact Phone: ${placement.company.contactPhone ?? 'N/A'}`,
    `Placement Period: ${placement.startDate.slice(0, 10)} to ${placement.endDate.slice(0, 10)}`,
    '',
    'ASSIGNED PERSONNEL',
    placement.supervisor
      ? `Industry Supervisor: ${placement.supervisor.fullName} (${placement.supervisor.email})`
      : 'Industry Supervisor: Pending Supervisor Assignment',
    placement.mentor
      ? `Academic Mentor: ${placement.mentor.fullName} [${placement.mentor.staffId}] (${placement.mentor.email})`
      : 'Academic Mentor: Pending Mentor Assignment',
    '',
    'Authorized digitally by Debre Birhan University SEIMS.',
  ];

  return buildSinglePagePdf(lines);
}

async function resolveCompanySummary(
  companyId: string
): Promise<PlacementCompanySummaryDTO> {
  const dbCompany = await prisma.company.findUnique({
    where: { id: companyId },
  });

  if (!dbCompany) {
    throw new AppError('Assigned company record not found.', 404, 'NOT_FOUND');
  }

  return {
    id: dbCompany.id,
    name: dbCompany.name,
    industrySector: dbCompany.industrySector,
    address: dbCompany.address,
    contactEmail: dbCompany.contactEmail ?? null,
    contactPhone: dbCompany.contactPhone ?? null,
    website: dbCompany.website ?? null,
  };
}

async function resolveAssignedSupervisor(
  supervisorId: string | null
): Promise<AssignedSupervisorDTO | null> {
  if (!supervisorId) {
    return null;
  }

  const dbSupervisor = await prisma.user.findUnique({
    where: { id: supervisorId },
    select: {
      id: true,
      name: true,
      email: true,
      phoneNumber: true,
    },
  });

  if (dbSupervisor) {
    return {
      id: dbSupervisor.id,
      fullName: dbSupervisor.name,
      email: dbSupervisor.email,
      phoneNumber: dbSupervisor.phoneNumber ?? null,
    };
  }

  const memorySupervisor = ASSIGNED_SUPERVISORS.get(supervisorId);
  if (!memorySupervisor) {
    return null;
  }

  return {
    id: memorySupervisor.id,
    fullName: memorySupervisor.fullName,
    email: memorySupervisor.email,
    phoneNumber: memorySupervisor.phoneNumber,
  };
}

async function resolveAssignedMentor(
  mentorId: string | null
): Promise<AssignedMentorDTO | null> {
  if (!mentorId) {
    return null;
  }

  const dbMentor = await prisma.user.findUnique({
    where: { id: mentorId },
    select: {
      id: true,
      name: true,
      email: true,
      phoneNumber: true,
      identifier: true,
      mentorProfile: {
        select: {
          title: true,
          firstName: true,
          middleName: true,
          lastName: true,
        },
      },
    },
  });

  if (dbMentor) {
    const profileName = dbMentor.mentorProfile
      ? [
          dbMentor.mentorProfile.title,
          dbMentor.mentorProfile.firstName,
          dbMentor.mentorProfile.middleName,
          dbMentor.mentorProfile.lastName,
        ]
          .filter(Boolean)
          .join(' ')
      : dbMentor.name;

    return {
      id: dbMentor.id,
      fullName: profileName,
      staffId: dbMentor.identifier,
      email: dbMentor.email,
      phoneNumber: dbMentor.phoneNumber ?? null,
    };
  }

  const memoryMentor = ASSIGNED_MENTORS.get(mentorId);
  if (!memoryMentor) {
    return null;
  }

  return {
    id: memoryMentor.id,
    fullName: memoryMentor.fullName,
    staffId: memoryMentor.staffId,
    email: memoryMentor.email,
    phoneNumber: memoryMentor.phoneNumber,
  };
}

function mapPrismaPlacementToRecord(row: {
  id: string;
  studentId: string;
  companyId: string;
  mentorId: string | null;
  supervisorId: string | null;
  academicYear: string;
  startDate: Date;
  endDate: Date;
  status: PlacementStatus;
  assignmentLetterUrl: string | null;
  createdAt: Date;
  updatedAt: Date;
}): PlacementRecord {
  return {
    id: row.id,
    studentId: row.studentId,
    companyId: row.companyId,
    mentorId: row.mentorId,
    supervisorId: row.supervisorId,
    academicYear: row.academicYear,
    startDate: row.startDate.toISOString(),
    endDate: row.endDate.toISOString(),
    status: row.status,
    assignmentLetterUrl: row.assignmentLetterUrl,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

async function resolveEffectiveMentorId(
  studentId: string,
  placementMentorId: string | null
): Promise<string | null> {
  if (placementMentorId) {
    return placementMentorId;
  }

  const activeAssignment = await prisma.studentMentorAssignment.findFirst({
    where: {
      studentId,
      status: 'ACTIVE',
    },
    orderBy: { assignedAt: 'desc' },
    select: { mentorId: true },
  });

  return activeAssignment?.mentorId ?? null;
}

async function mapPlacementToDTO(
  placement: PlacementRecord
): Promise<StudentPlacementDTO> {
  const effectiveMentorId = await resolveEffectiveMentorId(
    placement.studentId,
    placement.mentorId
  );

  const [company, supervisor, mentor] = await Promise.all([
    resolveCompanySummary(placement.companyId),
    resolveAssignedSupervisor(placement.supervisorId),
    resolveAssignedMentor(effectiveMentorId),
  ]);

  return {
    id: placement.id,
    studentId: placement.studentId,
    academicYear: placement.academicYear,
    startDate: placement.startDate,
    endDate: placement.endDate,
    status: placement.status,
    assignmentLetterUrl:
      placement.assignmentLetterUrl ||
      `/api/student/placements/${placement.id}/assignment-letter`,
    company,
    supervisor,
    mentor,
    createdAt: placement.createdAt,
    updatedAt: placement.updatedAt,
  };
}

function selectPreferredPlacementRecord(
  records: PlacementRecord[]
): PlacementRecord | null {
  const finalized = records.filter((item) => item.status !== 'TERMINATED');

  if (finalized.length === 0) {
    return null;
  }

  finalized.sort((a, b) => {
    const statusDiff =
      FINALIZED_PRIORITY[b.status] - FINALIZED_PRIORITY[a.status];
    if (statusDiff !== 0) {
      return statusDiff;
    }
    return b.updatedAt.localeCompare(a.updatedAt);
  });

  return finalized[0];
}

export async function getMyPlacement(
  user: AuthenticatedUser
): Promise<StudentPlacementDTO | null> {
  const dbPlacements = await prisma.placement.findMany({
    where: {
      studentId: user.id,
      status: { not: 'TERMINATED' },
    },
  });

  const dbPreferred = selectPreferredPlacementRecord(
    dbPlacements.map(mapPrismaPlacementToRecord)
  );
  if (dbPreferred) {
    return mapPlacementToDTO(dbPreferred);
  }

  const memoryFallback = selectPreferredPlacementRecord(
    PLACEMENTS.filter((item) => item.studentId === user.id)
  );
  if (!memoryFallback) {
    return null;
  }

  return mapPlacementToDTO(memoryFallback);
}

export async function getStudentPlacementById(
  user: AuthenticatedUser,
  placementId: string
): Promise<StudentPlacementDTO> {
  const dbPlacement = await prisma.placement.findUnique({
    where: { id: placementId },
  });

  const placement = dbPlacement
    ? mapPrismaPlacementToRecord(dbPlacement)
    : PLACEMENTS.find((item) => item.id === placementId);

  if (!placement) {
    throw new AppError('Placement record not found.', 404, 'NOT_FOUND');
  }

  if (placement.studentId !== user.id) {
    throw new AppError(
      'You are not authorized to access another student placement.',
      403,
      'FORBIDDEN'
    );
  }

  return mapPlacementToDTO(placement);
}

export async function getAssignmentLetterForStudent(
  user: AuthenticatedUser,
  placementId?: string
): Promise<{
  fileName: string;
  mimeType: string;
  content: Buffer;
}> {
  const placement = placementId
    ? await getStudentPlacementById(user, placementId)
    : await getMyPlacement(user);

  if (!placement) {
    throw new AppError(
      'No finalized internship placement found for your account.',
      404,
      'NOT_FOUND'
    );
  }

  const studentProfile = await getOrCreateStudentProfile(user);
  const storedPdf = ASSIGNMENT_LETTERS.get(placement.id);
  const content =
    storedPdf ?? buildOfficialAssignmentLetterPdf(placement, studentProfile);

  const safeStudentId = studentProfile.studentId.replace(/[^a-zA-Z0-9_-]/g, '-');

  return {
    fileName: `SEIMS-Assignment-Letter-${safeStudentId}.pdf`,
    mimeType: 'application/pdf',
    content,
  };
}

export async function getStudentAssignedMentorDetails(
  user: AuthenticatedUser
): Promise<StudentAssignedMentorDetailsDTO> {
  const activeAssignment = await prisma.studentMentorAssignment.findFirst({
    where: {
      studentId: user.id,
      status: 'ACTIVE',
    },
    orderBy: { assignedAt: 'desc' },
    select: {
      mentorId: true,
      assignedAt: true,
    },
  });

  if (activeAssignment) {
    const mentor = await resolveAssignedMentor(activeAssignment.mentorId);
    return {
      mentor,
      assignedAt: activeAssignment.assignedAt.toISOString(),
      source: mentor ? 'MENTOR_ASSIGNMENT' : null,
    };
  }

  const placement = await getMyPlacement(user);
  if (placement?.mentor) {
    return {
      mentor: placement.mentor,
      assignedAt: placement.updatedAt,
      source: 'PLACEMENT',
    };
  }

  return {
    mentor: null,
    assignedAt: null,
    source: null,
  };
}

export async function getStudentAssignedSupervisorDetails(
  user: AuthenticatedUser
): Promise<StudentAssignedSupervisorDetailsDTO> {
  const placement = await getMyPlacement(user);
  if (!placement) {
    return {
      supervisor: null,
      company: null,
      placementId: null,
      placementStatus: null,
    };
  }

  return {
    supervisor: placement.supervisor,
    company: placement.company,
    placementId: placement.id,
    placementStatus: placement.status,
  };
}

export async function getStudentPlacementRunStatus(
  user: AuthenticatedUser
): Promise<StudentPlacementRunSummaryDTO | null> {
  const latestApp = await prisma.internshipApplication.findFirst({
    where: { studentId: user.id },
    orderBy: { updatedAt: 'desc' },
    select: {
      capacity: {
        select: { academicYear: true },
      },
    },
  });

  const targetAcademicYear = latestApp?.capacity.academicYear;

  const matchingRun = targetAcademicYear
    ? await prisma.placementRun.findFirst({
        where: { academicYear: targetAcademicYear },
        orderBy: { createdAt: 'desc' },
      })
    : null;

  const run =
    matchingRun ??
    (await prisma.placementRun.findFirst({
      orderBy: { createdAt: 'desc' },
    }));

  if (!run) {
    return null;
  }

  return {
    id: run.id,
    academicYear: run.academicYear,
    status: run.status,
    reviewStatus: run.reviewStatus,
    completedAt: run.completedAt ? run.completedAt.toISOString() : null,
    finalizedAt: run.finalizedAt ? run.finalizedAt.toISOString() : null,
    updatedAt: run.updatedAt.toISOString(),
  };
}
