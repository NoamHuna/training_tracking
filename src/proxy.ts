import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, sessionCookieOptions } from "@/lib/sessionCookie";

// Runs before every page. A browser that is signed in gets its cookie again with
// a fresh 400 days, so it is never signed out just because time passed.
// Whether the session is real is still checked on every page (src/lib/auth.ts).
export function proxy(request: NextRequest) {
  const response = NextResponse.next();
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  if (token) {
    response.cookies.set(SESSION_COOKIE, token, sessionCookieOptions(request.headers.get("host") ?? ""));
  }
  return response;
}

export const config = {
  // Pages only: not the app's own files (scripts, styles, fonts), the icons or the home-screen settings.
  matcher: ["/((?!_next/|favicon.ico|icon.png|apple-icon.png|manifest.webmanifest).*)"],
};
