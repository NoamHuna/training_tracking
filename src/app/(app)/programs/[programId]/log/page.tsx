import { notFound, redirect } from "next/navigation";
import { PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { todayYMD, toYMD } from "@/lib/dates";
import { getOwnedProgram, getOwnedSession } from "@/lib/training";
import { LogWorkoutForm } from "./LogWorkoutForm";

// Logging a workout: a planned one (?session=...) or a new one ("+ אימון").
export default async function LogWorkoutPage({ params, searchParams }: PageProps<"/programs/[programId]/log">) {
  const { programId } = await params;
  const { session: sessionParam } = await searchParams;
  const user = await requireUser();
  const program = await getOwnedProgram(programId, user.id);

  let sessionId: string | null = null;
  let date = todayYMD();
  if (typeof sessionParam === "string") {
    const planned = await getOwnedSession(sessionParam, user.id);
    if (planned.programId !== program.id) notFound();
    if (planned.isLogged) redirect(`/workouts/${planned.id}`);
    sessionId = planned.id;
    date = toYMD(planned.scheduledDate);
  }

  return (
    <>
      <PageHeader title="רישום אימון" subtitle={program.name} back={{ href: `/programs/${program.id}?tab=workouts`, label: program.name }} />
      <LogWorkoutForm
        programId={program.id}
        sessionId={sessionId}
        initialDate={date}
        exercises={program.exercises.map((e) => ({ id: e.id, name: e.name, sets: e.targetSets, reps: e.targetReps }))}
      />
    </>
  );
}
