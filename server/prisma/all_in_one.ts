import 'dotenv/config';
import { hashPassword } from 'better-auth/crypto';
import type { Prisma, User } from '@prisma/client';
import { prisma } from '../src/config/prisma';
import {
  PORTAL_TYPES,
  ROLES,
  USER_STATUSES,
  type Role,
} from '../src/shared/constants/roles';

const ACADEMIC_YEAR = '2026';
const STUDENT_BATCH = '2022';
const DEMO_PASSWORD = 'Student@1234';
const DEPARTMENT_HEAD_EMAIL =
  process.env.SEED_DH_EMAIL || 'head.se@example.com';

interface StudentSeed {
  firstName: string;
  middleName: string;
  lastName: string;
  gender: 'MALE' | 'FEMALE';
  cgpa: number;
}

interface MentorSeed {
  title: 'Dr' | 'Prof' | 'Mr' | 'Ms' | 'Mrs';
  firstName: string;
  middleName: string;
  lastName: string;
}

interface CompanySeed {
  name: string;
  industrySector: string;
  city: string;
  address: string;
  contactEmail: string;
  website: string;
  companySize: string;
}

interface InternshipSeed {
  companyName: string;
  id: string;
  title: string;
  description: string;
  specialization: string;
  availablePositions: string[];
  requiredSkills: string[];
  minimumGpa: number;
  totalSlots: number;
  location: string;
}

const STUDENTS: StudentSeed[] = [
  { firstName: 'Abel', middleName: 'Mekonnen', lastName: 'Bekele', gender: 'MALE', cgpa: 3.62 },
  { firstName: 'Hana', middleName: 'Getachew', lastName: 'Tadesse', gender: 'FEMALE', cgpa: 3.48 },
  { firstName: 'Dawit', middleName: 'Tesfaye', lastName: 'Kebede', gender: 'MALE', cgpa: 3.31 },
  { firstName: 'Mekdes', middleName: 'Abebe', lastName: 'Alemu', gender: 'FEMALE', cgpa: 3.75 },
  { firstName: 'Samuel', middleName: 'Tadesse', lastName: 'Girma', gender: 'MALE', cgpa: 2.96 },
  { firstName: 'Rahel', middleName: 'Dawit', lastName: 'Hailu', gender: 'FEMALE', cgpa: 3.21 },
  { firstName: 'Yonas', middleName: 'Abebe', lastName: 'Tesfaye', gender: 'MALE', cgpa: 3.08 },
  { firstName: 'Liya', middleName: 'Kebede', lastName: 'Worku', gender: 'FEMALE', cgpa: 3.57 },
  { firstName: 'Biruk', middleName: 'Girma', lastName: 'Desta', gender: 'MALE', cgpa: 2.84 },
  { firstName: 'Selam', middleName: 'Mulugeta', lastName: 'Abate', gender: 'FEMALE', cgpa: 3.42 },
];

const MENTORS: MentorSeed[] = [
  { title: 'Dr', firstName: 'Mulugeta', middleName: 'Tesfaye', lastName: 'Alemu' },
  { title: 'Prof', firstName: 'Tigist', middleName: 'Kebede', lastName: 'Worku' },
  { title: 'Mr', firstName: 'Henok', middleName: 'Abebe', lastName: 'Mekonnen' },
  { title: 'Ms', firstName: 'Mihret', middleName: 'Dawit', lastName: 'Getachew' },
  { title: 'Dr', firstName: 'Kebede', middleName: 'Girma', lastName: 'Tadesse' },
];

const COMPANIES: CompanySeed[] = [
  {
    name: 'Ethio Telecom',
    industrySector: 'Telecommunications and Software',
    city: 'Addis Ababa',
    address: 'Addis Ababa, Ethiopia',
    contactEmail: 'internships.ethio-telecom@example.com',
    website: 'https://www.ethiotelecom.et',
    companySize: 'Large',
  },
  {
    name: 'Commercial Bank of Ethiopia',
    industrySector: 'Banking and Financial Technology',
    city: 'Addis Ababa',
    address: 'Addis Ababa, Ethiopia',
    contactEmail: 'internships.cbe@example.com',
    website: 'https://www.combanketh.et',
    companySize: 'Large',
  },
  {
    name: 'Safaricom Ethiopia',
    industrySector: 'Telecommunications and Digital Services',
    city: 'Addis Ababa',
    address: 'Addis Ababa, Ethiopia',
    contactEmail: 'internships.safaricom@example.com',
    website: 'https://www.safaricom.et',
    companySize: 'Large',
  },
  {
    name: 'Ethiopian Airlines',
    industrySector: 'Aviation and Information Technology',
    city: 'Addis Ababa',
    address: 'Bole International Airport, Addis Ababa, Ethiopia',
    contactEmail: 'internships.ethiopian-airlines@example.com',
    website: 'https://www.ethiopianairlines.com',
    companySize: 'Large',
  },
  {
    name: 'Awash Bank',
    industrySector: 'Banking and Financial Technology',
    city: 'Addis Ababa',
    address: 'Addis Ababa, Ethiopia',
    contactEmail: 'internships.awashbank@example.com',
    website: 'https://awashbank.com',
    companySize: 'Large',
  },
];

