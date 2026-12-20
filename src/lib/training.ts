import "server-only";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";

// Every read and change of trainees, programs and workouts goes through these
// lookups: they find the item only when it belongs to the signed-in coach.
// Anything else gets "not found", for admins too.

export async function getOwnedTrainee(traineeId: string, coachId: string) {
  const trainee = await prisma.trainee.findFirst({ where: { id: traineeId, coachId } });
  if (!trainee) notFound();
  return trainee;
}

export async function getOwnedProgram(programId: string, coachId: string) {
  const program = await prisma.program.findFirst({
    where: { id: programId, trainee: { coachId } },
    include: {
      trainee: true,
      parts: { orderBy: { position: "asc" } },
      exercises: { orderBy: { position: "asc" } },
      methods: { orderBy: { position: "asc" } },
    },
  });
  if (!program) notFound();
  // The exercises in workout order: by part, then by their order in the
  // program. The exercises of a work method stand together at the method's place.
  const partOrder = new Map(program.parts.map((p, i) => [p.id, i]));
  const methodPosition = new Map(program.methods.map((m) => [m.id, m.position]));
  const place = (e: (typeof program.exercises)[number]) => (e.methodId ? (methodPosition.get(e.methodId) ?? 0) : e.position);
  program.exercises.sort(
    (a, b) =>
      (partOrder.get(a.partId) ?? 0) - (partOrder.get(b.partId) ?? 0) || place(a) - place(b) || a.position - b.position,
  );
  return program;
}

export async function getOwnedSession(sessionId: string, coachId: string) {
  const session = await prisma.workoutSession.findFirst({
    where: { id: sessionId, program: { trainee: { coachId } } },
    include: {
      program: { include: { trainee: true } },
      sets: { orderBy: [{ exerciseIndex: "asc" }, { setNumber: "asc" }] },
      exerciseNotes: true,
    },
  });
  if (!session) notFound();
  return session;
}

/** The next free position in a program, after its exercises and work methods. */
export function nextPosition(program: { exercises: { position: number }[]; methods: { position: number }[] }): number {
  return Math.max(-1, ...program.exercises.map((e) => e.position), ...program.methods.map((m) => m.position)) + 1;
}

/** Limits on what a coach can type. */
export const MAX_NAME = 100;
export const MAX_NOTES = 1000;
