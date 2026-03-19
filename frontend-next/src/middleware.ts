import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  
  // Public routes that don't need auth
  const publicRoutes = ['/', '/login', '/register'];
  if (publicRoutes.includes(pathname)) {
    return NextResponse.next();
  }

  // Dashboard routes - check for token in cookies (Next.js middleware doesn't have access to localStorage)
  // For simplicity in this demo/prompt, we'll assume the client-side handles the initial auth check
  // But real apps should use cookies for SSR/Middleware auth
  
  const token = request.cookies.get('token')?.value;
  const userStr = request.cookies.get('user')?.value;
  
  let user = null;
  try {
    user = userStr ? JSON.parse(decodeURIComponent(userStr)) : null;
  } catch (e) {
    console.error('Failed to parse user cookie:', e);
  }

  if (pathname.startsWith('/dashboard')) {
    if (!token) {
      return NextResponse.redirect(new URL('/login', request.url));
    }

    // Role-based protection
    if (pathname.startsWith('/dashboard/admin') && user?.role !== 'admin') {
      return NextResponse.redirect(new URL('/login', request.url));
    }
    if (pathname.startsWith('/dashboard/company') && user?.role !== 'company') {
      return NextResponse.redirect(new URL('/login', request.url));
    }
    if (pathname.startsWith('/dashboard/college') && user?.role !== 'college') {
      return NextResponse.redirect(new URL('/login', request.url));
    }
    if (pathname.startsWith('/dashboard/student') && user?.role !== 'student') {
      return NextResponse.redirect(new URL('/login', request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/dashboard/:path*', '/login', '/register'],
};
