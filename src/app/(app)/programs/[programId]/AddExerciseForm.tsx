"use client";

import { useActionState, useMemo, useState } from "react";
import { input, label, primaryButton, secondaryButton } from "@/components/forms";
import { EXERCISE_BANK, EXERCISE_GROUPS, guessGroup } from "@/lib/exerciseBank";
import { addExercise, type FormState } from "../../actions";

export type CustomExercise = { group: string; name: string };

/**
 * "הוסף תרגיל": a name from the exercise bank or a new name, sets, reps (a
 * number or a range) and notes. A new name is saved to the coach's bank: before
 * adding, the coach picks its group (a guess is already chosen).
 */
export function AddExerciseForm({
  programId,
  partId,
  customExercises,
}: {
  programId: string;
  partId: string;
  customExercises: CustomExercise[];
}) {
  const [open, setOpen] = useState(false);
  const [bankOpen, setBankOpen] = useState(false);
  const [name, setName] = useState("");
  // The group question for a name that is not in the bank.
  const [group, setGroup] = useState<string | null>(null);
  // Reps and the range end are kept here so the range end starts above the reps.
  const [reps, setReps] = useState("10");
  const [repsMax, setRepsMax] = useState("");
  const [state, action, pending] = useActionState<FormState, FormData>(async (prev, formData) => {
    const result = await addExercise(programId, partId, prev, formData);
    if (!result.error) {
      setOpen(false);
      setName("");
      setGroup(null);
      setReps("10");
      setRepsMax("");
    } else {
      setReps(result.values?.reps ?? "10");
      setRepsMax(result.values?.repsMax ?? "");
    }
    return result;
  }, {});

  const inBank = (n: string) =>
    EXERCISE_BANK.some((g) => g.exercises.includes(n)) || customExercises.some((e) => e.name === n);

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className={primaryButton}>
        הוסף תרגיל
      </button>
    );
  }
  const values = state.values;
  return (
    <form
      action={action}
      onSubmit={(e) => {
        const trimmed = name.trim();
        if (trimmed && !inBank(trimmed) && group === null) {
          e.preventDefault();
          setGroup(guessGroup(trimmed));
        }
      }}
      className="space-y-4 rounded-xl border border-gray-200 bg-white p-5"
    >
      <h2 className="font-semibold text-gray-900">הוסף תרגיל</h2>
      <div>
        <span className={label}>שם התרגיל</span>
        <div className="flex gap-2">
          <input
            name="name"
            required
            maxLength={100}
            placeholder="בחר מהבנק או הקלד שם"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setGroup(null);
            }}
            className={input}
          />
          <button type="button" onClick={() => setBankOpen(true)} className={`${secondaryButton} shrink-0 px-3`}>
            בנק תרגילים
          </button>
        </div>
      </div>
      <div className="flex gap-3">
        <label className="block flex-1">
          <span className={label}>סטים</span>
          <input name="sets" type="number" inputMode="numeric" min={1} max={50} defaultValue={values?.sets ?? 3} className={`${input} text-center`} />
        </label>
        <label className="block flex-1">
          <span className={label}>חזרות</span>
          <input
            name="reps"
            type="number"
            inputMode="numeric"
            min={1}
            max={1000}
            value={reps}
            onChange={(e) => {
              setReps(e.target.value);
              // A range end that is no longer above the reps is cleared.
              if (repsMax && Number(repsMax) <= Number(e.target.value)) setRepsMax("");
            }}
            className={`${input} text-center`}
          />
        </label>
        <label className="block flex-1">
          <span className={label}>עד (לטווח)</span>
          <input
            name="repsMax"
            type="number"
            inputMode="numeric"
            min={repsMin(reps)}
            max={1000}
            value={repsMax}
            onChange={(e) => setRepsMax(e.target.value)}
            className={`${input} text-center`}
          />
        </label>
      </div>
      <label className="block">
        <span className={label}>הערות</span>
        <input name="notes" maxLength={1000} defaultValue={values?.notes} className={input} />
      </label>
      {group !== null && (
        <fieldset className="rounded-lg bg-blue-50 p-3">
          <legend className="sr-only">קבוצת התרגיל</legend>
          <p className="mb-2 text-sm font-medium text-blue-900">תרגיל חדש. לאיזו קבוצה לשמור אותו בבנק?</p>
          <div className="flex flex-wrap gap-2">
            {EXERCISE_GROUPS.map((g) => (
              <button
                key={g}
                type="button"
                aria-pressed={g === group}
                onClick={() => setGroup(g)}
                className={`rounded-full border px-3 py-1 text-sm ${
                  g === group ? "border-blue-600 bg-blue-600 font-medium text-white" : "border-gray-300 bg-white text-gray-800"
                }`}
              >
                {g}
              </button>
            ))}
          </div>
          <input type="hidden" name="group" value={group} />
        </fieldset>
      )}
      {state.error && <p className="text-sm text-red-600">{state.error}</p>}
      <div className="flex gap-2">
        <button type="submit" disabled={pending} className={primaryButton}>
          הוסף
        </button>
        <button
          type="button"
          onClick={() => {
            setOpen(false);
            setGroup(null);
          }}
          className={secondaryButton}
        >
          ביטול
        </button>
      </div>
      {bankOpen && (
        <ExerciseBank
          customExercises={customExercises}
          onPick={(picked) => {
            setName(picked);
            setGroup(null);
            setBankOpen(false);
          }}
          onClose={() => setBankOpen(false)}
        />
      )}
    </form>
  );
}

