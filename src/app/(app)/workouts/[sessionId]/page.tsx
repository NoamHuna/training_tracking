import { notFound } from "next/navigation";
import { Card, PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { formatDMY, toYMD } from "@/lib/dates";
import { getOwnedSession } from "@/lib/training";

// Up to two decimals, with thousands separators (as in the first version).
const num = (n: number) => n.toLocaleString("en-US", { maximumFractionDigits: 2 });

// A logged workout: a summary, a table for each exercise, and the notes.
export default async function WorkoutPage({ params }: PageProps<"/workouts/[sessionId]">) {
  const { sessionId } = await params;
  const user = await requireUser();
  const session = await getOwnedSession(sessionId, user.id);
  if (!session.isLogged) notFound();

  // The sets grouped by exercise, in the order they were logged.
  const exercises: { index: number; name: string; part: string | null; sets: typeof session.sets }[] = [];
  for (const set of session.sets) {
    const last = exercises.at(-1);
    if (last?.index === set.exerciseIndex) last.sets.push(set);
    else exercises.push({ index: set.exerciseIndex, name: set.exerciseName, part: set.partName, sets: [set] });
  }
  const notes = new Map(session.exerciseNotes.map((n) => [n.exerciseIndex, n.text]));
  const volume = (sets: { reps: number; weight: number }[]) => sets.reduce((a, s) => a + s.reps * s.weight, 0);
  const program = session.program;

  return (
    <>
      <PageHeader
        title={`אימון ${formatDMY(toYMD(session.date))}`}
        subtitle={`${program.trainee.name} · ${program.name}`}
        back={{ href: `/programs/${program.id}?tab=workouts`, label: program.name }}
      />
      <div className="space-y-4">
        <div className="grid grid-cols-3 gap-3">
          {[
            { value: num(exercises.length), label: "תרגילים" },
            { value: num(session.sets.length), label: "סטים" },
            { value: num(volume(session.sets)), label: 'ק"ג נפח' },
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

        {exercises.map((ex, i) => (
          <div key={ex.index} className="space-y-4">
            {ex.part !== null && ex.part !== exercises[i - 1]?.part && (
              <h2 className={`text-lg font-semibold text-blue-900 ${i > 0 ? "border-t-2 border-blue-200 pt-4" : ""}`}>{ex.part}</h2>
            )}
            <Card title={ex.name}>
              <table className="w-full text-center text-sm">
                <thead>
                  <tr className="text-gray-500">
                    <th className="py-1 font-medium">סט</th>
                    <th className="py-1 font-medium">חזרות</th>
                    <th className="py-1 font-medium">משקל (ק&quot;ג)</th>
                    <th className="py-1 font-medium">נפח</th>
                  </tr>
                </thead>
                <tbody>
                  {ex.sets.map((s) => (
                    <tr key={s.id} className="odd:bg-gray-50">
                      <td className="py-1.5 font-bold text-blue-700">{s.setNumber}</td>
                      <td className="py-1.5">{s.reps}</td>
                      <td className="py-1.5">{num(s.weight)}</td>
                      <td className="py-1.5 font-medium">{num(s.reps * s.weight)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="mt-3 text-sm font-medium text-gray-700">נפח כולל: {num(volume(ex.sets))} ק&quot;ג</p>
              {notes.has(ex.index) && <p className="mt-2 whitespace-pre-line text-sm text-gray-600">הערה: {notes.get(ex.index)}</p>}
            </Card>
          </div>
        ))}
      </div>
    </>
  );
}
