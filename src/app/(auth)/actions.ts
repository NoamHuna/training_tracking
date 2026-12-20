"use server";

import { redirect } from "next/navigation";
import { allowTry, endSession, startSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { isEmail, normalizeEmail } from "@/lib/emailAddress";
import { checkPassword } from "@/lib/passwords";

/**
 * Where the sign-in screen is: email and password, asking to join (the email
 * is not on the list), or the request was sent.
 */
export type SignInState = {
  step: "password" | "join" | "joined";
  email?: string;
  error?: string;
};

const TOO_MANY = "יותר מדי ניסיונות. נסו שוב בעוד כמה דקות.";

/** Only a path inside the system (not another site). */
function safeNext(next: unknown): string {
  if (typeof next !== "string" || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return "/";
  return next;
}

/** Signs in with email and password. An email that is not on the list can ask to join. */
export async function signIn(_prev: SignInState, formData: FormData): Promise<SignInState> {
  const email = normalizeEmail(String(formData.get("email") ?? ""));
  if (!(await allowTry("sign-in"))) return { step: "password", email, error: TOO_MANY };
  if (!isEmail(email)) return { step: "password", email, error: "כתובת המייל לא תקינה." };
  const result = await checkPassword(email, String(formData.get("password") ?? ""));
  if (!result.ok) {
    switch (result.reason) {
      case "not-listed":
        return { step: "join", email, error: "המייל לא ברשימת המורשים." };
      case "locked":
        return { step: "password", email, error: "יותר מדי ניסיונות שגויים. נסו שוב בעוד 15 דקות." };
      case "no-password":
        return { step: "password", email, error: "עדיין לא נקבעה סיסמה. פנו למנהל." };
      default:
        return { step: "password", email, error: "הסיסמה שגויה." };
    }
  }
  await startSession(result.userId);
  redirect(safeNext(formData.get("next")));
}

/** An email that is not on the list asks to be added. An admin approves it on the users screen. */
export async function requestJoin(_prev: SignInState, formData: FormData): Promise<SignInState> {
  const email = normalizeEmail(String(formData.get("email") ?? ""));
  if (!(await allowTry("join"))) return { step: "join", email, error: TOO_MANY };
  const name = String(formData.get("name") ?? "").trim();
  if (!isEmail(email)) return { step: "password", email, error: "כתובת המייל לא תקינה." };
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