const INTERNSHIPS: InternshipSeed[] = [
  {
    companyName: 'Ethio Telecom',
    id: 'admin-dashboard-internship-01',
    title: 'Full-Stack Software Engineering Intern',
    description: 'Build and test web applications used by telecom customers and internal teams.',
    specialization: 'Full-Stack Development',
    availablePositions: ['Frontend Intern', 'Backend Intern'],
    requiredSkills: ['TypeScript', 'React', 'Node.js', 'SQL', 'Git'],
    minimumGpa: 2.75,
    totalSlots: 5,
    location: 'Addis Ababa',
  },
  {
    companyName: 'Commercial Bank of Ethiopia',
    id: 'admin-dashboard-internship-02',
    title: 'Banking Applications Backend Intern',
    description: 'Support API development, database integration, and quality assurance for banking applications.',
    specialization: 'Backend Development',
    availablePositions: ['Backend Engineering Intern'],
    requiredSkills: ['Java', 'REST APIs', 'SQL', 'Git'],
    minimumGpa: 2.8,
    totalSlots: 5,
    location: 'Addis Ababa',
  },
  {
    companyName: 'Safaricom Ethiopia',
    id: 'admin-dashboard-internship-03',
    title: 'Cloud and DevOps Intern',
    description: 'Assist with cloud deployment workflows, service monitoring, and automation.',
    specialization: 'Cloud Engineering',
    availablePositions: ['Cloud Engineering Intern', 'DevOps Intern'],
    requiredSkills: ['Linux', 'Docker', 'Python', 'Git'],
    minimumGpa: 2.7,
    totalSlots: 5,
    location: 'Addis Ababa',
  },
  {
    companyName: 'Ethiopian Airlines',
    id: 'admin-dashboard-internship-04',
    title: 'Data Engineering Intern',
    description: 'Help prepare data pipelines and reporting tools for operational information systems.',
    specialization: 'Data Engineering',
    availablePositions: ['Data Engineering Intern'],
    requiredSkills: ['Python', 'SQL', 'Data Modeling', 'Git'],
    minimumGpa: 2.75,
    totalSlots: 5,
    location: 'Addis Ababa',
  },
];

async function ensureDemoUser(
  tx: Prisma.TransactionClient,
  input: {
    email: string;
    identifier: string;
    name: string;
    role: Role;
    createdById: string;
    passwordHash: string;
  }
): Promise<User> {
  const [byEmail, byIdentifier] = await Promise.all([
    tx.user.findUnique({ where: { email: input.email } }),
    tx.user.findUnique({ where: { identifier: input.identifier } }),
  ]);

  if (
    (byEmail && byEmail.identifier !== input.identifier) ||
    (byIdentifier && byIdentifier.email !== input.email)
  ) {
    throw new Error(
      `Seed identity conflict for ${input.email} / ${input.identifier}.`
    );
  }

  const existing = byEmail ?? byIdentifier;
  if (existing && existing.role !== input.role) {
    throw new Error(
      `Seed email ${input.email} is already used by role ${existing.role}.`
    );
  }

  const user = existing
    ? await tx.user.update({
        where: { id: existing.id },
        data: {
          name: input.name,
          status: USER_STATUSES.ACTIVE,
          portalType: PORTAL_TYPES.INSIDER,
          emailVerified: true,
          createdById: input.createdById,
        },
      })
    : await tx.user.create({
        data: {
          name: input.name,
          email: input.email,
          identifier: input.identifier,
          role: input.role,
          portalType: PORTAL_TYPES.INSIDER,
          status: USER_STATUSES.ACTIVE,
          emailVerified: true,
          createdById: input.createdById,
        },
      });

  const account = await tx.account.findFirst({
    where: { userId: user.id, providerId: 'credential' },
  });

  if (account) {
    await tx.account.update({
      where: { id: account.id },
      data: { accountId: user.id, password: input.passwordHash },
    });
  } else {
    await tx.account.create({
      data: {
        accountId: user.id,
        providerId: 'credential',
        userId: user.id,
        password: input.passwordHash,
      },
    });
  }

  return user;
}

