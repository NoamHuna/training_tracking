import { notFound, redirect } from "next/navigation";
import { PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { todayYMD, toYMD } from "@/lib/dates";
import { methodIcon, methodLabel } from "@/lib/methods";
import { partTitle } from "@/lib/parts";
import { exerciseKey, getTraineeHistory } from "@/lib/progress";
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

  // "Last time": the latest workout of each exercise, shown in gray in its fields.
  const history = await getTraineeHistory(program.traineeId);

  return (
    <>
      <PageHeader
        title="רישום אימון"
        subtitle={program.name}
        back={{ href: `/programs/${program.id}?tab=workouts`, label: program.name }}
      />
      <LogWorkoutForm
        programId={program.id}
        sessionId={sessionId}
        initialDate={date}
        exercises={program.exercises.map((e) => {
          // The part's title, only when the program has more than one part.
          const partIndex = program.parts.findIndex((p) => p.id === e.partId);
          const part = program.parts.length > 1 ? partTitle(program.parts[partIndex].name, partIndex) : null;
          // A work method: its title, and in a method by time the planned seconds.
          const m = e.methodId ? program.methods.find((x) => x.id === e.methodId) : undefined;
          const method = m
            ? {
                id: m.id,
                label: `${methodIcon(m.kind)} ${methodLabel(m)}`,
                seconds: m.kind === "TIME" ? (m.workSeconds ?? 0) : null,
              }
            : null;
          const last = history.get(exerciseKey(e.name))?.workouts.at(-1) ?? null;
          return {
            id: e.id,
            name: e.name,
            part,
            sets: e.targetSets,
            reps: e.targetReps,
            repsMax: e.targetRepsMax,
            method,
            last: last && { date: last.date, sets: last.sets },
          };
        })}
      />
    </>
  );
}
