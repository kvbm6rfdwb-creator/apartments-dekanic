import { NextRequest, NextResponse } from 'next/server';
import createIntlMiddleware from 'next-intl/middleware';
import { routing } from './routing';

const intlMiddleware = createIntlMiddleware(routing);

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  if (pathname === '/admin' || pathname.startsWith('/admin/')) {
    // Convenience redirect only. Every admin API verifies the signed session itself.
    const open = pathname === '/admin/login' || pathname === '/admin/setup';
    if (!open && !req.cookies.has('admin_session')) {
      return NextResponse.redirect(new URL('/admin/login', req.url));
    }
    return NextResponse.next();
  }

  return intlMiddleware(req);
}

export const config = {
  // Everything except the API, Next.js internals and files with an extension
  matcher: ['/((?!api|_next|_vercel|.*\\..*).*)'],
};