async function findDepartmentHeadId(
  tx: Prisma.TransactionClient
): Promise<string> {
  const departmentHead = await tx.user.findUnique({
    where: { email: DEPARTMENT_HEAD_EMAIL },
    select: { id: true, role: true, status: true, portalType: true },
  });

  if (
    !departmentHead ||
    departmentHead.role !== ROLES.DEPARTMENT_HEAD ||
    departmentHead.portalType !== PORTAL_TYPES.INSIDER ||
    departmentHead.status !== USER_STATUSES.ACTIVE
  ) {
    throw new Error(
      `An active Department Head account was not found at ${DEPARTMENT_HEAD_EMAIL}. Run prisma/seed.ts first or set SEED_DH_EMAIL.`
    );
  }

  return departmentHead.id;
}

async function main(): Promise<void> {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Dashboard demo data must not be seeded in production.');
  }

  const passwordHash = await hashPassword(DEMO_PASSWORD);

  await prisma.$transaction(
    async (tx) => {
      const departmentHeadId = await findDepartmentHeadId(tx);
      const now = new Date();
      const deadline = new Date('2026-12-31T23:59:59.999Z');

      const students: Array<{ id: string; firstName: string; lastName: string; cgpa: number }> = [];
      for (const [index, student] of STUDENTS.entries()) {
        const sequence = String(index + 1).padStart(2, '0');
        const fullName = `${student.firstName} ${student.middleName} ${student.lastName}`;
        const identifier = `DBU1601322${sequence}`;
        const user = await ensureDemoUser(tx, {
          email: `${student.firstName.toLowerCase()}.${student.lastName.toLowerCase()}@student.example.com`,
          identifier,
          name: fullName,
          role: ROLES.STUDENT,
          createdById: departmentHeadId,
          passwordHash,
        });

        await tx.studentProfile.upsert({
          where: { userId: user.id },
          create: {
            userId: user.id,
            studentId: identifier,
            firstName: student.firstName,
            middleName: student.middleName,
            lastName: student.lastName,
            gender: student.gender,
            department: 'SE',
            program: 'REGULAR',
            batch: STUDENT_BATCH,
            enrollmentStatus: 'ACTIVE',
            cgpa: student.cgpa,
          },
          update: {
            studentId: identifier,
            firstName: student.firstName,
            middleName: student.middleName,
            lastName: student.lastName,
            gender: student.gender,
            department: 'SE',
            program: 'REGULAR',
            batch: STUDENT_BATCH,
            enrollmentStatus: 'ACTIVE',
            cgpa: student.cgpa,
          },
        });

        students.push({
          id: user.id,
          firstName: student.firstName,
          lastName: student.lastName,
          cgpa: student.cgpa,
        });
      }

      for (const [index, mentor] of MENTORS.entries()) {
        const sequence = String(index + 1).padStart(2, '0');
        const fullName = `${mentor.firstName} ${mentor.middleName} ${mentor.lastName}`;
        const user = await ensureDemoUser(tx, {
          email: `${mentor.firstName.toLowerCase()}.${mentor.lastName.toLowerCase()}@mentor.example.com`,
          identifier: `DBU-SE-MENTOR-2026-${sequence}`,
          name: `${mentor.title} ${fullName}`,
          role: ROLES.MENTOR,
          createdById: departmentHeadId,
          passwordHash,
        });

        await tx.mentorProfile.upsert({
          where: { userId: user.id },
          create: {
            userId: user.id,
            title: mentor.title,
            firstName: mentor.firstName,
            middleName: mentor.middleName,
            lastName: mentor.lastName,
          },
          update: {
            title: mentor.title,
            firstName: mentor.firstName,
            middleName: mentor.middleName,
            lastName: mentor.lastName,
          },
        });
      }

      const companyIds = new Map<string, string>();
      for (const company of COMPANIES) {
        const savedCompany = await tx.company.upsert({
          where: { name: company.name },
          create: {
            ...company,
            region: 'Addis Ababa',
            partnershipStatus: 'ACTIVE',
            description: `Sample ${company.industrySector.toLowerCase()} internship partner for the 2026 academic year.`,
            isProfileCompleted: true,
            profileCompletedAt: now,
            verificationStatus: 'VERIFIED',
            verifiedById: departmentHeadId,
            verifiedAt: now,
            registeredById: departmentHeadId,
          },
          update: {
            ...company,
            region: 'Addis Ababa',
            partnershipStatus: 'ACTIVE',
            description: `Sample ${company.industrySector.toLowerCase()} internship partner for the 2026 academic year.`,
            isProfileCompleted: true,
            profileCompletedAt: now,
            verificationStatus: 'VERIFIED',
            verifiedById: departmentHeadId,
            verifiedAt: now,
            registeredById: departmentHeadId,
          },
          select: { id: true },
        });
        companyIds.set(company.name, savedCompany.id);
      }

      const capacities: Array<{ id: string; internship: InternshipSeed }> = [];
      for (const internship of INTERNSHIPS) {
        const companyId = companyIds.get(internship.companyName);
        if (!companyId) {
          throw new Error(`Missing seeded company ${internship.companyName}.`);
        }

        await tx.companyCapacity.upsert({
          where: { id: internship.id },
          create: {
            id: internship.id,
            companyId,
            title: internship.title,
            description: internship.description,
            specialization: internship.specialization,
            internshipType: 'ACADEMIC',
            availablePositions: internship.availablePositions,
            academicYear: ACADEMIC_YEAR,
            semester: 'SECOND',
            totalSlots: internship.totalSlots,
            remainingSlots: internship.totalSlots,
            minimumGpa: internship.minimumGpa,
            requiredSkills: internship.requiredSkills,
            criteria: `Active Software Engineering student, batch ${STUDENT_BATCH}, with a CGPA of at least ${internship.minimumGpa}.`,
            applicationDeadline: deadline,
            duration: '16 weeks',
            location: internship.location,
            status: 'APPROVED',
            createdById: departmentHeadId,
            submittedAt: now,
            publishedById: departmentHeadId,
            approvedById: departmentHeadId,
            approvedAt: now,
          },
          update: {
            companyId,
            title: internship.title,
            description: internship.description,
            specialization: internship.specialization,
            internshipType: 'ACADEMIC',
            availablePositions: internship.availablePositions,
            academicYear: ACADEMIC_YEAR,
            semester: 'SECOND',
            totalSlots: internship.totalSlots,
            remainingSlots: internship.totalSlots,
            minimumGpa: internship.minimumGpa,
            requiredSkills: internship.requiredSkills,
            criteria: `Active Software Engineering student, batch ${STUDENT_BATCH}, with a CGPA of at least ${internship.minimumGpa}.`,
            applicationDeadline: deadline,
            duration: '16 weeks',
            location: internship.location,
            status: 'APPROVED',
            createdById: departmentHeadId,
            submittedAt: now,
            publishedById: departmentHeadId,
            approvedById: departmentHeadId,
            approvedAt: now,
          },
        });
        capacities.push({ id: internship.id, internship });
      }

      let applicationCount = 0;
      for (const [studentIndex, student] of students.slice(0, 9).entries()) {
        const preferenceCount =
          studentIndex < 5 ? capacities.length : capacities.length - 1;

        for (let preferenceIndex = 0; preferenceIndex < preferenceCount; preferenceIndex += 1) {
          const capacityIndex =
            (studentIndex + preferenceIndex) % capacities.length;
          const capacity = capacities[capacityIndex];
          if (!capacity) {
            throw new Error(`Missing seeded internship at index ${capacityIndex}.`);
          }

          const { id: capacityId, internship } = capacity;
          const priority = preferenceIndex + 1;
          await tx.internshipApplication.upsert({
            where: {
              studentId_capacityId: {
                studentId: student.id,
                capacityId,
              },
            },
            create: {
              studentId: student.id,
              capacityId,
              priority,
              preferredPosition: internship.availablePositions[0],
              preferredLocation: internship.location,
              skills: ['TypeScript', 'React', 'Node.js', 'Python', 'SQL', 'Git'],
              cgpaSnapshot: student.cgpa,
              coverNote: `Sample 2026 internship application from ${student.firstName} ${student.lastName}.`,
              status: 'PENDING',
            },
            update: {
              priority,
              preferredPosition: internship.availablePositions[0],
              preferredLocation: internship.location,
              skills: ['TypeScript', 'React', 'Node.js', 'Python', 'SQL', 'Git'],
              cgpaSnapshot: student.cgpa,
              coverNote: `Sample 2026 internship application from ${student.firstName} ${student.lastName}.`,
              status: 'PENDING',
            },
          });
          applicationCount += 1;
        }
      }

      console.log(
        `[Dashboard Seed] Upserted ${STUDENTS.length} students (batch ${STUDENT_BATCH}), ${MENTORS.length} mentors, ${COMPANIES.length} companies, ${INTERNSHIPS.length} approved internships, and ${applicationCount} ranked applications for academic year ${ACADEMIC_YEAR}.`
      );
      console.log(`[Dashboard Seed] Student and mentor login password: ${DEMO_PASSWORD}`);
    },
    { timeout: 30_000 }
  );
}

main()
  .catch((error: unknown) => {
    console.error('[Dashboard Seed Error]:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
