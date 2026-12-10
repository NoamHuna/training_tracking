"use client";

import { useActionState } from "react";
import { input, primaryButton } from "@/components/forms";
import { addTrainee, type FormState } from "./actions";

export function AddTraineeForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(addTrainee, {});
  return (
    <form action={action} className="space-y-2">
      <div className="flex gap-2">
        <input name="name" required maxLength={100} placeholder="שם המתאמן" defaultValue={state.values?.name} className={input} />
        <button type="submit" disabled={pending} className={`${primaryButton} shrink-0`}>
          הוסף
        </button>
      </div>
      {state.error && <p className="text-sm text-red-600">{state.error}</p>}
    </form>
  );
}
