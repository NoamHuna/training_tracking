"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { daysInRangeOn, fromYMD, isYMD, monthRange, parseDMY, toYMD } from "@/lib/dates";
import { prisma } from "@/lib/db";
import { EXERCISE_GROUPS, isBankName } from "@/lib/exerciseBank";
import type { MethodKind, Prisma } from "@prisma/client";
import { methodLabel, parseTime, type MethodSettings } from "@/lib/methods";
import {
  COUNT_KINDS,
  exerciseCounting,
  inSeconds,
  loggedSeconds,
  savedCounting,
  type Counting,
  type SavedCounting,
} from "@/lib/counting";
import { partTitle } from "@/lib/parts";
import { getOwnedProgram, getOwnedSession, getOwnedTrainee, MAX_NAME, MAX_NOTES, nextPosition } from "@/lib/training";

export type FormState = { error?: string; values?: Record<string, string> };

function text(formData: FormData, key: string): string {
  // A line break in a form is sent as two characters; it is kept as one.
  return String(formData.get(key) ?? "").replace(/\r\n/g, "\n").trim();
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
  const programMonth = `${year}-${String(month).padStart(2, "0")}`;
  const { start, end } = monthRange(programMonth);
  await prisma.program.create({
    data: {
      traineeId: trainee.id,
      name,
      month: programMonth,
      startDate: fromYMD(start),
      endDate: fromYMD(end),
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

/** The longest program, in days (a bit over a year). */
const MAX_PROGRAM_DAYS = 400;

/**
 * Changes a program's first and last day. Days that were added get planned
 * workouts by the fixed training days; planned workouts outside the new dates
 * are deleted. A logged workout is never deleted.
 */
export async function updateProgramDates(programId: string, _prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const program = await getOwnedProgram(programId, user.id);
  const start = parseDMY(text(formData, "start"));
  const end = parseDMY(text(formData, "end"));
  if (!start || !end || start < "2000" || end > "2101") return { error: "תאריך לא תקין. יש להזין DD/MM/YYYY." };
  if (end < start) return { error: "תאריך הסיום צריך להיות אחרי תאריך ההתחלה." };
  if ((fromYMD(end).getTime() - fromYMD(start).getTime()) / 86_400_000 > MAX_PROGRAM_DAYS) {
    return { error: "תוכנית יכולה להימשך עד שנה." };
  }
  const oldStart = toYMD(program.startDate);
  const oldEnd = toYMD(program.endDate);
  // The month in the title stays as long as the program still touches it.
  const month = monthRange(program.month);
  const keepsMonth = start <= month.end && end >= month.start;
  await prisma.$transaction(async (tx) => {
    await tx.program.update({
      where: { id: program.id },
      data: { startDate: fromYMD(start), endDate: fromYMD(end), month: keepsMonth ? program.month : start.slice(0, 7) },
    });
    await tx.workoutSession.deleteMany({
      where: {
        programId: program.id,
        isLogged: false,
        OR: [{ scheduledDate: { lt: fromYMD(start) } }, { scheduledDate: { gt: fromYMD(end) } }],
      },
    });
    // Without exercises there are no planned workouts yet; the first exercise creates them.
    if (program.exercises.length > 0) {
      // Only the added days: a planned workout the coach deleted does not come back.
      await planWorkouts(
        tx,
        program.id,
        daysInRangeOn(start, end, program.weeklyDays).filter((d) => d < oldStart || d > oldEnd),
      );
    }
  });
  revalidatePath(`/programs/${program.id}`);
  revalidatePath(`/trainees/${program.traineeId}`);
  return {};
}

/** Creates a planned workout on each of the days that has none yet. */
async function planWorkouts(tx: Prisma.TransactionClient, programId: string, days: string[]): Promise<void> {
  const existing = await tx.workoutSession.findMany({ where: { programId }, select: { scheduledDate: true } });
  const taken = new Set(existing.map((s) => toYMD(s.scheduledDate)));
  const dates = days.filter((d) => !taken.has(d));
  if (dates.length === 0) return;
  await tx.workoutSession.createMany({
    data: dates.map((d) => ({ programId, scheduledDate: fromYMD(d), date: fromYMD(d), isLogged: false })),
  });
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
  // As in the first version: an empty or invalid number becomes 3 sets / 10 reps (or 30 seconds).
  // In a work method by time there are no reps (0).
  const byTime = method?.kind === "TIME";
  const targetSets = method ? method.rounds : sets >= 1 && sets <= 50 ? sets : 3;
  // How it is counted: what the coach changed in the form, or what the
  // exercise says (for their own exercise, as they last changed it).
  const chosen = chosenCounting({
    count: text(formData, "count"),
    pairWeight: text(formData, "pairWeight") === "1",
    pairReps: text(formData, "pairReps") === "1",
  });
  const custom = await prisma.customExercise.findUnique({ where: { coachId_name: { coachId: user.id, name } } });
  const counting: SavedCounting = chosen
    ? savedCounting(name, chosen)
    : { count: custom?.count ?? null, pairWeight: custom?.pairWeight ?? null, pairReps: custom?.pairReps ?? null };
  const usual = inSeconds(exerciseCounting({ name, ...counting }).count) ? 30 : 10;
  const targetReps = byTime ? 0 : reps >= 1 && reps <= 1000 ? reps : usual;
  // "עד" is a range only when it is above "מ-" (the log offers every number between).
  if (!byTime && text(formData, "repsMax") && !(repsMax > targetReps && repsMax <= 1000)) {
    return { error: "בטווח, \"עד\" צריך להיות גדול מ-\"מ-\".", values };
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
        ...counting,
        notes: notes || null,
        position,
      },
    });
    if (saveToBank) {
      await tx.customExercise.upsert({
        where: { coachId_name: { coachId: user.id, name } },
        create: { coachId: user.id, name, group, ...counting },
        update: { group, ...counting },
      });
    } else if (chosen && custom) {
      await tx.customExercise.update({ where: { id: custom.id }, data: counting });
    }
    // With fixed training days, the first exercise creates a planned workout
    // for each of those days between the program's dates.
    if (isFirst) {
      await planWorkouts(tx, program.id, daysInRangeOn(toYMD(program.startDate), toYMD(program.endDate), program.weeklyDays));
    }
  });
  revalidatePath(`/programs/${program.id}`);
  return {};
}

