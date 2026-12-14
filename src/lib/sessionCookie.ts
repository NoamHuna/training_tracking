// The cookie that keeps a browser signed in. Shared by src/lib/auth.ts (sign in)
// and src/proxy.ts (keeps the cookie fresh), so both set it the same way.

export const SESSION_COOKIE = "session";

// 400 days is the longest browsers keep a cookie. src/proxy.ts starts the count
// again on every visit, so a device that is used stays signed in for good.
const MAX_AGE_SECONDS = 400 * 24 * 60 * 60;

/** Cookie settings for a request to this host (e.g. "localhost:3100"). */
export function sessionCookieOptions(host: string) {
  // On the server the cookie travels only over https. A trial of the
  // production version on this computer (http://localhost) is the exception.
  const local = /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host);
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production" && !local,
    path: "/",
    maxAge: MAX_AGE_SECONDS,
  };
}
