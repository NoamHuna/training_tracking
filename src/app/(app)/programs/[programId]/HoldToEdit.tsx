"use client";

import { useRef, useState, useTransition } from "react";
import { createPortal } from "react-dom";
import { primaryButton, secondaryButton } from "@/components/forms";
import { COUNT_KINDS, withWeight, type Counting } from "@/lib/counting";
import { setExerciseCounting } from "../../actions";

/** How long a press is a long press, and how far the finger may move in it. */
const HOLD_MS = 500;
const MOVE_PX = 10;

/**
 * An exercise that a long press (or a right click) opens for editing how it is
 * counted. A short tap does what it does without this; a scroll is not a press.
 */
export function HoldToEdit({
  name,
  counting,
  className = "",
  children,
}: {
  name: string;
  counting: Counting;
  className?: string;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const press = useRef<{ x: number; y: number; timer: number } | null>(null);
  // The click at the end of a long press is not a tap on the exercise.
  const held = useRef(false);
  const cancel = () => {
    if (press.current) window.clearTimeout(press.current.timer);
    press.current = null;
  };
  const edit = () => {
    cancel();
    held.current = true;
    setOpen(true);
  };
  return (
    <>
      <div
        className={`touch-manipulation select-none [-webkit-touch-callout:none] ${className}`}
        onPointerDown={(e) => {
          cancel();
          held.current = false;
          if (e.button === 0) press.current = { x: e.clientX, y: e.clientY, timer: window.setTimeout(edit, HOLD_MS) };
        }}
        onPointerMove={(e) => {
          const from = press.current;
          if (from && Math.hypot(e.clientX - from.x, e.clientY - from.y) > MOVE_PX) cancel();
        }}
        onPointerUp={cancel}
        onPointerCancel={cancel}
        onPointerLeave={cancel}
        onContextMenu={(e) => {
          e.preventDefault();
          edit();
        }}
        onClickCapture={(e) => {
          if (!held.current) return;
          held.current = false;
          e.preventDefault();
          e.stopPropagation();
        }}
      >
        {children}
      </div>
      {open && <CountingSheet name={name} counting={counting} onClose={() => setOpen(false)} />}
    </>
  );
}

/** How an exercise is counted, over the page: the kind, x+x, and "שמור". */
function CountingSheet({ name, counting, onClose }: { name: string; counting: Counting; onClose: () => void }) {
  const [chosen, setChosen] = useState(counting);
  const [saving, startSaving] = useTransition();
  // The finger of the long press is lifted over the sheet, and that may click
  // what is under it. Only a click that also began on the sheet counts (or one
  // from the keyboard, which has no detail).
  const pressed = useRef(false);
  const weight = withWeight(chosen.count);
  const pill = (title: string, on: boolean, next: Counting) => (
    <button
      key={title}
      type="button"
      aria-pressed={on}
      onClick={() => setChosen(next)}
      className={`rounded-full border px-4 py-1.5 text-sm ${
        on ? "border-blue-600 bg-blue-600 font-medium text-white" : "border-gray-300 bg-white text-gray-800"
      }`}
    >
      {title}
    </button>
  );
  // On the body, so the list or the form it was opened from does not cut it.
  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 md:items-center"
      onPointerDownCapture={() => {
        pressed.current = true;
      }}
      onClickCapture={(e) => {
        if (!pressed.current && e.detail > 0) e.stopPropagation();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div role="dialog" aria-label={`איך סופרים את ${name}`} className="w-full max-w-lg select-none space-y-4 rounded-t-2xl bg-white p-5 md:rounded-2xl">
        <div>
          <h2 className="font-semibold text-gray-900">{name}</h2>
          <p className="text-sm text-gray-500">איך סופרים את התרגיל? השינוי נשמר לתמיד, בכל התוכניות.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {COUNT_KINDS.map((k) =>
            // Without a weight there are no two weights either.
            pill(k.title, k.kind === chosen.count, {
              ...chosen,
              count: k.kind,
              pairWeight: chosen.pairWeight && withWeight(k.kind),
            }),
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          {weight && pill("שתי משקולות: 10+10", chosen.pairWeight, { ...chosen, pairWeight: !chosen.pairWeight })}
          {pill("כל צד בנפרד: 8+8", chosen.pairReps, { ...chosen, pairReps: !chosen.pairReps })}
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            disabled={saving}
            onClick={() =>
              startSaving(async () => {
                await setExerciseCounting(name, chosen);
                // Closes together with the page that shows the change.
                startSaving(onClose);
              })
            }
            className={primaryButton}
          >
            שמור
          </button>
          <button type="button" onClick={onClose} className={secondaryButton}>
            ביטול
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
