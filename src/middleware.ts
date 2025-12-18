import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const SESSION_COOKIE_NAME = "admin_session";

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Check if the request is for an admin route
  if (pathname.startsWith("/admin")) {
    const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;

    if (!token) {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("redirect", pathname);
      return NextResponse.redirect(loginUrl);
    }

    // Verify the session token
    try {
      const sessionSecret = process.env.SESSION_SECRET;
      if (!sessionSecret) {
        return NextResponse.redirect(new URL("/login", request.url));
      }

      const decoded = Buffer.from(token, "base64").toString();
      const [timestamp, secret] = decoded.split(":");

      if (secret !== sessionSecret) {
        return NextResponse.redirect(new URL("/login", request.url));
      }

      // Check if session is still valid (1 week)
      const sessionTime = parseInt(timestamp, 10);
      const oneWeek = 1000 * 60 * 60 * 24 * 7;
      if (Date.now() - sessionTime > oneWeek) {
        return NextResponse.redirect(new URL("/login", request.url));
      }
    } catch {
      return NextResponse.redirect(new URL("/login", request.url));
    }
  }

  // Redirect logged-in users away from login page
  if (pathname === "/login") {
    const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
    if (token) {
      try {
        const sessionSecret = process.env.SESSION_SECRET;
        if (sessionSecret) {
          const decoded = Buffer.from(token, "base64").toString();
          const [timestamp, secret] = decoded.split(":");
          if (secret === sessionSecret) {
            const sessionTime = parseInt(timestamp, 10);
            const oneWeek = 1000 * 60 * 60 * 24 * 7;
            if (Date.now() - sessionTime <= oneWeek) {
              return NextResponse.redirect(new URL("/admin", request.url));
            }
          }
        }
      } catch {
        // Invalid token, allow access to login page
      }
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/login"],
};
