import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"

/**
 * Middleware for SafeOps LogMiner
 * 
 * Note: Setup detection is handled client-side to avoid fetch() limitations
 * in Next.js middleware. The middleware only handles basic routing.
 */
export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  // Skip middleware for API routes, static files, and Next.js internals
  if (
    pathname.startsWith("/api") ||
    pathname.startsWith("/_next") ||
    pathname.startsWith("/static") ||
    pathname.includes(".")
  ) {
    return NextResponse.next()
  }

  // Allow setup and auth pages to be accessed directly
  // Client-side components will handle setup detection
  if (pathname.startsWith("/setup") || pathname.startsWith("/auth")) {
    return NextResponse.next()
  }

  // For dashboard routes, let client-side handle authentication
  // Token is stored in localStorage, not cookies, so we can't check it in middleware
  // The dashboard layout will handle token check and redirects
  // We just allow the request to proceed
  if (pathname.startsWith("/dashboard")) {
    return NextResponse.next()
  }

  return NextResponse.next()
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for:
     * - api routes
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - static files (images, etc.)
     */
    "/((?!api|_next/static|_next/image|favicon.ico|.*\\..*).*)",
  ],
}

