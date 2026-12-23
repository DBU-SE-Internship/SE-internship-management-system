import { NextRequest, NextResponse } from 'next/server';

const PROTECTED_PREFIXES = [
  '/department-head',
  '/student',
  '/mentor',
  '/company-rep',
  '/supervisor',
  '/defense-committee',
  '/admin',
  '/settings',
];

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const isProtected = PROTECTED_PREFIXES.some((prefix) =>
    pathname.startsWith(prefix)
  );

  if (!isProtected) {
    return NextResponse.next();
  }

  const sessionCookie =
    request.cookies.get('better-auth.session_token') ||
    request.cookies.get('__Secure-better-auth.session_token');

  if (!sessionCookie) {
    const loginUrl = new URL('/login', request.url);
    loginUrl.searchParams.set('callbackUrl', pathname);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/department-head/:path*',
    '/student/:path*',
    '/mentor/:path*',
    '/company-rep/:path*',
    '/supervisor/:path*',
    '/defense-committee/:path*',
    '/admin/:path*',
    '/settings/:path*',
  ],
};
