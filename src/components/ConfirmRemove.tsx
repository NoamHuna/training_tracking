"use client";

import { useState } from "react";

const secondary = "rounded-md border border-blue-300 bg-white px-3 py-1 text-sm text-blue-800 hover:bg-blue-50";

export function TrashIcon() {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />
    </svg>
  );
}

/** A trash button that asks once more before removing: "מחיקה" or "ביטול". */
export function ConfirmRemove({ remove }: { remove: () => Promise<void> }) {
  const [open, setOpen] = useState(false);
  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} aria-label="מחיקה" title="מחיקה" className={secondary}>
        <TrashIcon />
      </button>
    );
  }
  return (
    <div className="flex gap-2">
      <form action={remove}>
        <button type="submit" className="rounded-md border border-red-300 bg-white px-3 py-1 text-sm font-medium text-red-700 hover:bg-red-50">
          מחיקה
        </button>
      </form>
      <button type="button" onClick={() => setOpen(false)} className={secondary}>
        ביטול
      </button>
    </div>
  );
}
