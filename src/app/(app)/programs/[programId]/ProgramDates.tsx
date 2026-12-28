"use client";

import { useActionState, useState } from "react";
import { input, label, primaryButton, secondaryButton } from "@/components/forms";
import { addDays, daysInRangeOn, formatDMY, maskDMY, parseDMY } from "@/lib/dates";
import { updateProgramDates, type FormState } from "../../actions";

/**
 * "שינוי תאריכים": the program's first and last day, with buttons that move the
 * end by a week. Before saving it says how many planned workouts will be added
 * (by the fixed training days) or deleted.
 */
export function ProgramDates({
  programId,
  start,
  end,
  weeklyDays,
  taken,
  planned,
}: {
  programId: string;
  start: string;
  end: string;
  weeklyDays: number[];
  /** The planned day of every workout, and of those not logged yet. */
  taken: string[];
  planned: string[];
}) {
  const [open, setOpen] = useState(false);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [state, action, pending] = useActionState<FormState, FormData>(async (prev, formData) => {
    const result = await updateProgramDates(programId, prev, formData);
    if (!result.error) setOpen(false);
    return result;
  }, {});

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => {
          setFrom(formatDMY(start));
          setTo(formatDMY(end));
          setOpen(true);
        }}
        className="-mt-4 mb-4 block text-sm font-medium text-blue-700"
      >
        שינוי תאריכים
      </button>
    );
  }
  const newStart = parseDMY(from);
  const newEnd = parseDMY(to);
  const valid = newStart !== null && newEnd !== null && newStart <= newEnd && newEnd <= addDays(newStart, 400);
  const added = valid
    ? daysInRangeOn(newStart, newEnd, weeklyDays).filter((d) => (d < start || d > end) && !taken.includes(d)).length
    : 0;
  const removed = valid ? planned.filter((d) => d < newStart || d > newEnd).length : 0;
  const count = (n: number, one: string, many: string) => (n === 1 ? one : many.replace("#", String(n)));
  const dateField = (name: string, title: string, value: string, set: (v: string) => void) => (
    <label className="block flex-1">
      <span className={label}>{title}</span>
      <input
        name={name}
        dir="ltr"
        inputMode="numeric"
        placeholder="DD/MM/YYYY"
        value={value}
        onChange={(e) => set(maskDMY(e.target.value))}
        className={`${input} text-center`}
      />
    </label>
  );
  return (
    <form action={action} className="mb-6 space-y-4 rounded-xl border border-gray-200 bg-white p-5">
      <div className="flex gap-3">
        {dateField("start", "מתאריך", from, setFrom)}
        {dateField("end", "עד תאריך", to, setTo)}
      </div>
      <div className="flex gap-2">
        <button type="button" disabled={!newEnd} onClick={() => newEnd && setTo(formatDMY(addDays(newEnd, 7)))} className={`${secondaryButton} flex-1 px-3`}>
          עוד שבוע
        </button>
        <button type="button" disabled={!newEnd} onClick={() => newEnd && setTo(formatDMY(addDays(newEnd, -7)))} className={`${secondaryButton} flex-1 px-3`}>
          פחות שבוע
        </button>
      </div>
      {added > 0 && <p className="text-sm text-gray-600">{count(added, "יתווסף אימון מתוכנן אחד.", "יתווספו # אימונים מתוכננים.")}</p>}
      {removed > 0 && (
        <p className="text-sm text-red-700">{count(removed, "יימחק אימון מתוכנן אחד שלא בוצע.", "יימחקו # אימונים מתוכננים שלא בוצעו.")}</p>
      )}
      {state.error && <p className="text-sm text-red-600">{state.error}</p>}
      <div className="flex gap-2">
        <button type="submit" disabled={pending} className={primaryButton}>
          שמור
        </button>
        <button type="button" onClick={() => setOpen(false)} className={secondaryButton}>
          ביטול
        </button>
      </div>
    </form>
  );
}
