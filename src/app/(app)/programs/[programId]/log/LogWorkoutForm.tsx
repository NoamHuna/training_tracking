"use client";

import { useLayoutEffect, useRef, useState, useTransition } from "react";
import { TrashIcon } from "@/components/ConfirmRemove";
import { input, primaryButton, secondaryButton } from "@/components/forms";
import { formatDMY, maskDMY, parseDMY } from "@/lib/dates";
import { pairText, type Counting } from "@/lib/counting";
import { logWorkout } from "../../../actions";
import { HoldToEdit } from "../HoldToEdit";

// reps is the amount the coach types: reps, or seconds in an exercise counted
// in seconds. seconds is only for the rounds with ✓ in a method by time.
type Values = { reps: string; seconds: string; weight: string };
// What the coach typed, and in gray (the placeholder) what was done last time.
// A field that was not touched is saved with its gray value.
// done: in a method by time, the round is marked with ✓; only those are saved.
type Row = Values & { hint: Values; done: boolean };
type SavedSet = { amount: number; seconds: number | null; weight: number };

/** An exercise of the form, from the program or from the saved workout that is edited. */
export type FormExercise = {
  exerciseId: string | null;
  // Its place in the saved workout; null when it is not in it yet.
  loggedIndex: number | null;
  name: string;
  part: string | null;
  // A work method: its exercises stand together in a frame, each set is a round.
  method: { id: string; label: string } | null;
  // In a method by time, the planned seconds of a round (marked with ✓).
  seconds: number | null;
  // How the exercise is counted; a long press on its name changes it.
  counting: Counting;
  // What the coach types in each set, and whether there is a weight to type.
  unit: "reps" | "seconds";
  weighted: boolean;
  // Written as x+x; the coach types the number of one side.
  pair: { weight: boolean; reps: boolean };
  sets: number;
  reps: number;
  repsMax: number | null;
  // The latest logged workout of this exercise, for the gray values.
  last: { date: string; sets: SavedSet[] } | null;
  // What was logged, when a saved workout is edited.
  logged: { note: string; sets: SavedSet[] } | null;
  left: boolean;
};

type ExerciseRows = {
  exercise: FormExercise;
  // A range of reps: the reps are chosen from a list of every number in it.
  range: number[] | null;
  note: string;
  sets: Row[];
  // Left out of this workout (deleted by the coach, who can bring it back).
  left: boolean;
};

const EMPTY: Values = { reps: "", seconds: "", weight: "" };

// The gray values of a set: what was done in the same set last time (or in its
// last set, when there are more sets now), or else the plan, without a weight.
function hintFor(e: FormExercise, set: number): Values {
  const done = e.last?.sets[set] ?? e.last?.sets.at(-1);
  // Last time may have been by time (without reps), or the other way around.
  // A plain hyphen keeps the range in reading order (see amountText).
  const planned = e.repsMax ? `${e.reps}-${e.repsMax}` : String(e.reps);
  return {
    reps: done && done.amount > 0 ? String(done.amount) : planned,
    seconds: String(e.seconds ?? ""),
    weight: done && done.weight > 0 ? String(done.weight) : "",
  };
}

function rowsFor(e: FormExercise): ExerciseRows {
  const range = e.repsMax ? Array.from({ length: e.repsMax - e.reps + 1 }, (_, i) => e.reps + i) : null;
  const base = { exercise: e, range, left: e.left };
  if (e.logged) {
    return {
      ...base,
      note: e.logged.note,
      sets: e.logged.sets.map((s) => {
        const values = { reps: String(s.amount), seconds: String(s.seconds ?? ""), weight: s.weight > 0 ? String(s.weight) : "" };
        // Clearing the weight means no weight; cleared reps go back to what was saved.
        return { ...values, hint: { ...values, weight: "" }, done: s.seconds !== null };
      }),
    };
  }
  const count = Math.max(e.sets, e.last?.sets.length ?? 0);
  return {
    ...base,
    note: "",
    sets: Array.from({ length: count }, (_, i) => ({ ...EMPTY, hint: hintFor(e, i), done: false })),
  };
}

