import 'dotenv/config';
import { hashPassword } from 'better-auth/crypto';
import { prisma } from '../src/config/prisma';
import {
  PORTAL_TYPES,
  ROLES,
  USER_STATUSES,
} from '../src/shared/constants/roles';

interface SeedUserInput {
  id: string;
  name: string;
  email: string;
  identifier: string;
  password: string;
  role:
    | 'DEPARTMENT_HEAD'
    | 'STUDENT'
    | 'MENTOR'
    | 'COMPANY_REP'
    | 'SUPERVISOR'
    | 'DEFENSE_COMMITTEE';
  portalType: 'INSIDER' | 'OUTSIDER';
  phoneNumber?: string | null;
  companyId?: string | null;
}

async function ensureUserWithAccount(input: SeedUserInput) {
  const existing = await prisma.user.findFirst({
    where: {
      OR: [{ email: input.email }, { identifier: input.identifier }],
    },
  });

  if (existing) {
    return existing;
  }

  const passwordHash = await hashPassword(input.password);

  return prisma.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: {
        id: input.id,
        name: input.name,
        email: input.email,
        identifier: input.identifier,
        role: input.role,
        portalType: input.portalType,
        status: USER_STATUSES.ACTIVE,
        emailVerified: true,
        phoneNumber: input.phoneNumber ?? null,
        companyId: input.companyId ?? null,
      },
    });

    await tx.account.create({
      data: {
        accountId: user.id,
        providerId: 'credential',
        userId: user.id,
        password: passwordHash,
      },
    });

    return user;
  });
}