/** What the browser sent as the way to count an exercise, or null when it is not one. */
function chosenCounting(value: { count: string; pairWeight: boolean; pairReps: boolean }): Counting | null {
  const kind = COUNT_KINDS.find((k) => k.kind === value.count)?.kind;
  return kind ? { count: kind, pairWeight: value.pairWeight === true, pairReps: value.pairReps === true } : null;
}

/**
 * Changes how an exercise in the program is counted. For the coach's own
 * exercise it is remembered in their bank too. Logged workouts do not change.
 */
export async function setExerciseCounting(programId: string, exerciseId: string, counting: Counting): Promise<void> {
  const user = await requireUser();
  const program = await getOwnedProgram(programId, user.id);
  const exercise = program.exercises.find((e) => e.id === exerciseId);
  const chosen = chosenCounting(counting);
  if (!exercise || !chosen) return;
  const data = savedCounting(exercise.name, chosen);
  await prisma.$transaction([
    prisma.exercise.updateMany({ where: { id: exercise.id }, data }),
    prisma.customExercise.updateMany({ where: { coachId: user.id, name: exercise.name }, data }),
  ]);
  revalidatePath(`/programs/${program.id}`);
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
  // An exercise of the program, or, when a saved workout is edited, one that is
  // already logged in it (by its place there; it may no longer be in the program).
  exerciseId: string | null;
  loggedIndex: number | null;
  note: string;
  // Seconds instead of reps in a work method by time, or in an exercise counted in seconds.
  sets: { reps: number; seconds?: number; weight: number }[];
};

/** What is copied to every set of an exercise in a logged workout. */
type SetCopy = {
  exerciseId: string | null;
  exerciseName: string;
  partName: string | null;
  methodId: string | null;
  methodLabel: string | null;
  pairWeight: boolean;
  pairReps: boolean;
};

/**
 * Saves a logged workout: a planned one (sessionId), a new one, or an edit of
 * a saved one (editing). The exercise names are taken from the program or from
 * the saved workout, not from the browser.
 */
