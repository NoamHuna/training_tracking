"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { daysInMonthOn, fromYMD, isYMD, toYMD } from "@/lib/dates";
import { prisma } from "@/lib/db";
import { EXERCISE_GROUPS, isBankName } from "@/lib/exerciseBank";
import type { MethodKind } from "@prisma/client";
import { methodLabel, parseTime, type MethodSettings } from "@/lib/methods";
import { partTitle } from "@/lib/parts";
import { getOwnedProgram, getOwnedSession, getOwnedTrainee, MAX_NAME, MAX_NOTES, nextPosition } from "@/lib/training";

export type FormState = { error?: string; values?: Record<string, string> };

function text(formData: FormData, key: string): string {
  return String(formData.get(key) ?? "").trim();
}

// ---- Trainees ----

export async function addTrainee(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const name = text(formData, "name");
  if (!name || name.length > MAX_NAME) return { error: "יש למלא שם.", values: { name } };
  await prisma.trainee.create({ data: { name, coachId: user.id } });
  revalidatePath("/");
  return {};
}

/** Deletes a trainee with all their programs and workouts. */
export async function deleteTrainee(traineeId: string): Promise<void> {
  const user = await requireUser();
  await prisma.trainee.deleteMany({ where: { id: traineeId, coachId: user.id } });
  revalidatePath("/");
}

// ---- Programs ----

export async function addProgram(traineeId: string, _prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const trainee = await getOwnedTrainee(traineeId, user.id);
  const name = text(formData, "name");
  const month = Number(text(formData, "month"));
  const year = Number(text(formData, "year"));
  const days = formData.getAll("days").map(Number);
  const values = { name, month: String(month), year: String(year) };
  if (!name || name.length > MAX_NAME) return { error: "יש למלא שם לתוכנית.", values };
  if (!Number.isInteger(month) || month < 1 || month > 12) return { error: "יש לבחור חודש.", values };
  if (!Number.isInteger(year) || year < 2000 || year > 2100) return { error: "השנה לא תקינה.", values };
  const weeklyDays = [...new Set(days)].filter((d) => Number.isInteger(d) && d >= 0 && d <= 5).sort();
  await prisma.program.create({
    data: {
      traineeId: trainee.id,
      name,
      month: `${year}-${String(month).padStart(2, "0")}`,
      weeklyDays,
      // Every program starts with one part.
      parts: { create: { position: 0 } },
    },
  });
  revalidatePath(`/trainees/${trainee.id}`);
  return {};
}

/** Deletes a program with its exercises and workouts. */
export async function deleteProgram(programId: string): Promise<void> {
  const user = await requireUser();
  const program = await getOwnedProgram(programId, user.id);
  await prisma.program.delete({ where: { id: program.id } });
  revalidatePath(`/trainees/${program.traineeId}`);
}

// ---- Exercises ----