async function main(): Promise<void> {
  const now = new Date();

  const existingHead = await prisma.user.findFirst({
    where: { role: ROLES.DEPARTMENT_HEAD },
    orderBy: { createdAt: 'asc' },
  });

  const departmentHead =
    existingHead ??
    (await ensureUserWithAccount({
      id: 'dh-seed-01',
      name: 'Department Head (SE)',
      email: 'head.se@dbu.edu.et',
      identifier: 'STAFF/DBU/SE/001',
      password: 'DeptHead@1234',
      role: ROLES.DEPARTMENT_HEAD,
      portalType: PORTAL_TYPES.INSIDER,
    }));

  const company = await prisma.company.upsert({
    where: { name: 'Ethio Telecom IT Division' },
    update: {
      industrySector: 'Telecommunications & Software',
      address: 'Addis Ababa HQ, Churchill Road',
      city: 'Addis Ababa',
      region: 'Addis Ababa',
      tinNumber: 'ETH-TIN-00019452',
      website: 'https://www.ethiotelecom.et',
      contactEmail: 'internships@ethiotelecom.et',
      contactPhone: '+251 115 500 000',
      description:
        'National telecommunications and enterprise software engineering division partnering with DBU SE.',
      companySize: 'Large (500+)',
      partnershipStatus: 'ACTIVE',
      isProfileCompleted: true,
      profileCompletedAt: now,
      verificationStatus: 'VERIFIED',
      verifiedById: departmentHead.id,
      verifiedAt: now,
      mouReferenceNumber: 'DBU-SE-MOU-2026-ETHIO-01',
      mouStartDate: new Date('2026-09-01T00:00:00.000Z'),
      mouEndDate: new Date('2028-09-01T00:00:00.000Z'),
      registeredById: departmentHead.id,
    },
    create: {
      id: 'cmp-01',
      name: 'Ethio Telecom IT Division',
      industrySector: 'Telecommunications & Software',
      address: 'Addis Ababa HQ, Churchill Road',
      city: 'Addis Ababa',
      region: 'Addis Ababa',
      tinNumber: 'ETH-TIN-00019452',
      website: 'https://www.ethiotelecom.et',
      contactEmail: 'internships@ethiotelecom.et',
      contactPhone: '+251 115 500 000',
      description:
        'National telecommunications and enterprise software engineering division partnering with DBU SE.',
      companySize: 'Large (500+)',
      partnershipStatus: 'ACTIVE',
      isProfileCompleted: true,
      profileCompletedAt: now,
      verificationStatus: 'VERIFIED',
      verifiedById: departmentHead.id,
      verifiedAt: now,
      mouReferenceNumber: 'DBU-SE-MOU-2026-ETHIO-01',
      mouStartDate: new Date('2026-09-01T00:00:00.000Z'),
      mouEndDate: new Date('2028-09-01T00:00:00.000Z'),
      registeredById: departmentHead.id,
    },
  });

  const repEmail = process.env.SEED_COMPANY_REP_EMAIL || 'rep@company.com';
  const repPassword =
    process.env.SEED_COMPANY_REP_PASSWORD || 'Company@1234';

  const existingRep =
    (await prisma.user.findUnique({ where: { email: repEmail } })) ??
    (await prisma.user.findUnique({ where: { id: 'rep-demo-01' } }));

  let companyRep: Awaited<ReturnType<typeof ensureUserWithAccount>>;
  if (existingRep) {
    const passwordHash = await hashPassword(repPassword);
    companyRep = await prisma.user.update({
      where: { id: existingRep.id },
      data: {
        email: repEmail,
        role: ROLES.COMPANY_REP,
        portalType: PORTAL_TYPES.OUTSIDER,
        status: USER_STATUSES.ACTIVE,
        emailVerified: true,
        companyId: company.id,
        createdById: departmentHead.id,
      },
    });
    const existingAccount = await prisma.account.findFirst({
      where: { userId: companyRep.id, providerId: 'credential' },
    });
    if (existingAccount) {
      await prisma.account.update({
        where: { id: existingAccount.id },
        data: { password: passwordHash },
      });
    } else {
      await prisma.account.create({
        data: {
          accountId: companyRep.id,
          providerId: 'credential',
          userId: companyRep.id,
          password: passwordHash,
        },
      });
    }
  } else {
    companyRep = await ensureUserWithAccount({
      id: 'rep-demo-01',
      name: 'Hanna Tesfaye',
      email: repEmail,
      identifier: 'REP/ETHIO/001',
      password: repPassword,
      role: ROLES.COMPANY_REP,
      portalType: PORTAL_TYPES.OUTSIDER,
      phoneNumber: '+251 911 700 200',
      companyId: company.id,
    });

    await prisma.user.update({
      where: { id: companyRep.id },
      data: { createdById: departmentHead.id },
    });
  }

  await prisma.companyRepProfile.upsert({
    where: { userId: companyRep.id },
    update: {
      firstName: 'Hanna',
      lastName: 'Tesfaye',
      jobTitle: 'Internship Program Coordinator',
      department: 'Software Engineering & Talent',
      activatedAt: now,
    },
    create: {
      userId: companyRep.id,
      firstName: 'Hanna',
      lastName: 'Tesfaye',
      jobTitle: 'Internship Program Coordinator',
      department: 'Software Engineering & Talent',
      invitedAt: now,
      activatedAt: now,
    },
  });

  await prisma.companyCapacity.upsert({
    where: { id: 'cap-rep-ethio-01' },
    update: {
      companyId: company.id,
      status: 'APPROVED',
      approvedById: departmentHead.id,
      approvedAt: now,
    },
    create: {
      id: 'cap-rep-ethio-01',
      companyId: company.id,
      title: 'Enterprise Software Engineering Intern',
      description:
        'Full-stack TypeScript, PostgreSQL, and cloud systems engineering track.',
      specialization: 'Software Engineering',
      internshipType: 'ACADEMIC',
      availablePositions: [
        'Backend Engineering Intern',
        'Full-Stack Software Intern',
      ],
      academicYear: '2026',
      semester: 'FIRST',
      totalSlots: 5,
      remainingSlots: 5,
      minimumGpa: 2.75,
      requiredSkills: ['TypeScript', 'Node.js', 'PostgreSQL'],
      criteria: 'Active DBU Software Engineering student with CGPA >= 2.75.',
      applicationDeadline: new Date('2099-12-31T23:59:59.000Z'),
      duration: '16 weeks',
      location: 'Addis Ababa',
      status: 'APPROVED',
      createdById: companyRep.id,
      submittedAt: now,
      approvedById: departmentHead.id,
      approvedAt: now,
    },
  });

  console.log(
    `[Company Rep Seed] Seeded verified company (${company.name}) and active representative: ${companyRep.email} (id: ${companyRep.id})`
  );
}

main()
  .catch((error) => {
    console.error('[Company Rep Seed Error]:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
