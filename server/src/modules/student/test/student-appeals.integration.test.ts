import 'dotenv/config';
import assert from 'node:assert/strict';
import type { Server } from 'node:http';
import { after, before, describe, it } from 'node:test';
import app from '../../../app';
import { prisma } from '../../../config/prisma';
import { auth } from '../../../lib/auth';
import {
  PORTAL_TYPES,
  ROLES,
  USER_STATUSES,
} from '../../../shared/constants/roles';
import type {
  StudentAppealDTO,
  StudentDashboardSummaryDTO,
  UploadedAppealEvidenceDTO,
} from '../types';

let server: Server;
let baseUrl = '';

const TEST_PASSWORD = 'AppealTest@1234';

const EMAILS = {
  studentA: 'app.test.student.a@dbu.edu.et',
  studentB: 'app.test.student.b@dbu.edu.et',
  mentor: 'app.test.mentor@dbu.edu.et',
  deptHead: 'app.test.dh@dbu.edu.et',
} as const;

const IDS = {
  studentA: '',
  studentB: '',
  mentor: '',
  deptHead: '',
};

const COOKIES = {
  studentA: '',
  studentB: '',
  mentor: '',
};

function extractSessionCookie(setCookieHeaders: string[]): string {
  const tokenCookie = setCookieHeaders.find((c) =>
    c.startsWith('better-auth.session_token=')
  );
  assert.ok(tokenCookie, 'Expected better-auth.session_token in Set-Cookie');
  return tokenCookie.split(';')[0];
}

async function createProvisionedUser(input: {
  name: string;
  email: string;
  identifier: string;
  role: (typeof ROLES)[keyof typeof ROLES];
  portalType: (typeof PORTAL_TYPES)[keyof typeof PORTAL_TYPES];
}): Promise<string> {
  const created = await auth.api.signUpEmail({
    body: {
      name: input.name,
      email: input.email,
      password: TEST_PASSWORD,
      identifier: input.identifier,
      role: input.role,
      portalType: input.portalType,
      status: USER_STATUSES.ACTIVE,
    },
  });

  assert.ok(created?.user, `Failed to provision ${input.email}`);

  await prisma.user.update({
    where: { id: created.user.id },
    data: {
      emailVerified: true,
      status: USER_STATUSES.ACTIVE,
    },
  });

  return created.user.id;
}

