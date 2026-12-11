import 'dotenv/config';
import { auth } from '../src/lib/auth';
import { prisma } from '../src/config/prisma';
import { PORTAL_TYPES, ROLES, USER_STATUSES } from '../src/shared/constants/roles';

const ACADEMIC_YEAR =
  process.env.SEED_PLACEMENT_ACADEMIC_YEAR || String(new Date().getFullYear());
const STUDENT_PASSWORD =
  process.env.SEED_PLACEMENT_STUDENT_PASSWORD || 'Student@1234';
const COMPANY_REP_PASSWORD =
  process.env.SEED_PLACEMENT_REP_PASSWORD || 'Company@1234';
const DEPARTMENT_HEAD_EMAIL =
  process.env.SEED_DH_EMAIL || 'head.se@dbu.edu.et';

const COMPANIES = [
  {
    name: 'Placement Test Technologies',
    industrySector: 'Information Technology',
    tinNumber: 'DBU-PLACEMENT-TIN-01',
    city: 'Addis Ababa',
    region: 'Addis Ababa',
    address: 'Bole Sub-City, Woreda 03',
    website: 'https://placement-tech.example.com',
    contactEmail: 'contact.tech@example.com',
    mouReferenceNumber: 'DBU-SE-PLACEMENT-2026-01',
    representative: {
      firstName: 'Tigist',
      middleName: 'Bekele',
      lastName: 'Haile',
      email: 'placement.rep01@example.com',
      phoneNumber: '+251911000101',
      jobTitle: 'HR Manager',
      department: 'Software Engineering',
    },
    capacityId: 'placement-test-capacity-01',
    title: 'Full-Stack Software Engineering Intern',
    specialization: 'Full-Stack Development',
    location: 'Addis Ababa',
    requiredSkills: ['TypeScript', 'React', 'SQL'],
  },
  {
    name: 'Placement Test Digital',
    industrySector: 'Software Development',
    tinNumber: 'DBU-PLACEMENT-TIN-02',
    city: 'Addis Ababa',
    region: 'Addis Ababa',
    address: 'Kazanchis, Woreda 06',
    website: 'https://placement-digital.example.com',
    contactEmail: 'contact.digital@example.com',
    mouReferenceNumber: 'DBU-SE-PLACEMENT-2026-02',
    representative: {
      firstName: 'Dawit',
      middleName: 'Kebede',
      lastName: 'Alemu',
      email: 'placement.rep02@example.com',
      phoneNumber: '+251911000102',
      jobTitle: 'People Operations Lead',
      department: 'Engineering',
    },
    capacityId: 'placement-test-capacity-02',
    title: 'Backend Software Engineering Intern',
    specialization: 'Backend Development',
    location: 'Addis Ababa',
    requiredSkills: ['Node.js', 'TypeScript', 'SQL'],
  },
  {
    name: 'Placement Test Data',
    industrySector: 'Data Services',
    tinNumber: 'DBU-PLACEMENT-TIN-03',
    city: 'Addis Ababa',
    region: 'Addis Ababa',
    address: 'Mexico Square, Woreda 08',
    website: 'https://placement-data.example.com',
    contactEmail: 'contact.data@example.com',
    mouReferenceNumber: 'DBU-SE-PLACEMENT-2026-03',
    representative: {
      firstName: 'Rahel',
      middleName: 'Tesfaye',
      lastName: 'Worku',
      email: 'placement.rep03@example.com',
      phoneNumber: '+251911000103',
      jobTitle: 'Talent Acquisition Officer',
      department: 'Data Engineering',
    },
    capacityId: 'placement-test-capacity-03',
    title: 'Data Engineering Intern',
    specialization: 'Data Engineering',
    location: 'Addis Ababa',
    requiredSkills: ['Python', 'SQL', 'Git'],
  },
  {
    name: 'Placement Test Cloud',
    industrySector: 'Cloud Computing',
    tinNumber: 'DBU-PLACEMENT-TIN-04',
    city: 'Addis Ababa',
    region: 'Addis Ababa',
    address: 'CMC, Woreda 13',
    website: 'https://placement-cloud.example.com',
    contactEmail: 'contact.cloud@example.com',
    mouReferenceNumber: 'DBU-SE-PLACEMENT-2026-04',
    representative: {
      firstName: 'Samuel',
      middleName: 'Girma',
      lastName: 'Desta',
      email: 'placement.rep04@example.com',
      phoneNumber: '+251911000104',
      jobTitle: 'Recruitment Manager',
      department: 'Cloud Engineering',
    },
    capacityId: 'placement-test-capacity-04',
    title: 'Cloud Software Engineering Intern',
    specialization: 'Cloud Engineering',
    location: 'Addis Ababa',
    requiredSkills: ['Node.js', 'TypeScript', 'Git'],
  },
] as const;

