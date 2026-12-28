import Link from "next/link";
import { ConfirmRemove } from "@/components/ConfirmRemove";
import { Card, EmptyState, PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { BarChart, LineChart } from "@/components/charts";
import { customDates, DAYS, formatDMY, formatMonth, fromYMD, todayYMD, toYMD } from "@/lib/dates";
import { prisma } from "@/lib/db";
import { pairText } from "@/lib/counting";
import {
  bestSet,
  getTraineeHistory,
  isNewRecord,
  measureOf,
  recordOf,
  volumeOf,
  type Best,
  type Measure,
  type TraineeHistory,
} from "@/lib/progress";
import { getCountings, getOwnedTrainee } from "@/lib/training";
import { deleteProgram } from "../../actions";
import { AddProgramForm } from "./AddProgramForm";
import { ExercisePicker } from "./ExercisePicker";

// Up to two decimals, with thousands separators.
const num = (n: number) => n.toLocaleString("en-US", { maximumFractionDigits: 2 });
// A short date for the charts, such as 14.12.
const shortDate = (ymd: string) => ymd.split("-").slice(1).reverse().map(Number).join(".");
// The charts show the latest workouts.
const CHART_WORKOUTS = 12;
// A record is "new" for a week.
const NEW_RECORD_DAYS = 7;

const UNITS: Record<Measure, string> = { weight: 'ק"ג', reps: "חזרות", seconds: "שניות" };
/** The unit under a chart: in x+x the numbers are of one side. */
const unitText = (best: Best, measure: Measure) =>
  measure === "weight" && best.pairWeight
    ? 'ק"ג בכל יד'
    : measure !== "weight" && best.pairReps
      ? `${UNITS[measure]} בכל צד`
      : UNITS[measure];
const value = (best: Best, measure: Measure) =>
  measure === "weight" ? best.weight : measure === "reps" ? best.reps : best.seconds;

/** A record in words, such as "50 ק"ג × 5". */
function recordText(best: Best, measure: Measure): string {
  if (measure === "weight") return `${pairText(best.weight, best.pairWeight)} ק"ג × ${pairText(best.reps, best.pairReps)}`;
  if (measure === "reps") return `${pairText(best.reps, best.pairReps)} חזרות`;
  const seconds = `${pairText(best.seconds, best.pairReps)} שניות`;
  return best.weight > 0 ? `${seconds} · ${pairText(best.weight, best.pairWeight)} ק"ג` : seconds;
}

type Tab = "programs" | "progress" | "records";

// One trainee, in three tabs: their monthly programs, the progress chart of an
// exercise, and their personal records.
export default async function TraineePage({ params, searchParams }: PageProps<"/trainees/[traineeId]">) {
  const { traineeId } = await params;
  const { tab: tabParam, exercise } = await searchParams;
  const tab: Tab = tabParam === "progress" || tabParam === "records" ? tabParam : "programs";
  const user = await requireUser();
  const trainee = await getOwnedTrainee(traineeId, user.id);
  const tabClass = (active: boolean) =>
    `flex-1 border-b-2 py-2 text-center text-sm font-medium ${
      active ? "border-blue-600 text-blue-700" : "border-transparent text-gray-500 hover:text-gray-700"
    }`;
  const nav = (
    <nav className="mb-4 flex border-b border-gray-200">
      {(
        [
          ["programs", "תוכניות"],
          ["progress", "התקדמות"],
          ["records", "שיאים"],
        ] as const
      ).map(([t, label]) => (
        <Link
          key={t}
          href={t === "programs" ? `/trainees/${trainee.id}` : `/trainees/${trainee.id}?tab=${t}`}
          replace
          className={tabClass(tab === t)}
        >
          {label}
        </Link>
      ))}
    </nav>
  );

  if (tab !== "programs") {
    const history = await getTraineeHistory(trainee.id, await getCountings(user.id));
    return (
      <>
        <PageHeader title={trainee.name} back={{ href: "/", label: "המתאמנים שלי" }} />
        {nav}
        {history.size === 0 ? (
          <Card>
            <EmptyState>עדיין לא נרשמו אימונים</EmptyState>
          </Card>
        ) : tab === "progress" ? (
          <Progress traineeId={trainee.id} history={history} chosen={typeof exercise === "string" ? exercise : undefined} />
        ) : (
          <Records traineeId={trainee.id} history={history} />
        )}
      </>
    );
  }

  const programs = await prisma.program.findMany({
    where: { traineeId: trainee.id },
    orderBy: { createdAt: "asc" },
    include: { _count: { select: { exercises: true } } },
  });
  // The new program form starts at this month.
  const [year, month] = todayYMD().split("-").map(Number);

  return (
    <>
      <PageHeader title={trainee.name} back={{ href: "/", label: "המתאמנים שלי" }} />
      {nav}
      <div className="space-y-6">
        <AddProgramForm traineeId={trainee.id} month={month} year={year} />
        <Card>
          {programs.length === 0 ? (
            <EmptyState>אין תוכניות עדיין</EmptyState>
          ) : (
            <ul className="-my-3 divide-y divide-gray-100">
              {programs.map((p) => (
                <li key={p.id} className="flex items-center gap-3 py-3">
                  <Link href={`/programs/${p.id}`} className="flex min-w-0 flex-1 items-center gap-3">
                    <span className="shrink-0 rounded-md bg-blue-50 px-2 py-1 text-sm font-medium text-blue-700">
                      {formatMonth(p.month)}
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate font-medium text-gray-900">{p.name}</span>
                      <span className="block text-sm text-gray-500">{p._count.exercises} תרגילים</span>
                      {customDates(p) && <span className="block text-sm text-gray-500">{customDates(p)}</span>}
                      {p.weeklyDays.length > 0 && (
                        <span className="block text-sm text-blue-700">{p.weeklyDays.map((d) => DAYS[d]).join(", ")}</span>
                      )}
                    </span>
                    <span className="ms-auto text-xl text-gray-400" aria-hidden>
                      ←
                    </span>
                  </Link>
                  <ConfirmRemove remove={deleteProgram.bind(null, p.id)} />
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}

/** The progress tab: an exercise's best set in each workout, and its volume. */
function Progress({ traineeId, history, chosen }: { traineeId: string; history: TraineeHistory; chosen?: string }) {
  // The exercises by name; the one shown at first is the latest logged.
  const names = [...history.keys()].sort((a, b) => a.localeCompare(b));
  const latest = [...history.entries()].sort(([, a], [, b]) =>
    b.workouts.at(-1)!.date.localeCompare(a.workouts.at(-1)!.date),
  )[0][0];
  const name = chosen && history.has(chosen) ? chosen : latest;
  const all = history.get(name)!.workouts;
  const workouts = all.slice(-CHART_WORKOUTS);
  const measure = measureOf(all);
  // By the latest workout, since x+x can be turned on or off along the way.
  const unit = unitText(bestSet(all.at(-1)!.sets, measure), measure);
  const points = workouts.map((w) => {
    const v = value(bestSet(w.sets, measure), measure);
    return { label: shortDate(w.date), value: v, title: `${formatDMY(w.date)}: ${num(v)} ${unit}` };
  });
  const first = points[0].value;
  const change = points.at(-1)!.value - first;
  const since = formatDMY(workouts[0].date);
  const title = {
    weight: "המשקל הכבד ביותר בכל אימון",
    reps: "הכי הרבה חזרות בכל אימון",
    seconds: "הכי הרבה שניות בכל אימון",
  }[measure];

  return (
    <div className="space-y-4">
      <ExercisePicker traineeId={traineeId} names={names} value={name} />
      <Card title={title}>
        <p className="-mt-2 mb-2 text-sm text-gray-500">
          {unit} · {workouts.length === 1 ? "אימון אחד" : `${workouts.length} אימונים אחרונים`}
        </p>
        <LineChart points={points} unit={unit} />
        {workouts.length > 1 && (
          <p className="mt-2 text-sm text-gray-600">
            {change === 0 ? (
              `ללא שינוי מאז ${since}`
            ) : (
              <>
                {change > 0 ? "עלייה של " : "ירידה של "}
                <span className="font-bold text-blue-900">
                  {num(Math.abs(change))} {unit}
                </span>{" "}
                מאז {since}
                {first > 0 && ` (${Math.round((Math.abs(change) / first) * 100)}%)`}
              </>
            )}
          </p>
        )}
      </Card>
      {measure === "weight" && (
        <Card title="נפח כולל בכל אימון">
          <p className="-mt-2 mb-2 text-sm text-gray-500">חזרות × משקל, בק&quot;ג{workouts.some((w) => w.sets.some((s) => s.pairWeight || s.pairReps)) && ", שני הצדדים יחד"}</p>
          <BarChart
            points={workouts.map((w) => {
              const v = volumeOf(w.sets);
              return { label: shortDate(w.date), value: v, title: `${formatDMY(w.date)}: ${num(v)} ק"ג` };
            })}
          />
        </Card>
      )}
    </div>
  );
}

/** The records tab: each exercise's best set ever, the newest records first. */
function Records({ traineeId, history }: { traineeId: string; history: TraineeHistory }) {
  const weekAgo = toYMD(new Date(fromYMD(todayYMD()).getTime() - NEW_RECORD_DAYS * 24 * 60 * 60 * 1000));
  const records = [...history.entries()]
    .map(([name, { workouts }]) => {
      const record = recordOf(workouts)!;
      const isNew = record.date >= weekAgo && isNewRecord(workouts, record.sessionId);
      return { name, record, isNew };
    })
    .sort((a, b) => b.record.date.localeCompare(a.record.date) || a.name.localeCompare(b.name));

  return (
    <div className="space-y-3">
      <Card>
        <ul className="-my-3 divide-y divide-gray-100">
          {records.map(({ name, record, isNew }) => (
            <li key={name}>
              <Link
                href={`/trainees/${traineeId}?tab=progress&exercise=${encodeURIComponent(name)}`}
                className="flex items-center gap-3 py-3"
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium text-gray-900" dir="auto">
                    {name}
                  </span>
                  <span className="block text-sm text-gray-500">
                    {formatDMY(record.date)}
                    {isNew && " · שיא חדש השבוע"}
                  </span>
                </span>
                <span
                  className={`shrink-0 rounded-md px-2 py-1 text-sm font-medium ${
                    isNew ? "bg-amber-100 text-amber-800" : "bg-blue-50 text-blue-700"
                  }`}
                >
                  {isNew && "🏆 "}
                  {recordText(record.best, record.measure)}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </Card>
      <p className="text-sm text-gray-500">
        שיא = הסט הכבד ביותר שנרשם בתרגיל (בתרגיל משקל גוף: הכי הרבה חזרות). לחיצה על תרגיל פותחת את הגרף שלו.
      </p>
    </div>
  );
}
