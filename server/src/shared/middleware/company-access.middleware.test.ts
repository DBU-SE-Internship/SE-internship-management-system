import assert from 'node:assert/strict';
import type { Request, Response } from 'express';
import { describe, it } from 'node:test';
import { PORTAL_TYPES, ROLES, USER_STATUSES } from '../constants/roles';
import type { AuthenticatedUser } from '../types/express';
import { AppError } from '../utils/AppError';
import { requireCompanyAccess } from './company-access.middleware';

function makeUser(
  role: AuthenticatedUser['role'],
  companyId: string | null = null,
  status: AuthenticatedUser['status'] = USER_STATUSES.ACTIVE
): AuthenticatedUser {
  return {
    id: 'user-id',
    name: 'Test User',
    email: 'test@example.test',
    identifier: 'test-user',
    role,
    portalType:
      role === ROLES.COMPANY_REP ? PORTAL_TYPES.OUTSIDER : PORTAL_TYPES.INSIDER,
    status,
    companyId,
    phoneNumber: null,
  };
}

function runMiddleware(
  user: AuthenticatedUser | undefined,
  companyId: string
): { continued: boolean; error?: unknown } {
  const req = { user, params: { companyId } } as unknown as Request;
  let continued = false;
  let error: unknown;

  requireCompanyAccess(req, {} as Response, (nextError?: unknown) => {
    if (nextError) {
      error = nextError;
    } else {
      continued = true;
    }
  });

  return { continued, error };
}

describe('requireCompanyAccess', () => {
  it('allows Department Heads to manage any company', () => {
    const result = runMiddleware(makeUser(ROLES.DEPARTMENT_HEAD), 'company-1');
    assert.equal(result.continued, true);
    assert.equal(result.error, undefined);
  });

  it('allows a Company Rep to manage their own company only', () => {
    const allowed = runMiddleware(
      makeUser(ROLES.COMPANY_REP, 'company-1'),
      'company-1'
    );
    const denied = runMiddleware(
      makeUser(ROLES.COMPANY_REP, 'company-1'),
      'company-2'
    );

    assert.equal(allowed.continued, true);
    assert.equal((denied.error as AppError).statusCode, 403);
  });

  it('rejects unauthenticated and not-yet-active users', () => {
    const unauthenticated = runMiddleware(undefined, 'company-1');
    const pending = runMiddleware(
      makeUser(ROLES.COMPANY_REP, 'company-1', USER_STATUSES.PENDING_PASSWORD_CHANGE),
      'company-1'
    );

    assert.equal((unauthenticated.error as AppError).statusCode, 401);
    assert.equal((pending.error as AppError).statusCode, 403);
  });
});
