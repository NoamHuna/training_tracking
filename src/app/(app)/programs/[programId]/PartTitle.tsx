"use client";

import { useActionState, useState } from "react";
import { input, primaryButton, secondaryButton } from "@/components/forms";
import { renamePart, type FormState } from "../../actions";

/** A part's title. "ערוך" lets the coach type another name. */
export function PartTitle({ programId, partId, title }: { programId: string; partId: string; title: string }) {
  const [editing, setEditing] = useState(false);
  const [state, action, pending] = useActionState<FormState, FormData>(async (prev, formData) => {
    const result = await renamePart(programId, partId, prev, formData);
    if (!result.error) setEditing(false);
    return result;
  }, {});

  if (!editing) {
    return (
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <h2 className="min-w-0 break-words text-lg font-semibold text-blue-900">{title}</h2>
        <button type="button" onClick={() => setEditing(true)} className="text-sm font-medium text-blue-700">
          ערוך
        </button>
      </div>
    );
  }
  return (
    <form action={action} className="min-w-0 flex-1 space-y-2">
      <div className="flex gap-2">
        <input name="name" required maxLength={100} autoFocus defaultValue={title} aria-label="שם החלק" className={input} />
        <button type="submit" disabled={pending} className={`${primaryButton} shrink-0 px-3`}>
          שמור
        </button>
        <button type="button" onClick={() => setEditing(false)} className={`${secondaryButton} shrink-0 px-3`}>
          ביטול
        </button>
      </div>
      {state.error && <p className="text-sm text-red-600">{state.error}</p>}
    </form>
  );
}