const STUDENTS = [
  { firstName: 'Abel', middleName: 'Mekonnen', lastName: 'Bekele', gender: 'MALE', phoneNumber: '+251911000201', cgpa: 3.62 },
  { firstName: 'Hana', middleName: 'Getachew', lastName: 'Tadesse', gender: 'FEMALE', phoneNumber: '+251911000202', cgpa: 3.48 },
  { firstName: 'Dawit', middleName: 'Tesfaye', lastName: 'Kebede', gender: 'MALE', phoneNumber: '+251911000203', cgpa: 3.31 },
  { firstName: 'Mekdes', middleName: 'Abebe', lastName: 'Alemu', gender: 'FEMALE', phoneNumber: '+251911000204', cgpa: 3.75 },
  { firstName: 'Samuel', middleName: 'Tadesse', lastName: 'Girma', gender: 'MALE', phoneNumber: '+251911000205', cgpa: 2.96 },
  { firstName: 'Rahel', middleName: 'Dawit', lastName: 'Hailu', gender: 'FEMALE', phoneNumber: '+251911000206', cgpa: 3.21 },
  { firstName: 'Yonas', middleName: 'Abebe', lastName: 'Tesfaye', gender: 'MALE', phoneNumber: '+251911000207', cgpa: 3.08 },
  { firstName: 'Liya', middleName: 'Kebede', lastName: 'Worku', gender: 'FEMALE', phoneNumber: '+251911000208', cgpa: 3.57 },
  { firstName: 'Biruk', middleName: 'Girma', lastName: 'Desta', gender: 'MALE', phoneNumber: '+251911000209', cgpa: 2.84 },
  { firstName: 'Selam', middleName: 'Mulugeta', lastName: 'Abate', gender: 'FEMALE', phoneNumber: '+251911000210', cgpa: 3.42 },
] as const;

const STUDENT_SKILLS = ['TypeScript', 'React', 'SQL', 'Node.js', 'Python', 'Git'];

async function findDepartmentHeadId(): Promise<string> {
  const departmentHead = await prisma.user.findUnique({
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
      `An active Department Head account was not found at ${DEPARTMENT_HEAD_EMAIL}. Run the regular seed first or set SEED_DH_EMAIL.`
    );
  }

  return departmentHead.id;
}

async function getOrCreateStudent(
  index: number,
  departmentHeadId: string
): Promise<{
  id: string;
  firstName: string;
  lastName: string;
  cgpa: number;
}> {
  const student = STUDENTS[index];
  const studentNumber = String(index + 1).padStart(2, '0');
  const email = `placement.student${studentNumber}@example.com`;
  const identifier = `DBU16013${String(index + 1).padStart(2, '0')}`;
  const name = `${student.firstName} ${student.middleName} ${student.lastName}`;

  let user = await prisma.user.findUnique({
    where: { email },
    select: { id: true, identifier: true, role: true, portalType: true },
  });

  if (user) {
    if (
      user.identifier !== identifier ||
      user.role !== ROLES.STUDENT ||
      user.portalType !== PORTAL_TYPES.INSIDER
    ) {
      throw new Error(
        `The seed email ${email} is already used by a different account. Resolve the conflict before running this seed.`
      );
    }
  } else {
    const result = await auth.api.signUpEmail({
      body: {
        name,
        email,
        password: STUDENT_PASSWORD,
        identifier,
        role: ROLES.STUDENT,
        portalType: PORTAL_TYPES.INSIDER,
        status: USER_STATUSES.ACTIVE,
      },
    });

    if (!result?.user) {
      throw new Error(`Failed to create placement test student ${email}.`);
    }
    user = {
      id: result.user.id,
      identifier,
      role: ROLES.STUDENT,
      portalType: PORTAL_TYPES.INSIDER,
    };
  }

  await prisma.user.update({
    where: { id: user.id },
    data: {
      name,
      emailVerified: true,
      status: USER_STATUSES.ACTIVE,
      phoneNumber: student.phoneNumber,
      createdById: departmentHeadId,
    },
  });

  await prisma.studentProfile.upsert({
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
      batch: '2022',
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
      batch: '2022',
      enrollmentStatus: 'ACTIVE',
      cgpa: student.cgpa,
    },
  });

  return {
    id: user.id,
    firstName: student.firstName,
    lastName: student.lastName,
    cgpa: student.cgpa,
  };
}

