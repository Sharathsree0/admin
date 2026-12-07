import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
  const path = request.nextUrl.pathname;
  const isPublicPath = path === '/login';

  // Auth cookie set by /api/auth/login
  const token = request.cookies.get('token')?.value || '';

  // Logged in + visiting /login -> dashboard
  if (isPublicPath && token) {
    return NextResponse.redirect(new URL('/', request.nextUrl));
  }
  // Not logged in + visiting a protected page -> login
  if (!isPublicPath && !token) {
    return NextResponse.redirect(new URL('/login', request.nextUrl));
  }
}

export const config = {
  matcher: ['/', '/login', '/products/:path*', '/inquiries/:path*', '/community/:path*', '/settings/:path*'],
};
