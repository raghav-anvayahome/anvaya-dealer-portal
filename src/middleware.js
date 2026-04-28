import { createServerClient } from '@supabase/ssr';
import { NextResponse } from 'next/server';

export async function middleware(request) {
  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      cookies: {
        getAll() { return request.cookies.getAll(); },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) => supabaseResponse.cookies.set(name, value, options));
        },
      },
    }
  );

  const { data: { user } } = await supabase.auth.getUser();
  const { pathname } = request.nextUrl;

  // Not logged in — redirect to login for any protected route
  const protectedRoutes = ['/catalog', '/cart', '/order', '/orders', '/custom-request', '/custom-requests', '/admin'];
  const isProtected = protectedRoutes.some(r => pathname.startsWith(r));
  if (!user && isProtected) {
    return NextResponse.redirect(new URL('/', request.url));
  }

  // Already logged in and visiting login page — redirect appropriately
  if (user && pathname === '/') {
    const { data: adminCheck } = await supabase.from('admins').select('user_id').eq('user_id', user.id).single();
    if (adminCheck) {
      return NextResponse.redirect(new URL('/admin/orders', request.url));
    }
    return NextResponse.redirect(new URL('/catalog', request.url));
  }

  return supabaseResponse;
}

export const config = {
  matcher: ['/', '/catalog/:path*', '/cart/:path*', '/order/:path*', '/orders/:path*', '/custom-request/:path*', '/custom-requests/:path*', '/admin/:path*'],
};
