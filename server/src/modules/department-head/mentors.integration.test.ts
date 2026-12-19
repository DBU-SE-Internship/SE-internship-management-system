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

    const loginResponse = await fetch(`${baseUrl}/api/portal-auth/login`, {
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

  it('lets the Department Head configure and disable a mentor capacity without losing its value', async () => {
    const mentorId = mentorUserIds.get('active-a');
    assert.ok(mentorId);

    const workloadUrl = `${baseUrl}/api/department-head/mentors/workload?${new URLSearchParams({
      search: `${testPrefix}-active-a`,
    })}`;
    const initialWorkloadResponse = await fetch(workloadUrl, {
      headers: { Cookie: departmentHeadCookie },
    });
    const initialWorkloadBody = (await initialWorkloadResponse.json()) as {
      data: Array<{
        availability: {
          capacityEnabled: boolean;
          maximumStudents: number | null;
          status: string;
          canAcceptAdditionalStudents: boolean;
        };
      }>;
    };

    assert.equal(initialWorkloadResponse.status, 200);
    assert.deepEqual(initialWorkloadBody.data[0].availability, {
      capacityEnabled: false,
      maximumStudents: null,
      status: 'NO_LIMIT',
      canAcceptAdditionalStudents: true,
    });

    const missingMaximumResponse = await fetch(
      `${baseUrl}/api/department-head/mentors/${mentorId}/capacity`,
      {
        method: 'PATCH',
        headers: {
          Cookie: departmentHeadCookie,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ capacityEnabled: true }),
      }
    );
    const missingMaximumBody = (await missingMaximumResponse.json()) as {
      success: boolean;
      error: { code: string };
    };
    assert.equal(missingMaximumResponse.status, 422);
    assert.equal(missingMaximumBody.success, false);
    assert.equal(missingMaximumBody.error.code, 'VALIDATION_ERROR');

    const enableResponse = await fetch(
      `${baseUrl}/api/department-head/mentors/${mentorId}/capacity`,
      {
        method: 'PATCH',
        headers: {
          Cookie: departmentHeadCookie,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ capacityEnabled: true, maximumStudents: 3 }),
      }
    );
    const enabledBody = (await enableResponse.json()) as {
      success: boolean;
      data: {
        availability: {
          capacityEnabled: boolean;
          maximumStudents: number | null;
          status: string;
          canAcceptAdditionalStudents: boolean;
        };
      };
    };
    assert.equal(enableResponse.status, 200);
    assert.equal(enabledBody.success, true);
    assert.deepEqual(enabledBody.data.availability, {
      capacityEnabled: true,
      maximumStudents: 3,
      status: 'AVAILABLE',
      canAcceptAdditionalStudents: true,
    });

    const disableResponse = await fetch(
      `${baseUrl}/api/department-head/mentors/${mentorId}/capacity`,
      {
        method: 'PATCH',
        headers: {
          Cookie: departmentHeadCookie,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ capacityEnabled: false }),
      }
    );
    const disabledBody = (await disableResponse.json()) as {
      data: {
        availability: {
          capacityEnabled: boolean;
          maximumStudents: number | null;
          status: string;
          canAcceptAdditionalStudents: boolean;
        };
      };
    };
    assert.equal(disableResponse.status, 200);
    assert.deepEqual(disabledBody.data.availability, {
      capacityEnabled: false,
      maximumStudents: 3,
      status: 'NO_LIMIT',
      canAcceptAdditionalStudents: true,
    });

    const unauthenticatedResponse = await fetch(
      `${baseUrl}/api/department-head/mentors/${mentorId}/capacity`,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ capacityEnabled: true, maximumStudents: 4 }),
      }
    );
    assert.equal(unauthenticatedResponse.status, 401);
  });

  it('allows activating and deactivating mentor accounts without accepting pending-password accounts', async () => {
    const mentorId = mentorUserIds.get('inactive');
    assert.ok(mentorId);

    const activateResponse = await fetch(
      `${baseUrl}/api/department-head/mentors/${encodeURIComponent(mentorId)}/status`,
      {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Cookie: departmentHeadCookie,
        },
        body: JSON.stringify({ status: USER_STATUSES.ACTIVE }),
      }
    );
    assert.equal(activateResponse.status, 200);
    assert.equal(
      (await prisma.user.findUniqueOrThrow({
        where: { id: mentorId },
        select: { status: true },
      })).status,
      USER_STATUSES.ACTIVE
    );

    const deactivateResponse = await fetch(
      `${baseUrl}/api/department-head/mentors/${encodeURIComponent(mentorId)}/status`,
      {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Cookie: departmentHeadCookie,
        },
        body: JSON.stringify({ status: USER_STATUSES.INACTIVE }),
      }
    );
    assert.equal(deactivateResponse.status, 200);

    await prisma.user.update({
      where: { id: mentorId },
      data: { status: USER_STATUSES.PENDING_PASSWORD_CHANGE },
    });
    const pendingResponse = await fetch(
      `${baseUrl}/api/department-head/mentors/${encodeURIComponent(mentorId)}/status`,
      {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Cookie: departmentHeadCookie,
        },
        body: JSON.stringify({ status: USER_STATUSES.ACTIVE }),
      }
    );
    assert.equal(pendingResponse.status, 409);
    assert.equal(
      (await prisma.user.findUniqueOrThrow({
        where: { id: mentorId },
        select: { status: true },
      })).status,
      USER_STATUSES.PENDING_PASSWORD_CHANGE
    );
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
