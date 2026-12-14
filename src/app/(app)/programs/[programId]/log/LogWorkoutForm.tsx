"use client";

import { useState, useTransition } from "react";
import { input, primaryButton, secondaryButton } from "@/components/forms";
import { formatDMY, parseDMY } from "@/lib/dates";
import { logWorkout } from "../../../actions";

type Row = { reps: string; weight: string };
type ExerciseRows = {
  exerciseId: string;
  name: string;
  part: string | null;
  // A range of reps: the reps are chosen from a list of every number in it.
  range: number[] | null;
  note: string;
  sets: Row[];
};

// Typing a date on the number pad: the slashes are added automatically.
function maskDMY(text: string): string {
  const digits = text.replace(/\D/g, "").slice(0, 8);
  return [digits.slice(0, 2), digits.slice(2, 4), digits.slice(4)].filter(Boolean).join("/");
}

const cell = "w-full rounded-md border border-gray-300 bg-white px-2 py-1.5 text-center text-base focus:border-blue-500 focus:outline-none";

/**
 * A row for each set of each exercise, with reps and weight (kg), and a note
 * on each exercise. Starts from the planned sets and reps (the lowest number
 * of a range), with weight 0. Exercises are grouped by part when there are parts.
 */
export function LogWorkoutForm({
  programId,
  sessionId,
  initialDate,
  exercises,
}: {
  programId: string;
  sessionId: string | null;
  initialDate: string;
  exercises: { id: string; name: string; part: string | null; sets: number; reps: number; repsMax: number | null }[];
}) {
  const [rows, setRows] = useState<ExerciseRows[]>(() =>
    exercises.map((e) => ({
      exerciseId: e.id,
      name: e.name,
      part: e.part,
      range: e.repsMax ? Array.from({ length: e.repsMax - e.reps + 1 }, (_, i) => e.reps + i) : null,
      note: "",
      sets: Array.from({ length: e.sets }, () => ({ reps: String(e.reps), weight: "" })),
    })),
  );
  const [date, setDate] = useState(initialDate);
  const [editingDate, setEditingDate] = useState(false);
  const [dateInput, setDateInput] = useState("");
  const [dateError, setDateError] = useState("");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState("");
  const [saving, startSaving] = useTransition();

  const updateSet = (ex: number, set: number, change: Partial<Row>) =>
    setRows((prev) =>
      prev.map((r, i) => (i !== ex ? r : { ...r, sets: r.sets.map((s, j) => (j !== set ? s : { ...s, ...change })) })),
    );

  // A new set copies the last one.
  const addSet = (ex: number) =>
    setRows((prev) =>
      prev.map((r, i) => (i !== ex ? r : { ...r, sets: [...r.sets, r.sets.at(-1) ?? { reps: "10", weight: "" }] })),
    );

  const updateNote = (ex: number, note: string) => setRows((prev) => prev.map((r, i) => (i !== ex ? r : { ...r, note })));

  const removeSet = (ex: number, set: number) =>
    setRows((prev) => prev.map((r, i) => (i !== ex ? r : { ...r, sets: r.sets.filter((_, j) => j !== set) })));

  const confirmDate = () => {
    const ymd = parseDMY(dateInput);
    if (!ymd) {
      setDateError("תאריך לא תקין. יש להזין DD/MM/YYYY.");
      return;
    }
    setDate(ymd);
    setDateError("");
    setEditingDate(false);
  };

  const save = () =>
    startSaving(async () => {
      setError("");
      const result = await logWorkout(programId, sessionId, {
        date,
        notes,
        exercises: rows.map((r) => ({
          exerciseId: r.exerciseId,
          note: r.note,
          sets: r.sets.map((s) => ({
            reps: parseInt(s.reps, 10) || 0,
            weight: parseFloat(s.weight.replace(",", ".")) || 0,
          })),
        })),
      });
      // On success the server moves on to the workouts list.
      if (result?.error) setError(result.error);
    });

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-gray-200 bg-white p-4">
        {!editingDate ? (
          <div className="flex items-center gap-3">
            <span className="flex-1 text-gray-900">
              תאריך אימון: <span className="font-medium">{formatDMY(date)}</span>
            </span>
            <button
              type="button"
              onClick={() => {
                setDateInput(formatDMY(date));
                setEditingDate(true);
              }}
              className="text-sm font-medium text-blue-700"
            >
              שנה
            </button>
          </div>
        ) : (
          <div className="space-y-2">
            <div className="flex gap-2">
              <input
                dir="ltr"
                inputMode="numeric"
                placeholder="DD/MM/YYYY"
                autoFocus
                value={dateInput}
                onChange={(e) => setDateInput(maskDMY(e.target.value))}
                className={`${input} text-center`}
              />
              <button type="button" onClick={confirmDate} className={`${primaryButton} shrink-0`}>
                אשר
              </button>
              <button type="button" onClick={() => setEditingDate(false)} className={`${secondaryButton} shrink-0`}>
                ביטול
              </button>
            </div>
            {dateError && <p className="text-sm text-red-600">{dateError}</p>}
          </div>
        )}
      </div>

      {rows.length === 0 && (
        <p className="rounded-xl border border-gray-200 bg-white p-6 text-center text-sm text-gray-400">אין תרגילים בתוכנית</p>
      )}

      {rows.map((r, ex) => (
        <div key={r.exerciseId} className="space-y-4">
          {r.part !== null && r.part !== rows[ex - 1]?.part && (
            <h2 className={`text-lg font-semibold text-blue-900 ${ex > 0 ? "border-t-2 border-blue-200 pt-4" : ""}`}>{r.part}</h2>
          )}
          <section className="rounded-xl border border-gray-200 bg-white p-4">
            <h2 className="mb-3 font-semibold text-gray-900">{r.name}</h2>
            <div className="grid grid-cols-[2.5rem_1fr_1fr_2rem] items-center gap-2 text-sm">
              <span className="text-center font-medium text-gray-500">סט</span>
              <span className="text-center font-medium text-gray-500">חזרות</span>
              <span className="text-center font-medium text-gray-500">משקל (ק&quot;ג)</span>
              <span />
              {r.sets.map((s, set) => (
                <div key={set} className="contents">
                  <span className="text-center font-bold text-blue-700">{set + 1}</span>
                  {r.range ? (
                    <select
                      aria-label={`חזרות, סט ${set + 1}`}
                      value={s.reps}
                      onChange={(e) => updateSet(ex, set, { reps: e.target.value })}
                      className={cell}
                    >
                      {r.range.map((n) => (
                        <option key={n} value={n}>
                          {n}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      inputMode="numeric"
                      aria-label={`חזרות, סט ${set + 1}`}
                      value={s.reps}
                      onChange={(e) => updateSet(ex, set, { reps: e.target.value.replace(/\D/g, "") })}
                      onFocus={(e) => e.target.select()}
                      className={cell}
                    />
                  )}
                  <input
                    inputMode="decimal"
                    aria-label={`משקל, סט ${set + 1}`}
                    placeholder="0"
                    value={s.weight}
                    onChange={(e) => updateSet(ex, set, { weight: e.target.value.replace(",", ".").replace(/[^\d.]/g, "") })}
                    onFocus={(e) => e.target.select()}
                    className={cell}
                  />
                  <button
                    type="button"
                    onClick={() => removeSet(ex, set)}
                    aria-label={`מחיקת סט ${set + 1}`}
                    className="text-center text-gray-400 hover:text-red-600"
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>
            <button type="button" onClick={() => addSet(ex)} className="mt-3 text-sm font-medium text-blue-700">
              + הוסף סט
            </button>
            <input
              aria-label={`הערה לתרגיל ${r.name}`}
              placeholder="הערה לתרגיל"
              maxLength={1000}
              value={r.note}
              onChange={(e) => updateNote(ex, e.target.value)}
              className={`${input} mt-3`}
            />
          </section>
        </div>
      ))}

      <label className="block rounded-xl border border-gray-200 bg-white p-4">
        <span className="mb-1 block text-sm font-medium text-blue-900">הערות לאימון</span>
        <textarea
          rows={3}
          maxLength={1000}
          placeholder="הערות"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          className={input}
        />
      </label>

      {error && <p className="text-sm text-red-600">{error}</p>}
      <button type="button" onClick={save} disabled={saving} className={`${primaryButton} w-full py-3 text-base`}>
        שמור אימון
      </button>
    </div>
  );
}
