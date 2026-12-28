import "server-only";
import { prisma } from "@/lib/db";
import { EXERCISE_BANK } from "@/lib/exerciseBank";
import { toYMD } from "@/lib/dates";
import { loggedSeconds, setVolume } from "@/lib/counting";

// Progress of a trainee, worked out from the sets already logged: the history
// of each exercise, its best set in each workout, personal records, and the
// workout before ("last time"). Nothing here is stored; it is all calculated.

// Workouts logged before the exercise bank moved to English names have the old
// Hebrew names. They are matched to the English name, so the history goes on.
const englishByHebrew = new Map(EXERCISE_BANK.flatMap((g) => g.exercises.map((e) => [e.he, e.name] as const)));

/** The name an exercise is tracked by: its English name when it was logged under the old Hebrew one. */
export function exerciseKey(name: string): string {
  const trimmed = name.trim();
  return englishByHebrew.get(trimmed) ?? trimmed;
}

// In x+x (pairWeight, pairReps) the numbers are of one side, and so are the
// best sets, the records and the changes.
export type LoggedSet = { reps: number; seconds: number | null; weight: number; pairWeight: boolean; pairReps: boolean };

/** One workout of one exercise. */
export type ExerciseWorkout = {
  sessionId: string;
  date: string; // YYYY-MM-DD
  sets: LoggedSet[];
};

/**
 * What an exercise is measured by: the weight (with the reps at that weight),
 * the reps alone (body weight, never a weight above 0), or the seconds (a work
 * method by time, or an exercise counted in seconds).
 */
export type Measure = "weight" | "reps" | "seconds";

export function measureOf(workouts: ExerciseWorkout[]): Measure {
  const sets = workouts.flatMap((w) => w.sets);
  if (sets.some((s) => s.seconds !== null)) return "seconds";
  if (sets.some((s) => s.weight > 0)) return "weight";
  return "reps";
}

/** The best set of a workout: the heaviest, and the most reps at that weight. */
export type Best = { weight: number; reps: number; seconds: number; pairWeight: boolean; pairReps: boolean };

export function bestSet(sets: LoggedSet[], measure: Measure): Best {
  // Starts from the first set, so x+x is kept also when nothing is above 0.
  let best: Best = {
    weight: 0,
    reps: 0,
    seconds: 0,
    pairWeight: sets[0]?.pairWeight ?? false,
    pairReps: sets[0]?.pairReps ?? false,
  };
  for (const s of sets) {
    const set = { ...s, seconds: s.seconds ?? 0 };
    if (compareBest(set, best, measure) > 0) best = set;
  }
  return best;
}

/** Above 0 when a is better than b. */
export function compareBest(a: Best, b: Best, measure: Measure): number {
  if (measure === "seconds") return a.seconds - b.seconds || a.weight - b.weight;
  if (measure === "reps") return a.reps - b.reps;
  return a.weight - b.weight || a.reps - b.reps;
}

/** The total volume: reps × weight, both sides counted in x+x. */
export function volumeOf(sets: Omit<LoggedSet, "seconds">[]): number {
  return sets.reduce((sum, s) => sum + setVolume(s), 0);
}

/**
 * Every exercise the trainee has logged, with its workouts from the oldest to
 * the newest. The keys are the names from exerciseKey; the shown name is the
 * last one logged.
 */
export async function getTraineeHistory(traineeId: string) {
  const sessions = await prisma.workoutSession.findMany({
    where: { isLogged: true, program: { traineeId } },
    orderBy: [{ date: "asc" }, { createdAt: "asc" }],
    select: {
      id: true,
      date: true,
      sets: {
        orderBy: [{ exerciseIndex: "asc" }, { setNumber: "asc" }],
        select: { exerciseName: true, reps: true, seconds: true, weight: true, pairWeight: true, pairReps: true },
      },
    },
  });
  const history = new Map<string, { name: string; workouts: ExerciseWorkout[] }>();
  for (const session of sessions) {
    const date = toYMD(session.date);
    for (const set of session.sets) {
      const key = exerciseKey(set.exerciseName);
      let entry = history.get(key);
      if (!entry) {
        entry = { name: key, workouts: [] };
        history.set(key, entry);
      }
      let workout = entry.workouts.at(-1);
      if (workout?.sessionId !== session.id) {
        workout = { sessionId: session.id, date, sets: [] };
        entry.workouts.push(workout);
      }
      const seconds = loggedSeconds(set);
      workout.sets.push({
        reps: seconds === null ? set.reps : 0,
        seconds,
        weight: set.weight,
        pairWeight: set.pairWeight,
        pairReps: set.pairReps,
      });
    }
  }
  return history;
}

export type TraineeHistory = Awaited<ReturnType<typeof getTraineeHistory>>;

/** The personal record of an exercise: its best set ever, and the workout it was in. */
export function recordOf(workouts: ExerciseWorkout[]) {
  const measure = measureOf(workouts);
  let record: { best: Best; date: string; sessionId: string } | null = null;
  for (const w of workouts) {
    const best = bestSet(w.sets, measure);
    if (!record || compareBest(best, record.best, measure) > 0) record = { best, date: w.date, sessionId: w.sessionId };
  }
  return record ? { ...record, measure } : null;
}

/**
 * Whether the workout broke the record of the workouts before it. The first
 * workout of an exercise has nothing to break, so it is never a new record.
 */
export function isNewRecord(workouts: ExerciseWorkout[], sessionId: string): boolean {
  const index = workouts.findIndex((w) => w.sessionId === sessionId);
  if (index <= 0) return false;
  const measure = measureOf(workouts);
  const best = bestSet(workouts[index].sets, measure);
  return workouts.slice(0, index).every((w) => compareBest(best, bestSet(w.sets, measure), measure) > 0);
}

/**
 * The change from the previous workout's best set, in words, such as
 * "+2.5 ק"ג מהפעם הקודמת" or "+1 חזרה מהפעם הקודמת". better: 1, 0 or -1.
 */
export function changeFromLast(previous: Best, current: Best, measure: Measure): { text: string; better: number } {
  const num = (n: number) => n.toLocaleString("en-US", { maximumFractionDigits: 2 });
  // Kept left to right inside the Hebrew text, so the sign stays before the number.
  const signed = (n: number) => `\u2066${n > 0 ? "+" : "-"}${num(Math.abs(n))}\u2069`;
  const reps = (n: number) => (Math.abs(n) === 1 ? `${signed(n)} חזרה` : `${signed(n)} חזרות`);
  let diff = 0;
  let text = "";
  if (measure === "seconds" && current.seconds !== previous.seconds) {
    diff = current.seconds - previous.seconds;
    text = `${signed(diff)} שניות${current.pairReps ? " לכל צד" : ""}`;
  } else if (measure === "weight" && current.weight !== previous.weight) {
    diff = current.weight - previous.weight;
    text = `${signed(diff)} ק"ג${current.pairWeight ? " לכל יד" : ""}`;
  } else if (measure !== "seconds" && current.reps !== previous.reps) {
    diff = current.reps - previous.reps;
    text = `${reps(diff)}${current.pairReps ? " לכל צד" : ""}`;
  }
  if (diff === 0) return { text: "כמו בפעם הקודמת", better: 0 };
  return { text: `${text} מהפעם הקודמת`, better: Math.sign(diff) };
}
