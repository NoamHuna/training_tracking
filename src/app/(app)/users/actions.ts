"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { isEmail, normalizeEmail } from "@/lib/emailAddress";
import { hashPassword, MIN_PASSWORD_LENGTH } from "@/lib/passwords";

export type AddUserState = { error?: string; name?: string; email?: string };

const SHORT_PASSWORD = `הסיסמה צריכה להיות לפחות ${MIN_PASSWORD_LENGTH} תווים.`;

/** Adds a coach who can sign in with this email and password. */
export async function addUser(_prev: AddUserState, formData: FormData): Promise<AddUserState> {
  await requireAdmin();
  const name = String(formData.get("name") ?? "").trim();
  const email = normalizeEmail(String(formData.get("email") ?? ""));
  if (!name || name.length > 100) return { error: "יש למלא שם.", name, email };
  if (!isEmail(email)) return { error: "כתובת המייל לא תקינה.", name, email };
  const password = String(formData.get("password") ?? "");
  if (password.length < MIN_PASSWORD_LENGTH) return { error: SHORT_PASSWORD, name, email };
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) return { error: "המייל הזה כבר ברשימה.", name, email };
  await prisma.$transaction([
    prisma.user.create({ data: { name, email, passwordHash: await hashPassword(password) } }),
    prisma.accessRequest.deleteMany({ where: { email } }),
  ]);
  revalidatePath("/users", "layout");
  return {};
}

/** Approves a join request: the email is added to the list. The admin then sets a password. */
export async function approveRequest(requestId: string): Promise<void> {
  await requireAdmin();
  const request = await prisma.accessRequest.findUnique({ where: { id: requestId } });
  if (!request) return;
  await prisma.$transaction([
    prisma.user.upsert({
      where: { email: request.email },
      create: { email: request.email, name: request.name },
      update: {},
    }),
    prisma.accessRequest.delete({ where: { id: request.id } }),
  ]);
  revalidatePath("/users", "layout");
}

export async function rejectRequest(requestId: string): Promise<void> {
  await requireAdmin();
  await prisma.accessRequest.deleteMany({ where: { id: requestId } });
  revalidatePath("/users", "layout");
}

export type SetPasswordState = { error?: string; done?: boolean };

/** Sets a new password for a coach (also unlocks the account). Devices already signed in stay signed in. */
export async function setPassword(userId: string, _prev: SetPasswordState, formData: FormData): Promise<SetPasswordState> {
  await requireAdmin();
  const password = String(formData.get("password") ?? "");
  if (password.length < MIN_PASSWORD_LENGTH) return { error: SHORT_PASSWORD };
  await prisma.user.updateMany({
    where: { id: userId },
    data: { passwordHash: await hashPassword(password), failedLogins: 0, lockedUntil: null },
  });
  revalidatePath("/users");
  return { done: true };
}

/** Removes a coach from the list and signs them out everywhere. They can ask to join again. */
export async function deleteUser(userId: string): Promise<void> {
  const admin = await requireAdmin();
  if (userId === admin.id) return;
  // Sessions go with the user (onDelete: Cascade).
  await prisma.user.deleteMany({ where: { id: userId } });
  revalidatePath("/users");
}