async function getOrCreateCompanyRepresentative(
  index: number,
  companyId: string,
  departmentHeadId: string
): Promise<void> {
  const company = COMPANIES[index];
  const representative = company.representative;
  const email = representative.email;
  const identifier = `PLACEMENT-REP-${String(index + 1).padStart(2, '0')}`;
  const name = [
    representative.firstName,
    representative.middleName,
    representative.lastName,
  ].join(' ');

  let user = await prisma.user.findUnique({
    where: { email },
    select: { id: true, identifier: true, role: true, portalType: true },
  });

  if (user) {
    if (
      user.identifier !== identifier ||
      user.role !== ROLES.COMPANY_REP ||
      user.portalType !== PORTAL_TYPES.OUTSIDER
    ) {
      throw new Error(
        `The seed email ${email} is already used by a different account. Resolve the conflict before running this seed.`
      );
    }
  } else {
    const result = await auth.api.signUpEmail({
      body: {
        name,
        email,
        password: COMPANY_REP_PASSWORD,
        identifier,
        role: ROLES.COMPANY_REP,
        portalType: PORTAL_TYPES.OUTSIDER,
        status: USER_STATUSES.PENDING_PASSWORD_CHANGE,
      },
    });

    if (!result?.user) {
      throw new Error(`Failed to create placement test representative ${email}.`);
    }
    user = {
      id: result.user.id,
      identifier,
      role: ROLES.COMPANY_REP,
      portalType: PORTAL_TYPES.OUTSIDER,
    };
  }

  await prisma.user.update({
    where: { id: user.id },
    data: {
      emailVerified: true,
      status: USER_STATUSES.PENDING_PASSWORD_CHANGE,
      phoneNumber: representative.phoneNumber,
      companyId,
      createdById: departmentHeadId,
    },
  });

  await prisma.companyRepProfile.upsert({
    where: { userId: user.id },
    create: {
      userId: user.id,
      firstName: representative.firstName,
      middleName: representative.middleName,
      lastName: representative.lastName,
      jobTitle: representative.jobTitle,
      department: representative.department,
      invitedAt: new Date(),
    },
    update: {
      firstName: representative.firstName,
      middleName: representative.middleName,
      lastName: representative.lastName,
      jobTitle: representative.jobTitle,
      department: representative.department,
    },
  });
}