const UNIT = { reps: "חזרות", seconds: "שניות" };

/** What a row is saved with: what was typed, or else the gray value. A gray range is not a number to save. */
function resolved(s: Row): Values {
  return {
    reps: s.reps || (/^\d+$/.test(s.hint.reps) ? s.hint.reps : ""),
    seconds: s.seconds || s.hint.seconds,
    weight: s.weight || s.hint.weight,
  };
}

/** A typed or gray number as shown: "12", or "12+12" in x+x. A range (and an empty field) stays as it is. */
function shown(text: string, pair: boolean): string {
  const n = Number(text);
  return pair && text !== "" && Number.isFinite(n) ? pairText(n, true) : text;
}

const cell =
  "w-full rounded-md border border-gray-300 bg-white px-2 py-1.5 text-center text-base placeholder:text-gray-400 focus:border-blue-500 focus:outline-none";

/**
 * A number field. In x+x the coach types the number of one side, and when they
 * leave the field it shows as 12+12.
 */
function NumberField({
  value,
  hint,
  pair,
  onChange,
  ...props
}: {
  value: string;
  hint: string;
  pair: boolean;
  onChange: (text: string) => void;
  inputMode: "numeric" | "decimal";
  "aria-label": string;
  className: string;
}) {
  const [typing, setTyping] = useState(false);
  const ref = useRef<HTMLInputElement>(null);
  // Selected after the field went back from 12+12 to 12, so typing replaces it.
  useLayoutEffect(() => {
    if (typing) ref.current?.select();
  }, [typing]);
  return (
    <input
      ref={ref}
      {...props}
      value={typing ? value : shown(value, pair)}
      placeholder={shown(hint, pair)}
      onFocus={() => setTyping(true)}
      onBlur={() => setTyping(false)}
      onChange={(e) => onChange(e.target.value)}
    />
  );
}

/**
 * A row for each set of each exercise, with reps and weight (kg), and a note
 * on each exercise. The fields start empty, with last time's values in gray
 * (or the planned reps when the exercise was never logged). The gray values
 * are saved too: the coach types only what was different, and deletes a set or
 * an exercise that was not done. A gray range of reps is not saved; the reps
 * have to be chosen. In a method by time a round is marked with ✓ instead.
 * Exercises are grouped by part when there are parts, and the exercises of a
 * work method are framed together under its title.
 *
 * Editing a saved workout (editing) starts from what was logged. The program's
 * exercises that are not in it can be added.
 */
