import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { cache } from "react";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";

// Who is signed in. The browser keeps a random token in a cookie; the
// database keeps only its hash, with the session's expiry. A session lasts
// 30 days from the last time the device was used.

export const SESSION_COOKIE = "session";
const SESSION_DAYS = 30;
const DAY_MS = 24 * 60 * 60 * 1000;
// The expiry is moved forward at most once an hour, not on every request.
const TOUCH_AFTER_MS = 60 * 60 * 1000;

export type CurrentUser = { id: string; name: string; email: string; isAdmin: boolean; sessionId: string };

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

/** Signs this browser in as the user (called from a server action). */
export async function startSession(userId: string): Promise<void> {
  const token = randomBytes(32).toString("base64url");
  await prisma.session.create({
    data: { userId, tokenHash: hashToken(token), expiresAt: new Date(Date.now() + SESSION_DAYS * DAY_MS) },
  });
  // On the server the cookie travels only over https. A trial of the
  // production version on this computer (http://localhost) is the exception.
  const host = (await headers()).get("host") ?? "";
  const local = /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host);
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production" && !local,
    path: "/",
    // The cookie itself is kept long; the session's expiry in the database decides.
    maxAge: 400 * 24 * 60 * 60,
  });
}

/** Signs this browser out (called from a server action). */
export async function endSession(): Promise<void> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) await prisma.session.deleteMany({ where: { tokenHash: hashToken(token) } });
  jar.delete(SESSION_COOKIE);
}

/** The signed-in user, or null. Read once per request. */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const session = await prisma.session.findUnique({
    where: { tokenHash: hashToken(token) },
    include: { user: true },
  });
  if (!session) return null;
  const now = Date.now();
  if (session.expiresAt.getTime() <= now) {
    await prisma.session.deleteMany({ where: { id: session.id } });
    return null;
  }
  if (now - session.lastUsedAt.getTime() >= TOUCH_AFTER_MS) {
    await prisma.session.updateMany({
      where: { id: session.id },
      data: { lastUsedAt: new Date(now), expiresAt: new Date(now + SESSION_DAYS * DAY_MS) },
    });
  }
  const { id, name, email, isAdmin } = session.user;
  return { id, name, email, isAdmin, sessionId: session.id };
});

/** The signed-in user. Anyone else is sent to the sign-in screen. */
export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

/** The signed-in user, who must be an admin. */
export async function requireAdmin(): Promise<CurrentUser> {
  const user = await requireUser();
  if (!user.isAdmin) redirect("/");
  return user;
}

// Too many tries from one address in a short time (signing in, join requests)
// are paused. Kept in memory: enough for one server.
const WINDOW_MS = 10 * 60 * 1000;
const MAX_TRIES = 20;
const tries = new Map<string, number[]>();

/** Counts one try from this address; false when there were too many lately. */
export async function allowTry(kind: string): Promise<boolean> {
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0].trim() || h.get("x-real-ip") || "local";
  const key = `${kind}:${ip}`;
  const now = Date.now();
  const recent = (tries.get(key) ?? []).filter((t) => now - t < WINDOW_MS);
  recent.push(now);
  if (tries.size > 10000) tries.clear();
  tries.set(key, recent);
  return recent.length <= MAX_TRIES;
}
