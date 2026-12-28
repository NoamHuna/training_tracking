// x+x: how the weight and the reps of an exercise are written when both hands
// or both sides work. Two dumbbells of 10 kg are 10+10, and 8 reps on each side
// are 8+8. The coach types one number, and only that number is saved.
import { EXERCISE_BANK } from "@/lib/exerciseBank";

export type Pair = { weight: boolean; reps: boolean };

const bankPairs = new Map(
  EXERCISE_BANK.flatMap((g) => g.exercises).flatMap((e) => {
    const pair: Pair = { weight: e.pair === "weight" || e.pair === "both", reps: e.pair === "reps" || e.pair === "both" };
    // By the Hebrew name too: programs from before the English names have it.
    return [[e.name, pair] as const, [e.he, pair] as const];
  }),
);

/**
 * What is shown as x+x in an exercise, by its name: from the bank, or for a
 * name the coach typed, a guess by its words ("2 Dumbbell", "Single-Arm").
 */
export function pairByName(name: string): Pair {
  const bank = bankPairs.get(name.trim());
  if (bank) return bank;
  const text = name.toLowerCase().replace(/[-–]/g, " ").replace(/\s+/g, " ");
  const oneHand = /\b(single|one|1) (arm|hand)|חד ידית|יד אחת/.test(text);
  // A dumbbell snatch is done with one, unless the name says two.
  const oneSnatch = /snatch|סנאץ/.test(text) && !/\b(2|two|double|dual)\b|דאמבלים|קטלבלים/.test(text);
  const oneWeight =
    oneHand || oneSnatch || /\b(single|one|1) (dumb+ell?|kettlebell?|db|kb)|\b(single|one|1) leg|goblet|גביע|רגל אחת/.test(text);
  // Two of them by a number or a plural, or a dumbbell without "one" (as in the bank).
  const two =
    /\b(2|two|double|dual) (dumb+ell?|kettlebell?|db|kb)|\bkettlebells|\bkbs\b|דאמבלים|קטלבלים|(2|שני|זוג) (דאמבל|קטלבל)/.test(text) ||
    /\bdumb+ell?|\bdbs?\b/.test(text);
  const eachSide =
    oneHand || (oneSnatch && two) || /\b(single|one|1) leg|alternat|lunge|split squat|bulgarian|step up|pistol|רגל אחת|לאנג|בולגרי|לסירוגין|כל צד/.test(text);
  return { weight: two && !oneWeight, reps: eachSide };
}

/** What is shown as x+x in an exercise of a program: what the coach chose, or else by its name. */
export function exercisePair(e: { name: string; pairWeight: boolean | null; pairReps: boolean | null }): Pair {
  const byName = pairByName(e.name);
  return { weight: e.pairWeight ?? byName.weight, reps: e.pairReps ?? byName.reps };
}

/** Up to two decimals, with thousands separators. */
const num = (n: number) => n.toLocaleString("en-US", { maximumFractionDigits: 2 });

/** "10+10" when written as x+x, or else "10". No weight is just "0". */
export function pairText(n: number, pair: boolean): string {
  return pair && n > 0 ? `${num(n)}+${num(n)}` : num(n);
}

/**
 * The volume of a set (reps × weight, kg). In x+x both sides are counted once:
 * 8 reps with 10+10 are 160, and so are 8+8 with 10+10 (each side did 8).
 */
export function setVolume(s: { reps: number; weight: number; pairWeight: boolean; pairReps: boolean }): number {
  return s.reps * s.weight * (s.pairWeight || s.pairReps ? 2 : 1);
}
