import 'dotenv/config';
import { prisma } from '../src/config/prisma';
import { auth } from '../src/lib/auth';
import { PORTAL_TYPES, ROLES, USER_STATUSES } from '../src/shared/constants/roles';

interface SeedStudentProfileAttributes {
  studentId: string;
  firstName: string;
  middleName: string | null;
  lastName: string;
  gender: 'MALE' | 'FEMALE';
  email: string;
  phoneNumber: string | null;
  department: 'SE' | 'CS' | 'DS' | 'IS' | 'IT';
  program: 'REGULAR' | 'EXTENSION';
  batch: string;
  enrollmentStatus: 'ACTIVE' | 'INACTIVE' | 'GRADUATED' | 'SUSPENDED';
}

const SAMPLE_STUDENT_ATTRIBUTES: SeedStudentProfileAttributes = {
  studentId: process.env.SEED_STUDENT_IDENTIFIER || 'UGR/1001/15',
  firstName: 'Abebe',
  middleName: 'Tesfaye',
  lastName: 'Kebede',
  gender: 'MALE',
  email: process.env.SEED_STUDENT_EMAIL || 'student.se@dbu.edu.et',
  phoneNumber: '+251911223344',
  department: 'SE',
  program: 'REGULAR',
  batch: '2015',
  enrollmentStatus: 'ACTIVE',
};

async function ensureDepartmentHead(): Promise<string> {
  const email = process.env.SEED_DH_EMAIL || 'head.se@dbu.edu.et';
  const password = process.env.SEED_DH_PASSWORD || 'Admin@12345';
  const identifier = process.env.SEED_DH_IDENTIFIER || 'STAFF/DBU/SE/001';
  const name = process.env.SEED_DH_NAME || 'Department Head (SE)';

  const existing = await prisma.user.findUnique({ where: { email } });

  if (existing) {
    console.log(`[Seed] Department Head already exists (${email}). Skipping.`);
    return existing.id;
  }

  // Provision via Better Auth so password hashing & Account record follow auth rules
  const result = await auth.api.signUpEmail({
    body: {
      name,
      email,
      password,
      identifier,
      role: ROLES.DEPARTMENT_HEAD,
      portalType: PORTAL_TYPES.INSIDER,
      status: USER_STATUSES.ACTIVE,
    },
  });

  if (!result?.user) {
    throw new Error('Failed to seed Department Head account via Better Auth.');
  }

  await prisma.user.update({
    where: { id: result.user.id },
    data: {
      emailVerified: true,
      status: USER_STATUSES.ACTIVE,
    },
  });

  console.log(`[Seed] Department Head created: ${email} (${identifier})`);
  return result.user.id;
}

async function ensureSampleStudent(departmentHeadId: string): Promise<void> {
  const password = process.env.SEED_STUDENT_PASSWORD || 'Student@12345';
  const fullName = [
    SAMPLE_STUDENT_ATTRIBUTES.firstName,
    SAMPLE_STUDENT_ATTRIBUTES.middleName,
    SAMPLE_STUDENT_ATTRIBUTES.lastName,
  ]
    .filter(Boolean)
    .join(' ');

  const existing = await prisma.user.findUnique({
    where: { email: SAMPLE_STUDENT_ATTRIBUTES.email },
  });

  if (existing) {
    await prisma.user.update({
      where: { id: existing.id },
      data: {
        name: fullName,
        phoneNumber: SAMPLE_STUDENT_ATTRIBUTES.phoneNumber,
      },
    });
    console.log(
      `[Seed] Sample Student already exists (${SAMPLE_STUDENT_ATTRIBUTES.email}). Synced user fields.`
    );
    return;
  }

  const result = await auth.api.signUpEmail({
    body: {
      name: fullName,
      email: SAMPLE_STUDENT_ATTRIBUTES.email,
      password,
      identifier: SAMPLE_STUDENT_ATTRIBUTES.studentId,
      role: ROLES.STUDENT,
      portalType: PORTAL_TYPES.INSIDER,
      status: USER_STATUSES.ACTIVE,
      phoneNumber: SAMPLE_STUDENT_ATTRIBUTES.phoneNumber ?? undefined,
      createdById: departmentHeadId,
    },
  });

  if (!result?.user) {
    throw new Error('Failed to seed Sample Student account via Better Auth.');
  }

  await prisma.user.update({
    where: { id: result.user.id },
    data: {
      emailVerified: true,
      status: USER_STATUSES.ACTIVE,
      phoneNumber: SAMPLE_STUDENT_ATTRIBUTES.phoneNumber,
      createdById: departmentHeadId,
    },
  });

  console.log(
    `[Seed] Sample Student created: ${SAMPLE_STUDENT_ATTRIBUTES.email} (${SAMPLE_STUDENT_ATTRIBUTES.studentId}, ${SAMPLE_STUDENT_ATTRIBUTES.department}/${SAMPLE_STUDENT_ATTRIBUTES.program})`
  );
}

async function main(): Promise<void> {
  const departmentHeadId = await ensureDepartmentHead();
  await ensureSampleStudent(departmentHeadId);
}

main()
  .catch((error) => {
    console.error('[Seed Error]:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
