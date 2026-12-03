import 'dotenv/config';
import assert from 'node:assert/strict';
import type { Server } from 'node:http';
import { after, before, describe, it } from 'node:test';
import app from '../../app';
import { prisma } from '../../config/prisma';
import { PORTAL_TYPES, ROLES, USER_STATUSES } from '../../shared/constants/roles';

let server: Server;
let baseUrl = '';
let dhCookie = '';

const TEST_STUDENT_EMAIL = 'test.provision.student@dbu.edu.et';
const TEST_STUDENT_ID = 'DBU9001001';
const TEST_MENTOR_EMAIL = 'test.provision.mentor@dbu.edu.et';
const TEST_COMPANY_NAME = 'Test Provision Tech PLC';
const TEST_REP_EMAIL = 'test.provision.rep@testtech.et';
const TEST_REP_ID = 'TT-EMP-9001';

function extractSessionCookie(setCookieHeaders: string[]): string {
  const tokenCookie = setCookieHeaders.find((c) =>
    c.startsWith('better-auth.session_token=')
  );
  assert.ok(tokenCookie, 'Expected better-auth.session_token in Set-Cookie');
  return tokenCookie.split(';')[0];
}

async function cleanupTestRecords(): Promise<void> {
  await prisma.user.deleteMany({
    where: {
      email: {
        in: [TEST_STUDENT_EMAIL, TEST_MENTOR_EMAIL, TEST_REP_EMAIL],
      },
    },
  });
  await prisma.company.deleteMany({
    where: { name: TEST_COMPANY_NAME },
  });
}

