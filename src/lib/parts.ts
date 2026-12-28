import { inSeconds, pairText, type Counting } from "@/lib/counting";

// The parts of a program's workout. A part without a name the coach typed is
// called by its order: "חלק ראשון", "חלק שני" and so on.

const ORDINALS = ["ראשון", "שני", "שלישי", "רביעי", "חמישי", "שישי", "שביעי", "שמיני", "תשיעי", "עשירי"];

export function partTitle(name: string | null, index: number): string {
  if (name) return name;
  return index < ORDINALS.length ? `חלק ${ORDINALS[index]}` : `חלק ${index + 1}`;
}

/**
 * "10 חזרות", "8-12 חזרות" or "20-30 שניות". A plain hyphen keeps the range in
 * reading order inside Hebrew text (with a long dash the browser would show
 * "12–8"). Each side separately: "8+8 חזרות", or "8+8 עד 12+12 חזרות".
 */
export function amountText(amount: number, max: number | null, counting: Counting): string {
  const unit = inSeconds(counting.count) ? "שניות" : "חזרות";
  if (counting.pairReps) return `${pairText(amount, true)}${max ? ` עד ${pairText(max, true)}` : ""} ${unit}`;
  return `${max ? `${amount}-${max}` : amount} ${unit}`;
}
