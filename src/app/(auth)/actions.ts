"use server";

import { redirect } from "next/navigation";
import { allowTry, endSession, startSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { isEmail, normalizeEmail } from "@/lib/emailAddress";
import { redeemLoginCode, sendLoginCode } from "@/lib/loginCodes";

/**
 * Where the sign-in screen is: typing the email, typing the code, asking to
 * join (the email is not on the list), or the request was sent.
 */
export type SignInState = {
  step: "email" | "code" | "join" | "joined";
  email?: string;
  error?: string;
  notice?: string;
};

const TOO_MANY = "יותר מדי ניסיונות. נסו שוב בעוד כמה דקות.";

/** Only a path inside the system (not another site). */
function safeNext(next: unknown): string {
  if (typeof next !== "string" || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return "/";
  return next;
}

/** Checks the email against the list and sends a code. "again" sends a new code from the code step. */
export async function requestCode(prev: SignInState, formData: FormData): Promise<SignInState> {
  const email = normalizeEmail(String(formData.get("email") ?? ""));
  const again = formData.get("again") === "1";
  const here = again ? ("code" as const) : ("email" as const);
  if (!(await allowTry("code"))) return { step: here, email, error: TOO_MANY };
  if (!isEmail(email)) return { step: "email", email, error: "כתובת המייל לא תקינה." };

  let result;
  try {
    result = await sendLoginCode(email);
  } catch (err) {
    console.error("sending the sign-in code failed", err);
    return { step: here, email, error: "שליחת המייל נכשלה. נסו שוב בעוד כמה דקות." };
  }
  if (result === "not-listed") return { step: "join", email, error: "המייל לא ברשימת המורשים." };
  if (result === "too-soon") {
    return again
      ? { step: "code", email, error: "אפשר לבקש קוד חדש בעוד דקה." }
      : { step: "code", email, notice: "הקוד נשלח" };
  }
  return { step: "code", email, notice: again ? "קוד חדש נשלח" : "הקוד נשלח" };
}

/** Signs in with the code from the email. */
export async function verifyCode(_prev: SignInState, formData: FormData): Promise<SignInState> {
  const email = normalizeEmail(String(formData.get("email") ?? ""));
  if (!(await allowTry("verify"))) return { step: "code", email, error: TOO_MANY };
  const code = String(formData.get("code") ?? "");
  const userId = await redeemLoginCode(email, code);
  if (!userId) return { step: "code", email, error: "הקוד שגוי או שפג תוקפו." };
  await startSession(userId);
  redirect(safeNext(formData.get("next")));
}

/** An email that is not on the list asks to be added. An admin approves it on the users screen. */
export async function requestJoin(_prev: SignInState, formData: FormData): Promise<SignInState> {
  const email = normalizeEmail(String(formData.get("email") ?? ""));
  if (!(await allowTry("join"))) return { step: "join", email, error: TOO_MANY };
  const name = String(formData.get("name") ?? "").trim();
  if (!isEmail(email)) return { step: "email", email, error: "כתובת המייל לא תקינה." };
  if (!name || name.length > 100) return { step: "join", email, error: "יש למלא שם מלא." };
  await prisma.accessRequest.upsert({
    where: { email },
    create: { email, name },
    update: { name, createdAt: new Date() },
  });
  return { step: "joined", email };
}

export async function signOut(): Promise<void> {
  await endSession();
  redirect("/login");
}
