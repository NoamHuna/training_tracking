import { notFound, redirect } from "next/navigation";
import { PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { formatDMY, todayYMD, toYMD } from "@/lib/dates";
import { isTimeLabel, methodIcon, methodLabel } from "@/lib/methods";
import { exerciseCounting, inSeconds, loggedAmount, withWeight } from "@/lib/counting";
import { partTitle } from "@/lib/parts";
import { exerciseKey } from "@/lib/exerciseBank";
import { getTraineeHistory } from "@/lib/progress";
import { getCountings, getOwnedProgram, getOwnedSession } from "@/lib/training";
import { LogWorkoutForm, type FormExercise } from "./LogWorkoutForm";

// Logging a workout: a planned one (?session=...) or a new one ("+ אימון").
// With &edit=1, editing a workout that was already logged.
export default async function LogWorkoutPage({ params, searchParams }: PageProps<"/programs/[programId]/log">) {
  const { programId } = await params;
  const { session: sessionParam, edit } = await searchParams;
  const user = await requireUser();
  const program = await getOwnedProgram(programId, user.id);
  const session = typeof sessionParam === "string" ? await getOwnedSession(sessionParam, user.id) : null;
  if (session && session.programId !== program.id) notFound();
  if (session?.isLogged && edit !== "1") redirect(`/workouts/${session.id}`);
  const saved = session?.isLogged ? session : null;

  // "Last time": the latest workout of each exercise, shown in gray in its
  // fields. When editing, the latest one before the edited workout.
  const countings = await getCountings(user.id);
  const history = await getTraineeHistory(program.traineeId, countings);
  const lastOf = (name: string) => {
    const workouts = history.get(exerciseKey(name))?.workouts ?? [];
    if (!saved) return workouts.at(-1) ?? null;
    return workouts.findLast((w) => w.sessionId !== saved.id && w.date <= toYMD(saved.date)) ?? null;
  };

  const planned: FormExercise[] = program.exercises.map((e) => {
    // The part's title, only when the program has more than one part.
    const partIndex = program.parts.findIndex((p) => p.id === e.partId);
    const part = program.parts.length > 1 ? partTitle(program.parts[partIndex].name, partIndex) : null;
    // A work method: its title, and in a method by time the planned seconds.
    const m = e.methodId ? program.methods.find((x) => x.id === e.methodId) : undefined;
    const last = lastOf(e.name);
    const counting = exerciseCounting(e.name, countings);
    const checked = m?.kind === "TIME";
    const unit = inSeconds(counting.count) && !checked ? "seconds" : "reps";
    return {
      exerciseId: e.id,
      loggedIndex: null,
      name: e.name,
      part,
      method: m ? { id: m.id, label: `${methodIcon(m.kind)} ${methodLabel(m)}` } : null,
      seconds: checked ? (m.workSeconds ?? 0) : null,
      unit,
      counting,
      // A weight that was used last time is still asked for, unless the coach
      // decided that this exercise has none.
      weighted:
        withWeight(counting.count) || (!countings.has(exerciseKey(e.name)) && (last?.sets.some((s) => s.weight > 0) ?? false)),
      pair: { weight: counting.pairWeight, reps: counting.pairReps },
      sets: e.targetSets,
      reps: e.targetReps,
      repsMax: e.targetRepsMax,
      last: last && { date: last.date, sets: last.sets.map((s) => ({ ...s, amount: (unit === "seconds" ? s.seconds : s.reps) ?? 0 })) },
      logged: null,
      // Not in the workout that is edited; the coach can add it.
      left: saved !== null,
    };
  });

  let exercises = planned;
  if (saved) {
    // The exercises as they were logged, also ones no longer in the program.
    const notes = new Map(saved.exerciseNotes.map((n) => [n.exerciseIndex, n.text]));
    exercises = [];
    for (const index of new Set(saved.sets.map((s) => s.exerciseIndex))) {
      const sets = saved.sets.filter((s) => s.exerciseIndex === index);
      const first = sets[0];
      const counting = exerciseCounting(first.exerciseName, countings);
      const now = planned.find((e) => e.exerciseId === first.exerciseId);
      const inSecs = sets.some((s) => loggedAmount(s, counting).seconds !== null);
      // Rounds with ✓ in a work method by time; otherwise the seconds are typed.
      const checked = inSecs && first.methodId !== null && isTimeLabel(first.methodLabel);
      const amount = (s: (typeof sets)[number]) => s.seconds ?? s.reps;
      exercises.push({
        exerciseId: first.exerciseId,
        loggedIndex: index,
        name: first.exerciseName,
        part: first.partName,
        method: first.methodId ? { id: first.methodId, label: first.methodLabel ?? "" } : null,
        seconds: checked ? (now?.seconds ?? first.seconds ?? 0) : null,
        unit: inSecs && !checked ? "seconds" : "reps",
        counting,
        weighted: (now?.weighted ?? withWeight(counting.count)) || sets.some((s) => s.weight > 0),
        pair: { weight: first.pairWeight, reps: first.pairReps },
        sets: sets.length,
        reps: now?.reps ?? amount(first),
        repsMax: now?.repsMax ?? null,
        last: null,
        logged: { note: notes.get(index) ?? "", sets: sets.map((s) => ({ amount: amount(s), seconds: s.seconds, weight: s.weight })) },
        left: false,
      });
    }
    // The program's other exercises, each after the one that is before it in the program.
    planned.forEach((e, i) => {
      if (exercises.some((x) => x.exerciseId === e.exerciseId)) return;
      const before = i > 0 ? exercises.findLastIndex((x) => x.exerciseId === planned[i - 1].exerciseId) : -1;
      exercises.splice(before + 1, 0, e);
    });
  }

  return (
    <>
      <PageHeader
        title={saved ? "עריכת אימון" : "רישום אימון"}
        subtitle={program.name}
        back={
          saved
            ? { href: `/workouts/${saved.id}`, label: `אימון ${formatDMY(toYMD(saved.date))}` }
            : { href: `/programs/${program.id}?tab=workouts`, label: program.name }
        }
      />
      <LogWorkoutForm
        // Another workout starts from its own values.
        key={session?.id ?? "new"}
        programId={program.id}
        sessionId={session?.id ?? null}
        editing={saved !== null}
        initialDate={session ? toYMD(saved ? saved.date : session.scheduledDate) : todayYMD()}
        initialNotes={saved?.notes ?? ""}
        exercises={exercises}
      />
    </>
  );
}
