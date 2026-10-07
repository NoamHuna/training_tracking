export interface Trainee {
  id: string;
  name: string;
  createdAt: string;
}

export interface Exercise {
  id: string;
  name: string;
  targetSets: number;
  targetReps: number;
  notes?: string;
}

export interface Program {
  id: string;
  traineeId: string;
  name: string;
  month: string;
  exercises: Exercise[];
  weeklyDays?: number[]; // 0=ראשון(ד׳)…6=שבת, מבוסס על getDay()
  createdAt: string;
}

export interface SetLog {
  setNumber: number;
  reps: number;
  weight: number;
}

export interface ExerciseLog {
  exerciseId: string;
  exerciseName: string;
  sets: SetLog[];
}

export interface WorkoutSession {
  id: string;
  programId: string;
  traineeId: string;
  scheduledDate: string; // תאריך מתוכנן (ISO)
  date: string;          // תאריך בפועל (ISO) — ניתן לעריכה
  isLogged: boolean;     // false = מתוכנן בלבד, true = נרשם
  exerciseLogs: ExerciseLog[];
  notes?: string;
}