export async function addExercise(
  programId: string,
  partId: string,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await requireUser();
  const program = await getOwnedProgram(programId, user.id);
  const part = program.parts.find((p) => p.id === partId);
  if (!part) return { error: "החלק לא נמצא." };
  // An exercise of a work method: its sets are the method's rounds.
  const methodId = text(formData, "methodId");
  const method = methodId ? program.methods.find((m) => m.id === methodId && m.partId === part.id) : null;
  if (methodId && !method) return { error: "שיטת העבודה לא נמצאה." };
  const name = text(formData, "name");
  const notes = text(formData, "notes");
  const group = text(formData, "group");
  const sets = parseInt(text(formData, "sets"), 10);
  const reps = parseInt(text(formData, "reps"), 10);
  const repsMax = parseInt(text(formData, "repsMax"), 10);
  const values = { name, notes, sets: text(formData, "sets"), reps: text(formData, "reps"), repsMax: text(formData, "repsMax") };
  if (!name || name.length > MAX_NAME) return { error: "יש למלא שם תרגיל.", values };
  if (notes.length > MAX_NOTES) return { error: "ההערות ארוכות מדי.", values };
  // As in the first version: an empty or invalid number becomes 3 sets / 10 reps.
  // In a work method by time there are no reps (0).
  const byTime = method?.kind === "TIME";
  const targetSets = method ? method.rounds : sets >= 1 && sets <= 50 ? sets : 3;
  const targetReps = byTime ? 0 : reps >= 1 && reps <= 1000 ? reps : 10;
  // "עד" is a range only when it is above "מ-" (the log offers every number between).
  if (!byTime && text(formData, "repsMax") && !(repsMax > targetReps && repsMax <= 1000)) {
    return { error: "בטווח חזרות, \"עד\" צריך להיות גדול מ-\"מ-\".", values };
  }
  const targetRepsMax = !byTime && repsMax > targetReps && repsMax <= 1000 ? repsMax : null;
  const isFirst = program.exercises.length === 0;
  const position = nextPosition(program);
  // A name that is not in the bank is saved to this coach's bank, in the group they chose.
  const inBank = isBankName(name);
  const saveToBank = !inBank && EXERCISE_GROUPS.includes(group);

  await prisma.$transaction(async (tx) => {
    await tx.exercise.create({
      data: {
        programId: program.id,
        partId: part.id,
        methodId: method?.id ?? null,
        name,
        targetSets,
        targetReps,
        targetRepsMax,
        notes: notes || null,
        position,
      },
    });
    if (saveToBank) {
      await tx.customExercise.upsert({
        where: { coachId_name: { coachId: user.id, name } },
        create: { coachId: user.id, name, group },
        update: { group },
      });
    }
    // With fixed training days, the first exercise creates a planned workout
    // for each of those days in the program's month.
    if (isFirst && program.weeklyDays.length > 0) {
      const existing = await tx.workoutSession.findMany({ where: { programId: program.id }, select: { scheduledDate: true } });
      const taken = new Set(existing.map((s) => toYMD(s.scheduledDate)));
      const dates = daysInMonthOn(program.month, program.weeklyDays).filter((d) => !taken.has(d));
      if (dates.length > 0) {
        await tx.workoutSession.createMany({
          data: dates.map((d) => ({ programId: program.id, scheduledDate: fromYMD(d), date: fromYMD(d), isLogged: false })),
        });
      }
    }
  });
  revalidatePath(`/programs/${program.id}`);
  return {};
}

export async function deleteExercise(programId: string, exerciseId: string): Promise<void> {
  const user = await requireUser();
  const program = await getOwnedProgram(programId, user.id);
  // Logged sets keep a copy of the name, so past workouts stay complete.
  await prisma.exercise.deleteMany({ where: { id: exerciseId, programId: program.id } });
  revalidatePath(`/programs/${program.id}`);
}

// ---- Work methods ----

const KINDS: MethodKind[] = ["TIME", "EMOM", "SUPERSET"];

/**
 * The settings of a work method from its form, or an error: rounds, and by the
 * kind, work and rest (seconds), every how long (minutes:seconds), or rest.
 */
function methodSettings(kind: MethodKind, formData: FormData): MethodSettings | { error: string } {
  const rounds = parseInt(text(formData, "rounds"), 10);
  if (!(rounds >= 1 && rounds <= 50)) return { error: "יש למלא מספר סבבים (1 עד 50)." };
  const seconds = (key: string) => {
    const t = text(formData, key);
    const n = Number(t);
    return t && Number.isInteger(n) && n >= 0 && n <= 3600 ? n : null;
  };
  if (kind === "TIME") {
    const workSeconds = seconds("work");
    const restSeconds = text(formData, "rest") ? seconds("rest") : 0;
    if (!workSeconds) return { error: "יש למלא שניות עבודה." };
    if (restSeconds === null) return { error: "שניות המנוחה לא תקינות." };
    return { kind, rounds, workSeconds, restSeconds, intervalSeconds: null };
  }
  if (kind === "EMOM") {
    const intervalSeconds = parseTime(text(formData, "interval"));
    if (!intervalSeconds || intervalSeconds > 3600) return { error: "יש למלא כל כמה זמן, למשל 1:30." };
    return { kind, rounds, workSeconds: null, restSeconds: null, intervalSeconds };
  }
  const restSeconds = text(formData, "rest") ? seconds("rest") : null;
  if (text(formData, "rest") && restSeconds === null) return { error: "שניות המנוחה לא תקינות." };
  return { kind, rounds, workSeconds: null, restSeconds, intervalSeconds: null };
}

