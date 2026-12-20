import "server-only";
import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { prisma } from "@/lib/db";

// Coaches' passwords. Only a salted hash is stored (scrypt), never the password.
// The format "scrypt$<salt>$<hash>" is also written by scripts/make-admin.mjs.

const scryptAsync = promisify(scrypt) as (password: string, salt: string, keylen: number) => Promise<Buffer>;
const KEY_LENGTH = 64;

// After 5 wrong passwords in a row, the account is locked for 15 minutes.
const MAX_FAILED = 5;
const LOCK_MINUTES = 15;

export const MIN_PASSWORD_LENGTH = 6;

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString("hex");
  const hash = await scryptAsync(password, salt, KEY_LENGTH);
  return `scrypt$${salt}$${hash.toString("hex")}`;
}

async function passwordMatches(password: string, stored: string): Promise<boolean> {
  const [kind, salt, hex] = stored.split("$");
  if (kind !== "scrypt" || !salt || !hex) return false;
  const expected = Buffer.from(hex, "hex");
  const given = await scryptAsync(password, salt, expected.length);
  return timingSafeEqual(expected, given);
}

export type CheckResult =
  | { ok: true; userId: string }
  | { ok: false; reason: "not-listed" | "wrong" | "locked" | "no-password" };

/** Checks an email and password. Wrong passwords are counted; too many lock the account for a while. */
export async function checkPassword(email: string, password: string): Promise<CheckResult> {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) return { ok: false, reason: "not-listed" };
  if (user.lockedUntil && user.lockedUntil.getTime() > Date.now()) return { ok: false, reason: "locked" };
  if (!user.passwordHash) return { ok: false, reason: "no-password" };

  if (!(await passwordMatches(password, user.passwordHash))) {
    const failed = user.failedLogins + 1;
    const locked = failed >= MAX_FAILED;
    await prisma.user.update({
      where: { id: user.id },
      data: locked
        ? { failedLogins: 0, lockedUntil: new Date(Date.now() + LOCK_MINUTES * 60 * 1000) }
        : { failedLogins: failed },
    });
    return { ok: false, reason: locked ? "locked" : "wrong" };
  }
  if (user.failedLogins > 0 || user.lockedUntil) {
    await prisma.user.update({ where: { id: user.id }, data: { failedLogins: 0, lockedUntil: null } });
  }
  return { ok: true, userId: user.id };
}
