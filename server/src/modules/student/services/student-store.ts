import { prisma } from '../../../config/prisma';
import type { AuthenticatedUser } from '../../../shared/types/express';
import type {
  AssignedMentorRecord,
  AssignedSupervisorRecord,
  CompanyCapacityRecord,
  CompanyRecord,
  DepartmentCode,
  EnrollmentStatus,
  GenderType,
  PlacementApplicationRecord,
  PlacementRecord,
  ProgramType,
  StudentProfileRecord,
  UploadedResumeRecord,
} from '../types';

/**
 * Temporary in-memory records aligned with docs/DATABASE_SCHEMA_PLAN.md
 * and the updated Student entity attributes. StudentProfile reads directly
 * from PostgreSQL `public.student_profiles` when present.
 */
export const COMPANIES: CompanyRecord[] = [
  {
    id: 'comp-ethio-telecom',
    name: 'Ethio Telecom IT & Cloud Division',
    industrySector: 'Telecommunications & Cloud',
    address: 'Churchill Avenue, Addis Ababa',
    website: 'https://www.ethiotelecom.et',
    contactEmail: 'internships@ethiotelecom.et',
    contactPhone: '+251-11-550-0100',
    partnershipStatus: 'ACTIVE',
    mouStartDate: '2026-09-01T00:00:00.000Z',
    mouEndDate: '2028-09-01T00:00:00.000Z',
  },
  {
    id: 'comp-cbe-tech',
    name: 'Commercial Bank of Ethiopia - Tech Hub',
    industrySector: 'FinTech & Banking',
    address: 'Ras Desta Damtew St, Addis Ababa',
    website: 'https://www.combanketh.et',
    contactEmail: 'talent@cbe.com.et',
    contactPhone: '+251-11-551-5000',
    partnershipStatus: 'ACTIVE',
    mouStartDate: '2026-09-15T00:00:00.000Z',
    mouEndDate: '2028-09-15T00:00:00.000Z',
  },
  {
    id: 'comp-insa-se',
    name: 'INSA Software Engineering Center',
    industrySector: 'Cybersecurity & Systems',
    address: 'Wello Sefer, Addis Ababa',
    website: 'https://www.insa.gov.et',
    contactEmail: 'hr-intern@insa.gov.et',
    contactPhone: '+251-11-371-7114',
    partnershipStatus: 'ACTIVE',
    mouStartDate: '2026-10-01T00:00:00.000Z',
    mouEndDate: '2028-10-01T00:00:00.000Z',
  },
  {
    id: 'comp-chapa-pay',
    name: 'Chapa Financial Technologies',
    industrySector: 'FinTech & Banking',
    address: 'Bole Medhanialem, Addis Ababa',
    website: 'https://chapa.co',
    contactEmail: 'careers@chapa.co',
    contactPhone: '+251-11-667-8899',
    partnershipStatus: 'ACTIVE',
    mouStartDate: '2026-10-10T00:00:00.000Z',
    mouEndDate: '2028-10-10T00:00:00.000Z',
  },
  {
    id: 'comp-iceaddis',
    name: 'Iceaddis Innovation Lab',
    industrySector: 'Software & Startups',
    address: 'Kazanchis, Addis Ababa',
    website: 'https://www.iceaddis.com',
    contactEmail: 'programs@iceaddis.com',
    contactPhone: '+251-11-557-2211',
    partnershipStatus: 'ACTIVE',
    mouStartDate: '2026-09-20T00:00:00.000Z',
    mouEndDate: '2027-09-20T00:00:00.000Z',
  },
  {
    id: 'comp-dbu-ict',
    name: 'DBU ICT Directorate Software Unit',
    industrySector: 'EdTech & Enterprise Systems',
    address: 'Debre Birhan University Main Campus',
    website: 'https://www.dbu.edu.et',
    contactEmail: 'ict@dbu.edu.et',
    contactPhone: '+251-11-681-5440',
    partnershipStatus: 'ACTIVE',
    mouStartDate: '2026-09-01T00:00:00.000Z',
    mouEndDate: '2029-09-01T00:00:00.000Z',
  },
  {
    id: 'comp-suspended-example',
    name: 'Legacy Systems PLC',
    industrySector: 'Enterprise IT',
    address: 'Piassa, Addis Ababa',
    website: null,
    contactEmail: 'info@legacysystems.et',
    contactPhone: '+251-11-111-2233',
    partnershipStatus: 'SUSPENDED',
    mouStartDate: null,
    mouEndDate: null,
  },
];