async function main(): Promise<void> {
  if (!/^\d{4}$/.test(ACADEMIC_YEAR)) {
    throw new Error(
      'SEED_PLACEMENT_ACADEMIC_YEAR must be a four-digit calendar year, such as 2026.'
    );
  }

  const departmentHeadId = await findDepartmentHeadId();
  const verifiedAt = new Date();
  const applicationDeadline = new Date('2099-12-31T23:59:59.999Z');

  const companies = await Promise.all(
    COMPANIES.map((company) =>
      prisma.company.upsert({
        where: { name: company.name },
        create: {
          name: company.name,
          industrySector: company.industrySector,
          tinNumber: company.tinNumber,
          address: company.address,
          city: company.city,
          region: company.region,
          website: company.website,
          contactEmail: company.contactEmail,
          contactPhone: company.representative.phoneNumber,
          description: 'Seeded company for placement-run testing.',
          companySize: 'Small',
          partnershipStatus: 'ACTIVE',
          mouReferenceNumber: company.mouReferenceNumber,
          registeredById: departmentHeadId,
        },
        update: {
          tinNumber: company.tinNumber,
          industrySector: company.industrySector,
          address: company.address,
          city: company.city,
          region: company.region,
          website: company.website,
          contactEmail: company.contactEmail,
          contactPhone: company.representative.phoneNumber,
          description: 'Seeded company for placement-run testing.',
          companySize: 'Small',
          partnershipStatus: 'ACTIVE',
          mouReferenceNumber: company.mouReferenceNumber,
          registeredById: departmentHeadId,
        },
        select: { id: true },
      })
    )
  );

  await Promise.all(
    companies.map((company, index) =>
      getOrCreateCompanyRepresentative(index, company.id, departmentHeadId)
    )
  );

  const capacities = await Promise.all(
    COMPANIES.map((company, index) =>
      prisma.companyCapacity.upsert({
        where: { id: company.capacityId },
        create: {
          id: company.capacityId,
          companyId: companies[index].id,
          title: company.title,
          description: `Placement test internship at ${company.name}.`,
          specialization: company.specialization,
          internshipType: 'ACADEMIC',
          availablePositions: [company.title],
          academicYear: ACADEMIC_YEAR,
          semester: 'FIRST',
          totalSlots: 3,
          remainingSlots: 3,
          minimumGpa: 2.5,
          requiredSkills: [...company.requiredSkills],
          criteria: 'Active SE student with a CGPA of at least 2.5.',
          applicationDeadline,
          duration: '16 weeks',
          location: company.location,
          status: 'APPROVED',
          createdById: departmentHeadId,
          submittedAt: verifiedAt,
          publishedById: departmentHeadId,
          approvedById: departmentHeadId,
          approvedAt: verifiedAt,
        },
        update: {
          companyId: companies[index].id,
          title: company.title,
          description: `Placement test internship at ${company.name}.`,
          specialization: company.specialization,
          internshipType: 'ACADEMIC',
          availablePositions: [company.title],
          academicYear: ACADEMIC_YEAR,
          semester: 'FIRST',
          totalSlots: 3,
          remainingSlots: 3,
          minimumGpa: 2.5,
          requiredSkills: [...company.requiredSkills],
          criteria: 'Active SE student with a CGPA of at least 2.5.',
          applicationDeadline,
          duration: '16 weeks',
          location: company.location,
          status: 'APPROVED',
          createdById: departmentHeadId,
          submittedAt: verifiedAt,
          publishedById: departmentHeadId,
          approvedById: departmentHeadId,
          approvedAt: verifiedAt,
        },
        select: { id: true },
      })
    )
  );

  const students = await Promise.all(
    STUDENTS.map((_, index) =>
      getOrCreateStudent(index, departmentHeadId)
    )
  );

  let applicationCount = 0;
  for (const student of students) {
    for (const [priority, capacity] of capacities.entries()) {
      const company = COMPANIES[priority];
      const applicationData = {
        priority: priority + 1,
        preferredPosition: company.title,
        preferredLocation: company.location,
        skills: [...STUDENT_SKILLS],
        cgpaSnapshot: student.cgpa,
        coverNote: `Placement test application from ${student.firstName} ${student.lastName}.`,
        status: 'PENDING' as const,
      };

      await prisma.internshipApplication.upsert({
        where: {
          studentId_capacityId: {
            studentId: student.id,
            capacityId: capacity.id,
          },
        },
        create: {
          studentId: student.id,
          capacityId: capacity.id,
          ...applicationData,
        },
        update: applicationData,
      });
      applicationCount += 1;
    }
  }

  console.log(
    `[Seed] Created/updated ${students.length} placement test students, ${companies.length} companies and representatives, ${capacities.length} approved internships, and ${applicationCount} ranked applications (preferences 1-${capacities.length} per student) for academic year ${ACADEMIC_YEAR}.`
  );
  console.log(
    `[Seed] Student login: placement.student01@example.com through placement.student10@example.com; password: ${STUDENT_PASSWORD}`
  );
}

main()
  .catch((error: unknown) => {
    console.error('[Placement Test Seed Error]:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