export async function logWorkout(
  programId: string,
  sessionId: string | null,
  input: { date: string; notes: string; exercises: LoggedExercise[]; editing: boolean },
): Promise<{ error?: string }> {
  const user = await requireUser();
  const program = await getOwnedProgram(programId, user.id);
  const saved = sessionId ? await getOwnedSession(sessionId, user.id) : null;
  if (saved && saved.programId !== program.id) return { error: "האימון לא נמצא." };
  const editing = saved !== null && saved.isLogged;
  // An old page of a planned workout that was saved since then.
  if (editing && !input.editing) return { error: "האימון הזה כבר נשמר. אפשר לערוך אותו בדף האימון." };
  if (!isYMD(input.date)) return { error: "התאריך לא תקין. יש להזין DD/MM/YYYY." };
  const notes = input.notes.trim();
  if (notes.length > MAX_NOTES) return { error: "ההערות ארוכות מדי." };

  const byId = new Map(program.exercises.map((e) => [e.id, e]));
  // The part names are copied only when the program has more than one part.
  const partNames = new Map(program.parts.map((p, i) => [p.id, program.parts.length > 1 ? partTitle(p.name, i) : null]));
  const methods = new Map(program.methods.map((m) => [m.id, m]));
  /** The copy to save, and whether its sets are in seconds. Null when there is no such exercise. */
  const copyOf = (logged: LoggedExercise): { copy: SetCopy; seconds: boolean } | null => {
    if (typeof logged.loggedIndex === "number") {
      // Already logged: everything it was saved with stays.
      const sets = editing ? saved.sets.filter((s) => s.exerciseIndex === logged.loggedIndex) : [];
      if (sets.length === 0) return null;
      const { exerciseId, exerciseName, partName, methodId, methodLabel, pairWeight, pairReps } = sets[0];
      return {
        copy: { exerciseId, exerciseName, partName, methodId, methodLabel, pairWeight, pairReps },
        seconds: sets.some((s) => loggedSeconds(s) !== null),
      };
    }
    const exercise = logged.exerciseId ? byId.get(logged.exerciseId) : undefined;
    if (!exercise) return null;
    const method = exercise.methodId ? methods.get(exercise.methodId) : undefined;
    const byTime = method?.kind === "TIME";
    const counting = exerciseCounting(exercise);
    return {
      copy: {
        exerciseId: exercise.id,
        exerciseName: exercise.name,
        partName: partNames.get(exercise.partId) ?? null,
        methodId: method?.id ?? null,
        methodLabel: method ? methodLabel(method) : null,
        pairWeight: counting.pairWeight,
        pairReps: counting.pairReps && !byTime,
      },
      seconds: byTime || inSeconds(counting.count),
    };
  };
  const sets: (SetCopy & { exerciseIndex: number; setNumber: number; reps: number; seconds: number | null; weight: number })[] = [];
  const exerciseNotes: { exerciseIndex: number; text: string }[] = [];
  let exerciseIndex = 0;
  for (const logged of input.exercises) {
    const found = copyOf(logged);
    if (!found || logged.sets.length === 0) continue;
    const { copy, seconds } = found;
    const whole = (n: number | undefined) => (Number.isFinite(n) ? Math.max(0, Math.min(10000, Math.round(n as number))) : 0);
    logged.sets.slice(0, 50).forEach((s, i) => {
      const weight = Number.isFinite(s.weight) ? Math.max(0, Math.min(10000, s.weight)) : 0;
      sets.push({
        ...copy,
        exerciseIndex,
        setNumber: i + 1,
        reps: seconds ? 0 : whole(s.reps),
        seconds: seconds ? whole(s.seconds) : null,
        weight,
      });
    });
    const note = String(logged.note ?? "").trim().slice(0, MAX_NOTES);
    if (note) exerciseNotes.push({ exerciseIndex, text: note });
    exerciseIndex++;
  }
  // An exercise deleted from the program while the page was open is skipped
  // above. When nothing is left, a saved workout must not be emptied.
  if (sets.length === 0) return { error: "לא נרשם אף סט." };

  const date = fromYMD(input.date);
  await prisma.$transaction(async (tx) => {
    const session = saved
      ? await tx.workoutSession.update({ where: { id: saved.id }, data: { date, isLogged: true, notes: notes || null } })
      : await tx.workoutSession.create({
          data: { programId: program.id, scheduledDate: date, date, isLogged: true, notes: notes || null },
        });
    await tx.setLog.deleteMany({ where: { sessionId: session.id } });
    await tx.setLog.createMany({ data: sets.map((s) => ({ ...s, sessionId: session.id })) });
    await tx.exerciseNote.deleteMany({ where: { sessionId: session.id } });
    await tx.exerciseNote.createMany({ data: exerciseNotes.map((n) => ({ ...n, sessionId: session.id })) });
  });
  revalidatePath(`/programs/${program.id}`);
  if (editing) {
    revalidatePath(`/workouts/${saved.id}`);
    redirect(`/workouts/${saved.id}`);
  }
  redirect(`/programs/${program.id}?tab=workouts`);
}

