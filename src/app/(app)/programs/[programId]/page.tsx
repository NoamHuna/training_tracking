import Link from "next/link";
import { ConfirmRemove } from "@/components/ConfirmRemove";
import { primaryButton, secondaryButton } from "@/components/forms";
import { Card, EmptyState, PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { customDates, formatDMY, formatMonth, todayYMD, toYMD } from "@/lib/dates";
import { prisma } from "@/lib/db";
import { methodIcon, methodLabel } from "@/lib/methods";
import { countingText, exerciseCounting } from "@/lib/counting";
import { amountText, partTitle } from "@/lib/parts";
import { getCountings, getOwnedProgram } from "@/lib/training";
import { addPart, deleteExercise, deleteMethod, deletePart, deleteSession } from "../../actions";
import { AddExerciseForm } from "./AddExerciseForm";
import { HoldToEdit } from "./HoldToEdit";
import { AddMethodForm, EditMethod } from "./MethodForms";
import { PartTitle } from "./PartTitle";
import { ProgramDates } from "./ProgramDates";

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
  const customExercises = await prisma.customExercise.findMany({
    where: { coachId: user.id },
    orderBy: { name: "asc" },
    select: { group: true, name: true },
  });
  const countings = await getCountings(user.id);
  // By the day shown: the day a workout was done, or the day it is planned for.
  const shownDay = (s: (typeof sessions)[number]) => toYMD(s.isLogged ? s.date : s.scheduledDate);
  sessions.sort((a, b) => shownDay(a).localeCompare(shownDay(b)));
  const showWorkouts = tab === "workouts";
  // Titles and separators only when there is more than one part.
  const manyParts = program.parts.length > 1;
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
        subtitle={[formatMonth(program.month), customDates(program)].filter(Boolean).join(" · ")}
        back={{ href: `/trainees/${program.traineeId}`, label: program.trainee.name }}
        action={
          <Link href={`/programs/${program.id}/log`} className={`${primaryButton} shrink-0`}>
            + אימון
          </Link>
        }
      />
      <ProgramDates
        programId={program.id}
        start={toYMD(program.startDate)}
        end={toYMD(program.endDate)}
        weeklyDays={program.exercises.length > 0 ? program.weeklyDays : []}
        taken={sessions.map((s) => toYMD(s.scheduledDate))}
        planned={sessions.filter((s) => !s.isLogged).map((s) => toYMD(s.scheduledDate))}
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
          {program.parts.map((part, partIndex) => {
            // The exercises are already in workout order; a work method stands
            // at the place of its first exercise, or at its own place when empty.
            const exercises = program.exercises.filter((e) => e.partId === part.id);
            const methods = program.methods.filter((m) => m.partId === part.id);
            type Item = { method: (typeof methods)[number] | null; exercises: typeof exercises; position: number };
            const items: Item[] = [];
            for (const e of exercises) {
              const method = e.methodId ? (methods.find((m) => m.id === e.methodId) ?? null) : null;
              const last = items.at(-1);
              if (method && last?.method?.id === method.id) last.exercises.push(e);
              else items.push({ method, exercises: [e], position: method ? method.position : e.position });
            }
            for (const m of methods) {
              if (!items.some((i) => i.method?.id === m.id)) items.push({ method: m, exercises: [], position: m.position });
            }
            items.sort((x, y) => x.position - y.position);
            // The exercises are numbered across the part, methods included.
            const numbers = new Map(items.flatMap((i) => i.exercises).map((e, i) => [e.id, i + 1]));
            const exerciseRow = (e: (typeof exercises)[number], withChips: boolean) => {
              const counting = exerciseCounting(e.name, countings);
              return (
                <li key={e.id} className="flex items-start gap-3 py-3">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-blue-100 text-sm font-bold text-blue-700">
                    {numbers.get(e.id)}
                  </span>
                  <HoldToEdit name={e.name} counting={counting} className="min-w-0 flex-1">
                    <p className="font-medium text-gray-900">{e.name}</p>
                    <div className="mt-1 flex flex-wrap gap-2 text-sm">
                      {withChips && !e.methodId && (
                        <span className="rounded bg-gray-100 px-2 py-0.5 text-gray-700">{e.targetSets} סטים</span>
                      )}
                      {withChips && (
                        <span className="rounded bg-gray-100 px-2 py-0.5 text-gray-700">
                          {amountText(e.targetReps, e.targetRepsMax, counting)}
                        </span>
                      )}
                      <span className="py-0.5 text-gray-500">{countingText(counting, !withChips)}</span>
                    </div>
                    {e.notes && <p className="mt-1 whitespace-pre-line text-sm text-gray-500">{e.notes}</p>}
                  </HoldToEdit>
                  <ConfirmRemove remove={deleteExercise.bind(null, program.id, e.id)} />
                </li>
              );
            };
            // Exercises outside a method that follow each other share one card.
            const groups: Item[][] = [];
            for (const item of items) {
              const last = groups.at(-1);
              if (!item.method && last && !last[0].method) last.push(item);
              else groups.push([item]);
            }
            return (
              <section key={part.id} className={`space-y-4 ${manyParts && partIndex > 0 ? "border-t-2 border-blue-200 pt-6" : ""}`}>
                {manyParts && (
                  <div className="flex items-start gap-3">
                    <PartTitle programId={program.id} partId={part.id} title={partTitle(part.name, partIndex)} />
                    <ConfirmRemove remove={deletePart.bind(null, program.id, part.id)} />
                  </div>
                )}
                {items.length === 0 && (
                  <Card>
                    <EmptyState>{manyParts ? "אין תרגילים בחלק הזה" : "אין תרגילים בתוכנית"}</EmptyState>
                  </Card>
                )}
                {groups.map((group) => {
                  const method = group[0].method;
                  if (!method) {
                    return (
                      <Card key={group[0].exercises[0].id}>
                        <ul className="-my-3 divide-y divide-gray-100">{group.map((i) => exerciseRow(i.exercises[0], true))}</ul>
                      </Card>
                    );
                  }
                  return (
                    <div key={method.id} className="overflow-hidden rounded-xl border-2 border-blue-300 bg-white">
                      <div className="flex flex-wrap items-center gap-3 bg-blue-50 px-4 py-2">
                        <h3 className="min-w-0 flex-1 font-semibold text-blue-900">
                          {methodIcon(method.kind)} {methodLabel(method)}
                        </h3>
                        <EditMethod programId={program.id} method={method} />
                        <ConfirmRemove remove={deleteMethod.bind(null, program.id, method.id)} />
                      </div>
                      <div className="px-4">
                        {group[0].exercises.length > 0 && (
                          <ul className="divide-y divide-gray-100 border-b border-gray-100">
                            {group[0].exercises.map((e) => exerciseRow(e, method.kind !== "TIME"))}
                          </ul>
                        )}
                        <AddExerciseForm
                          programId={program.id}
                          partId={part.id}
                          customExercises={customExercises}
                          countings={countings}
                          method={{ id: method.id, kind: method.kind }}
                        />
                      </div>
                    </div>
                  );
                })}
                <div className="flex flex-wrap gap-2">
                  <AddExerciseForm programId={program.id} partId={part.id} customExercises={customExercises} countings={countings} />
                  <AddMethodForm programId={program.id} partId={part.id} />
                </div>
              </section>
            );
          })}
          <form action={addPart.bind(null, program.id)} className="border-t border-gray-200 pt-6">
            <button type="submit" className={`${secondaryButton} w-full`}>
              + הוסף חלק לאימון
            </button>
          </form>
        </div>
      ) : (
        <Card>
          {sessions.length === 0 ? (
            <EmptyState>אין אימונים עדיין</EmptyState>
          ) : (
            <ul className="-my-3 divide-y divide-gray-100">
              {sessions.map((s) => {
                const day = shownDay(s);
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
                      {s.isLogged && s.notes && <span className="mt-1 block whitespace-pre-line text-sm text-gray-600">{s.notes}</span>}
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
