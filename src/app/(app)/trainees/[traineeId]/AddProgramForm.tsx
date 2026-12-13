"use client";

import { useActionState, useState } from "react";
import { input, label, primaryButton, secondaryButton } from "@/components/forms";
import { DAYS, MONTHS } from "@/lib/dates";
import { addProgram, type FormState } from "../../actions";

/** "תוכנית חדשה": opens a form with the program's name, month and year, and fixed training days. */
export function AddProgramForm({ traineeId, month, year }: { traineeId: string; month: number; year: number }) {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState<FormState, FormData>(async (prev, formData) => {
    const result = await addProgram(traineeId, prev, formData);
    if (!result.error) setOpen(false);
    return result;
  }, {});

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className={primaryButton}>
        תוכנית חדשה
      </button>
    );
  }
  const values = state.values;
  return (
    <form action={action} className="space-y-4 rounded-xl border border-gray-200 bg-white p-5">
      <h2 className="font-semibold text-gray-900">תוכנית חדשה</h2>
      <label className="block">
        <span className={label}>שם התוכנית</span>
        <input name="name" required maxLength={100} autoFocus defaultValue={values?.name} className={input} />
      </label>
      <div className="flex gap-3">
        <label className="block flex-1">
          <span className={label}>חודש</span>
          <select name="month" defaultValue={values?.month ?? String(month)} className={input}>
            {MONTHS.map((m, i) => (
              <option key={m} value={i + 1}>
                {m}
              </option>
            ))}
          </select>
        </label>
        <label className="block w-28">
          <span className={label}>שנה</span>
          <input name="year" type="number" inputMode="numeric" required min={2000} max={2100} defaultValue={values?.year ?? year} className={input} />
        </label>
      </div>
      <fieldset>
        <legend className={label}>ימי אימון קבועים (לא חובה)</legend>
        <div className="flex flex-wrap gap-2">
          {DAYS.map((day, i) => (
            <label key={day} className="cursor-pointer">
              <input type="checkbox" name="days" value={i} className="peer sr-only" />
              <span className="inline-block rounded-full border border-gray-300 px-3 py-1 text-sm text-gray-800 peer-checked:border-blue-600 peer-checked:bg-blue-600 peer-checked:text-white peer-focus-visible:ring-2 peer-focus-visible:ring-blue-300">
                {day}
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      {state.error && <p className="text-sm text-red-600">{state.error}</p>}
      <div className="flex gap-2">
        <button type="submit" disabled={pending} className={primaryButton}>
          צור תוכנית
        </button>
        <button type="button" onClick={() => setOpen(false)} className={secondaryButton}>
          ביטול
        </button>
      </div>
    </form>
  );
}
