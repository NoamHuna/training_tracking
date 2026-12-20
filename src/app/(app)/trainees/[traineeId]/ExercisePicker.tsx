"use client";

import { useRouter } from "next/navigation";
import { input } from "@/components/forms";

/** The exercise shown on the progress tab: choosing another opens its chart. */
export function ExercisePicker({ traineeId, names, value }: { traineeId: string; names: string[]; value: string }) {
  const router = useRouter();
  return (
    <select
      aria-label="תרגיל"
      dir="auto"
      value={value}
      onChange={(e) =>
        router.replace(`/trainees/${traineeId}?tab=progress&exercise=${encodeURIComponent(e.target.value)}`, { scroll: false })
      }
      className={input}
    >
      {names.map((n) => (
        <option key={n} value={n}>
          {n}
        </option>
      ))}
    </select>
  );
}
