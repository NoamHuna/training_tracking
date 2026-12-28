import { pairText } from "@/lib/pairs";

// The parts of a program's workout. A part without a name the coach typed is
// called by its order: "חלק ראשון", "חלק שני" and so on.

const ORDINALS = ["ראשון", "שני", "שלישי", "רביעי", "חמישי", "שישי", "שביעי", "שמיני", "תשיעי", "עשירי"];

export function partTitle(name: string | null, index: number): string {
  if (name) return name;
  return index < ORDINALS.length ? `חלק ${ORDINALS[index]}` : `חלק ${index + 1}`;
}

/**
 * "10 חזרות" or "8-12 חזרות". A plain hyphen keeps the range in reading order
 * inside Hebrew text (with a long dash the browser would show "12–8").
 */
export function repsText(reps: number, repsMax: number | null, pair = false): string {
  // Each side separately: "8+8 חזרות", or "8+8 עד 12+12 חזרות".
  if (pair) return `${pairText(reps, true)}${repsMax ? ` עד ${pairText(repsMax, true)}` : ""} חזרות`;
  return repsMax ? `${reps}-${repsMax} חזרות` : `${reps} חזרות`;
}