/** The smallest range end: one above the reps (2 when the reps are empty). */
function repsMin(reps: string) {
  const n = Number(reps);
  return Number.isInteger(n) && n >= 1 ? n + 1 : 2;
}

/** The exercise bank over the page: grouped by muscle, with a search. */
function ExerciseBank({
  customExercises,
  onPick,
  onClose,
}: {
  customExercises: CustomExercise[];
  onPick: (name: string) => void;
  onClose: () => void;
}) {
  const [search, setSearch] = useState("");
  const groups = useMemo(() => {
    const q = search.trim();
    // The coach's own exercises at the end of their group.
    const all = EXERCISE_BANK.map(({ group, exercises }) => ({
      group,
      exercises: [...exercises, ...customExercises.filter((e) => e.group === group).map((e) => e.name)],
    }));
    return all
      .map(({ group, exercises }) => ({ group, exercises: q ? exercises.filter((e) => e.includes(q)) : exercises }))
      .filter((g) => g.exercises.length > 0);
  }, [search, customExercises]);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 md:items-center" onClick={onClose}>
      <div
        role="dialog"
        aria-label="בנק תרגילים"
        className="flex max-h-[85vh] w-full max-w-lg flex-col rounded-t-2xl bg-white p-5 md:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-3 flex items-center">
          <h2 className="flex-1 font-semibold text-gray-900">בנק תרגילים</h2>
          <button type="button" onClick={onClose} aria-label="סגירה" className="px-2 text-xl text-gray-500">
            ✕
          </button>
        </div>
        <input
          type="search"
          placeholder="חפש תרגיל..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className={`${input} mb-3`}
        />
        <div className="-mx-5 overflow-y-auto px-5">
          {groups.length === 0 && <p className="py-6 text-center text-sm text-gray-400">לא נמצאו תרגילים</p>}
          {groups.map((g) => (
            <div key={g.group} className="mb-3">
              <h3 className="sticky top-0 bg-blue-50 px-3 py-1 text-sm font-semibold text-blue-800">{g.group}</h3>
              <ul className="divide-y divide-gray-100">
                {g.exercises.map((e) => (
                  <li key={e}>
                    <button type="button" onClick={() => onPick(e)} className="w-full px-3 py-2.5 text-start text-gray-900 hover:bg-gray-50">
                      {e}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
