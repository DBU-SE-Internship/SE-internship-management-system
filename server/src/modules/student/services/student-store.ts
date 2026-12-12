import { prisma } from '../../../config/prisma';
import type { AuthenticatedUser } from '../../../shared/types/express';
import type {
  AssignedMentorRecord,
  AssignedSupervisorRecord,
  DepartmentCode,
  EnrollmentStatus,
  GenderType,
  PlacementRecord,
  ProgramType,
  StudentProfileRecord,
  UploadedResumeRecord,
} from '../types';

/**
 * Temporary in-memory test/cache helpers for StudentProfile fallback
 * and placement/attachment test fixtures. StudentProfile reads directly
 * from PostgreSQL `public.student_profiles` when present.
 */
export const STUDENT_PROFILES = new Map<string, StudentProfileRecord>();
export const PLACEMENTS: PlacementRecord[] = [];
export const UPLOADED_RESUMES = new Map<string, UploadedResumeRecord>();
export const ASSIGNED_MENTORS = new Map<string, AssignedMentorRecord>();
export const ASSIGNED_SUPERVISORS = new Map<string, AssignedSupervisorRecord>();
export const ASSIGNMENT_LETTERS = new Map<string, Buffer>();

function splitFullName(fullName: string): {
  firstName: string;
  middleName: string | null;
  lastName: string;
} {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) {
    return { firstName: 'Student', middleName: null, lastName: 'User' };
  }
  if (parts.length === 1) {
    return { firstName: parts[0], middleName: null, lastName: parts[0] };
  }
  if (parts.length === 2) {
    return { firstName: parts[0], middleName: null, lastName: parts[1] };
  }
  return {
    firstName: parts[0],
    middleName: parts.slice(1, -1).join(' '),
    lastName: parts[parts.length - 1],
  };
}

export async function getOrCreateStudentProfile(
  user: AuthenticatedUser
): Promise<StudentProfileRecord> {
  const existing = STUDENT_PROFILES.get(user.id);
  if (existing) {
    return existing;
  }

  const dbProfile = await prisma.studentProfile.findUnique({
    where: { userId: user.id },
  });

  if (dbProfile) {
    return {
      id: dbProfile.id,
      userId: dbProfile.userId,
      studentId: dbProfile.studentId,
      firstName: dbProfile.firstName,
      middleName: dbProfile.middleName,
      lastName: dbProfile.lastName,
      gender: dbProfile.gender as GenderType | null,
      email: user.email,
      phoneNumber: user.phoneNumber ?? null,
      department: dbProfile.department as DepartmentCode,
      program: dbProfile.program as ProgramType,
      batch: dbProfile.batch,
      enrollmentStatus: dbProfile.enrollmentStatus as EnrollmentStatus,
      academicYear: '2026/27',
      cgpa: dbProfile.cgpa ?? null,
      skills: ['TypeScript', 'React', 'Node.js', 'SQL'],
      resumeUrl: null,
      isEligible: dbProfile.enrollmentStatus === 'ACTIVE',
      createdAt: dbProfile.createdAt.toISOString(),
      updatedAt: dbProfile.updatedAt.toISOString(),
    };
  }

  const parsedName = splitFullName(user.name);
  const now = new Date().toISOString();
  const profile: StudentProfileRecord = {
    id: `stu-prof-${user.id}`,
    userId: user.id,
    studentId: user.identifier,
    firstName: parsedName.firstName,
    middleName: parsedName.middleName,
    lastName: parsedName.lastName,
    gender: user.email === 'student.se@dbu.edu.et' ? 'MALE' : null,
    email: user.email,
    phoneNumber: user.phoneNumber ?? null,
    department: 'SE',
    program: 'REGULAR',
    batch: '2015',
    enrollmentStatus: 'ACTIVE',
    academicYear: '2026/27',
    cgpa: 3.25,
    skills: ['TypeScript', 'React', 'Node.js', 'SQL'],
    resumeUrl: null,
    isEligible: true,
    createdAt: now,
    updatedAt: now,
  };

  STUDENT_PROFILES.set(user.id, profile);
  return profile;
}

export function resetStudentStoreForTests(): void {
  STUDENT_PROFILES.clear();
  PLACEMENTS.length = 0;
  UPLOADED_RESUMES.clear();
  ASSIGNED_MENTORS.clear();
  ASSIGNED_SUPERVISORS.clear();
  ASSIGNMENT_LETTERS.clear();
}

export function seedStudentTestState(input: {
  profile?: StudentProfileRecord;
  placement?: PlacementRecord;
  mentor?: AssignedMentorRecord;
  supervisor?: AssignedSupervisorRecord;
  assignmentLetterPdf?: Buffer;
}): void {
  if (input.profile) {
    STUDENT_PROFILES.set(input.profile.userId, input.profile);
  }
  if (input.placement) {
    PLACEMENTS.push(input.placement);
    if (input.assignmentLetterPdf) {
      ASSIGNMENT_LETTERS.set(input.placement.id, input.assignmentLetterPdf);
    }
  }
  if (input.mentor) {
    ASSIGNED_MENTORS.set(input.mentor.id, input.mentor);
  }
  if (input.supervisor) {
    ASSIGNED_SUPERVISORS.set(input.supervisor.id, input.supervisor);
  }
}
