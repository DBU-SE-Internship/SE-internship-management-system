import { prisma } from '../../../config/prisma';
import type { AuthenticatedUser } from '../../../shared/types/express';
import { AppError } from '../../../shared/utils/AppError';
import type {
  AssignedMentorDTO,
  AssignedSupervisorDTO,
  PlacementCompanySummaryDTO,
  PlacementRecord,
  PlacementStatus,
  StudentPlacementDTO,
  StudentProfileRecord,
} from '../types';
import {
  ASSIGNED_MENTORS,
  ASSIGNED_SUPERVISORS,
  ASSIGNMENT_LETTERS,
  COMPANIES,
  PLACEMENTS,
  getOrCreateStudentProfile,
} from './student-store';

const FINALIZED_PRIORITY: Record<PlacementStatus, number> = {
  ACTIVE: 3,
  ASSIGNED: 2,
  COMPLETED: 1,
  TERMINATED: 0,
};

function sanitizePdfText(value: string): string {
  return value
    .replace(/[^\x20-\x7E]/g, '?')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
}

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

  const textOps = lines
    .map((line, index) => {
      const escaped = sanitizePdfText(line);
      if (index === 0) {
        return `BT /F1 13 Tf 50 755 Td (${escaped}) Tj ET`;
      }
      const fontSize = index === 1 ? 11 : 10;
      const y = 755 - index * 20;
      return `BT /F1 ${fontSize} Tf 50 ${y} Td (${escaped}) Tj ET`;
    })
    .join('\n');

  const contentStream = `${textOps}\n`;
  const objects = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>\nendobj\n',
    `4 0 obj\n<< /Length ${Buffer.byteLength(contentStream, 'utf8')} >>\nstream\n${contentStream}endstream\nendobj\n`,
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
  ];

  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [0];

  for (const obj of objects) {
    offsets.push(Buffer.byteLength(pdf, 'utf8'));
    pdf += obj;
  }

  const xrefOffset = Buffer.byteLength(pdf, 'utf8');
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += '0000000000 65535 f \n';
  for (let i = 1; i < offsets.length; i += 1) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;

  return Buffer.from(pdf, 'utf8');
}

async function resolveCompanySummary(
  companyId: string
): Promise<PlacementCompanySummaryDTO> {
  const dbCompany = await prisma.company.findUnique({
    where: { id: companyId },
  });

  if (dbCompany) {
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

  const memoryCompany = COMPANIES.find((item) => item.id === companyId);
  if (!memoryCompany) {
    throw new AppError('Assigned company record not found.', 404, 'NOT_FOUND');
  }

  return {
    id: memoryCompany.id,
    name: memoryCompany.name,
    industrySector: memoryCompany.industrySector,
    address: memoryCompany.address,
    contactEmail: memoryCompany.contactEmail,
    contactPhone: memoryCompany.contactPhone,
    website: memoryCompany.website,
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
      industrySupervisorProfile: {
        select: {
          fullName: true,
          corporateEmail: true,
          technicalPosition: true,
          department: true,
        },
      },
    },
  });

  if (dbSupervisor) {
    return {
      id: dbSupervisor.id,
      fullName:
        dbSupervisor.industrySupervisorProfile?.fullName ?? dbSupervisor.name,
      email:
        dbSupervisor.industrySupervisorProfile?.corporateEmail ??
        dbSupervisor.email,
      phoneNumber: dbSupervisor.phoneNumber ?? null,
      technicalPosition:
        dbSupervisor.industrySupervisorProfile?.technicalPosition ?? null,
      department: dbSupervisor.industrySupervisorProfile?.department ?? null,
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

async function mapPlacementToDTO(
  placement: PlacementRecord
): Promise<StudentPlacementDTO> {
  const [company, supervisor, mentor] = await Promise.all([
    resolveCompanySummary(placement.companyId),
    resolveAssignedSupervisor(placement.supervisorId),
    resolveAssignedMentor(placement.mentorId),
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

function selectStudentFinalizedPlacement(
  studentUserId: string
): PlacementRecord | null {
  const finalized = PLACEMENTS.filter(
    (item) =>
      item.studentId === studentUserId && item.status !== 'TERMINATED'
  );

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

async function resolveDbPlacementForStudent(
  studentUserId: string,
  placementId?: string
): Promise<PlacementRecord | null> {
  const records = await prisma.placement.findMany({
    where: placementId
      ? { id: placementId }
      : { studentId: studentUserId, status: { not: 'TERMINATED' } },
    include: {
      supervisorAssignments: {
        where: { status: 'ACTIVE' },
        orderBy: { assignedAt: 'desc' },
        take: 1,
        select: { supervisorId: true },
      },
    },
    orderBy: [{ updatedAt: 'desc' }],
  });

  if (records.length === 0) {
    return null;
  }

  if (placementId) {
    const row = records[0];
    if (row.studentId !== studentUserId) {
      throw new AppError(
        'You are not authorized to access another student placement.',
        403,
        'FORBIDDEN'
      );
    }
    return {
      id: row.id,
      studentId: row.studentId,
      companyId: row.companyId,
      mentorId: row.mentorId,
      supervisorId: row.supervisorAssignments[0]?.supervisorId ?? row.supervisorId,
      academicYear: row.academicYear,
      startDate: row.startDate.toISOString(),
      endDate: row.endDate.toISOString(),
      status: row.status as PlacementStatus,
      assignmentLetterUrl: row.assignmentLetterUrl,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    };
  }

  records.sort((a, b) => {
    const statusDiff =
      FINALIZED_PRIORITY[b.status as PlacementStatus] -
      FINALIZED_PRIORITY[a.status as PlacementStatus];
    if (statusDiff !== 0) return statusDiff;
    return b.updatedAt.getTime() - a.updatedAt.getTime();
  });

  const best = records[0];
  return {
    id: best.id,
    studentId: best.studentId,
    companyId: best.companyId,
    mentorId: best.mentorId,
    supervisorId:
      best.supervisorAssignments[0]?.supervisorId ?? best.supervisorId,
    academicYear: best.academicYear,
    startDate: best.startDate.toISOString(),
    endDate: best.endDate.toISOString(),
    status: best.status as PlacementStatus,
    assignmentLetterUrl: best.assignmentLetterUrl,
    createdAt: best.createdAt.toISOString(),
    updatedAt: best.updatedAt.toISOString(),
  };
}

export async function getMyPlacement(
  user: AuthenticatedUser
): Promise<StudentPlacementDTO | null> {
  const dbPlacement = await resolveDbPlacementForStudent(user.id);
  const placement = dbPlacement ?? selectStudentFinalizedPlacement(user.id);
  if (!placement) {
    return null;
  }

  return mapPlacementToDTO(placement);
}

export async function getStudentPlacementById(
  user: AuthenticatedUser,
  placementId: string
): Promise<StudentPlacementDTO> {
  const dbPlacement = await resolveDbPlacementForStudent(user.id, placementId);
  if (dbPlacement) {
    return mapPlacementToDTO(dbPlacement);
  }

  const placement = PLACEMENTS.find((item) => item.id === placementId);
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
