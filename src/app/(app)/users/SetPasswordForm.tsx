"use client";

import { useActionState, useState } from "react";
import { setPassword, type SetPasswordState } from "./actions";

const input = "w-36 rounded-md border border-gray-300 bg-white px-2 py-1 text-sm focus:border-blue-500 focus:outline-none";
const secondary = "rounded-md border border-blue-300 bg-white px-3 py-1 text-sm text-blue-800 hover:bg-blue-50 disabled:opacity-60";
const primary = "rounded-md bg-blue-600 px-3 py-1 text-sm font-medium text-white disabled:opacity-60";

/** "Set password" for one coach: a button that opens a small field. */
export function SetPasswordForm({ userId, hasPassword }: { userId: string; hasPassword: boolean }) {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState<SetPasswordState, FormData>(async (prev, fd) => {
    const result = await setPassword(userId, prev, fd);
    if (result.done) setOpen(false);
    return result;
  }, {});

  if (!open) {
    return (
      <div className="flex items-center gap-2">
        {state.done && !pending && <span className="text-sm text-green-700">הסיסמה נשמרה</span>}
        <button type="button" onClick={() => setOpen(true)} className={secondary}>
          {hasPassword ? "שינוי סיסמה" : "קביעת סיסמה"}
        </button>
      </div>
    );
  }

  return (
    <form action={action} className="flex flex-wrap items-center gap-2">
      <input name="password" type="text" dir="ltr" required minLength={6} autoComplete="off" autoFocus placeholder="סיסמה חדשה" className={input} />
      <button type="submit" disabled={pending} className={primary}>
        שמירה
      </button>
      <button type="button" onClick={() => setOpen(false)} className={secondary}>
        ביטול
      </button>
      {state.error && <p className="w-full text-sm text-red-600">{state.error}</p>}
    </form>
  );
}