describe('Department Head Stakeholder Provisioning (/api/users)', () => {
  before(async () => {
    await cleanupTestRecords();

    await new Promise<void>((resolve) => {
      server = app.listen(0, () => {
        const address = server.address();
        if (address && typeof address === 'object') {
          baseUrl = `http://127.0.0.1:${address.port}`;
        }
        resolve();
      });
    });

    // Sign in as seeded Department Head
    const loginRes = await fetch(`${baseUrl}/api/portal-auth/insider/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: process.env.SEED_DH_EMAIL || 'head.se@dbu.edu.et',
        password: process.env.SEED_DH_PASSWORD || 'Admin@12345',
      }),
    });
    assert.equal(loginRes.status, 200);
    dhCookie = extractSessionCookie(loginRes.headers.getSetCookie());
  });

  after(async () => {
    await cleanupTestRecords();
    await prisma.$disconnect();
    await new Promise<void>((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()));
    });
  });

  it('rejects unauthenticated provisioning requests with 401', async () => {
    const res = await fetch(`${baseUrl}/api/users/students`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });
    assert.equal(res.status, 401);
  });

  it('returns 422 VALIDATION_ERROR on invalid student ID', async () => {
    const res = await fetch(`${baseUrl}/api/users/students`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: dhCookie,
      },
      body: JSON.stringify({
        studentId: 'bad-id',
        firstName: 'Bad',
        lastName: 'Student',
        email: TEST_STUDENT_EMAIL,
        department: 'SE',
        program: 'REGULAR',
        batch: '2022',
        enrollmentStatus: 'ACTIVE',
      }),
    });

    const body = (await res.json()) as { error: { code: string } };
    assert.equal(res.status, 422);
    assert.equal(body.error.code, 'VALIDATION_ERROR');
  });

  it('provisions a Student with StudentProfile and Account (201 Created)', async () => {
    const res = await fetch(`${baseUrl}/api/users/students`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: dhCookie,
      },
      body: JSON.stringify({
        studentId: TEST_STUDENT_ID,
        firstName: 'Abebe',
        middleName: 'Kebede',
        lastName: 'Tadesse',
        email: TEST_STUDENT_EMAIL,
        phoneNumber: '+251911000001',
        gender: 'MALE',
        department: 'SE',
        program: 'REGULAR',
        batch: '2022',
        enrollmentStatus: 'ACTIVE',
      }),
    });

    const body = (await res.json()) as {
      success: boolean;
      data: {
        id: string;
        role: string;
        portalType: string;
        status: string;
      };
    };

    assert.equal(res.status, 201);
    assert.equal(body.success, true);
    assert.equal(body.data.role, ROLES.STUDENT);
    assert.equal(body.data.portalType, PORTAL_TYPES.INSIDER);
    assert.equal(body.data.status, USER_STATUSES.PENDING_PASSWORD_CHANGE);

    const profile = await prisma.studentProfile.findUnique({
      where: { userId: body.data.id },
    });
    assert.ok(profile, 'StudentProfile should be created');
    assert.equal(profile.studentId, TEST_STUDENT_ID);
    assert.equal(profile.firstName, 'Abebe');
    assert.equal(profile.middleName, 'Kebede');
    assert.equal(profile.lastName, 'Tadesse');
  });

  it('rejects duplicate student email with 409 CONFLICT', async () => {
    const res = await fetch(`${baseUrl}/api/users/students`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: dhCookie,
      },
      body: JSON.stringify({
        studentId: 'DBU9001002',
        firstName: 'Duplicate',
        lastName: 'Student',
        email: TEST_STUDENT_EMAIL,
        department: 'SE',
        program: 'REGULAR',
        batch: '2022',
        enrollmentStatus: 'ACTIVE',
      }),
    });

    const body = (await res.json()) as { error: { code: string } };
    assert.equal(res.status, 409);
    assert.equal(body.error.code, 'CONFLICT');
  });

  it('provisions an Academic Mentor (201 Created)', async () => {
    const res = await fetch(`${baseUrl}/api/users/mentors`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: dhCookie,
      },
      body: JSON.stringify({
        title: 'Dr',
        firstName: 'Girma',
        middleName: 'Alemu',
        lastName: 'Tesfaye',
        email: TEST_MENTOR_EMAIL,
      }),
    });

    const body = (await res.json()) as {
      success: boolean;
      data: { id: string; role: string; portalType: string; status: string };
    };

    assert.equal(res.status, 201);
    assert.equal(body.success, true);
    assert.equal(body.data.role, ROLES.MENTOR);
    assert.equal(body.data.portalType, PORTAL_TYPES.INSIDER);
    assert.equal(body.data.status, USER_STATUSES.PENDING_PASSWORD_CHANGE);

    const profile = await prisma.mentorProfile.findUnique({
      where: { userId: body.data.id },
    });
    assert.ok(profile, 'MentorProfile should be created');
    assert.equal(profile.title, 'Dr');
    assert.equal(profile.firstName, 'Girma');
    assert.equal(profile.middleName, 'Alemu');
    assert.equal(profile.lastName, 'Tesfaye');
  });

  it('provisions a Company and Company Representative atomically (201 Created)', async () => {
    const res = await fetch(`${baseUrl}/api/users/companies`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: dhCookie,
      },
      body: JSON.stringify({
        companyName: TEST_COMPANY_NAME,
        industrySector: 'Software Development',
        address: 'Addis Ababa, Bole',
        repName: 'Tigist Haile',
        repEmail: TEST_REP_EMAIL,
        repIdentifier: TEST_REP_ID,
        repPhoneNumber: '+251911000002',
      }),
    });

    const body = (await res.json()) as {
      success: boolean;
      data: {
        company: { id: string; name: string };
        representative: { id: string; role: string; portalType: string; status: string };
      };
    };

    assert.equal(res.status, 201);
    assert.equal(body.success, true);
    assert.equal(body.data.company.name, TEST_COMPANY_NAME);
    assert.equal(body.data.representative.role, ROLES.COMPANY_REP);
    assert.equal(body.data.representative.portalType, PORTAL_TYPES.OUTSIDER);
    assert.equal(body.data.representative.status, USER_STATUSES.PENDING_PASSWORD_CHANGE);

    const dbUser = await prisma.user.findUnique({
      where: { id: body.data.representative.id },
      select: { companyId: true },
    });
    assert.equal(dbUser?.companyId, body.data.company.id);
  });

  it('rejects duplicate company name with 409 CONFLICT', async () => {
    const res = await fetch(`${baseUrl}/api/users/companies`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: dhCookie,
      },
      body: JSON.stringify({
        companyName: TEST_COMPANY_NAME,
        industrySector: 'IT',
        address: 'Debre Birhan',
        repName: 'Another Rep',
        repEmail: 'other.rep@testtech.et',
        repIdentifier: 'TT-EMP-9002',
      }),
    });

    const body = (await res.json()) as { error: { code: string } };
    assert.equal(res.status, 409);
    assert.equal(body.error.code, 'CONFLICT');
  });
});
