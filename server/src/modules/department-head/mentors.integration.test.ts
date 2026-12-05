import 'dotenv/config';
import assert from 'node:assert/strict';
import type { Server } from 'node:http';
import { after, before, describe, it } from 'node:test';
import app from '../../app';
import { prisma } from '../../config/prisma';
import {
  PORTAL_TYPES,
  ROLES,
  USER_STATUSES,
  type UserStatus,
} from '../../shared/constants/roles';

let server: Server | undefined;
let baseUrl = '';
let departmentHeadCookie = '';
const testPrefix = `dh-mentor-api-${process.pid}-${Date.now()}`;

interface MentorFixture {
  key: string;
  firstName: string;
  lastName: string;
  role: typeof ROLES.MENTOR | typeof ROLES.STUDENT;
  portalType: typeof PORTAL_TYPES.INSIDER | typeof PORTAL_TYPES.OUTSIDER;
  status: UserStatus;
}

const mentorFixtures: MentorFixture[] = [
  {
    key: 'active-a',
    firstName: 'Aster',
    lastName: 'Abebe',
    role: ROLES.MENTOR,
    portalType: PORTAL_TYPES.INSIDER,
    status: USER_STATUSES.ACTIVE,
  },
  {
    key: 'active-b',
    firstName: 'Birtukan',
    lastName: 'Zerihun',
    role: ROLES.MENTOR,
    portalType: PORTAL_TYPES.INSIDER,
    status: USER_STATUSES.ACTIVE,
  },
  {
    key: 'inactive',
    firstName: 'Mekdes',
    lastName: 'Kebede',
    role: ROLES.MENTOR,
    portalType: PORTAL_TYPES.INSIDER,
    status: USER_STATUSES.INACTIVE,
  },
  {
    key: 'not-mentor',
    firstName: 'Hidden',
    lastName: 'Profile',
    role: ROLES.STUDENT,
    portalType: PORTAL_TYPES.INSIDER,
    status: USER_STATUSES.ACTIVE,
  },
  {
    key: 'outsider-mentor',
    firstName: 'External',
    lastName: 'Mentor',
    role: ROLES.MENTOR,
    portalType: PORTAL_TYPES.OUTSIDER,
    status: USER_STATUSES.ACTIVE,
  },
];

const mentorUserIds = new Map<string, string>();

function extractSessionCookie(setCookieHeaders: string[]): string {
  const tokenCookie = setCookieHeaders.find((cookie) =>
    cookie.startsWith('better-auth.session_token=')
  );
  assert.ok(tokenCookie, 'Expected better-auth.session_token in Set-Cookie');
  return tokenCookie.split(';')[0];
}

async function cleanupMentorRecords(): Promise<void> {
  await prisma.user.deleteMany({
    where: {
      email: {
        in: mentorFixtures.map((fixture) => `${testPrefix}-${fixture.key}@example.test`),
      },
    },
  });
}

async function createMentorFixture(
  fixture: MentorFixture,
  departmentHeadId: string
): Promise<string> {
  const user = await prisma.user.create({
    data: {
      name: `Dr. ${fixture.firstName} ${fixture.lastName}`,
      identifier: `${testPrefix}-${fixture.key}`,
      email: `${testPrefix}-${fixture.key}@example.test`,
      role: fixture.role,
      portalType: fixture.portalType,
      status: fixture.status,
      creator: { connect: { id: departmentHeadId } },
      mentorProfile: {
        create: {
          title: 'Dr',
          firstName: fixture.firstName,
          middleName: 'Test',
          lastName: fixture.lastName,
        },
      },
      ...(fixture.key === 'active-a'
        ? {
            accounts: {
              create: {
                accountId: `${testPrefix}-account`,
                providerId: 'credential',
                password: 'test-only-password-hash',
              },
            },
          }
        : {}),
    },
    select: { id: true },
  });
  return user.id;
}