export function LogWorkoutForm({
  programId,
  sessionId,
  editing,
  initialDate,
  initialNotes,
  exercises,
}: {
  programId: string;
  sessionId: string | null;
  editing: boolean;
  initialDate: string;
  initialNotes: string;
  exercises: FormExercise[];
}) {
  const [typedRows, setRows] = useState<ExerciseRows[]>(() => exercises.map(rowsFor));
  // What was typed stays when the coach changes how an exercise is counted
  // here; only the unit, the weight field and x+x follow the change.
  const rows = typedRows.map((r) => {
    const now = exercises.find((e) => e.exerciseId === r.exercise.exerciseId && e.loggedIndex === r.exercise.loggedIndex);
    return now ? { ...r, exercise: { ...r.exercise, counting: now.counting, unit: now.unit, weighted: now.weighted, pair: now.pair } } : r;
  });
  const [date, setDate] = useState(initialDate);
  const [editingDate, setEditingDate] = useState(false);
  const [dateInput, setDateInput] = useState("");
  const [dateError, setDateError] = useState("");
  const [notes, setNotes] = useState(initialNotes);
  const [error, setError] = useState("");
  // Rows with a weight but no reps, marked in red after "שמור" ("exercise-set").
  const [incomplete, setIncomplete] = useState<Set<string>>(new Set());
  const [saving, startSaving] = useTransition();

  const updateSet = (ex: number, set: number, change: Partial<Row>) => {
    setIncomplete((prev) => {
      if (!prev.has(`${ex}-${set}`)) return prev;
      const next = new Set(prev);
      next.delete(`${ex}-${set}`);
      return next;
    });
    setRows((prev) =>
      prev.map((r, i) => (i !== ex ? r : { ...r, sets: r.sets.map((s, j) => (j !== set ? s : { ...s, ...change })) })),
    );
  };

  // A new set is empty. Its gray values are last time's same set, or else
  // what the set above it holds (typed or gray).
  const addSet = (ex: number) =>
    setRows((prev) =>
      prev.map((r, i) => {
        if (i !== ex) return r;
        const above = r.sets.at(-1);
        const hint =
          r.exercise.last?.sets[r.sets.length] || !above
            ? hintFor(r.exercise, r.sets.length)
            : {
                reps: above.reps || above.hint.reps,
                seconds: above.seconds || above.hint.seconds,
                weight: above.weight || above.hint.weight,
              };
        return { ...r, sets: [...r.sets, { ...EMPTY, hint, done: false }] };
      }),
    );

  // The trash button: the exercise is left out of this workout only.
  const setLeft = (ex: number, left: boolean) => {
    setIncomplete(new Set());
    setRows((prev) => prev.map((r, i) => (i !== ex ? r : { ...r, left })));
  };

  const updateNote = (ex: number, note: string) => setRows((prev) => prev.map((r, i) => (i !== ex ? r : { ...r, note })));

  // The red marks are cleared, since the rows below move up.
  const removeSet = (ex: number, set: number) => {
    setIncomplete(new Set());
    setRows((prev) => prev.map((r, i) => (i !== ex ? r : { ...r, sets: r.sets.filter((_, j) => j !== set) })));
  };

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

  const save = () => {
    setError("");
    setIncomplete(new Set());
    const present = rows.map((r, ex) => ({ ...r, ex })).filter((r) => !r.left);
    // A weight was typed, but the reps are still a gray range.
    const missing = present.flatMap((r) =>
      r.exercise.seconds !== null ? [] : r.sets.flatMap((s, set) => (r.exercise.weighted && s.weight && !resolved(s).reps ? [{ r, set }] : [])),
    );
    if (missing.length > 0) {
      const { r, set } = missing[0];
      setIncomplete(new Set(missing.map((m) => `${m.r.ex}-${m.set}`)));
      setError(`יש לבחור ${UNIT[r.exercise.unit]} ב${r.exercise.method ? "סבב" : "סט"} ${set + 1} של ${r.exercise.name}.`);
      return;
    }
    const done = present.map((r) => ({
      exercise: r.exercise,
      note: r.note,
      sets: r.sets.filter((s) => (r.exercise.seconds !== null ? s.done : resolved(s).reps !== "")).map(resolved),
    }));
    // A note is saved with its exercise's sets, so it would be lost without any.
    const lost = done.find((d) => d.sets.length === 0 && d.note.trim() !== "");
    if (lost) {
      setError(`כתבת הערה ל-${lost.exercise.name}, אבל לא נרשם בו אף ${lost.exercise.method ? "סבב" : "סט"}.`);
      return;
    }
    if (done.every((d) => d.sets.length === 0)) {
      setError("לא נרשם אף סט.");
      return;
    }
    startSaving(async () => {
      const result = await logWorkout(programId, sessionId, {
        date,
        notes,
        editing,
        exercises: done.map((d) => ({
          exerciseId: d.exercise.exerciseId,
          loggedIndex: d.exercise.loggedIndex,
          note: d.note,
          sets: d.sets.map((s) => ({
            reps: parseInt(s.reps, 10) || 0,
            seconds: parseInt(d.exercise.unit === "seconds" ? s.reps : s.seconds, 10) || 0,
            weight: (d.exercise.weighted && parseFloat(s.weight)) || 0,
          })),
        })),
      });
      // On success the server moves on to the workouts list, or to the edited workout.
      if (result?.error) setError(result.error);
    });
  };

  // The exercises of one work method stand together; any other exercise alone.
  const groups: { row: ExerciseRows; ex: number }[][] = [];
  rows.forEach((row, ex) => {
    const last = groups.at(-1);
    const method = row.exercise.method;
    if (method && last?.[0].row.exercise.method?.id === method.id) last.push({ row, ex });
    else groups.push([{ row, ex }]);
  });

  const exerciseSection = (r: ExerciseRows, ex: number) => {
    const e = r.exercise;
    const inMethod = e.method !== null;
    const byTime = e.seconds !== null;
    const frame = inMethod ? "py-3" : "rounded-xl border border-gray-200 bg-white p-4";
    if (r.left) {
      // Left out: one line, with a button that brings it back.
      return (
        <section key={ex} className={`${frame} flex items-center gap-3`}>
          <p className="min-w-0 flex-1 text-sm text-gray-500">
            <span className={e.left ? "" : "line-through"}>{e.name}</span> · {e.left ? "לא נרשם באימון הזה" : "נמחק מהאימון הזה"}
          </p>
          <button type="button" onClick={() => setLeft(ex, false)} className="shrink-0 text-sm font-medium text-blue-700">
            {e.left ? "הוסף" : "החזר"}
          </button>
        </section>
      );
    }
    return (
      <section key={ex} className={frame}>
        <div className="flex items-start gap-3">
          <HoldToEdit name={e.name} counting={e.counting} className="min-w-0 flex-1">
            <h2 className="font-semibold text-gray-900">{e.name}</h2>
          </HoldToEdit>
          <button
            type="button"
            onClick={() => setLeft(ex, true)}
            aria-label={`מחיקת ${e.name} מהאימון`}
            title="מחיקה מהאימון"
            className="shrink-0 rounded-md border border-blue-300 bg-white px-3 py-1 text-blue-800 hover:bg-blue-50"
          >
            <TrashIcon />
          </button>
        </div>
        {!e.logged && (
          <p className="text-sm text-gray-500">
            {e.last ? `בפעם הקודמת: ${formatDMY(e.last.date)}` : `עדיין לא נרשם${r.range ? `. יש לבחור ${UNIT[e.unit]} בכל ${inMethod ? "סבב" : "סט"}.` : ""}`}
          </p>
        )}
        <div
          className={`mt-3 grid items-center gap-2 text-sm ${
            e.weighted ? "grid-cols-[2.5rem_1fr_1fr_2rem]" : "grid-cols-[2.5rem_1fr_2rem]"
          }`}
        >
          <span className="text-center font-medium text-gray-500">{inMethod ? "סבב" : "סט"}</span>
          <span className="text-center font-medium text-gray-500">{byTime ? "בוצע" : UNIT[e.unit]}</span>
          {e.weighted && <span className="text-center font-medium text-gray-500">משקל (ק&quot;ג)</span>}
          <span />
          {r.sets.map((s, set) => {
            const cellClass = `${cell} ${incomplete.has(`${ex}-${set}`) ? "border-red-500" : ""}`;
            return (
              <div key={set} className="contents">
                <span className="text-center font-bold text-blue-700">{set + 1}</span>
                {byTime ? (
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={s.done}
                    aria-label={`בוצע, סבב ${set + 1}`}
                    onClick={() => updateSet(ex, set, { done: !s.done })}
                    className="flex items-center justify-center gap-2 py-0.5"
                  >
                    <span
                      className={`flex h-8 w-8 items-center justify-center rounded-lg border-2 text-lg font-bold ${
                        s.done ? "border-blue-600 bg-blue-600 text-white" : "border-gray-400 bg-white"
                      }`}
                    >
                      {s.done && "✓"}
                    </span>
                    {/* A round that was logged with other seconds than planned keeps them. */}
                    {resolved(s).seconds !== String(e.seconds) && <span className="text-gray-500">{resolved(s).seconds} שנ׳</span>}
                  </button>
                ) : r.range ? (
                  <select
                    aria-label={`${UNIT[e.unit]}, סט ${set + 1}`}
                    value={s.reps}
                    onChange={(ev) => updateSet(ex, set, { reps: ev.target.value })}
                    className={`${cellClass} ${s.reps ? "" : "text-gray-400"}`}
                  >
                    <option value="">{shown(s.hint.reps, e.pair.reps)}</option>
                    {/* Reps that were logged outside today's range stay in the list. */}
                    {(s.reps && !r.range.includes(Number(s.reps)) ? [Number(s.reps), ...r.range] : r.range).map((n) => (
                      <option key={n} value={n} className="text-gray-900">
                        {pairText(n, e.pair.reps)}
                      </option>
                    ))}
                  </select>
                ) : (
                  <NumberField
                    inputMode="numeric"
                    aria-label={`${UNIT[e.unit]}, סט ${set + 1}`}
                    value={s.reps}
                    hint={s.hint.reps}
                    pair={e.pair.reps}
                    onChange={(text) => updateSet(ex, set, { reps: text.replace(/\D/g, "") })}
                    className={cellClass}
                  />
                )}
                {e.weighted && (
                  <NumberField
                    inputMode="decimal"
                    aria-label={`משקל, סט ${set + 1}`}
                    value={s.weight}
                    hint={s.hint.weight}
                    pair={e.pair.weight}
                    // A weight typed in a round by time means the round was done.
                    onChange={(text) => {
                      const weight = text.replace(",", ".").replace(/[^\d.]/g, "");
                      updateSet(ex, set, weight && byTime ? { weight, done: true } : { weight });
                    }}
                    className={cellClass}
                  />
                )}
                <button
                  type="button"
                  onClick={() => removeSet(ex, set)}
                  aria-label={`מחיקת סט ${set + 1}`}
                  className="text-center text-gray-400 hover:text-red-600"
                >
                  ✕
                </button>
              </div>
            );
          })}
        </div>
        <button type="button" onClick={() => addSet(ex)} className="mt-3 text-sm font-medium text-blue-700">
          {inMethod ? "+ הוסף סבב" : "+ הוסף סט"}
        </button>
        <textarea
          aria-label={`הערה לתרגיל ${e.name}`}
          placeholder="הערה לתרגיל"
          rows={2}
          maxLength={1000}
          value={r.note}
          onChange={(ev) => updateNote(ex, ev.target.value)}
          className={`${input} field-sizing-content mt-3`}
        />
      </section>
    );
  };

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

      {rows.length > 0 && !editing && (
        <p className="text-sm text-gray-600">מה שבאפור נשמר כמו שהוא. משנים רק מה שהיה אחרת, ומוחקים מה שלא בוצע.</p>
      )}

      {groups.map((group) => {
        const first = group[0];
        const { part, method } = first.row.exercise;
        const partTitle =
          part !== null && part !== rows[first.ex - 1]?.exercise.part ? (
            <h2 className={`text-lg font-semibold text-blue-900 ${first.ex > 0 ? "border-t-2 border-blue-200 pt-4" : ""}`}>
              {part}
            </h2>
          ) : null;
        return (
          <div key={first.ex} className="space-y-4">
            {partTitle}
            {method ? (
              <div className="overflow-hidden rounded-xl border-2 border-blue-300 bg-white">
                <h2 className="bg-blue-50 px-4 py-2 font-semibold text-blue-900">{method.label}</h2>
                <div className="divide-y divide-gray-100 px-4 py-2">{group.map((g) => exerciseSection(g.row, g.ex))}</div>
              </div>
            ) : (
              exerciseSection(first.row, first.ex)
            )}
          </div>
        );
      })}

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
        {editing ? "שמור שינויים" : "שמור אימון"}
      </button>
    </div>
  );
}
