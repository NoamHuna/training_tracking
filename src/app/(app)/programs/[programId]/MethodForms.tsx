"use client";

import type { MethodKind } from "@prisma/client";
import { useActionState, useState } from "react";
import { input, label, primaryButton, secondaryButton } from "@/components/forms";
import { formatTime, METHOD_KINDS, type MethodSettings } from "@/lib/methods";
import { addMethod, updateMethod, type FormState } from "../../actions";

/** The fields of a work method, by its kind. */
function MethodFields({ kind, values }: { kind: MethodKind; values?: Partial<MethodSettings> }) {
  const field = (name: string, title: string, value: string | number | null | undefined, numeric = true) => (
    <label className="block flex-1">
      <span className={label}>{title}</span>
      <input
        name={name}
        inputMode={numeric ? "numeric" : "text"}
        dir="ltr"
        defaultValue={value ?? ""}
        className={`${input} text-center`}
      />
    </label>
  );
  return (
    <div className="flex gap-3">
      {kind === "EMOM" && field("interval", "כל כמה זמן (דק׳:שנ׳)", values?.intervalSeconds ? formatTime(values.intervalSeconds) : "1:00", false)}
      {field("rounds", "סבבים", values?.rounds ?? 3)}
      {kind === "TIME" && field("work", "עבודה (שניות)", values?.workSeconds ?? 40)}
      {kind === "TIME" && field("rest", "מנוחה (שניות)", values?.restSeconds ?? 20)}
      {kind === "SUPERSET" && field("rest", "מנוחה בין סבבים (שניות)", values?.restSeconds)}
    </div>
  );
}

/**
 * "הוסף שיטת עבודה": a window from below with the kinds (by time, EMOM,
 * superset) and their fields. The exercises are added to it afterwards.
 */
export function AddMethodForm({ programId, partId }: { programId: string; partId: string }) {
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<MethodKind>("TIME");
  const [state, action, pending] = useActionState<FormState, FormData>(async (prev, formData) => {
    const result = await addMethod(programId, partId, prev, formData);
    if (!result.error) setOpen(false);
    return result;
  }, {});

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={secondaryButton}>
        הוסף שיטת עבודה
      </button>
      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 md:items-center" onClick={() => setOpen(false)}>
          <form
            action={action}
            role="dialog"
            aria-label="הוסף שיטת עבודה"
            className="max-h-[90vh] w-full max-w-lg space-y-4 overflow-y-auto rounded-t-2xl bg-white p-5 md:rounded-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center">
              <h2 className="flex-1 text-lg font-semibold text-gray-900">הוסף שיטת עבודה</h2>
              <button type="button" onClick={() => setOpen(false)} aria-label="סגירה" className="px-2 text-xl text-gray-500">
                ✕
              </button>
            </div>
            <div className="space-y-2">
              {METHOD_KINDS.map((k) => (
                <button
                  key={k.kind}
                  type="button"
                  aria-pressed={k.kind === kind}
                  onClick={() => setKind(k.kind)}
                  className={`flex w-full items-center gap-3 rounded-xl p-3 text-start ${
                    k.kind === kind ? "border-2 border-blue-600 bg-blue-50/40" : "border border-gray-300 bg-white"
                  }`}
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-xl text-blue-700">{k.icon}</span>
                  <span>
                    <span className="block font-semibold text-gray-900">{k.title}</span>
                    <span className="block text-sm text-gray-500">{k.description}</span>
                  </span>
                </button>
              ))}
            </div>
            <input type="hidden" name="kind" value={kind} />
            {/* A new key per kind, so each kind starts from its own defaults. */}
            <MethodFields key={kind} kind={kind} />
            {state.error && <p className="text-sm text-red-600">{state.error}</p>}
            <button type="submit" disabled={pending} className={`${primaryButton} w-full py-3`}>
              צור
            </button>
          </form>
        </div>
      )}
    </>
  );
}

/** "ערוך" on a work method: its rounds and times (the kind stays). */
export function EditMethod({ programId, method }: { programId: string; method: MethodSettings & { id: string } }) {
  const [editing, setEditing] = useState(false);
  const [state, action, pending] = useActionState<FormState, FormData>(async (prev, formData) => {
    const result = await updateMethod(programId, method.id, prev, formData);
    if (!result.error) setEditing(false);
    return result;
  }, {});

  if (!editing) {
    return (
      <button type="button" onClick={() => setEditing(true)} className="text-sm font-medium text-blue-700">
        ערוך
      </button>
    );
  }
  return (
    <form action={action} className="w-full space-y-3 rounded-lg bg-white p-3">
      <MethodFields kind={method.kind} values={method} />
      {state.error && <p className="text-sm text-red-600">{state.error}</p>}
      <div className="flex gap-2">
        <button type="submit" disabled={pending} className={primaryButton}>
          שמור
        </button>
        <button type="button" onClick={() => setEditing(false)} className={secondaryButton}>
          ביטול
        </button>
      </div>
    </form>
  );
}
