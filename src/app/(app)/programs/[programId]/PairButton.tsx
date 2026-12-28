"use client";

import { useOptimistic, useState, useTransition } from "react";
import type { Pair } from "@/lib/pairs";
import { setExercisePair } from "../../actions";

/** Two buttons: x+x in the weight, and x+x in the reps (not in a method by time). */
export function PairPills({ pair, withReps, onChange }: { pair: Pair; withReps: boolean; onChange: (pair: Pair) => void }) {
  const pill = (title: string, on: boolean, next: Pair) => (
    <button
      type="button"
      aria-pressed={on}
      onClick={() => onChange(next)}
      className={`rounded-full border px-4 py-1.5 text-sm ${
        on ? "border-blue-600 bg-blue-600 font-medium text-white" : "border-gray-300 bg-white text-gray-800"
      }`}
    >
      {title}
    </button>
  );
  return (
    <div className="flex flex-wrap gap-2">
      {pill("משקל", pair.weight, { ...pair, weight: !pair.weight })}
      {withReps && pill("חזרות", pair.reps, { ...pair, reps: !pair.reps })}
    </div>
  );
}

/**
 * What an exercise of the program shows as x+x, next to its sets and reps; a
 * tap opens the buttons that change it, on a line of their own.
 */
export function PairButton({
  programId,
  exerciseId,
  pair,
  withReps,
}: {
  programId: string;
  exerciseId: string;
  pair: Pair;
  withReps: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [shown, setShown] = useOptimistic(pair);
  const [, startSaving] = useTransition();
  const on = [shown.weight && "משקל", withReps && shown.reps && "חזרות"].filter(Boolean).join(" וב");
  return (
    <>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className={`rounded px-2 py-0.5 text-sm ${on ? "bg-blue-50 font-medium text-blue-700" : "text-gray-400"}`}
      >
        x+x{on && ` ב${on}`} {open ? "▴" : "▾"}
      </button>
      {open && (
        <div className="w-full py-1">
          <PairPills
            pair={shown}
            withReps={withReps}
            onChange={(next) =>
              startSaving(async () => {
                setShown(next);
                await setExercisePair(programId, exerciseId, next);
              })
            }
          />
        </div>
      )}
    </>
  );
}
