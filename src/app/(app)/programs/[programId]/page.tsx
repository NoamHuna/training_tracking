import Link from "next/link";
import { ConfirmRemove } from "@/components/ConfirmRemove";
import { primaryButton } from "@/components/forms";
import { Card, EmptyState, PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { formatDMY, formatMonth, todayYMD, toYMD } from "@/lib/dates";
import { prisma } from "@/lib/db";
import { getOwnedProgram } from "@/lib/training";
import { deleteExercise, deleteSession } from "../../actions";
import { AddExerciseForm } from "./AddExerciseForm";

// A program: two tabs, exercises and workouts, and "+ אימון" for a workout that was not planned.
export default async function ProgramPage({ params, searchParams }: PageProps<"/programs/[programId]">) {
  const { programId } = await params;
  const { tab } = await searchParams;
  const user = await requireUser();
  const program = await getOwnedProgram(programId, user.id);
  const sessions = await prisma.workoutSession.findMany({
    where: { programId: program.id },
    orderBy: [{ scheduledDate: "asc" }, { createdAt: "asc" }],
    include: { sets: { select: { exerciseIndex: true } } },
  });
  const showWorkouts = tab === "workouts";
  const loggedCount = sessions.filter((s) => s.isLogged).length;
  const today = todayYMD();

  const tabClass = (active: boolean) =>
    `flex-1 border-b-2 py-2 text-center text-sm font-medium ${
      active ? "border-blue-600 text-blue-700" : "border-transparent text-gray-500 hover:text-gray-700"
    }`;

  return (
    <>
      <PageHeader
        title={program.name}
        subtitle={formatMonth(program.month)}
        back={{ href: `/trainees/${program.traineeId}`, label: program.trainee.name }}
        action={
          <Link href={`/programs/${program.id}/log`} className={`${primaryButton} shrink-0`}>
            + אימון
          </Link>
        }
      />
      <nav className="mb-4 flex border-b border-gray-200">
        <Link href={`/programs/${program.id}`} replace className={tabClass(!showWorkouts)}>
          תרגילים
        </Link>
        <Link href={`/programs/${program.id}?tab=workouts`} replace className={tabClass(showWorkouts)}>
          אימונים ({loggedCount}/{sessions.length})
        </Link>
      </nav>

      {!showWorkouts ? (
        <div className="space-y-6">
          <AddExerciseForm programId={program.id} />
          <Card>
            {program.exercises.length === 0 ? (
              <EmptyState>אין תרגילים בתוכנית</EmptyState>
            ) : (
              <ul className="-my-3 divide-y divide-gray-100">
                {program.exercises.map((e, i) => (
                  <li key={e.id} className="flex items-start gap-3 py-3">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-blue-100 text-sm font-bold text-blue-700">
                      {i + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-gray-900">{e.name}</p>
                      <div className="mt-1 flex gap-2 text-sm">
                        <span className="rounded bg-gray-100 px-2 py-0.5 text-gray-700">{e.targetSets} סטים</span>
                        <span className="rounded bg-gray-100 px-2 py-0.5 text-gray-700">{e.targetReps} חזרות</span>
                      </div>
                      {e.notes && <p className="mt-1 text-sm text-gray-500">{e.notes}</p>}
                    </div>
                    <ConfirmRemove remove={deleteExercise.bind(null, program.id, e.id)} />
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      ) : (
        <Card>
          {sessions.length === 0 ? (
            <EmptyState>אין אימונים עדיין</EmptyState>
          ) : (
            <ul className="-my-3 divide-y divide-gray-100">
              {sessions.map((s) => {
                // A logged workout shows the day it was done; a planned one, its planned day.
                const day = toYMD(s.isLogged ? s.date : s.scheduledDate);
                // "לא בוצע" only from the next day: today's workout is still planned.
                const missed = !s.isLogged && day < today;
                const exerciseCount = new Set(s.sets.map((x) => x.exerciseIndex)).size;
                return (
                  <li key={s.id} className="flex items-start gap-3 py-3">
                    <Link
                      href={s.isLogged ? `/workouts/${s.id}` : `/programs/${program.id}/log?session=${s.id}`}
                      className="min-w-0 flex-1"
                    >
                      <span className="flex items-center gap-2">
                        <span className="font-medium text-gray-900">{formatDMY(day)}</span>
                        {!s.isLogged && (
                          <span
                            className={`rounded px-2 py-0.5 text-xs font-medium ${
                              missed ? "bg-red-50 text-red-700" : "bg-blue-50 text-blue-700"
                            }`}
                          >
                            {missed ? "לא בוצע" : "מתוכנן"}
                          </span>
                        )}
                      </span>
                      <span className="mt-1 block text-sm text-gray-500">
                        {s.isLogged
                          ? `${exerciseCount} תרגילים בוצעו`
                          : program.exercises.length > 0
                            ? program.exercises.map((e) => e.name).join(" · ")
                            : "לחץ לרישום האימון"}
                      </span>
                      {s.isLogged && s.notes && <span className="mt-1 block text-sm text-gray-600">{s.notes}</span>}
                    </Link>
                    <ConfirmRemove remove={deleteSession.bind(null, program.id, s.id)} />
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      )}
    </>
  );
}
