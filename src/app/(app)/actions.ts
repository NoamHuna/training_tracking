"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { daysInMonthOn, fromYMD, isYMD, toYMD } from "@/lib/dates";
import { prisma } from "@/lib/db";
import { EXERCISE_BANK, EXERCISE_GROUPS } from "@/lib/exerciseBank";
import { partTitle } from "@/lib/parts";
import { getOwnedProgram, getOwnedSession, getOwnedTrainee, MAX_NAME, MAX_NOTES } from "@/lib/training";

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
  const targetSets = sets >= 1 && sets <= 50 ? sets : 3;
  const targetReps = reps >= 1 && reps <= 1000 ? reps : 10;
  // "עד" is a range only when it is above "מ-" (the log offers every number between).
  if (text(formData, "repsMax") && !(repsMax > targetReps && repsMax <= 1000)) {
    return { error: "בטווח חזרות, \"עד\" צריך להיות גדול מ-\"מ-\".", values };
  }
  const targetRepsMax = repsMax > targetReps && repsMax <= 1000 ? repsMax : null;
  const isFirst = program.exercises.length === 0;
  const position = isFirst ? 0 : Math.max(...program.exercises.map((e) => e.position)) + 1;
  // A name that is not in the bank is saved to this coach's bank, in the group they chose.
  const inBank = EXERCISE_BANK.some((g) => g.exercises.includes(name));
  const saveToBank = !inBank && EXERCISE_GROUPS.includes(group);

  await prisma.$transaction(async (tx) => {
    await tx.exercise.create({
      data: { programId: program.id, partId: part.id, name, targetSets, targetReps, targetRepsMax, notes: notes || null, position },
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

export type LoggedExercise = { exerciseId: string; note: string; sets: { reps: number; weight: number }[] };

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
  const sets: {
    exerciseId: string;
    exerciseName: string;
    exerciseIndex: number;
    partName: string | null;
    setNumber: number;
    reps: number;
    weight: number;
  }[] = [];
  const exerciseNotes: { exerciseIndex: number; text: string }[] = [];
  let exerciseIndex = 0;
  for (const logged of input.exercises) {
    const exercise = byId.get(logged.exerciseId);
    if (!exercise || logged.sets.length === 0) continue;
    const partName = partNames.get(exercise.partId) ?? null;
    logged.sets.slice(0, 50).forEach((s, i) => {
      const reps = Number.isFinite(s.reps) ? Math.max(0, Math.min(10000, Math.round(s.reps))) : 0;
      const weight = Number.isFinite(s.weight) ? Math.max(0, Math.min(10000, s.weight)) : 0;
      sets.push({ exerciseId: exercise.id, exerciseName: exercise.name, exerciseIndex, partName, setNumber: i + 1, reps, weight });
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

