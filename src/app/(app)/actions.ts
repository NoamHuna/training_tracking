"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { daysInMonthOn, fromYMD, isYMD, toYMD } from "@/lib/dates";
import { prisma } from "@/lib/db";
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

export async function addExercise(programId: string, _prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const program = await getOwnedProgram(programId, user.id);
  const name = text(formData, "name");
  const notes = text(formData, "notes");
  const sets = parseInt(text(formData, "sets"), 10);
  const reps = parseInt(text(formData, "reps"), 10);
  const values = { name, notes, sets: text(formData, "sets"), reps: text(formData, "reps") };
  if (!name || name.length > MAX_NAME) return { error: "יש למלא שם תרגיל.", values };
  if (notes.length > MAX_NOTES) return { error: "ההערות ארוכות מדי.", values };
  // As in the first version: an empty or invalid number becomes 3 sets / 10 reps.
  const targetSets = sets >= 1 && sets <= 50 ? sets : 3;
  const targetReps = reps >= 1 && reps <= 1000 ? reps : 10;
  const isFirst = program.exercises.length === 0;
  const position = isFirst ? 0 : program.exercises[program.exercises.length - 1].position + 1;

  await prisma.$transaction(async (tx) => {
    await tx.exercise.create({
      data: { programId: program.id, name, targetSets, targetReps, notes: notes || null, position },
    });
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

// ---- Workouts ----

export async function deleteSession(programId: string, sessionId: string): Promise<void> {
  const user = await requireUser();
  const program = await getOwnedProgram(programId, user.id);
  await prisma.workoutSession.deleteMany({ where: { id: sessionId, programId: program.id } });
  revalidatePath(`/programs/${program.id}`);
}

export type LoggedExercise = { exerciseId: string; sets: { reps: number; weight: number }[] };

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
  const sets: { exerciseId: string; exerciseName: string; exerciseIndex: number; setNumber: number; reps: number; weight: number }[] = [];
  let exerciseIndex = 0;
  for (const logged of input.exercises) {
    const exercise = byId.get(logged.exerciseId);
    if (!exercise || logged.sets.length === 0) continue;
    logged.sets.slice(0, 50).forEach((s, i) => {
      const reps = Number.isFinite(s.reps) ? Math.max(0, Math.min(10000, Math.round(s.reps))) : 0;
      const weight = Number.isFinite(s.weight) ? Math.max(0, Math.min(10000, s.weight)) : 0;
      sets.push({ exerciseId: exercise.id, exerciseName: exercise.name, exerciseIndex, setNumber: i + 1, reps, weight });
    });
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
  });
  revalidatePath(`/programs/${program.id}`);
  redirect(`/programs/${program.id}?tab=workouts`);
}

