import Link from "next/link";
import { notFound } from "next/navigation";
import { secondaryButton } from "@/components/forms";
import { Card, PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { formatDMY, toYMD } from "@/lib/dates";
import { exerciseCounting, loggedAmount, pairText, setVolume } from "@/lib/counting";
import { exerciseKey } from "@/lib/exerciseBank";
import { bestSet, changeFromLast, getTraineeHistory, isNewRecord, measureOf, volumeOf } from "@/lib/progress";
import { getCountings, getOwnedSession } from "@/lib/training";

// Up to two decimals, with thousands separators (as in the first version).
const num = (n: number) => n.toLocaleString("en-US", { maximumFractionDigits: 2 });

// A logged workout: a summary, a table for each exercise with the change from
// last time and a new personal record, and the notes.
export default async function WorkoutPage({ params }: PageProps<"/workouts/[sessionId]">) {
  const { sessionId } = await params;
  const user = await requireUser();
  const session = await getOwnedSession(sessionId, user.id);
  if (!session.isLogged) notFound();

  const countings = await getCountings(user.id);
  // Reps or seconds, by how each exercise is counted.
  const loggedSets = session.sets.map((s) => ({ ...s, ...loggedAmount(s, exerciseCounting(s.exerciseName, countings)) }));

  // The sets grouped by exercise, in the order they were logged.
  type LoggedExercise = {
    index: number;
    name: string;
    part: string | null;
    methodId: string | null;
    methodLabel: string | null;
    sets: typeof loggedSets;
  };
  const exercises: LoggedExercise[] = [];
  for (const set of loggedSets) {
    const last = exercises.at(-1);
    if (last?.index === set.exerciseIndex) last.sets.push(set);
    else
      exercises.push({
        index: set.exerciseIndex,
        name: set.exerciseName,
        part: set.partName,
        methodId: set.methodId,
        methodLabel: set.methodLabel,
        sets: [set],
      });
  }
  // The exercises of one work method stand together under its title.
  const groups: LoggedExercise[][] = [];
  for (const ex of exercises) {
    const last = groups.at(-1);
    if (ex.methodId && last?.[0].methodId === ex.methodId) last.push(ex);
    else groups.push([ex]);
  }
  const notes = new Map(session.exerciseNotes.map((n) => [n.exerciseIndex, n.text]));
  const program = session.program;

  // Each exercise compared with its workout before this one.
  const history = await getTraineeHistory(program.traineeId, countings);
  const progress = (name: string) => {
    const workouts = history.get(exerciseKey(name))?.workouts ?? [];
    const index = workouts.findIndex((w) => w.sessionId === session.id);
    if (index <= 0) return null;
    const measure = measureOf(workouts);
    return {
      change: changeFromLast(bestSet(workouts[index - 1].sets, measure), bestSet(workouts[index].sets, measure), measure),
      record: isNewRecord(workouts, session.id),
    };
  };

  return (
    <>
      <PageHeader
        title={`אימון ${formatDMY(toYMD(session.date))}`}
        subtitle={`${program.trainee.name} · ${program.name}`}
        back={{ href: `/programs/${program.id}?tab=workouts`, label: program.name }}
        action={
          <Link href={`/programs/${program.id}/log?session=${session.id}&edit=1`} className={`${secondaryButton} shrink-0`}>
            ערוך
          </Link>
        }
      />
      <div className="space-y-4">
        <div className="grid grid-cols-3 gap-3">
          {[
            { value: num(exercises.length), label: "תרגילים" },
            { value: num(session.sets.length), label: "סטים" },
            { value: num(volumeOf(loggedSets)), label: 'ק"ג נפח' },
          ].map((s) => (
            <div key={s.label} className="rounded-xl border border-gray-200 bg-white p-3 text-center">
              <p className="text-xl font-bold text-blue-700">{s.value}</p>
              <p className="text-sm text-gray-500">{s.label}</p>
            </div>
          ))}
        </div>

        {session.notes && (
          <Card title="הערות">
            <p className="whitespace-pre-line text-gray-800">{session.notes}</p>
          </Card>
        )}

        {groups.map((group) => {
          const first = group[0];
          const i = exercises.indexOf(first);
          const body = (ex: LoggedExercise) => {
            // Seconds instead of reps: a work method by time, or an exercise counted in seconds.
            const byTime = ex.sets.some((s) => s.seconds !== null);
            // Without any weight there is no weight and no volume to show.
            const weighted = ex.sets.some((s) => s.weight > 0);
            const p = progress(ex.name);
            return (
              <>
                {p && (
                  <div className="mb-3 flex flex-wrap items-center gap-2 text-sm">
                    {p.record && (
                      <span className="rounded-md bg-amber-100 px-2 py-0.5 font-medium text-amber-800">🏆 שיא חדש</span>
                    )}
                    <span
                      className={p.change.better > 0 ? "text-green-700" : p.change.better < 0 ? "text-red-700" : "text-gray-500"}
                    >
                      {p.change.text}
                    </span>
                  </div>
                )}
                <table className="w-full text-center text-sm">
                  <thead>
                    <tr className="text-gray-500">
                      <th className="py-1 font-medium">{ex.methodId ? "סבב" : "סט"}</th>
                      <th className="py-1 font-medium">{byTime ? "שניות" : "חזרות"}</th>
                      {weighted && <th className="py-1 font-medium">משקל (ק&quot;ג)</th>}
                      {weighted && !byTime && <th className="py-1 font-medium">נפח</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {ex.sets.map((s) => (
                      <tr key={s.id} className="odd:bg-gray-50">
                        <td className="py-1.5 font-bold text-blue-700">{s.setNumber}</td>
                        <td className="py-1.5">{pairText(s.seconds ?? s.reps, s.pairReps)}</td>
                        {weighted && <td className="py-1.5">{pairText(s.weight, s.pairWeight)}</td>}
                        {weighted && !byTime && <td className="py-1.5 font-medium">{num(setVolume(s))}</td>}
                      </tr>
                    ))}
                  </tbody>
                </table>
                {weighted && !byTime && <p className="mt-3 text-sm font-medium text-gray-700">נפח כולל: {num(volumeOf(ex.sets))} ק&quot;ג</p>}
                {notes.has(ex.index) && (
                  <p className="mt-2 whitespace-pre-line text-sm text-gray-600">הערה: {notes.get(ex.index)}</p>
                )}
              </>
            );
          };
          return (
            <div key={first.index} className="space-y-4">
              {first.part !== null && first.part !== exercises[i - 1]?.part && (
                <h2 className={`text-lg font-semibold text-blue-900 ${i > 0 ? "border-t-2 border-blue-200 pt-4" : ""}`}>
                  {first.part}
                </h2>
              )}
              {first.methodId ? (
                <div className="overflow-hidden rounded-xl border-2 border-blue-300 bg-white">
                  <h2 className="bg-blue-50 px-4 py-2 font-semibold text-blue-900">{first.methodLabel}</h2>
                  <div className="divide-y divide-gray-100 px-4">
                    {group.map((ex) => (
                      <section key={ex.index} className="py-4">
                        <h3 className="mb-2 font-semibold text-gray-900">{ex.name}</h3>
                        {body(ex)}
                      </section>
                    ))}
                  </div>
                </div>
              ) : (
                <Card title={first.name}>{body(first)}</Card>
              )}
            </div>
          );
        })}
      </div>
    </>
  );
}
