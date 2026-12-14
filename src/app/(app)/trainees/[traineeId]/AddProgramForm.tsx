"use client";

import { useActionState, useState } from "react";
import { input, label, primaryButton, secondaryButton } from "@/components/forms";
import { DAYS, MONTHS } from "@/lib/dates";
import { addProgram, type FormState } from "../../actions";

/** "תוכנית חדשה": opens a form with the program's name, month and year, and fixed training days. */
export function AddProgramForm({ traineeId, month, year }: { traineeId: string; month: number; year: number }) {
  const [open, setOpen] = useState(false);
  // The chosen training days: a tap on a day selects it (blue) or clears it.
  const [days, setDays] = useState<number[]>([]);
  const [state, action, pending] = useActionState<FormState, FormData>(async (prev, formData) => {
    const result = await addProgram(traineeId, prev, formData);
    if (!result.error) {
      setOpen(false);
      setDays([]);
    }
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
        <legend className={label}>ימי אימון קבועים</legend>
        <div className="flex flex-wrap gap-2">
          {DAYS.map((day, i) => {
            const selected = days.includes(i);
            return (
              <button
                key={day}
                type="button"
                aria-pressed={selected}
                onClick={() => setDays((prev) => (selected ? prev.filter((d) => d !== i) : [...prev, i]))}
                className={`rounded-full border px-4 py-1.5 text-sm ${
                  selected ? "border-blue-600 bg-blue-600 font-medium text-white" : "border-gray-300 bg-white text-gray-800"
                }`}
              >
                {day}
              </button>
            );
          })}
        </div>
        {days.map((d) => (
          <input key={d} type="hidden" name="days" value={d} />
        ))}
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