/** "הוסף שיטת עבודה": a new work method at the end of a part. */
export async function addMethod(programId: string, partId: string, _prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const program = await getOwnedProgram(programId, user.id);
  const part = program.parts.find((p) => p.id === partId);
  if (!part) return { error: "החלק לא נמצא." };
  const kind = text(formData, "kind") as MethodKind;
  if (!KINDS.includes(kind)) return { error: "יש לבחור שיטת עבודה." };
  const settings = methodSettings(kind, formData);
  if ("error" in settings) return settings;
  await prisma.workMethod.create({
    data: { programId: program.id, partId: part.id, ...settings, position: nextPosition(program) },
  });
  revalidatePath(`/programs/${program.id}`);
  return {};
}

/** Changes a work method's times and rounds (its kind stays). */
export async function updateMethod(programId: string, methodId: string, _prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const program = await getOwnedProgram(programId, user.id);
  const method = program.methods.find((m) => m.id === methodId);
  if (!method) return { error: "שיטת העבודה לא נמצאה." };
  const settings = methodSettings(method.kind, formData);
  if ("error" in settings) return settings;
  await prisma.$transaction([
    prisma.workMethod.update({ where: { id: method.id }, data: settings }),
    // Its exercises' sets follow the rounds.
    prisma.exercise.updateMany({ where: { methodId: method.id }, data: { targetSets: settings.rounds } }),
  ]);
  revalidatePath(`/programs/${program.id}`);
  return {};
}

/** Deletes a work method with its exercises. Logged workouts keep their copy. */
export async function deleteMethod(programId: string, methodId: string): Promise<void> {
  const user = await requireUser();
  const program = await getOwnedProgram(programId, user.id);
  await prisma.workMethod.deleteMany({ where: { id: methodId, programId: program.id } });
  revalidatePath(`/programs/${program.id}`);
}

// ---- Parts ----

/** "+ הוסף חלק": a new part at the end of the program. */
export async function addPart(programId: string): Promise<void> {
  const user = await requireUser();
  const program = await getOwnedProgram(programId, user.id);
  const position = Math.max(-1, ...program.parts.map((p) => p.position)) + 1;
  await prisma.programPart.create({ data: { programId: program.id, position } });
  revalidatePath(`/programs/${program.id}`);
}

/** Renames a part. An empty name (or the name by order) goes back to "חלק ראשון" and so on. */
export async function renamePart(programId: string, partId: string, _prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const program = await getOwnedProgram(programId, user.id);
  const index = program.parts.findIndex((p) => p.id === partId);
  if (index < 0) return { error: "החלק לא נמצא." };
  const name = text(formData, "name");
  if (name.length > MAX_NAME) return { error: "השם ארוך מדי.", values: { name } };
  await prisma.programPart.update({
    where: { id: partId },
    data: { name: name && name !== partTitle(null, index) ? name : null },
  });
  revalidatePath(`/programs/${program.id}`);
  return {};
}

/** Deletes a part with its exercises. The last part of a program stays. */
export async function deletePart(programId: string, partId: string): Promise<void> {
  const user = await requireUser();
  const program = await getOwnedProgram(programId, user.id);
  if (program.parts.length <= 1) return;
  await prisma.programPart.deleteMany({ where: { id: partId, programId: program.id } });
  revalidatePath(`/programs/${program.id}`);
}

// ---- Workouts ----

export async function deleteSession(programId: string, sessionId: string): Promise<void> {
  const user = await requireUser();
  const program = await getOwnedProgram(programId, user.id);
  await prisma.workoutSession.deleteMany({ where: { id: sessionId, programId: program.id } });
  revalidatePath(`/programs/${program.id}`);
}

