import 'dotenv/config';
import assert from 'node:assert/strict';
import type { Server } from 'node:http';
import { after, before, describe, it } from 'node:test';
import express from 'express';
import app from '../../app';
import { prisma } from '../../config/prisma';
import { auth } from '../../lib/auth';
import { PORTAL_TYPES, ROLES, USER_STATUSES } from '../../shared/constants/roles';
import { createRateLimiter } from '../../shared/middleware/rateLimiter';

let server: Server;
let baseUrl = '';

const TEMP_PARTNER_EMAIL = 'test.partner.rep@example.com';
const TEMP_PARTNER_PASSWORD = 'Partner@12345';
const TEMP_PARTNER_IDENTIFIER = 'CORP/TEST/001';

function extractSessionCookie(setCookieHeaders: string[]): string {
  const tokenCookie = setCookieHeaders.find((c) =>
    c.startsWith('better-auth.session_token=')
  );
  assert.ok(tokenCookie, 'Expected better-auth.session_token in Set-Cookie');
  return tokenCookie.split(';')[0];
}

describe('Dual-Portal Authentication & Security Rules (#36-#44)', () => {
  before(async () => {
    await prisma.user.deleteMany({ where: { email: TEMP_PARTNER_EMAIL } });

    const created = await auth.api.signUpEmail({
      body: {
        name: 'Test Partner Rep',
        email: TEMP_PARTNER_EMAIL,
        password: TEMP_PARTNER_PASSWORD,
        identifier: TEMP_PARTNER_IDENTIFIER,
        role: ROLES.COMPANY_REP,
        portalType: PORTAL_TYPES.OUTSIDER,
        status: USER_STATUSES.ACTIVE,
      },
    });

    assert.ok(created?.user, 'Failed to create temporary partner test user');

    await prisma.user.update({
      where: { id: created.user.id },
      data: { emailVerified: true, status: USER_STATUSES.ACTIVE },
    });

    await new Promise<void>((resolve) => {
      server = app.listen(0, () => {
        const address = server.address();
        if (address && typeof address === 'object') {
          baseUrl = `http://127.0.0.1:${address.port}`;
        }
        resolve();
      });
    });
  });

  after(async () => {
    await prisma.user.deleteMany({ where: { email: TEMP_PARTNER_EMAIL } });
    await prisma.$disconnect();
    await new Promise<void>((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()));
    });
  });

  it('blocks public HTTP self-registration via /api/auth/sign-up/email', async () => {
    const res = await fetch(`${baseUrl}/api/auth/sign-up/email`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Rogue User',
        email: 'rogue@example.com',
        password: 'Password123',
        identifier: 'UGR/9999/16',
        role: ROLES.STUDENT,
        portalType: PORTAL_TYPES.INSIDER,
      }),
    });

    assert.equal(res.status, 403);
  });

  it('returns 422 VALIDATION_ERROR envelope on malformed login input', async () => {
    const res = await fetch(`${baseUrl}/api/portal-auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'not-an-email', password: '' }),
    });

    const body = (await res.json()) as {
      success: boolean;
      error: { code: string };
    };
    assert.equal(res.status, 422);
    assert.equal(body.success, false);
    assert.equal(body.error.code, 'VALIDATION_ERROR');
  });

  it('authenticates Department Head via /login, sets HttpOnly cookie, and redirects by role', async () => {
    const res = await fetch(`${baseUrl}/api/portal-auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: process.env.SEED_DH_EMAIL || 'head.se@dbu.edu.et',
        password: process.env.SEED_DH_PASSWORD || 'Admin@12345',
      }),
    });

    const body = (await res.json()) as {
      success: boolean;
      data: { user: { role: string; portalType: string }; redirectTo: string };
    };
    assert.equal(res.status, 200);
    assert.equal(body.success, true);
    assert.equal(body.data.user.role, ROLES.DEPARTMENT_HEAD);
    assert.equal(body.data.user.portalType, PORTAL_TYPES.INSIDER);
    assert.equal(body.data.redirectTo, '/department-head');

    const cookies = res.headers.getSetCookie();
    const rawCookie = cookies.find((c) =>
      c.startsWith('better-auth.session_token=')
    );
    assert.ok(rawCookie, 'Session cookie must be issued');
    assert.match(rawCookie, /HttpOnly/i);
    assert.match(rawCookie, /SameSite=Lax/i);

    const sessionCookie = extractSessionCookie(cookies);

    // Verify /me succeeds with cookie
    const meRes = await fetch(`${baseUrl}/api/portal-auth/me`, {
      headers: { Cookie: sessionCookie },
    });
    assert.equal(meRes.status, 200);

    // Clean up session via logout
    const logoutRes = await fetch(`${baseUrl}/api/portal-auth/logout`, {
      method: 'POST',
      headers: { Cookie: sessionCookie },
    });
    assert.equal(logoutRes.status, 200);

    // Old cookie must be rejected after logout
    const afterLogoutMe = await fetch(`${baseUrl}/api/portal-auth/me`, {
      headers: { Cookie: sessionCookie },
    });
    assert.equal(afterLogoutMe.status, 401);
  });

  it('authenticates Industry Partner via unified /login and redirects to /company-rep', async () => {
    const res = await fetch(`${baseUrl}/api/portal-auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: TEMP_PARTNER_EMAIL,
        password: TEMP_PARTNER_PASSWORD,
      }),
    });

    const body = (await res.json()) as {
      success: boolean;
      data: { user: { role: string; portalType: string }; redirectTo: string };
    };
    assert.equal(res.status, 200);
    assert.equal(body.data.user.role, ROLES.COMPANY_REP);
    assert.equal(body.data.user.portalType, PORTAL_TYPES.OUTSIDER);
    assert.equal(body.data.redirectTo, '/company-rep');
  });

  it('enforces Account Status Verification for INACTIVE and PENDING_PASSWORD_CHANGE (#41)', async () => {
    // Obtain active session first
    const activeLogin = await fetch(`${baseUrl}/api/portal-auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: TEMP_PARTNER_EMAIL,
        password: TEMP_PARTNER_PASSWORD,
      }),
    });
    const activeCookie = extractSessionCookie(activeLogin.headers.getSetCookie());

    // Deactivate user
    await prisma.user.update({
      where: { email: TEMP_PARTNER_EMAIL },
      data: { status: USER_STATUSES.INACTIVE },
    });

    // INACTIVE user cannot log in
    const inactiveLogin = await fetch(`${baseUrl}/api/portal-auth/login`, {
      method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: TEMP_PARTNER_EMAIL,
          password: TEMP_PARTNER_PASSWORD,
        }),
      }
    );
    assert.equal(inactiveLogin.status, 403);

    // Existing session is also blocked
    const inactiveMe = await fetch(`${baseUrl}/api/portal-auth/me`, {
      headers: { Cookie: activeCookie },
    });
    assert.equal(inactiveMe.status, 403);

    // Set PENDING_PASSWORD_CHANGE -> redirects to /change-password
    await prisma.user.update({
      where: { email: TEMP_PARTNER_EMAIL },
      data: { status: USER_STATUSES.PENDING_PASSWORD_CHANGE },
    });

    const pendingLogin = await fetch(`${baseUrl}/api/portal-auth/login`, {
      method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: TEMP_PARTNER_EMAIL,
          password: TEMP_PARTNER_PASSWORD,
        }),
      }
    );
    const pendingBody = (await pendingLogin.json()) as {
      data: { redirectTo: string };
    };
    assert.equal(pendingLogin.status, 200);
    assert.equal(pendingBody.data.redirectTo, '/change-password');

    // Change password from PENDING_PASSWORD_CHANGE -> ACTIVE
    const pendingCookie = extractSessionCookie(pendingLogin.headers.getSetCookie());
    const newPassword = 'NewPartner@9999';

    const badChange = await fetch(`${baseUrl}/api/portal-auth/change-password`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: pendingCookie,
      },
      body: JSON.stringify({
        currentPassword: 'WrongPassword@1',
        newPassword,
        confirmPassword: newPassword,
      }),
    });
    assert.equal(badChange.status, 400);

    const goodChange = await fetch(`${baseUrl}/api/portal-auth/change-password`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: pendingCookie,
      },
      body: JSON.stringify({
        currentPassword: TEMP_PARTNER_PASSWORD,
        newPassword,
        confirmPassword: newPassword,
      }),
    });
    const goodChangeBody = (await goodChange.json()) as {
      success: boolean;
      data: { redirectTo: string };
    };
    assert.equal(goodChange.status, 200);
    assert.equal(goodChangeBody.success, true);
    assert.equal(goodChangeBody.data.redirectTo, '/company-rep');

    const updatedUser = await prisma.user.findUnique({
      where: { email: TEMP_PARTNER_EMAIL },
      select: { status: true },
    });
    assert.equal(updatedUser?.status, USER_STATUSES.ACTIVE);

    // Verify login works with the new password
    const newLogin = await fetch(`${baseUrl}/api/portal-auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: TEMP_PARTNER_EMAIL,
        password: newPassword,
      }),
    });
    assert.equal(newLogin.status, 200);
  });

  it('enforces rate limiting with 429 TOO_MANY_REQUESTS and Retry-After header', async () => {
    const rateApp = express();
    const limiter = createRateLimiter({ windowMs: 60_000, max: 2 });
    rateApp.post('/limited', limiter, (_req, res) => {
      res.status(200).json({ success: true });
    });

    const limitedServer = await new Promise<Server>((resolve) => {
      const s = rateApp.listen(0, () => resolve(s));
    });

    try {
      const addr = limitedServer.address();
      assert.ok(addr && typeof addr === 'object');
      const limitedUrl = `http://127.0.0.1:${addr.port}/limited`;

      const r1 = await fetch(limitedUrl, { method: 'POST' });
      const r2 = await fetch(limitedUrl, { method: 'POST' });
      const r3 = await fetch(limitedUrl, { method: 'POST' });

      assert.equal(r1.status, 200);
      assert.equal(r2.status, 200);
      assert.equal(r3.status, 429);
      assert.ok(r3.headers.get('retry-after'), 'Retry-After header must be set');
      const body = (await r3.json()) as { error: { code: string } };
      assert.equal(body.error.code, 'TOO_MANY_REQUESTS');
    } finally {
      await new Promise<void>((resolve, reject) => {
        limitedServer.close((err) => (err ? reject(err) : resolve()));
      });
    }
  });

  it('supports forgot-password (anti-enumeration) and reset-password with token', async () => {
    const unknownRes = await fetch(`${baseUrl}/api/portal-auth/forgot-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'does.not.exist@dbu.edu.et' }),
    });
    assert.equal(unknownRes.status, 200);

    const reqRes = await fetch(`${baseUrl}/api/portal-auth/forgot-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: TEMP_PARTNER_EMAIL }),
    });
    assert.equal(reqRes.status, 200);

    const partnerUser = await prisma.user.findUnique({
      where: { email: TEMP_PARTNER_EMAIL },
      select: { id: true },
    });
    assert.ok(partnerUser);

    const verification = await prisma.verification.findFirst({
      where: { value: partnerUser.id, identifier: { startsWith: 'reset-password:' } },
      orderBy: { createdAt: 'desc' },
    });
    assert.ok(verification, 'Verification reset token should be created');
    const token = verification.identifier.replace('reset-password:', '');

    const badReset = await fetch(`${baseUrl}/api/portal-auth/reset-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        token: 'invalid-token-123',
        newPassword: 'ResetPass@1234',
        confirmPassword: 'ResetPass@1234',
      }),
    });
    assert.equal(badReset.status, 400);

    const resetRes = await fetch(`${baseUrl}/api/portal-auth/reset-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        token,
        newPassword: 'ResetPass@1234',
        confirmPassword: 'ResetPass@1234',
      }),
    });
    assert.equal(resetRes.status, 200);

    const loginNew = await fetch(`${baseUrl}/api/portal-auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: TEMP_PARTNER_EMAIL,
        password: 'ResetPass@1234',
      }),
    });
    assert.equal(loginNew.status, 200);
  });
});