async function login(email: string): Promise<string> {
  const res = await fetch(`${baseUrl}/api/portal-auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password: TEST_PASSWORD }),
  });
  assert.equal(res.status, 200, `Expected 200 login for ${email}`);
  return extractSessionCookie(res.headers.getSetCookie());
}

async function cleanupTestData(): Promise<void> {
  const users = await prisma.user.findMany({
    where: { email: { in: Object.values(EMAILS) } },
    select: { id: true },
  });
  const userIds = users.map((u) => u.id);

  if (userIds.length > 0) {
    await prisma.appeal.deleteMany({
      where: {
        OR: [{ studentId: { in: userIds } }, { reviewedById: { in: userIds } }],
      },
    });
    await prisma.appealEvidenceFile.deleteMany({
      where: { studentId: { in: userIds } },
    });
    await prisma.studentProfile.deleteMany({
      where: { userId: { in: userIds } },
    });
    await prisma.session.deleteMany({ where: { userId: { in: userIds } } });
    await prisma.account.deleteMany({ where: { userId: { in: userIds } } });
  }

  await prisma.user.deleteMany({
    where: { email: { in: Object.values(EMAILS) } },
  });
}

describe('Student Appeal Submission and Tracking (#269-#277)', () => {
  before(async () => {
    await cleanupTestData();

    server = app.listen(0);
    await new Promise<void>((resolve) => {
      server.once('listening', () => resolve());
    });
    const address = server.address();
    if (!address || typeof address === 'string') {
      throw new Error('Failed to bind HTTP server.');
    }
    baseUrl = `http://127.0.0.1:${address.port}`;

    IDS.deptHead = await createProvisionedUser({
      name: 'Dr. Abebe Head',
      email: EMAILS.deptHead,
      identifier: 'DH-APP-900',
      role: ROLES.DEPARTMENT_HEAD,
      portalType: PORTAL_TYPES.INSIDER,
    });

    IDS.studentA = await createProvisionedUser({
      name: 'Appeal Student A',
      email: EMAILS.studentA,
      identifier: 'DBU1603101',
      role: ROLES.STUDENT,
      portalType: PORTAL_TYPES.INSIDER,
    });

    await prisma.studentProfile.create({
      data: {
        userId: IDS.studentA,
        studentId: 'DBU1603101',
        firstName: 'Appeal',
        lastName: 'StudentA',
        department: 'SE',
        program: 'REGULAR',
        batch: '2016',
        enrollmentStatus: 'ACTIVE',
      },
    });

    IDS.studentB = await createProvisionedUser({
      name: 'Appeal Student B',
      email: EMAILS.studentB,
      identifier: 'DBU1603102',
      role: ROLES.STUDENT,
      portalType: PORTAL_TYPES.INSIDER,
    });

    IDS.mentor = await createProvisionedUser({
      name: 'Mentor Reviewer Blocked',
      email: EMAILS.mentor,
      identifier: 'STAFF-APP-01',
      role: ROLES.MENTOR,
      portalType: PORTAL_TYPES.INSIDER,
    });

    COOKIES.studentA = await login(EMAILS.studentA);
    COOKIES.studentB = await login(EMAILS.studentB);
    COOKIES.mentor = await login(EMAILS.mentor);
  });

  after(async () => {
    await cleanupTestData();
    await new Promise<void>((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()));
    });
  });

  it('rejects unauthenticated and non-student access to student appeals (#276)', async () => {
    const unauthRes = await fetch(`${baseUrl}/api/student/appeals`);
    assert.equal(unauthRes.status, 401);

    const mentorRes = await fetch(`${baseUrl}/api/student/appeals`, {
      headers: { Cookie: COOKIES.mentor },
    });
    assert.equal(mentorRes.status, 403);
  });

  it('validates appeal payload fields using Zod (#271)', async () => {
    const emptyFieldsRes = await fetch(`${baseUrl}/api/student/appeals`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: COOKIES.studentA,
      },
      body: JSON.stringify({
        category: 'PLACEMENT',
        subject: '   ',
        description: '',
      }),
    });
    assert.equal(emptyFieldsRes.status, 422);
    const emptyBody = (await emptyFieldsRes.json()) as {
      success: boolean;
      error: { code: string };
    };
    assert.equal(emptyBody.success, false);
    assert.equal(emptyBody.error.code, 'VALIDATION_ERROR');

    const badCategoryRes = await fetch(`${baseUrl}/api/student/appeals`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: COOKIES.studentA,
      },
      body: JSON.stringify({
        category: 'UNSUPPORTED_CATEGORY',
        subject: 'Valid subject',
        description: 'Valid description',
      }),
    });
    assert.equal(badCategoryRes.status, 422);
  });

  it('validates PDF/PNG/JPEG supporting evidence uploads up to 10 MB and enforces file ownership (#272)', async () => {
    // Unsupported file type (.txt and .docx rejected for appeal evidence)
    const badTxtRes = await fetch(`${baseUrl}/api/student/appeals/evidence`, {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain',
        'X-File-Name': 'evidence.txt',
        Cookie: COOKIES.studentA,
      },
      body: Buffer.from('plain text evidence'),
    });
    assert.equal(badTxtRes.status, 415);
    const badTxtBody = (await badTxtRes.json()) as {
      error: { code: string };
    };
    assert.equal(badTxtBody.error.code, 'INVALID_FILE_TYPE');

    const badDocxRes = await fetch(`${baseUrl}/api/student/appeals/evidence`, {
      method: 'POST',
      headers: {
        'Content-Type':
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'X-File-Name': 'unsupported.docx',
        Cookie: COOKIES.studentA,
      },
      body: Buffer.from('PK\x03\x04MockDocxContent'),
    });
    assert.equal(badDocxRes.status, 415);
    const badDocxBody = (await badDocxRes.json()) as {
      error: { code: string };
    };
    assert.equal(badDocxBody.error.code, 'INVALID_FILE_TYPE');

    // Oversized > 10 MB
    const oversizedRes = await fetch(
      `${baseUrl}/api/student/appeals/evidence`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/pdf',
          'X-File-Name': 'large-evidence.pdf',
          Cookie: COOKIES.studentA,
        },
        body: Buffer.alloc(10 * 1024 * 1024 + 64, 0x25),
      }
    );
    assert.equal(oversizedRes.status, 413);
    const oversizedBody = (await oversizedRes.json()) as {
      error: { code: string };
    };
    assert.equal(oversizedBody.error.code, 'FILE_TOO_LARGE');

    // Valid 6 MB PDF upload succeeds under 10 MB limit
    const largeValidRes = await fetch(
      `${baseUrl}/api/student/appeals/evidence`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/pdf',
          'X-File-Name': 'large-valid-evidence.pdf',
          Cookie: COOKIES.studentA,
        },
        body: Buffer.alloc(6 * 1024 * 1024, 0x25),
      }
    );
    assert.equal(largeValidRes.status, 201);

    // Valid PNG upload
    const pngRes = await fetch(`${baseUrl}/api/student/appeals/evidence`, {
      method: 'POST',
      headers: {
        'Content-Type': 'image/png',
        'X-File-Name': 'medical-proof.png',
        Cookie: COOKIES.studentA,
      },
      body: Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    });
    assert.equal(pngRes.status, 201);
    const pngBody = (await pngRes.json()) as {
      success: boolean;
      data: UploadedAppealEvidenceDTO;
    };
    assert.equal(pngBody.success, true);
    assert.equal(pngBody.data.mimeType, 'image/png');
    assert.ok(pngBody.data.fileUrl.startsWith('/api/student/appeals/evidence/'));

    // Valid JPG upload
    const jpgRes = await fetch(`${baseUrl}/api/student/appeals/evidence`, {
      method: 'POST',
      headers: {
        'Content-Type': 'image/jpeg',
        'X-File-Name': 'receipt-photo.jpg',
        Cookie: COOKIES.studentA,
      },
      body: Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46]),
    });
    assert.equal(jpgRes.status, 201);
    const jpgBody = (await jpgRes.json()) as {
      success: boolean;
      data: UploadedAppealEvidenceDTO;
    };
    assert.equal(jpgBody.success, true);
    assert.equal(jpgBody.data.mimeType, 'image/jpeg');

    // Owner can retrieve evidence
    const ownerDownloadRes = await fetch(
      `${baseUrl}${pngBody.data.fileUrl}`,
      {
        headers: { Cookie: COOKIES.studentA },
      }
    );
    assert.equal(ownerDownloadRes.status, 200);

    // Other student is blocked
    const otherDownloadRes = await fetch(
      `${baseUrl}${pngBody.data.fileUrl}`,
      {
        headers: { Cookie: COOKIES.studentB },
      }
    );
    assert.equal(otherDownloadRes.status, 403);
  });

  it('supports all four appeal categories, filtering, ownership, and dashboard summary (#270, #273, #275)', async () => {
    const pdfUploadRes = await fetch(
      `${baseUrl}/api/student/appeals/evidence`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/pdf',
          'X-File-Name': 'placement-proof.pdf',
          Cookie: COOKIES.studentA,
        },
        body: Buffer.from('%PDF-1.4\n%Mock Evidence\n'),
      }
    );
    assert.equal(pdfUploadRes.status, 201);
    const pdfUploadBody = (await pdfUploadRes.json()) as {
      data: UploadedAppealEvidenceDTO;
    };

    const categories = ['PLACEMENT', 'EVALUATION', 'ATTENDANCE', 'OTHER'] as const;
    const createdAppeals: StudentAppealDTO[] = [];

    for (const [index, category] of categories.entries()) {
      const res = await fetch(`${baseUrl}/api/student/appeals`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Cookie: COOKIES.studentA,
        },
        body: JSON.stringify({
          category,
          subject: `${category} Appeal Subject`,
          description: `Detailed explanation for ${category} appeal case #${index + 1}.`,
          evidenceUrl: index === 0 ? pdfUploadBody.data.fileUrl : undefined,
        }),
      });

      assert.equal(res.status, 201);
      const body = (await res.json()) as {
        success: boolean;
        data: StudentAppealDTO;
      };
      assert.equal(body.success, true);
      assert.equal(body.data.category, category);
      assert.equal(body.data.status, 'OPEN');
      assert.equal(body.data.canModify, true);
      createdAppeals.push(body.data);
    }

    assert.equal(createdAppeals[0].evidenceFileName, 'placement-proof.pdf');

    const persistedAppeal = await prisma.appeal.findUnique({
      where: { id: createdAppeals[0].id },
      select: { evidenceFileId: true },
    });
    assert.equal(persistedAppeal?.evidenceFileId, pdfUploadBody.data.fileId);

    // List all
    const listRes = await fetch(`${baseUrl}/api/student/appeals`, {
      headers: { Cookie: COOKIES.studentA },
    });
    assert.equal(listRes.status, 200);
    const listBody = (await listRes.json()) as {
      success: boolean;
      data: StudentAppealDTO[];
    };
    assert.equal(listBody.data.length, 4);

    // Filter by category
    const filteredRes = await fetch(
      `${baseUrl}/api/student/appeals?category=EVALUATION&status=OPEN`,
      { headers: { Cookie: COOKIES.studentA } }
    );
    assert.equal(filteredRes.status, 200);
    const filteredBody = (await filteredRes.json()) as {
      data: StudentAppealDTO[];
    };
    assert.equal(filteredBody.data.length, 1);
    assert.equal(filteredBody.data[0].category, 'EVALUATION');

    // Single get by ID
    const detailRes = await fetch(
      `${baseUrl}/api/student/appeals/${createdAppeals[0].id}`,
      { headers: { Cookie: COOKIES.studentA } }
    );
    assert.equal(detailRes.status, 200);
    const detailBody = (await detailRes.json()) as { data: StudentAppealDTO };
    assert.equal(detailBody.data.subject, 'PLACEMENT Appeal Subject');

    // Student B cannot view Student A's appeals
    const crossListRes = await fetch(`${baseUrl}/api/student/appeals`, {
      headers: { Cookie: COOKIES.studentB },
    });
    assert.equal(crossListRes.status, 200);
    const crossListBody = (await crossListRes.json()) as {
      data: StudentAppealDTO[];
    };
    assert.equal(crossListBody.data.length, 0);

    const crossGetRes = await fetch(
      `${baseUrl}/api/student/appeals/${createdAppeals[0].id}`,
      { headers: { Cookie: COOKIES.studentB } }
    );
    assert.equal(crossGetRes.status, 403);

    // Student dashboard includes appealsSummary
    const dashboardRes = await fetch(`${baseUrl}/api/student/dashboard`, {
      headers: { Cookie: COOKIES.studentA },
    });
    assert.equal(dashboardRes.status, 200);
    const dashboardBody = (await dashboardRes.json()) as {
      data: StudentDashboardSummaryDTO;
    };
    assert.equal(dashboardBody.data.appealsSummary.total, 4);
    assert.equal(dashboardBody.data.appealsSummary.open, 4);
  });

  it('allows edit/delete only in OPEN status and blocks modification in UNDER_REVIEW, RESOLVED, or DISMISSED while surfacing resolution notes (#275, #276)', async () => {
    // Create editable appeal
    const createRes = await fetch(`${baseUrl}/api/student/appeals`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: COOKIES.studentA,
      },
      body: JSON.stringify({
        category: 'ATTENDANCE',
        subject: 'Initial Attendance Appeal',
        description: 'Excuse letter pending update.',
      }),
    });
    assert.equal(createRes.status, 201);
    const created = ((await createRes.json()) as { data: StudentAppealDTO })
      .data;

    // Cross-student update/delete blocked
    const crossPatchRes = await fetch(
      `${baseUrl}/api/student/appeals/${created.id}`,
      {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Cookie: COOKIES.studentB,
        },
        body: JSON.stringify({ subject: 'Tampered Subject' }),
      }
    );
    assert.equal(crossPatchRes.status, 403);

    const crossDeleteRes = await fetch(
      `${baseUrl}/api/student/appeals/${created.id}`,
      {
        method: 'DELETE',
        headers: { Cookie: COOKIES.studentB },
      }
    );
    assert.equal(crossDeleteRes.status, 403);

    // Owner updates OPEN appeal
    const patchRes = await fetch(
      `${baseUrl}/api/student/appeals/${created.id}`,
      {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Cookie: COOKIES.studentA,
        },
        body: JSON.stringify({
          subject: 'Updated Attendance Appeal',
          description: 'Updated description with clinic visit timestamps.',
        }),
      }
    );
    assert.equal(patchRes.status, 200);
    const patchedBody = (await patchRes.json()) as { data: StudentAppealDTO };
    assert.equal(patchedBody.data.subject, 'Updated Attendance Appeal');
    assert.equal(patchedBody.data.canModify, true);

    // Verify locked statuses block edit & delete
    for (const lockedStatus of [
      'UNDER_REVIEW',
      'RESOLVED',
      'DISMISSED',
    ] as const) {
      await prisma.appeal.update({
        where: { id: created.id },
        data: {
          status: lockedStatus,
          reviewedById: IDS.deptHead,
          resolutionNote:
            lockedStatus === 'RESOLVED'
              ? 'Medical excuse verified and attendance updated.'
              : lockedStatus === 'DISMISSED'
                ? 'Insufficient documentation provided.'
                : null,
          resolvedAt:
            lockedStatus === 'UNDER_REVIEW' ? null : new Date(),
        },
      });

      const lockedPatchRes = await fetch(
        `${baseUrl}/api/student/appeals/${created.id}`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Cookie: COOKIES.studentA,
          },
          body: JSON.stringify({ subject: 'Attempted Edit After Lock' }),
        }
      );
      assert.equal(lockedPatchRes.status, 409);

      const lockedDeleteRes = await fetch(
        `${baseUrl}/api/student/appeals/${created.id}`,
        {
          method: 'DELETE',
          headers: { Cookie: COOKIES.studentA },
        }
      );
      assert.equal(lockedDeleteRes.status, 409);

      const inspectRes = await fetch(
        `${baseUrl}/api/student/appeals/${created.id}`,
        { headers: { Cookie: COOKIES.studentA } }
      );
      assert.equal(inspectRes.status, 200);
      const inspectBody = (await inspectRes.json()) as {
        data: StudentAppealDTO;
      };
      assert.equal(inspectBody.data.status, lockedStatus);
      assert.equal(inspectBody.data.canModify, false);
      assert.equal(inspectBody.data.reviewerName, 'Dr. Abebe Head');
      if (lockedStatus === 'RESOLVED') {
        assert.equal(
          inspectBody.data.resolutionNote,
          'Medical excuse verified and attendance updated.'
        );
        assert.ok(inspectBody.data.resolvedAt);
      }
    }

    // Owner deletes a separate OPEN appeal cleanly
    const deletableRes = await fetch(`${baseUrl}/api/student/appeals`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: COOKIES.studentA,
      },
      body: JSON.stringify({
        category: 'OTHER',
        subject: 'Appeal to Withdraw',
        description: 'Submitted by mistake and deleted while OPEN.',
      }),
    });
    assert.equal(deletableRes.status, 201);
    const deletable = (
      (await deletableRes.json()) as { data: StudentAppealDTO }
    ).data;

    const deleteRes = await fetch(
      `${baseUrl}/api/student/appeals/${deletable.id}`,
      {
        method: 'DELETE',
        headers: { Cookie: COOKIES.studentA },
      }
    );
    assert.equal(deleteRes.status, 200);

    const afterDeleteRes = await fetch(
      `${baseUrl}/api/student/appeals/${deletable.id}`,
      { headers: { Cookie: COOKIES.studentA } }
    );
    assert.equal(afterDeleteRes.status, 404);
  });
});