export type LoggedExercise = {
  exerciseId: string;
  note: string;
  // In a work method by time, seconds instead of reps.
  sets: { reps: number; seconds?: number; weight: number }[];
};

/**
 * Saves a logged workout: a planned one (sessionId) or a new one.
 * The exercise names are taken from the program, not from the browser.
 */
export async function logWorkout(
  programId: string,
  sessionId: string | null,
  input: { date: string; notes: string; exercises: LoggedExercise[] },
): Promise<{ error?: string }> {
  const user = await requireUser();
  const program = await getOwnedProgram(programId, user.id);
  const planned = sessionId ? await getOwnedSession(sessionId, user.id) : null;
  if (planned && planned.programId !== program.id) return { error: "האימון לא נמצא." };
  if (!isYMD(input.date)) return { error: "התאריך לא תקין. יש להזין DD/MM/YYYY." };
  const notes = input.notes.trim();
  if (notes.length > MAX_NOTES) return { error: "ההערות ארוכות מדי." };

  const byId = new Map(program.exercises.map((e) => [e.id, e]));
  // The part names are copied only when the program has more than one part.
  const partNames = new Map(program.parts.map((p, i) => [p.id, program.parts.length > 1 ? partTitle(p.name, i) : null]));
  const methods = new Map(program.methods.map((m) => [m.id, m]));
  const sets: {
    exerciseId: string;
    exerciseName: string;
    exerciseIndex: number;
    partName: string | null;
    setNumber: number;
    reps: number;
    seconds: number | null;
    weight: number;
    methodId: string | null;
    methodLabel: string | null;
  }[] = [];
  const exerciseNotes: { exerciseIndex: number; text: string }[] = [];
  let exerciseIndex = 0;
  for (const logged of input.exercises) {
    const exercise = byId.get(logged.exerciseId);
    if (!exercise || logged.sets.length === 0) continue;
    const partName = partNames.get(exercise.partId) ?? null;
    const method = exercise.methodId ? methods.get(exercise.methodId) : undefined;
    const byTime = method?.kind === "TIME";
    const whole = (n: number | undefined) => (Number.isFinite(n) ? Math.max(0, Math.min(10000, Math.round(n as number))) : 0);
    logged.sets.slice(0, 50).forEach((s, i) => {
      const weight = Number.isFinite(s.weight) ? Math.max(0, Math.min(10000, s.weight)) : 0;
      sets.push({
        exerciseId: exercise.id,
        exerciseName: exercise.name,
        exerciseIndex,
        partName,
        setNumber: i + 1,
        reps: byTime ? 0 : whole(s.reps),
        seconds: byTime ? whole(s.seconds) : null,
        weight,
        methodId: method?.id ?? null,
        methodLabel: method ? methodLabel(method) : null,
      });
    });
    const note = String(logged.note ?? "").trim().slice(0, MAX_NOTES);
    if (note) exerciseNotes.push({ exerciseIndex, text: note });
    exerciseIndex++;
  }

  const date = fromYMD(input.date);
  await prisma.$transaction(async (tx) => {
    const session = planned
      ? await tx.workoutSession.update({ where: { id: planned.id }, data: { date, isLogged: true, notes: notes || null } })
      : await tx.workoutSession.create({
          data: { programId: program.id, scheduledDate: date, date, isLogged: true, notes: notes || null },
        });
    await tx.setLog.deleteMany({ where: { sessionId: session.id } });
    await tx.setLog.createMany({ data: sets.map((s) => ({ ...s, sessionId: session.id })) });
    await tx.exerciseNote.deleteMany({ where: { sessionId: session.id } });
    await tx.exerciseNote.createMany({ data: exerciseNotes.map((n) => ({ ...n, sessionId: session.id })) });
  });
  revalidatePath(`/programs/${program.id}`);
  redirect(`/programs/${program.id}?tab=workouts`);
}

