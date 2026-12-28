"use client";

import type { MethodKind } from "@prisma/client";
import { useActionState, useMemo, useState } from "react";
import { input, label, primaryButton, secondaryButton } from "@/components/forms";
import { EXERCISE_BANK, EXERCISE_GROUPS, guessGroup, isBankName, matchesSearch, MIN_SEARCH } from "@/lib/exerciseBank";
import { countingByName, countingText, exerciseCounting, inSeconds, type Counting, type SavedCounting } from "@/lib/counting";
import { addExercise, type FormState } from "../../actions";
import { CountingChoice } from "./CountingButton";

export type CustomExercise = { group: string; name: string } & SavedCounting;

/**
 * "הוסף תרגיל": a name from the exercise bank or a new name, sets, reps (a
 * number or a range) and notes. From the second letter typed, matching
 * exercises are suggested under the name (by their English or hidden Hebrew
 * name). A new name is saved to the coach's bank: before adding, the coach
 * picks its group (a guess is already chosen).
 *
 * How it is counted (reps, seconds, weight, x+x) comes with the exercise and is
 * only shown, with a button to change it.
 *
 * In a work method ("+ תרגיל לשיטה") there are no sets (the rounds decide),
 * and in a method by time no reps either.
 */
export function AddExerciseForm({
  programId,
  partId,
  customExercises,
  method,
}: {
  programId: string;
  partId: string;
  customExercises: CustomExercise[];
  method?: { id: string; kind: MethodKind };
}) {
  const [open, setOpen] = useState(false);
  const [bankOpen, setBankOpen] = useState(false);
  const [name, setName] = useState("");
  // The suggestions under the name: shown while typing, hidden after a pick.
  const [suggestOpen, setSuggestOpen] = useState(false);
  // The group question for a name that is not in the bank.
  const [group, setGroup] = useState<string | null>(null);
  // Reps (or seconds) and the range end are kept here so the range end starts
  // above the reps. Null: the usual number, 10 reps or 30 seconds.
  const [typedReps, setReps] = useState<string | null>(null);
  const [repsMax, setRepsMax] = useState("");
  // How it is counted is decided by the exercise. "שינוי" lets the coach change it.
  const [chosen, setChosen] = useState<Counting | null>(null);
  const [choosing, setChoosing] = useState(false);
  const custom = customExercises.find((e) => e.name === name.trim());
  const counting = chosen ?? (custom ? exerciseCounting(custom) : countingByName(name));
  const byTime = method?.kind === "TIME";
  const unit = inSeconds(counting.count) ? "שניות" : "חזרות";
  const reps = typedReps ?? (inSeconds(counting.count) ? "30" : "10");
  // Another name starts again from what that exercise says.
  const changeName = (n: string) => {
    setName(n);
    setGroup(null);
    setChosen(null);
    setChoosing(false);
  };
  const [state, action, pending] = useActionState<FormState, FormData>(async (prev, formData) => {
    const result = await addExercise(programId, partId, prev, formData);
    if (!result.error) {
      setOpen(false);
      changeName("");
      setReps(null);
      setRepsMax("");
    } else {
      setReps(result.values?.reps || null);
      setRepsMax(result.values?.repsMax ?? "");
    }
    return result;
  }, {});

  const inBank = (n: string) => isBankName(n) || customExercises.some((e) => e.name === n);
  const suggestions = suggestExercises(name, customExercises);

  if (!open) {
    return method ? (
      <button type="button" onClick={() => setOpen(true)} className="py-2 text-sm font-medium text-blue-700">
        + תרגיל לשיטה
      </button>
    ) : (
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
      className={method ? "w-full space-y-4 py-3" : "w-full space-y-4 rounded-xl border border-gray-200 bg-white p-5"}
    >
      <h2 className="font-semibold text-gray-900">{method ? "תרגיל לשיטה" : "הוסף תרגיל"}</h2>
      {method && <input type="hidden" name="methodId" value={method.id} />}
      <div>
        <span className={label}>שם התרגיל</span>
        <div className="flex gap-2">
          <div className="relative min-w-0 flex-1">
            <input
              name="name"
              required
              maxLength={100}
              autoComplete="off"
              placeholder="הקלד שם או בחר מהבנק"
              value={name}
              onChange={(e) => {
                changeName(e.target.value);
                setSuggestOpen(true);
              }}
              onBlur={() => setSuggestOpen(false)}
              className={input}
            />
            {suggestOpen && suggestions.length > 0 && (
              <ul className="absolute inset-x-0 top-full z-20 mt-1 max-h-64 overflow-y-auto rounded-lg border border-gray-200 bg-white shadow-lg">
                {suggestions.map((n) => (
                  <li key={n}>
                    <button
                      type="button"
                      // Before the input's blur, so the pick is not lost.
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => {
                        changeName(n);
                        setSuggestOpen(false);
                      }}
                      className="w-full px-3 py-2.5 text-start text-gray-900 hover:bg-gray-50"
                    >
                      {n}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <button type="button" onClick={() => setBankOpen(true)} className={`${secondaryButton} shrink-0 px-3`}>
            בנק תרגילים
          </button>
        </div>
      </div>
      {name.trim() !== "" && (
        <div className="space-y-2">
          <p className="text-sm text-gray-600">
            סופרים: <span className="font-medium text-gray-900">{countingText(counting, byTime)}</span>{" "}
            <button type="button" aria-expanded={choosing} onClick={() => setChoosing(!choosing)} className="ps-2 font-medium text-blue-700">
              {choosing ? "סגירה" : "שינוי"}
            </button>
          </p>
          {choosing && <CountingChoice counting={counting} byTime={byTime} onChange={setChosen} />}
          {chosen && (
            <>
              <input type="hidden" name="count" value={chosen.count} />
              <input type="hidden" name="pairWeight" value={chosen.pairWeight ? "1" : "0"} />
              <input type="hidden" name="pairReps" value={chosen.pairReps ? "1" : "0"} />
            </>
          )}
        </div>
      )}
      {!byTime && (
        <div className="flex gap-3">
          {!method && (
            <label className="block flex-1">
              <span className={label}>סטים</span>
              <input name="sets" type="number" inputMode="numeric" min={1} max={50} defaultValue={values?.sets ?? 3} className={`${input} text-center`} />
            </label>
      )}
        <label className="block flex-1">
          <span className={label}>{unit}</span>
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
      )}
      <label className="block">
        <span className={label}>הערות</span>
        <textarea name="notes" rows={2} maxLength={1000} defaultValue={values?.notes} className={`${input} field-sizing-content`} />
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
            changeName(picked);
            setBankOpen(false);
          }}
          onClose={() => setBankOpen(false)}
        />
      )}
    </form>
  );
}

/** The most suggestions shown under the name. */
const MAX_SUGGESTIONS = 8;

/**
 * Bank and custom exercises that match what was typed, from the second letter.
 * Empty when the name is already exactly one of them.
 */
function suggestExercises(search: string, customExercises: CustomExercise[]): string[] {
  const q = search.trim();
  if (q.length < MIN_SEARCH) return [];
  const all = [
    ...EXERCISE_BANK.flatMap((g) => g.exercises.map((e) => ({ name: e.name, he: e.he as string | undefined }))),
    ...customExercises.map((e) => ({ name: e.name, he: undefined })),
  ];
  if (all.some((e) => e.name === q)) return [];
  return all.filter((e) => matchesSearch(q, [e.name, e.he])).slice(0, MAX_SUGGESTIONS).map((e) => e.name);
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
    // From the second letter, only matching exercises (by English or Hebrew name).
    const q = search.trim().length >= MIN_SEARCH ? search : "";
    // The coach's own exercises at the end of their group.
    const all = EXERCISE_BANK.map(({ group, exercises }) => ({
      group,
      exercises: [
        ...exercises.map((e) => ({ name: e.name, he: e.he as string | undefined })),
        ...customExercises.filter((e) => e.group === group).map((e) => ({ name: e.name, he: undefined })),
      ],
    }));
    return all
      .map(({ group, exercises }) => ({
        group,
        exercises: exercises.filter((e) => matchesSearch(q, [e.name, e.he])).map((e) => e.name),
      }))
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
