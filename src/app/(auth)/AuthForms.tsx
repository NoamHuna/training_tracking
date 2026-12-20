"use client";

import { useActionState, type ReactNode } from "react";
import { requestJoin, signIn, type SignInState } from "./actions";

/** The frame of the sign-in screen: the app's name and a card in the middle. */
export function AuthFrame({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="flex min-h-screen items-start justify-center bg-gray-50 px-4 pt-16 md:pt-24">
      <div className="w-full max-w-sm">
        <p className="mb-4 text-center text-lg font-bold text-blue-900">מעקב אימונים</p>
        <section className="rounded-xl border border-gray-200 bg-white p-6">
          <h1 className="mb-5 text-xl font-bold text-blue-900">{title}</h1>
          {children}
        </section>
      </div>
    </main>
  );
}

function Field({ label, ...input }: { label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium text-blue-900">{label}</span>
      <input
        {...input}
        className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-base focus:border-blue-500 focus:outline-none"
      />
    </label>
  );
}

const primary = "w-full rounded-lg bg-blue-700 px-4 py-2.5 font-medium text-white disabled:opacity-60";
const link = "block w-full text-center text-sm text-blue-700 disabled:opacity-60";

/** Email and password. An email that is not on the list can ask to join. */
export function SignInFlow({ next }: { next?: string }) {
  const [state, act, pending] = useActionState<SignInState, FormData>(async (prev, fd) => {
    switch (fd.get("op")) {
      case "sign-in":
        return signIn(prev, fd);
      case "join":
        return requestJoin(prev, fd);
      default:
        return { step: "password", email: prev.email };
    }
  }, { step: "password" });

  const email = <input type="hidden" name="email" value={state.email ?? ""} />;
  const error = state.error && <p className="text-sm text-red-600">{state.error}</p>;
  const changeEmail = (
    <button type="submit" name="op" value="back" formNoValidate disabled={pending} className={link}>
      מייל אחר
    </button>
  );

  if (state.step === "join") {
    return (
      <form action={act} className="space-y-4">
        {email}
        <p className="text-sm text-gray-700" dir="ltr">
          {state.email}
        </p>
        {error}
        <Field label="שם מלא" name="name" autoComplete="name" required maxLength={100} />
        <button type="submit" name="op" value="join" disabled={pending} className={primary}>
          שליחת בקשת הצטרפות
        </button>
        {changeEmail}
      </form>
    );
  }

  if (state.step === "joined") {
    return (
      <form action={act} className="space-y-4">
        <p className="text-blue-900">הבקשה נשלחה וממתינה לאישור.</p>
        {changeEmail}
      </form>
    );
  }

  return (
    <form action={act} className="space-y-4">
      {next && <input type="hidden" name="next" value={next} />}
      <Field label="מייל" name="email" type="email" autoComplete="username" dir="ltr" required defaultValue={state.email} />
      <Field label="סיסמה" name="password" type="password" autoComplete="current-password" dir="ltr" required />
      {error}
      <button type="submit" name="op" value="sign-in" disabled={pending} className={primary}>
        כניסה
      </button>
    </form>
  );
}
