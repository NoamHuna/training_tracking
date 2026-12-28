// How each exercise is counted, so the coach does not choose it: weight and
// reps, reps alone (burpees), seconds (a plank), or weight and seconds. And
// what is written as x+x: two dumbbells of 10 kg are 10+10, and 8 reps on each
// side are 8+8. The coach types one number, and only that number is saved.
import type { CountKind } from "@prisma/client";
import { EXERCISE_BANK } from "@/lib/exerciseBank";

export type Counting = { count: CountKind; pairWeight: boolean; pairReps: boolean };

/** The same, as saved: empty is what the exercise's name says. */
export type SavedCounting = { count: CountKind | null; pairWeight: boolean | null; pairReps: boolean | null };

export const COUNT_KINDS: { kind: CountKind; title: string }[] = [
  { kind: "WEIGHT_REPS", title: "חזרות ומשקל" },
  { kind: "REPS", title: "חזרות בלבד" },
  { kind: "SECONDS", title: "שניות" },
  { kind: "WEIGHT_SECONDS", title: "שניות ומשקל" },
];

export const inSeconds = (count: CountKind) => count === "SECONDS" || count === "WEIGHT_SECONDS";
export const withWeight = (count: CountKind) => count === "WEIGHT_REPS" || count === "WEIGHT_SECONDS";

const bankCounting = new Map(
  EXERCISE_BANK.flatMap((g) => g.exercises).flatMap((e) => {
    const counting: Counting = {
      count: e.count,
      pairWeight: e.pair === "weight" || e.pair === "both",
      pairReps: e.pair === "reps" || e.pair === "both",
    };
    // By the Hebrew name too: programs from before the English names have it.
    return [[e.name, counting] as const, [e.he, counting] as const];
  }),
);

/**
 * How an exercise is counted, by its name: from the bank, or for a name the
 * coach typed, a guess by its words ("Hold", "Push-Up", "2 Dumbbell").
 */
export function countingByName(name: string): Counting {
  const bank = bankCounting.get(name.trim());
  if (bank) return bank;
  const text = name.toLowerCase().replace(/[-–]/g, " ").replace(/\s+/g, " ");
  const pair = guessPair(text);
  // "L-Sit Pull-Up" is a pull-up, not a hold.
  const hold = !/\b(push|pull|chin) ups?\b/.test(text) && /\b(hold|plank|l sit|wall sit|dead hang|isometric)\b|פלאנק|החזק|תלייה|ישיבת קיר|סטטי/.test(text);
  const carry = /\b(carry|carries)\b|הליכת איכר|הליכת מלצר/.test(text);
  const loaded =
    pair.pairWeight ||
    /\b(weighted|barbell|dumb+ell?s?|kettlebells?|kb|db|plate|vest|ball|goblet)\b|מוט|דאמבל|קטלבל|כדור|עם משקל|תוספת משקל/.test(text);
  const bodyWeight =
    /\b(burpees?|(push|pull|chin|sit|muscle|v) ups?|crunch(es)?|dips?|jumps?|jumping|air squats?|pistols?|unders?|mountain climbers?|toes to bar|(leg|knee) raises?|body ?weight)\b|ברפי|שכיבות|שכיבת|מתח|כפיפות בטן|קפיצ|מקבילים|משקל גוף/.test(
      text,
    );
  const count: CountKind = carry ? "WEIGHT_SECONDS" : hold ? (loaded ? "WEIGHT_SECONDS" : "SECONDS") : bodyWeight && !loaded ? "REPS" : "WEIGHT_REPS";
  return { count, ...pair };
}

/** x+x by the words of a name the coach typed (lower case, without dashes). */
function guessPair(text: string): { pairWeight: boolean; pairReps: boolean } {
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
  return { pairWeight: two && !oneWeight, pairReps: eachSide };
}

/** How an exercise of a program is counted: what the coach chose, or else by its name. */
export function exerciseCounting(e: { name: string } & SavedCounting): Counting {
  const byName = countingByName(e.name);
  const count = e.count ?? byName.count;
  return { count, pairWeight: withWeight(count) && (e.pairWeight ?? byName.pairWeight), pairReps: e.pairReps ?? byName.pairReps };
}

/** What to save for a choice: only what is different from what the name says. */
export function savedCounting(name: string, chosen: Counting): SavedCounting {
  const byName = countingByName(name);
  return {
    count: chosen.count === byName.count ? null : chosen.count,
    pairWeight: chosen.pairWeight === byName.pairWeight ? null : chosen.pairWeight,
    pairReps: chosen.pairReps === byName.pairReps ? null : chosen.pairReps,
  };
}

/**
 * The seconds of a logged set, or null when reps were counted. Exercises such
 * as a plank were once logged in "reps"; that number is read as seconds.
 */
export function loggedSeconds(s: { exerciseName: string; reps: number; seconds: number | null }): number | null {
  if (s.seconds !== null) return s.seconds;
  return inSeconds(countingByName(s.exerciseName).count) ? s.reps : null;
}

/** In words, such as "חזרות ומשקל x+x" or "שניות · כל צד בנפרד". In a method by time only the weight is said. */
export function countingText(c: Counting, byTime = false): string {
  const weight = withWeight(c.count) ? (c.pairWeight ? "משקל x+x" : "משקל") : "";
  if (byTime) return weight ? `זמן ו${weight}` : "זמן";
  const amount = inSeconds(c.count) ? "שניות" : "חזרות";
  const text = weight ? `${amount} ו${weight}` : inSeconds(c.count) ? amount : `${amount} בלבד`;
  return c.pairReps ? `${text} · כל צד בנפרד` : text;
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
