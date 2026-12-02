import 'dotenv/config';
import { prisma } from '../src/config/prisma';
import { auth } from '../src/lib/auth';
import { PORTAL_TYPES, ROLES, USER_STATUSES } from '../src/shared/constants/roles';

async function main(): Promise<void> {
  const email = process.env.SEED_DH_EMAIL || 'head.se@dbu.edu.et';
  const password = process.env.SEED_DH_PASSWORD || 'Admin@12345';
  const identifier = process.env.SEED_DH_IDENTIFIER || 'STAFF/DBU/SE/001';
  const name = process.env.SEED_DH_NAME || 'Department Head (SE)';

  const existing = await prisma.user.findUnique({ where: { email } });

  if (existing) {
    console.log(`[Seed] Department Head already exists (${email}). Skipping.`);
    return;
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
}

main()
  .catch((error) => {
    console.error('[Seed Error]:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
