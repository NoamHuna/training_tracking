// Work methods: exercises done together in rounds. By time (work and rest in
// seconds, such as a plank 40/20), EMOM (a round starts every set time) and
// superset (the exercises one after another, then rest).
import type { MethodKind } from "@prisma/client";

export const METHOD_KINDS: { kind: MethodKind; title: string; icon: string; description: string }[] = [
  { kind: "TIME", title: "לפי זמן", icon: "⏱", description: "עבודה ומנוחה בשניות, למשל פלאנק 40/20" },
  { kind: "EMOM", title: "EMOM", icon: "⟳", description: "מתחילים סבב כל X זמן, תרגיל אחד או כמה" },
  { kind: "SUPERSET", title: "סופרסט", icon: "⇄", description: "2 תרגילים או יותר ברצף, ואז מנוחה" },
];

export type MethodSettings = {
  kind: MethodKind;
  rounds: number;
  workSeconds: number | null;
  restSeconds: number | null;
  intervalSeconds: number | null;
};

/** Seconds as "1:30" (minutes:seconds). */
export function formatTime(seconds: number): string {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

/**
 * "1:30" (minutes:seconds) or a plain number of minutes ("2") as seconds.
 * Null when it is not a time.
 */
export function parseTime(text: string): number | null {
  const t = text.trim();
  const m = /^(\d{1,3})(?::(\d{1,2}))?$/.exec(t);
  if (!m) return null;
  const minutes = Number(m[1]);
  const seconds = m[2] === undefined ? 0 : Number(m[2]);
  if (seconds >= 60) return null;
  return minutes * 60 + seconds;
}

/** The method's title line, such as "EMOM · כל 1:30 · 6 סבבים". */
export function methodLabel(m: MethodSettings): string {
  const kind = METHOD_KINDS.find((k) => k.kind === m.kind);
  const parts = [kind?.title ?? "", `${m.rounds} סבבים`];
  if (m.kind === "TIME") parts.push(`${m.workSeconds ?? 0}/${m.restSeconds ?? 0} שנ׳`);
  if (m.kind === "EMOM" && m.intervalSeconds) parts.splice(1, 0, `כל ${formatTime(m.intervalSeconds)}`);
  if (m.kind === "SUPERSET" && m.restSeconds) parts.push(`מנוחה ${m.restSeconds} שנ׳`);
  return parts.join(" · ");
}

/** The method's icon, such as "⏱". */
export function methodIcon(kind: MethodKind): string {
  return METHOD_KINDS.find((k) => k.kind === kind)?.icon ?? "";
}

/** Whether a logged work method was by time, from the title copied to the workout. */
export function isTimeLabel(label: string | null): boolean {
  return label !== null && label.startsWith(`${METHOD_KINDS[0].title} ·`);
}
