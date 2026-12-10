import "server-only";
import { createHash, randomInt, timingSafeEqual } from "node:crypto";
import { prisma } from "@/lib/db";
import { sendMail } from "@/lib/mail";

// The 6-digit sign-in code sent by email. Only its hash is stored.

const CODE_MINUTES = 10;
const MAX_ATTEMPTS = 5;
// A new code for the same person at most once a minute.
const RESEND_AFTER_MS = 60 * 1000;

function hashCode(userId: string, code: string): string {
  return createHash("sha256").update(`${userId}:${code}`).digest("hex");
}

export type SendResult = "sent" | "not-listed" | "too-soon";

/** Sends a code to the email, if it is on the list. */
export async function sendLoginCode(email: string): Promise<SendResult> {
  const user = await prisma.user.findUnique({ where: { email }, include: { loginCodes: true } });
  if (!user) return "not-listed";
  const last = user.loginCodes[0];
  if (last && Date.now() - last.createdAt.getTime() < RESEND_AFTER_MS) return "too-soon";

  const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
  const data = {
    codeHash: hashCode(user.id, code),
    attempts: 0,
    createdAt: new Date(),
    expiresAt: new Date(Date.now() + CODE_MINUTES * 60 * 1000),
  };
  await prisma.loginCode.upsert({ where: { userId: user.id }, create: { userId: user.id, ...data }, update: data });
  try {
    await sendMail(
      user.email,
      `קוד כניסה: ${code}`,
      `שלום ${user.name},\n\nקוד הכניסה שלך למעקב אימונים: ${code}\nהקוד תקף ל-${CODE_MINUTES} דקות.`,
      `sign-in code ${code}`,
    );
  } catch (err) {
    // Not sent: allow asking again right away.
    await prisma.loginCode.deleteMany({ where: { userId: user.id } });
    throw err;
  }
  return "sent";
}

/** Checks a code. A right code is used up; a wrong one counts as a try. Returns the user id, or null. */
export async function redeemLoginCode(email: string, code: string): Promise<string | null> {
  const user = await prisma.user.findUnique({ where: { email }, include: { loginCodes: true } });
  const saved = user?.loginCodes[0];
  if (!user || !saved) return null;
  if (saved.expiresAt.getTime() <= Date.now() || saved.attempts >= MAX_ATTEMPTS) return null;

  const expected = Buffer.from(saved.codeHash, "hex");
  const given = Buffer.from(hashCode(user.id, code.trim()), "hex");
  if (!timingSafeEqual(expected, given)) {
    await prisma.loginCode.update({ where: { id: saved.id }, data: { attempts: { increment: 1 } } });
    return null;
  }
  // Used once only, even if sent twice at the same moment.
  const used = await prisma.loginCode.deleteMany({ where: { id: saved.id } });
  return used.count === 1 ? user.id : null;
}
