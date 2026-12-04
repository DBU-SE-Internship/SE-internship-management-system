import { NextRequest, NextResponse } from 'next/server';

const INSIDER_PREFIXES = [
  '/department-head',
  '/student',
  '/mentor',
  '/defense-committee',
];

const OUTSIDER_PREFIXES = ['/company-rep', '/supervisor'];

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const isInsiderRoute = INSIDER_PREFIXES.some((prefix) =>
    pathname.startsWith(prefix)
  );
  const isOutsiderRoute = OUTSIDER_PREFIXES.some((prefix) =>
    pathname.startsWith(prefix)
  );

  if (!isInsiderRoute && !isOutsiderRoute) {
    return NextResponse.next();
  }

  const sessionCookie =
    request.cookies.get('better-auth.session_token') ||
    request.cookies.get('__Secure-better-auth.session_token');

  if (!sessionCookie) {
    const targetPortal = isOutsiderRoute ? '/partner/login' : '/insider/login';
    const loginUrl = new URL(targetPortal, request.url);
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
  ],
};
