import 'dotenv/config';
import { hashPassword } from 'better-auth/crypto';
import { prisma } from '../src/config/prisma';
import {
  PORTAL_TYPES,
  ROLES,
  USER_STATUSES,
  type Role,
  type PortalType,
} from '../src/shared/constants/roles';


interface DemoAccount {
  role: Role;
  email: string;
  password: string;
  identifier: string;
  name: string;
  portalType: PortalType;
}

async function ensureDemoAccount(
  account: DemoAccount,
  createdById: string | null,
  companyId: string | null = null
) {
  const passwordHash = await hashPassword(account.password);

  return prisma.$transaction(async (tx) => {
    const existing = await tx.user.findUnique({
      where: { email: account.email },
    });

    if (existing && existing.role !== account.role) {
      throw new Error(
        `Seed email ${account.email} is already used by role ${existing.role}.`
      );
    }

    const user = existing
      ? await tx.user.update({
        where: { id: existing.id },
        data: {
          name: account.name,
          identifier: account.identifier,
          role: account.role,
          portalType: account.portalType,
          status: USER_STATUSES.ACTIVE,
          emailVerified: true,
          createdById,
          companyId,
        },
      })
      : await tx.user.create({
        data: {
          name: account.name,
          email: account.email,
          identifier: account.identifier,
          role: account.role,
          portalType: account.portalType,
          status: USER_STATUSES.ACTIVE,
          emailVerified: true,
          createdById,
          companyId,
        },
      });

    const credential = await tx.account.findFirst({
      where: { userId: user.id, providerId: 'credential' },
    });

    if (credential) {
      await tx.account.update({
        where: { id: credential.id },
        data: { password: passwordHash, accountId: user.id },
      });
    } else {
      await tx.account.create({
        data: {
          accountId: user.id,
          providerId: 'credential',
          userId: user.id,
          password: passwordHash,
        },
      });
    }

    return user;
  }, { timeout: 30_000 });
}

async function main(): Promise<void> {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Demo accounts must not be seeded in production.');
  }

  const departmentHead = await ensureDemoAccount(
    {
      role: ROLES.DEPARTMENT_HEAD,
      email: process.env.SEED_DH_EMAIL || 'head.se@example.com',
      password: process.env.SEED_DH_PASSWORD || 'Admin@12345',
      identifier: process.env.SEED_DH_IDENTIFIER || 'SEED-DEMO-DH-001',
      name: process.env.SEED_DH_NAME || 'Department Head (SE)',
      portalType: PORTAL_TYPES.INSIDER,
    },
    null
  );

  const company = await prisma.company.upsert({
    where: { name: 'SEIMS Demo Company' },
    create: {
      name: 'SEIMS Demo Company',
      industrySector: 'Technology',
      address: 'Debre Birhan, Ethiopia',
      contactEmail: 'contact@demo-company.example',
      partnershipStatus: 'ACTIVE',
      isProfileCompleted: true,
      verificationStatus: 'VERIFIED',
      registeredById: departmentHead.id,
      verifiedById: departmentHead.id,
    },
    update: {
      partnershipStatus: 'ACTIVE',
      isProfileCompleted: true,
      verificationStatus: 'VERIFIED',
      verifiedById: departmentHead.id,
    },
  });

  const demoAccounts: Array<{
    account: DemoAccount;
    companyId?: string;
  }> = [
      {
        account: {
          role: ROLES.STUDENT,
          email: process.env.SEED_STUDENT_EMAIL || 'student@example.com',
          password: process.env.SEED_STUDENT_PASSWORD || 'Student@1234',
          identifier: 'SEED-DEMO-STUDENT-001',
          name: 'Demo Student',
          portalType: PORTAL_TYPES.INSIDER,
        },
      },
      {
        account: {
          role: ROLES.MENTOR,
          email: process.env.SEED_MENTOR_EMAIL || 'mentor@example.com',
          password: process.env.SEED_MENTOR_PASSWORD || 'Mentor@1234',
          identifier: 'SEED-DEMO-MENTOR-001',
          name: 'Mr. Demo Mentor',
          portalType: PORTAL_TYPES.INSIDER,
        },
      },
      {
        account: {
          role: ROLES.COMPANY_REP,
          email: process.env.SEED_COMPANY_REP_EMAIL || 'company-rep@example.com',
          password: process.env.SEED_COMPANY_REP_PASSWORD || 'Company@1234',
          identifier: 'SEED-DEMO-COMPANY-REP-001',
          name: 'Demo Company Representative',
          portalType: PORTAL_TYPES.OUTSIDER,
        },
        companyId: company.id,
      },
      {
        account: {
          role: ROLES.SUPERVISOR,
          email: process.env.SEED_SUPERVISOR_EMAIL || 'supervisor@example.com',
          password: process.env.SEED_SUPERVISOR_PASSWORD || 'Supervisor@1234',
          identifier: 'SEED-DEMO-SUPERVISOR-001',
          name: 'Demo Industry Supervisor',
          portalType: PORTAL_TYPES.OUTSIDER,
        },
        companyId: company.id,
      },
      {
        account: {
          role: ROLES.DEFENSE_COMMITTEE,
          email:
            process.env.SEED_DEFENSE_COMMITTEE_EMAIL ||
            'defense-committee@example.com',
          password:
            process.env.SEED_DEFENSE_COMMITTEE_PASSWORD || 'Committee@1234',
          identifier: 'SEED-DEMO-COMMITTEE-001',
          name: 'Demo Defense Committee Member',
          portalType: PORTAL_TYPES.INSIDER,
        },
      },
    ];

  for (const { account, companyId } of demoAccounts) {
    const user = await ensureDemoAccount(
      account,
      departmentHead.id,
      companyId ?? null
    );

    if (account.role === ROLES.STUDENT) {
      await prisma.studentProfile.upsert({
        where: { userId: user.id },
        create: {
          userId: user.id,
          studentId: account.identifier,
          firstName: 'Demo',
          lastName: 'Student',
          department: 'SE',
          program: 'REGULAR',
          batch: '2016',
        },
        update: {},
      });
    } else if (account.role === ROLES.MENTOR) {
      await prisma.mentorProfile.upsert({
        where: { userId: user.id },
        create: {
          userId: user.id,
          title: 'Mr',
          firstName: 'Demo',
          lastName: 'Mentor',
        },
        update: {},
      });
    } else if (account.role === ROLES.COMPANY_REP) {
      await prisma.companyRepProfile.upsert({
        where: { userId: user.id },
        create: {
          userId: user.id,
          firstName: 'Demo',
          lastName: 'Representative',
        },
        update: {},
      });
    } else if (account.role === ROLES.SUPERVISOR) {
      await prisma.industrySupervisorProfile.upsert({
        where: { userId: user.id },
        create: {
          userId: user.id,
          companyId: company.id,
          fullName: account.name,
          corporateEmail: account.email,
          technicalPosition: 'Software Engineering Supervisor',
          department: 'Engineering',
        },
        update: {},
      });
    }
  }

  console.log('[Seed] Demo accounts created or updated for all six roles.');
}

main()
  .catch((error) => {
    console.error('[Seed Error]:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
