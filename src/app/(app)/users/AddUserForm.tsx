"use client";

import { useActionState } from "react";
import { addUser, type AddUserState } from "./actions";

const input = "w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-base focus:border-blue-500 focus:outline-none";

export function AddUserForm() {
  const [state, action, pending] = useActionState<AddUserState, FormData>(addUser, {});
  return (
    <form action={action} className="space-y-3">
      <div className="flex flex-col gap-3 md:flex-row md:items-end">
        <label className="block md:flex-1">
          <span className="mb-1 block text-sm font-medium text-blue-900">שם</span>
          <input name="name" required maxLength={100} defaultValue={state.name} className={input} />
        </label>
        <label className="block md:flex-1">
          <span className="mb-1 block text-sm font-medium text-blue-900">מייל</span>
          <input name="email" type="email" dir="ltr" required defaultValue={state.email} className={input} />
        </label>
        <label className="block md:flex-1">
          <span className="mb-1 block text-sm font-medium text-blue-900">סיסמה</span>
          <input name="password" type="text" dir="ltr" required minLength={6} autoComplete="off" className={input} />
        </label>
        <button type="submit" disabled={pending} className="rounded-lg bg-blue-600 px-5 py-2 text-sm font-medium text-white disabled:opacity-60">
          הוספה
        </button>
      </div>
      {state.error && <p className="text-sm text-red-600">{state.error}</p>}
    </form>
  );
}