export const COMPANY_CAPACITIES: CompanyCapacityRecord[] = [
  {
    id: 'cap-ethio-2026',
    companyId: 'comp-ethio-telecom',
    academicYear: '2026/27',
    totalSlots: 10,
    remainingSlots: 6,
    criteria:
      'Minimum CGPA 2.75; Software Engineering or CS students with TypeScript, React, REST APIs, and relational database skills.',
    availablePositions: [
      'Full-Stack Software Intern',
      'Cloud Infrastructure & DevOps Intern',
      'Enterprise API Integration Intern',
    ],
    benefits: [
      'Monthly internship stipend',
      'Mentorship from senior cloud architects',
      'Exposure to national telecom production systems',
    ],
    duration: '3 months (extendable)',
    applicationDeadline: '2027-01-15T23:59:59.000Z',
    isPaid: true,
    status: 'APPROVED',
    approvedAt: '2026-10-05T09:00:00.000Z',
    createdAt: '2026-10-01T08:00:00.000Z',
    updatedAt: '2026-10-05T09:00:00.000Z',
  },
  {
    id: 'cap-cbe-2026',
    companyId: 'comp-cbe-tech',
    academicYear: '2026/27',
    totalSlots: 8,
    remainingSlots: 4,
    criteria:
      'Minimum CGPA 3.00; strong foundation in Java/Spring Boot or Node.js, SQL, and Git workflows.',
    availablePositions: [
      'Core Banking Backend Intern',
      'Digital Channels QA & Automation Intern',
      'Data & Reporting Analyst Intern',
    ],
    benefits: [
      'Paid monthly allowance',
      'Hands-on FinTech security & compliance training',
      'Potential graduate trainee pipeline',
    ],
    duration: '4 months',
    applicationDeadline: '2027-01-20T23:59:59.000Z',
    isPaid: true,
    status: 'APPROVED',
    approvedAt: '2026-10-08T10:30:00.000Z',
    createdAt: '2026-10-03T11:00:00.000Z',
    updatedAt: '2026-10-08T10:30:00.000Z',
  },
  {
    id: 'cap-insa-2026',
    companyId: 'comp-insa-se',
    academicYear: '2026/27',
    totalSlots: 6,
    remainingSlots: 3,
    criteria:
      'Minimum CGPA 3.00; interest in secure coding, Linux administration, and backend microservices.',
    availablePositions: [
      'Application Security Intern',
      'Systems & Microservices Developer Intern',
    ],
    benefits: [
      'Security engineering mentorship',
      'Real-world vulnerability assessment labs',
      'Official performance certificate',
    ],
    duration: '3 months',
    applicationDeadline: '2027-01-10T23:59:59.000Z',
    isPaid: false,
    status: 'APPROVED',
    approvedAt: '2026-10-12T14:00:00.000Z',
    createdAt: '2026-10-06T09:30:00.000Z',
    updatedAt: '2026-10-12T14:00:00.000Z',
  },
  {
    id: 'cap-chapa-2026',
    companyId: 'comp-chapa-pay',
    academicYear: '2026/27',
    totalSlots: 5,
    remainingSlots: 2,
    criteria:
      'Minimum CGPA 2.80; hands-on experience with payment API integration, Next.js or Laravel, and automated testing.',
    availablePositions: [
      'Payment Gateway SDK Intern',
      'Frontend Dashboard Intern',
      'Developer Relations & Support Intern',
    ],
    benefits: [
      'Paid internship experience',
      'Fast-paced FinTech startup mentorship',
      'Full-time conversion opportunity based on performance',
    ],
    duration: '3 months (extendable)',
    applicationDeadline: '2026-12-28T23:59:59.000Z',
    isPaid: true,
    status: 'APPROVED',
    approvedAt: '2026-10-15T11:15:00.000Z',
    createdAt: '2026-10-10T10:00:00.000Z',
    updatedAt: '2026-10-15T11:15:00.000Z',
  },
  {
    id: 'cap-iceaddis-2026',
    companyId: 'comp-iceaddis',
    academicYear: '2026/27',
    totalSlots: 4,
    remainingSlots: 4,
    criteria:
      'UI/UX prototyping with Figma, React/Next.js frontend skills, and collaborative agile teamwork.',
    availablePositions: [
      'Product & UI/UX Engineering Intern',
      'Frontend React/Next.js Intern',
      'Project Support & Agile Coordinator Intern',
    ],
    benefits: [
      'Startup ecosystem networking',
      'Practical exposure to product discovery',
      'Flexible hybrid collaboration',
    ],
    duration: '3 months',
    applicationDeadline: '2027-01-25T23:59:59.000Z',
    isPaid: false,
    status: 'APPROVED',
    approvedAt: '2026-10-18T13:00:00.000Z',
    createdAt: '2026-10-12T12:00:00.000Z',
    updatedAt: '2026-10-18T13:00:00.000Z',
  },
  {
    id: 'cap-dbu-ict-2026',
    companyId: 'comp-dbu-ict',
    academicYear: '2026/27',
    totalSlots: 12,
    remainingSlots: 9,
    criteria:
      'Open to eligible SE students; full-stack web development (TypeScript, PostgreSQL, Prisma).',
    availablePositions: [
      'Academic Portal Full-Stack Intern',
      'Database & Systems Support Intern',
      'IT Infrastructure & Helpdesk Intern',
    ],
    benefits: [
      'On-campus placement convenience',
      'Direct mentorship from DBU ICT engineers',
      'Production university software portfolio',
    ],
    duration: '4 months',
    applicationDeadline: '2027-02-01T23:59:59.000Z',
    isPaid: false,
    status: 'APPROVED',
    approvedAt: '2026-10-20T08:45:00.000Z',
    createdAt: '2026-10-14T08:00:00.000Z',
    updatedAt: '2026-10-20T08:45:00.000Z',
  },
  {
    id: 'cap-pending-approval',
    companyId: 'comp-ethio-telecom',
    academicYear: '2026/27',
    totalSlots: 5,
    remainingSlots: 5,
    criteria: 'Pending Department Head approval.',
    availablePositions: ['Software Intern'],
    benefits: ['Mentorship'],
    duration: '3 months',
    applicationDeadline: '2027-01-15T23:59:59.000Z',
    isPaid: false,
    status: 'PUBLISHED',
    approvedAt: null,
    createdAt: '2026-10-22T09:00:00.000Z',
    updatedAt: '2026-10-22T09:00:00.000Z',
  },
  {
    id: 'cap-full-slots',
    companyId: 'comp-chapa-pay',
    academicYear: '2025/26',
    totalSlots: 3,
    remainingSlots: 0,
    criteria: 'Prior academic cycle full capacity.',
    availablePositions: ['Backend Intern'],
    benefits: ['Stipend'],
    duration: '3 months',
    applicationDeadline: '2025-12-15T23:59:59.000Z',
    isPaid: true,
    status: 'APPROVED',
    approvedAt: '2025-10-01T09:00:00.000Z',
    createdAt: '2025-09-25T09:00:00.000Z',
    updatedAt: '2025-11-01T09:00:00.000Z',
  },
  {
    id: 'cap-suspended-company',
    companyId: 'comp-suspended-example',
    academicYear: '2026/27',
    totalSlots: 4,
    remainingSlots: 4,
    criteria: 'Company partnership is currently suspended.',
    availablePositions: ['Systems Intern'],
    benefits: ['Certificate'],
    duration: '3 months',
    applicationDeadline: '2027-01-15T23:59:59.000Z',
    isPaid: false,
    status: 'APPROVED',
    approvedAt: '2026-10-01T09:00:00.000Z',
    createdAt: '2026-09-28T09:00:00.000Z',
    updatedAt: '2026-10-01T09:00:00.000Z',
  },
];

export const STUDENT_PROFILES = new Map<string, StudentProfileRecord>();
export const PLACEMENT_APPLICATIONS: PlacementApplicationRecord[] = [];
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
      cgpa: 3.25,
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
  PLACEMENT_APPLICATIONS.length = 0;
  PLACEMENTS.length = 0;
  UPLOADED_RESUMES.clear();
  ASSIGNED_MENTORS.clear();
  ASSIGNED_SUPERVISORS.clear();
  ASSIGNMENT_LETTERS.clear();
}

export function seedStudentTestState(input: {
  profile?: StudentProfileRecord;
  placement?: PlacementRecord;
  application?: PlacementApplicationRecord;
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
  if (input.application) {
    PLACEMENT_APPLICATIONS.push(input.application);
  }
  if (input.mentor) {
    ASSIGNED_MENTORS.set(input.mentor.id, input.mentor);
  }
  if (input.supervisor) {
    ASSIGNED_SUPERVISORS.set(input.supervisor.id, input.supervisor);
  }
}
