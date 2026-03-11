// middleware.ts
import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

export async function middleware(request: NextRequest) {
  let supabaseResponse = NextResponse.next({
    request,
  });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) =>
            request.cookies.set(name, value)
          );
          supabaseResponse = NextResponse.next({
            request,
          });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  // Refresh session if expired
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { pathname } = request.nextUrl;

  // =====================================================
  // PUBLIC ROUTES (No auth required)
  // =====================================================
  const publicRoutes = [
    '/',
    '/login',
    '/signup',
    '/reset-password',
    '/verify-email',
    '/auth/callback',
  ];

  const isPublicRoute = publicRoutes.some(route => pathname === route || pathname.startsWith('/auth/'));

  // =====================================================
  // PROTECTED ROUTES (Auth required)
  // =====================================================
  const protectedRoutes = [
    '/feed',
    '/profile',
    '/messages',
    '/bookings',
    '/provider',
    '/dashboard',
    '/explore',
    '/service',
  ];

  const isProtectedRoute = protectedRoutes.some(route => pathname.startsWith(route));

  // If user is not logged in and trying to access protected route
  if (!user && isProtectedRoute) {
    const redirectUrl = request.nextUrl.clone();
    redirectUrl.pathname = '/login';
    redirectUrl.searchParams.set('redirect', pathname);
    return NextResponse.redirect(redirectUrl);
  }

  // If user is logged in and trying to access auth pages, redirect to appropriate page
  if (user && (pathname === '/login' || pathname === '/signup')) {
    try {
      // Get user profile to determine where to redirect
      const { data: profile } = await supabase
        .from('profiles')
        .select('account_type')
        .eq('id', user.id)
        .single();

      const redirectUrl = request.nextUrl.clone();
      
      if (!profile) {
        // Profile doesn't exist, redirect to edit profile
        redirectUrl.pathname = '/profile/edit';
      } else if (profile.account_type === 'service_provider' || profile.account_type === 'both') {
        // Provider or both -> redirect to provider dashboard
        redirectUrl.pathname = '/provider/dashboard';
      } else {
        // Regular user -> redirect to feed
        redirectUrl.pathname = '/feed';
      }
      
      return NextResponse.redirect(redirectUrl);
    } catch (error) {
      console.error('Middleware error:', error);
      // If there's an error, just redirect to feed as fallback
      const redirectUrl = request.nextUrl.clone();
      redirectUrl.pathname = '/feed';
      return NextResponse.redirect(redirectUrl);
    }
  }

  // If user is logged in and accessing root, redirect to appropriate page
  if (user && pathname === '/') {
    try {
      const { data: profile } = await supabase
        .from('profiles')
        .select('account_type')
        .eq('id', user.id)
        .single();

      const redirectUrl = request.nextUrl.clone();
      
      if (!profile) {
        redirectUrl.pathname = '/profile/edit';
      } else if (profile.account_type === 'service_provider' || profile.account_type === 'both') {
        redirectUrl.pathname = '/provider/dashboard';
      } else {
        redirectUrl.pathname = '/feed';
      }
      
      return NextResponse.redirect(redirectUrl);
    } catch (error) {
      console.error('Middleware error:', error);
      const redirectUrl = request.nextUrl.clone();
      redirectUrl.pathname = '/feed';
      return NextResponse.redirect(redirectUrl);
    }
  }

  return supabaseResponse;
}

export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public folder
     * - api routes
     */
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};