describe('Department Head academic mentor API', () => {
  before(async () => {
    await cleanupMentorRecords();

    await new Promise<void>((resolve) => {
      server = app.listen(0, () => {
        const address = server?.address();
        if (address && typeof address === 'object') {
          baseUrl = `http://127.0.0.1:${address.port}`;
        }
        resolve();
      });
    });

    const loginResponse = await fetch(`${baseUrl}/api/portal-auth/insider/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: process.env.SEED_DH_EMAIL || 'head.se@dbu.edu.et',
        password: process.env.SEED_DH_PASSWORD || 'Admin@12345',
      }),
    });
    assert.equal(loginResponse.status, 200);
    departmentHeadCookie = extractSessionCookie(loginResponse.headers.getSetCookie());

    const departmentHead = await prisma.user.findUnique({
      where: { email: process.env.SEED_DH_EMAIL || 'head.se@dbu.edu.et' },
      select: { id: true },
    });
    assert.ok(departmentHead, 'Expected the seeded Department Head user');

    for (const fixture of mentorFixtures) {
      mentorUserIds.set(
        fixture.key,
        await createMentorFixture(fixture, departmentHead.id)
      );
    }
  });

  after(async () => {
    await cleanupMentorRecords();
    await prisma.$disconnect();
    if (server) {
      await new Promise<void>((resolve, reject) => {
        server?.close((error) => (error ? reject(error) : resolve()));
      });
    }
  });

  it('requires an authenticated Department Head session', async () => {
    const response = await fetch(`${baseUrl}/api/department-head/mentors`);
    assert.equal(response.status, 401);
  });

  it('filters by mentor status and paginates without including non-mentor profiles', async () => {
    const query = new URLSearchParams({
      search: testPrefix,
      status: USER_STATUSES.ACTIVE,
      limit: '1',
    });
    const firstPageResponse = await fetch(
      `${baseUrl}/api/department-head/mentors?${query}`,
      { headers: { Cookie: departmentHeadCookie } }
    );
    const firstPage = (await firstPageResponse.json()) as {
      success: boolean;
      data: Array<{ id: string; staffId: string; status: UserStatus }>;
      pagination: {
        page: number;
        totalItems: number;
        hasNextPage: boolean;
        hasPrevPage: boolean;
      };
    };

    assert.equal(firstPageResponse.status, 200);
    assert.equal(firstPage.success, true);
    assert.equal(firstPage.data.length, 1);
    assert.equal(firstPage.pagination.totalItems, 2);
    assert.equal(firstPage.pagination.hasNextPage, true);
    assert.equal(firstPage.pagination.hasPrevPage, false);
    assert.equal(firstPage.data[0].status, USER_STATUSES.ACTIVE);

    query.set('page', '2');
    const secondPageResponse = await fetch(
      `${baseUrl}/api/department-head/mentors?${query}`,
      { headers: { Cookie: departmentHeadCookie } }
    );
    const secondPage = (await secondPageResponse.json()) as {
      data: Array<{ id: string }>;
      pagination: { page: number; hasNextPage: boolean; hasPrevPage: boolean };
    };

    assert.equal(secondPageResponse.status, 200);
    assert.equal(secondPage.data.length, 1);
    assert.notEqual(firstPage.data[0].id, secondPage.data[0].id);
    assert.equal(secondPage.pagination.page, 2);
    assert.equal(secondPage.pagination.hasNextPage, false);
    assert.equal(secondPage.pagination.hasPrevPage, true);
  });

  it('searches mentor profile names and staff identifiers', async () => {
    for (const search of ['Aster', `${testPrefix}-active-a`]) {
      const response = await fetch(
        `${baseUrl}/api/department-head/mentors?${new URLSearchParams({ search })}`,
        { headers: { Cookie: departmentHeadCookie } }
      );
      const body = (await response.json()) as {
        data: Array<{ id: string }>;
        pagination: { totalItems: number };
      };

      assert.equal(response.status, 200);
      assert.equal(body.pagination.totalItems, 1);
      assert.equal(body.data[0].id, mentorUserIds.get('active-a'));
    }
  });

  it('returns mentor profile and safe account details without authentication records', async () => {
    const mentorId = mentorUserIds.get('active-a');
    assert.ok(mentorId);

    const response = await fetch(
      `${baseUrl}/api/department-head/mentors/${encodeURIComponent(mentorId)}`,
      { headers: { Cookie: departmentHeadCookie } }
    );
    const body = (await response.json()) as {
      success: boolean;
      data: {
        id: string;
        staffId: string;
        status: UserStatus;
        account: { role: string; portalType: string; provisionedBy: { id: string } | null };
        profile: { firstName: string; middleName: string | null; lastName: string };
      };
    };

    assert.equal(response.status, 200);
    assert.equal(body.success, true);
    assert.equal(body.data.id, mentorId);
    assert.equal(body.data.staffId, `${testPrefix}-active-a`);
    assert.equal(body.data.status, USER_STATUSES.ACTIVE);
    assert.equal(body.data.account.role, ROLES.MENTOR);
    assert.equal(body.data.account.portalType, PORTAL_TYPES.INSIDER);
    assert.ok(body.data.account.provisionedBy);
    assert.equal(body.data.profile.firstName, 'Aster');
    assert.equal(body.data.profile.middleName, 'Test');
    assert.equal(body.data.profile.lastName, 'Abebe');
    assert.doesNotMatch(JSON.stringify(body.data), /password|accounts|sessions|accessToken/i);
  });

  it('returns 404 for missing mentors and users with non-mentor roles', async () => {
    const ids = [
      'missing-mentor-id',
      mentorUserIds.get('not-mentor') ?? 'missing-non-mentor-id',
      mentorUserIds.get('outsider-mentor') ?? 'missing-outsider-mentor-id',
    ];

    for (const mentorId of ids) {
      const response = await fetch(
        `${baseUrl}/api/department-head/mentors/${encodeURIComponent(mentorId)}`,
        { headers: { Cookie: departmentHeadCookie } }
      );
      const body = (await response.json()) as {
        success: boolean;
        error: { code: string };
      };

      assert.equal(response.status, 404);
      assert.equal(body.success, false);
      assert.equal(body.error.code, 'NOT_FOUND');
    }
  });
});
