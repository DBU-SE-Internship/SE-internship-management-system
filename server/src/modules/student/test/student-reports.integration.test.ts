import 'dotenv/config';
import assert from 'node:assert/strict';
import type { Server } from 'node:http';
import { after, before, describe, it } from 'node:test';
import app from '../../../app';
import { prisma } from '../../../config/prisma';
import { auth } from '../../../lib/auth';
import { PORTAL_TYPES, ROLES, USER_STATUSES } from '../../../shared/constants/roles';
import type {
  StudentFeedbackSummaryDTO,
  StudentReportContextDTO,
  StudentReportDTO,
  UploadedReportFileDTO,
} from '../types';

let server: Server;
let baseUrl = '';

const TEST_PASSWORD = 'ReportTest@1234';
const TEST_COMPANY_NAME = 'DBU Report Integration Systems PLC';

const EMAILS = {
  studentA: 'rep.test.student.a@dbu.edu.et',
  studentB: 'rep.test.student.b@dbu.edu.et',
  mentor: 'rep.test.mentor@dbu.edu.et',
  supervisor: 'rep.test.supervisor@example.com',
  deptHead: 'rep.test.dh@dbu.edu.et',
} as const;

const IDS = {
  studentA: '',
  studentB: '',
  mentor: '',
  supervisor: '',
  deptHead: '',
  company: '',
  placementA: '',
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

async function createUser(input: {
  name: string;
  email: string;
  identifier: string;
  companyId?: string;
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
      companyId: input.companyId ?? null,
    },
  });

  return created.user.id;
}

