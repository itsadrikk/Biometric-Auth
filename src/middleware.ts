import { NextRequest, NextResponse } from 'next/server';

// Cheap gate: no cookie, no dashboard. The real check (is this the ACTIVE session?) is in /api/me.
export function middleware(req: NextRequest) {
  if (!req.cookies.get('sid')) return NextResponse.redirect(new URL('/login', req.url));
  return NextResponse.next();
}

export const config = { matcher: ['/dashboard/:path*'] };
