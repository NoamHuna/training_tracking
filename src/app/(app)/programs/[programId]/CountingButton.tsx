"use client";

import { useOptimistic, useState, useTransition } from "react";
import { COUNT_KINDS, countingText, inSeconds, withWeight, type Counting } from "@/lib/counting";
import { setExerciseCounting } from "../../actions";

/**
 * How an exercise is counted (weight and reps, reps alone, seconds...), and
 * x+x for two weights and for each side separately. In a work method by time
 * (byTime) only the weight is a choice.
 */
export function CountingChoice({
  counting,
  byTime,
  onChange,
}: {
  counting: Counting;
  byTime: boolean;
  onChange: (counting: Counting) => void;
}) {
  const pill = (title: string, on: boolean, next: Counting) => (
    <button
      key={title}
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
  const weight = withWeight(counting.count);
  // Without a weight there are no two weights either.
  const withKind = (count: Counting["count"]): Counting => ({
    ...counting,
    count,
    pairWeight: counting.pairWeight && withWeight(count),
  });
  const seconds = inSeconds(counting.count);
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        {byTime
          ? [
              pill("עם משקל", weight, withKind(seconds ? "WEIGHT_SECONDS" : "WEIGHT_REPS")),
              pill("בלי משקל", !weight, withKind(seconds ? "SECONDS" : "REPS")),
            ]
          : COUNT_KINDS.map((k) => pill(k.title, k.kind === counting.count, withKind(k.kind)))}
      </div>
      <div className="flex flex-wrap gap-2">
        {weight && pill("שתי משקולות: 10+10", counting.pairWeight, { ...counting, pairWeight: !counting.pairWeight })}
        {!byTime && pill("כל צד בנפרד: 8+8", counting.pairReps, { ...counting, pairReps: !counting.pairReps })}
      </div>
    </div>
  );
}

/**
 * How an exercise of the program is counted, next to its sets and reps; a tap
 * opens the buttons that change it, on a line of their own.
 */
export function CountingButton({
  programId,
  exerciseId,
  counting,
  byTime,
}: {
  programId: string;
  exerciseId: string;
  counting: Counting;
  byTime: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [shown, setShown] = useOptimistic(counting);
  const [, startSaving] = useTransition();
  return (
    <>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="rounded px-1 py-0.5 text-start text-sm text-gray-500"
      >
        {countingText(shown, byTime)} {open ? "▴" : "▾"}
      </button>
      {open && (
        <div className="w-full py-1">
          <CountingChoice
            counting={shown}
            byTime={byTime}
            onChange={(next) =>
              startSaving(async () => {
                setShown(next);
                await setExerciseCounting(programId, exerciseId, next);
              })
            }
          />
        </div>
      )}
    </>
  );
}
