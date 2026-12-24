import { NextRequest, NextResponse } from 'next/server';
import createIntlMiddleware from 'next-intl/middleware';
import { routing } from './routing';

// The address of the Vercel project. Once NEXT_PUBLIC_SITE_URL holds the family's own
// domain, every old link is sent to the same page there.
const OLD_HOST = 'dekanic-apartments.vercel.app';
const newHome = (() => {
  try {
    const url = new URL(process.env.NEXT_PUBLIC_SITE_URL || '');
    return url.protocol === 'https:' && !url.hostname.endsWith('.vercel.app') ? url.origin : null;
  } catch { return null; }
})();

const intlMiddleware = createIntlMiddleware(routing);

export function middleware(req: NextRequest) {
  const { pathname, search } = req.nextUrl;

  if (newHome && req.headers.get('host') === OLD_HOST) {
    return NextResponse.redirect(`${newHome}${pathname}${search}`, 308);
  }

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