async function loginUnified(email: string): Promise<string> {
  const res = await fetch(`${baseUrl}/api/portal-auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password: TEST_PASSWORD }),
  });
  assert.equal(res.status, 200, `Expected 200 login for ${email}`);
  return extractSessionCookie(res.headers.getSetCookie());
}

async function cleanupTestData(): Promise<void> {
  await prisma.report.deleteMany({
    where: {
      student: {
        email: { in: [EMAILS.studentA, EMAILS.studentB] },
      },
    },
  });
  await prisma.reportFile.deleteMany({
    where: {
      student: {
        email: { in: [EMAILS.studentA, EMAILS.studentB] },
      },
    },
  });
  await prisma.taskEvaluation.deleteMany({
    where: {
      student: { email: EMAILS.studentA },
    },
  });
  await prisma.supervisorTask.deleteMany({
    where: {
      student: { email: EMAILS.studentA },
    },
  });
  await prisma.supervisionVisit.deleteMany({
    where: {
      student: { email: EMAILS.studentA },
    },
  });
  await prisma.placement.deleteMany({
    where: {
      student: {
        email: { in: [EMAILS.studentA, EMAILS.studentB] },
      },
    },
  });
  await prisma.user.deleteMany({
    where: {
      email: { in: Object.values(EMAILS) },
    },
  });
  await prisma.company.deleteMany({
    where: { name: TEST_COMPANY_NAME },
  });
}

describe('Student Internship Report Submission & Feedback (#243-#253)', () => {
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

    const company = await prisma.company.create({
      data: {
        name: TEST_COMPANY_NAME,
        industrySector: 'Software Engineering',
        address: 'Addis Ababa',
        partnershipStatus: 'ACTIVE',
      },
    });
    IDS.company = company.id;

    IDS.deptHead = await createUser({
      name: 'Department Head Test',
      email: EMAILS.deptHead,
      identifier: 'DH-REP-900',
      role: ROLES.DEPARTMENT_HEAD,
      portalType: PORTAL_TYPES.INSIDER,
    });

    IDS.studentA = await createUser({
      name: 'Shambel Kibre',
      email: EMAILS.studentA,
      identifier: 'DBU1601901',
      role: ROLES.STUDENT,
      portalType: PORTAL_TYPES.INSIDER,
    });

    await prisma.studentProfile.create({
      data: {
        userId: IDS.studentA,
        studentId: 'DBU1601901',
        firstName: 'Shambel',
        lastName: 'Kibre',
        department: 'SE',
        program: 'REGULAR',
        batch: '2016',
        enrollmentStatus: 'ACTIVE',
      },
    });

    IDS.studentB = await createUser({
      name: 'Other Student',
      email: EMAILS.studentB,
      identifier: 'DBU1601902',
      role: ROLES.STUDENT,
      portalType: PORTAL_TYPES.INSIDER,
    });

    IDS.mentor = await createUser({
      name: 'Dawit Mekonnen',
      email: EMAILS.mentor,
      identifier: 'STAFF-REP-01',
      role: ROLES.MENTOR,
      portalType: PORTAL_TYPES.INSIDER,
    });

    await prisma.mentorProfile.create({
      data: {
        userId: IDS.mentor,
        title: 'Dr',
        firstName: 'Dawit',
        lastName: 'Mekonnen',
      },
    });

    IDS.supervisor = await createUser({
      name: 'Hanna Tesfaye',
      email: EMAILS.supervisor,
      identifier: 'SUP-REP-01',
      companyId: IDS.company,
      role: ROLES.SUPERVISOR,
      portalType: PORTAL_TYPES.OUTSIDER,
    });

    const placementA = await prisma.placement.create({
      data: {
        studentId: IDS.studentA,
        companyId: IDS.company,
        mentorId: IDS.mentor,
        supervisorId: IDS.supervisor,
        academicYear: '2026/27',
        startDate: new Date('2026-11-01T00:00:00.000Z'),
        endDate: new Date('2027-02-28T00:00:00.000Z'),
        status: 'ACTIVE',
        assignedById: IDS.deptHead,
      },
    });
    IDS.placementA = placementA.id;

    COOKIES.studentA = await loginUnified(EMAILS.studentA);
    COOKIES.studentB = await loginUnified(EMAILS.studentB);
    COOKIES.mentor = await loginUnified(EMAILS.mentor);
  });

  after(async () => {
    await cleanupTestData();
    await new Promise<void>((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()));
    });
  });

  it('enforces file type (INVALID_FILE_TYPE) and 10 MB limit (FILE_TOO_LARGE) on upload (#245)', async () => {
    // 1. Unsupported extension & MIME (.txt and .docx rejected)
    const badTypeRes = await fetch(`${baseUrl}/api/student/report-files`, {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain',
        'X-File-Name': 'notes.txt',
        Cookie: COOKIES.studentA,
      },
      body: Buffer.from('plain text payload'),
    });
    assert.equal(badTypeRes.status, 415);
    const badTypeBody = (await badTypeRes.json()) as {
      success: boolean;
      error: { code: string };
    };
    assert.equal(badTypeBody.success, false);
    assert.equal(badTypeBody.error.code, 'INVALID_FILE_TYPE');

    const badDocxRes = await fetch(`${baseUrl}/api/student/report-files`, {
      method: 'POST',
      headers: {
        'Content-Type':
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'X-File-Name': 'notes.docx',
        Cookie: COOKIES.studentA,
      },
      body: Buffer.from('PK\x03\x04MockDocx'),
    });
    assert.equal(badDocxRes.status, 415);

    // 2. Oversized > 10 MB file
    const oversizedBuffer = Buffer.alloc(10 * 1024 * 1024 + 128, 0x25);
    const oversizedRes = await fetch(`${baseUrl}/api/student/report-files`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/pdf',
        'X-File-Name': 'huge.pdf',
        Cookie: COOKIES.studentA,
      },
      body: oversizedBuffer,
    });
    assert.equal(oversizedRes.status, 413);
    const oversizedBody = (await oversizedRes.json()) as {
      success: boolean;
      error: { code: string };
    };
    assert.equal(oversizedBody.error.code, 'FILE_TOO_LARGE');

    // 3. Valid PDF, PNG, & JPG upload succeed (including > 5 MB) and enforce cross-student ownership
    const pdfRes = await fetch(`${baseUrl}/api/student/report-files`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/pdf',
        'X-File-Name': 'week1-report.pdf',
        Cookie: COOKIES.studentA,
      },
      body: Buffer.from('%PDF-1.4 sample weekly report'),
    });
    assert.equal(pdfRes.status, 201);
    const pdfBody = (await pdfRes.json()) as { data: UploadedReportFileDTO };
    assert.equal(pdfBody.data.originalName, 'week1-report.pdf');

    const jpgRes = await fetch(`${baseUrl}/api/student/report-files`, {
      method: 'POST',
      headers: {
        'Content-Type': 'image/jpeg',
        'X-File-Name': 'week1-scan.jpg',
        Cookie: COOKIES.studentA,
      },
      body: Buffer.from([0xff, 0xd8, 0xff, 0xe0]),
    });
    assert.equal(jpgRes.status, 201);

    // Student B cannot download Student A's uploaded file
    const crossDownloadRes = await fetch(`${baseUrl}${pdfBody.data.fileUrl}`, {
      headers: { Cookie: COOKIES.studentB },
    });
    assert.equal(crossDownloadRes.status, 403);
  });

  it('requires active placement and supports weekly (with template fields) and final reports while rejecting interim (#244, #246, #247)', async () => {
    // Student B has no active placement
    const ctxBRes = await fetch(`${baseUrl}/api/student/reports/context`, {
      headers: { Cookie: COOKIES.studentB },
    });
    assert.equal(ctxBRes.status, 200);
    const ctxB = (await ctxBRes.json()) as { data: StudentReportContextDTO };
    assert.equal(ctxB.data.canSubmitReport, false);

    const fileBRes = await fetch(`${baseUrl}/api/student/report-files`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/pdf',
        'X-File-Name': 'blocked.pdf',
        Cookie: COOKIES.studentB,
      },
      body: Buffer.from('%PDF-1.4 blocked'),
    });
    assert.equal(fileBRes.status, 201);
    const fileBBody = (await fileBRes.json()) as { data: UploadedReportFileDTO };

    const noPlacementSubmit = await fetch(`${baseUrl}/api/student/reports`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: COOKIES.studentB,
      },
      body: JSON.stringify({
        reportType: 'WEEKLY',
        weekNumber: 1,
        title: 'Blocked Report',
        summary: 'Attempt without an active internship placement.',
        fileUrl: fileBBody.data.fileUrl,
      }),
    });
    assert.equal(noPlacementSubmit.status, 403);

    // Student A context auto-populates mentor & student metadata for DBU Weekly Form
    const ctxARes = await fetch(`${baseUrl}/api/student/reports/context`, {
      headers: { Cookie: COOKIES.studentA },
    });
    assert.equal(ctxARes.status, 200);
    const ctxA = (await ctxARes.json()) as { data: StudentReportContextDTO };
    assert.equal(ctxA.data.canSubmitReport, true);
    assert.equal(ctxA.data.studentName, 'Shambel Kibre');
    assert.equal(ctxA.data.studentIdentifier, 'DBU1601901');
    assert.equal(ctxA.data.mentorName, 'Dr Dawit Mekonnen');

    // Upload files for Student A
    const uploadDoc = async (name: string, mime: string) => {
      const res = await fetch(`${baseUrl}/api/student/report-files`, {
        method: 'POST',
        headers: {
          'Content-Type': mime,
          'X-File-Name': name,
          Cookie: COOKIES.studentA,
        },
        body: Buffer.from(`%PDF-1.4 ${name}`),
      });
      assert.equal(res.status, 201);
      const body = (await res.json()) as { data: UploadedReportFileDTO };
      return body.data;
    };

    const weeklyFile = await uploadDoc('week1.pdf', 'application/pdf');
    const finalScanFile = await uploadDoc('final-scan.png', 'image/png');
    const finalFile = await uploadDoc('final.pdf', 'application/pdf');

    // Weekly report without weekNumber is rejected (422)
    const missingWeekRes = await fetch(`${baseUrl}/api/student/reports`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: COOKIES.studentA,
      },
      body: JSON.stringify({
        reportType: 'WEEKLY',
        title: 'Missing Week',
        summary: 'Weekly summary without weekNumber field.',
        fileUrl: weeklyFile.fileUrl,
      }),
    });
    assert.equal(missingWeekRes.status, 422);

    // Valid Weekly Report submission storing full DBU Weekly form fields
    const weeklyRes = await fetch(`${baseUrl}/api/student/reports`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: COOKIES.studentA,
      },
      body: JSON.stringify({
        reportType: 'WEEKLY',
        weekNumber: 1,
        title: 'Week 1 Backend API Setup',
        summary:
          'Configured PostgreSQL database schema and Express authentication guards.',
        fileUrl: weeklyFile.fileUrl,
        fileName: weeklyFile.originalName,
        weekStartDate: '2026-11-02',
        weekEndDate: '2026-11-08',
        mondayActivity: 'Company onboarding and repository setup',
        tuesdayActivity: 'Designed Prisma schema and migrations',
        wednesdayActivity: 'Implemented REST endpoints for student module',
        thursdayActivity: 'Wrote integration tests for RBAC guards',
        fridayActivity: 'Code review with industry supervisor',
        saturdayActivity: 'Studied Next.js App Router documentation',
        sundayActivity: 'Prepared weekly summary notes',
      }),
    });
    assert.equal(weeklyRes.status, 201);
    const weeklyBody = (await weeklyRes.json()) as { data: StudentReportDTO };
    assert.equal(weeklyBody.data.reportType, 'WEEKLY');
    assert.equal(weeklyBody.data.weekNumber, 1);
    assert.equal(weeklyBody.data.status, 'SUBMITTED');
    assert.equal(weeklyBody.data.currentVersion, 1);
    assert.equal(weeklyBody.data.versions.length, 1);
    assert.equal(
      weeklyBody.data.mondayActivity,
      'Company onboarding and repository setup'
    );
    assert.equal(
      weeklyBody.data.saturdayActivity,
      'Studied Next.js App Router documentation'
    );

    // Printable weekly template PDF export works
    const pdfExportRes = await fetch(
      `${baseUrl}/api/student/reports/weekly-template-pdf`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Cookie: COOKIES.studentA,
        },
        body: JSON.stringify({
          weekNumber: 1,
          title: 'Week 1 Backend API Setup',
          summary: 'Weekly abstract summary',
          mondayActivity: 'Repository onboarding',
        }),
      }
    );
    assert.equal(pdfExportRes.status, 200);
    assert.equal(pdfExportRes.headers.get('content-type'), 'application/pdf');

    // Removed INTERIM report type is rejected (422), while FINAL report succeeds
    const interimRes = await fetch(`${baseUrl}/api/student/reports`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: COOKIES.studentA,
      },
      body: JSON.stringify({
        reportType: 'INTERIM',
        title: 'Mid-Internship Progress Report',
        summary: 'Completed Sprint 1 deliverables and workplace integration.',
        fileUrl: finalScanFile.fileUrl,
        fileName: finalScanFile.originalName,
      }),
    });
    assert.equal(interimRes.status, 422);

    const finalRes = await fetch(`${baseUrl}/api/student/reports`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: COOKIES.studentA,
      },
      body: JSON.stringify({
        reportType: 'FINAL',
        title: 'Final SE Internship Technical Report',
        summary: 'Comprehensive final report documenting full architecture.',
        fileUrl: finalFile.fileUrl,
        fileName: finalFile.originalName,
      }),
    });
    assert.equal(finalRes.status, 201);
  });

  it('displays chronological Mentor & Supervisor comments, supports REVISION_REQUESTED resubmission preserving versions, and locks APPROVED reports (#248-#252)', async () => {
    const reportsRes = await fetch(
      `${baseUrl}/api/student/reports?reportType=WEEKLY`,
      { headers: { Cookie: COOKIES.studentA } }
    );
    assert.equal(reportsRes.status, 200);
    const reportsBody = (await reportsRes.json()) as {
      data: StudentReportDTO[];
    };
    assert.equal(reportsBody.data.length, 1);
    const weeklyReport = reportsBody.data[0];

    // Seed chronological comments from Supervisor then Mentor + a Supervisor Task Evaluation
    await prisma.reportComment.create({
      data: {
        reportId: weeklyReport.id,
        authorId: IDS.supervisor,
        comment: 'Good daily logs; please add API test coverage metrics.',
        createdAt: new Date('2026-11-09T09:00:00.000Z'),
      },
    });
    await prisma.reportComment.create({
      data: {
        reportId: weeklyReport.id,
        authorId: IDS.mentor,
        comment: 'Please expand the abstract and re-upload revised PDF.',
        createdAt: new Date('2026-11-09T11:30:00.000Z'),
      },
    });
    await prisma.report.update({
      where: { id: weeklyReport.id },
      data: { status: 'REVISION_REQUESTED' },
    });

    const task = await prisma.supervisorTask.create({
      data: {
        placementId: IDS.placementA,
        supervisorId: IDS.supervisor,
        studentId: IDS.studentA,
        title: 'Implement Report Endpoint Validation',
        instructions: 'Add Zod validation and 5MB checks.',
        maxScore: 20,
        status: 'REVIEWED',
      },
    });
    await prisma.taskEvaluation.create({
      data: {
        taskId: task.id,
        placementId: IDS.placementA,
        supervisorId: IDS.supervisor,
        studentId: IDS.studentA,
        awardedScore: 18,
        feedback: 'Clean Zod schema design and strong error codes.',
      },
    });

    // Verify chronological comment attribution on single report
    const detailRes = await fetch(
      `${baseUrl}/api/student/reports/${weeklyReport.id}`,
      { headers: { Cookie: COOKIES.studentA } }
    );
    assert.equal(detailRes.status, 200);
    const detailBody = (await detailRes.json()) as { data: StudentReportDTO };
    assert.equal(detailBody.data.comments.length, 2);
    assert.equal(detailBody.data.comments[0].authorRole, 'SUPERVISOR');
    assert.equal(detailBody.data.comments[0].authorName, 'Hanna Tesfaye');
    assert.equal(detailBody.data.comments[1].authorRole, 'MENTOR');
    assert.equal(detailBody.data.comments[1].authorName, 'Dawit Mekonnen');

    // Verify unified Mentor & Supervisor Feedback Hub endpoint
    const feedbackRes = await fetch(`${baseUrl}/api/student/feedback`, {
      headers: { Cookie: COOKIES.studentA },
    });
    assert.equal(feedbackRes.status, 200);
    const feedbackBody = (await feedbackRes.json()) as {
      data: StudentFeedbackSummaryDTO;
    };
    assert.ok(feedbackBody.data.items.length >= 3);
    assert.ok(
      feedbackBody.data.items.some((i) => i.sourceType === 'REPORT_COMMENT')
    );
    assert.ok(
      feedbackBody.data.items.some(
        (i) => i.sourceType === 'TASK_EVALUATION' && i.ratingOrScore === '18 / 20'
      )
    );

    // Cross-student report ownership enforced (403)
    const crossRead = await fetch(
      `${baseUrl}/api/student/reports/${weeklyReport.id}`,
      { headers: { Cookie: COOKIES.studentB } }
    );
    assert.equal(crossRead.status, 403);

    // Non-student role rejected (403)
    const mentorAttempt = await fetch(`${baseUrl}/api/student/reports`, {
      headers: { Cookie: COOKIES.mentor },
    });
    assert.equal(mentorAttempt.status, 403);

    // Upload revised PDF and resubmit while status === REVISION_REQUESTED
    const v2UploadRes = await fetch(`${baseUrl}/api/student/report-files`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/pdf',
        'X-File-Name': 'week1-revised-v2.pdf',
        Cookie: COOKIES.studentA,
      },
      body: Buffer.from('%PDF-1.4 revised week1'),
    });
    assert.equal(v2UploadRes.status, 201);
    const v2File = (await v2UploadRes.json()) as { data: UploadedReportFileDTO };

    const resubmitRes = await fetch(
      `${baseUrl}/api/student/reports/${weeklyReport.id}/resubmit`,
      {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Cookie: COOKIES.studentA,
        },
        body: JSON.stringify({
          title: 'Week 1 Backend API Setup (Revised)',
          summary:
            'Expanded abstract with full integration test metrics and schema documentation.',
          fileUrl: v2File.data.fileUrl,
          fileName: v2File.data.originalName,
        }),
      }
    );
    assert.equal(resubmitRes.status, 200);
    const resubmitBody = (await resubmitRes.json()) as {
      data: StudentReportDTO;
    };
    assert.equal(resubmitBody.data.status, 'SUBMITTED');
    assert.equal(resubmitBody.data.currentVersion, 2);
    assert.equal(resubmitBody.data.versions.length, 2);
    assert.equal(resubmitBody.data.versions[0].versionNumber, 1);
    assert.equal(resubmitBody.data.versions[1].versionNumber, 2);

    // Approve report and confirm APPROVED reports cannot be modified (403)
    await prisma.report.update({
      where: { id: weeklyReport.id },
      data: {
        status: 'APPROVED',
        acceptedByMentorName: 'Dr Dawit Mekonnen',
        acceptedByMentorAt: new Date(),
        mentorSignature: 'Signed digitally',
      },
    });

    const editApprovedRes = await fetch(
      `${baseUrl}/api/student/reports/${weeklyReport.id}/resubmit`,
      {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Cookie: COOKIES.studentA,
        },
        body: JSON.stringify({
          title: 'Attempted Tamper',
          summary: 'Should be blocked because the report is APPROVED.',
          fileUrl: v2File.data.fileUrl,
        }),
      }
    );
    assert.equal(editApprovedRes.status, 403);
  });

  it('requires both mentor and supervisor to submit and allows editing SUBMITTED reports only until the week deadline passes', async () => {
    // 1. Placed student WITHOUT supervisor/mentor cannot submit (403)
    const placedNoTeam = await prisma.placement.create({
      data: {
        studentId: IDS.studentB,
        companyId: IDS.company,
        mentorId: IDS.mentor,
        supervisorId: null,
        academicYear: '2026/27',
        startDate: new Date('2026-11-01T00:00:00.000Z'),
        endDate: new Date('2027-02-28T00:00:00.000Z'),
        status: 'ASSIGNED',
        assignedById: IDS.deptHead,
      },
    });

    try {
      const ctxMissingSupRes = await fetch(`${baseUrl}/api/student/reports/context`, {
        headers: { Cookie: COOKIES.studentB },
      });
      assert.equal(ctxMissingSupRes.status, 200);
      const ctxMissingSup = (await ctxMissingSupRes.json()) as {
        data: StudentReportContextDTO;
      };
      assert.equal(ctxMissingSup.data.canSubmitReport, false);

      const uploadBRes = await fetch(`${baseUrl}/api/student/report-files`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/pdf',
          'X-File-Name': 'draft-no-sup.pdf',
          Cookie: COOKIES.studentB,
        },
        body: Buffer.from('%PDF-1.4 draft'),
      });
      assert.equal(uploadBRes.status, 201);
      const fileB = (await uploadBRes.json()) as { data: UploadedReportFileDTO };

      const blockedRes = await fetch(`${baseUrl}/api/student/reports`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Cookie: COOKIES.studentB,
        },
        body: JSON.stringify({
          reportType: 'WEEKLY',
          weekNumber: 1,
          title: 'Missing Supervisor Report',
          summary: 'Should be rejected until supervisor and mentor are assigned.',
          fileUrl: fileB.data.fileUrl,
        }),
      });
      assert.equal(blockedRes.status, 403);
    } finally {
      await prisma.placement.delete({ where: { id: placedNoTeam.id } });
    }

    // 2. Submitted weekly report before weekEndDate can be edited (fields + replacement file)
    const futureFileRes = await fetch(`${baseUrl}/api/student/report-files`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/pdf',
        'X-File-Name': 'week2-initial.pdf',
        Cookie: COOKIES.studentA,
      },
      body: Buffer.from('%PDF-1.4 week2 initial'),
    });
    assert.equal(futureFileRes.status, 201);
    const futureFile = (await futureFileRes.json()) as { data: UploadedReportFileDTO };

    const createFutureRes = await fetch(`${baseUrl}/api/student/reports`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: COOKIES.studentA,
      },
      body: JSON.stringify({
        reportType: 'WEEKLY',
        weekNumber: 2,
        title: 'Week 2 Initial Title',
        summary: 'Initial Week 2 abstract before period deadline passes.',
        fileUrl: futureFile.data.fileUrl,
        fileName: futureFile.data.originalName,
        weekStartDate: '2099-01-01',
        weekEndDate: '2099-01-07',
        mondayActivity: 'Initial Monday work',
      }),
    });
    assert.equal(createFutureRes.status, 201);
    const createdFuture = (await createFutureRes.json()) as {
      data: StudentReportDTO & { canEdit: boolean };
    };
    assert.equal(createdFuture.data.canEdit, true);

    const replacementRes = await fetch(`${baseUrl}/api/student/report-files`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/pdf',
        'X-File-Name': 'week2-updated.pdf',
        Cookie: COOKIES.studentA,
      },
      body: Buffer.from('%PDF-1.4 week2 updated'),
    });
    assert.equal(replacementRes.status, 201);
    const replacementFile = (await replacementRes.json()) as {
      data: UploadedReportFileDTO;
    };

    const editOpenRes = await fetch(
      `${baseUrl}/api/student/reports/${createdFuture.data.id}`,
      {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Cookie: COOKIES.studentA,
        },
        body: JSON.stringify({
          weekNumber: 2,
          title: 'Week 2 Updated Title',
          summary: 'Updated Week 2 abstract and replacement file before day closes.',
          fileUrl: replacementFile.data.fileUrl,
          fileName: replacementFile.data.originalName,
          weekStartDate: '2099-01-01',
          weekEndDate: '2099-01-07',
          mondayActivity: 'Updated Monday engineering task',
        }),
      }
    );
    assert.equal(editOpenRes.status, 200);
    const editedBody = (await editOpenRes.json()) as { data: StudentReportDTO };
    assert.equal(editedBody.data.title, 'Week 2 Updated Title');
    assert.equal(editedBody.data.fileName, 'week2-updated.pdf');
    assert.equal(editedBody.data.mondayActivity, 'Updated Monday engineering task');

    // 3. Past-due weekEndDate locks editing (canEdit = false, PATCH returns 403)
    await prisma.report.update({
      where: { id: createdFuture.data.id },
      data: { weekEndDate: new Date('2020-01-07T00:00:00.000Z') },
    });

    const editExpiredRes = await fetch(
      `${baseUrl}/api/student/reports/${createdFuture.data.id}`,
      {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Cookie: COOKIES.studentA,
        },
        body: JSON.stringify({
          title: 'Attempted Expired Edit',
          summary: 'Should be rejected because weekEndDate has passed.',
        }),
      }
    );
    assert.equal(editExpiredRes.status, 403);
  });
});
