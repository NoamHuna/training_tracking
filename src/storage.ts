import AsyncStorage from '@react-native-async-storage/async-storage';
import { Trainee, Program, WorkoutSession } from './types';

const KEYS = {
  TRAINEES: 'trainees',
  PROGRAMS: 'programs',
  SESSIONS: 'sessions',
};

async function getAll<T>(key: string): Promise<T[]> {
  const raw = await AsyncStorage.getItem(key);
  return raw ? JSON.parse(raw) : [];
}

async function saveAll<T>(key: string, data: T[]): Promise<void> {
  await AsyncStorage.setItem(key, JSON.stringify(data));
}

// Trainees
export async function getTrainees(): Promise<Trainee[]> {
  return getAll<Trainee>(KEYS.TRAINEES);
}

export async function saveTrainee(trainee: Trainee): Promise<void> {
  const all = await getTrainees();
  const idx = all.findIndex(t => t.id === trainee.id);
  if (idx >= 0) all[idx] = trainee;
  else all.push(trainee);
  await saveAll(KEYS.TRAINEES, all);
}

export async function deleteTrainee(id: string): Promise<void> {
  const trainees = await getTrainees();
  await saveAll(KEYS.TRAINEES, trainees.filter(t => t.id !== id));
  const programs = await getPrograms();
  const remaining = programs.filter(p => p.traineeId !== id);
  await saveAll(KEYS.PROGRAMS, remaining);
  const sessions = await getSessions();
  await saveAll(KEYS.SESSIONS, sessions.filter(s => s.traineeId !== id));
}

// Programs
export async function getPrograms(): Promise<Program[]> {
  return getAll<Program>(KEYS.PROGRAMS);
}

export async function getProgramsByTrainee(traineeId: string): Promise<Program[]> {
  const all = await getPrograms();
  return all.filter(p => p.traineeId === traineeId);
}

export async function saveProgram(program: Program): Promise<void> {
  const all = await getPrograms();
  const idx = all.findIndex(p => p.id === program.id);
  if (idx >= 0) all[idx] = program;
  else all.push(program);
  await saveAll(KEYS.PROGRAMS, all);
}

export async function deleteProgram(id: string): Promise<void> {
  const programs = await getPrograms();
  await saveAll(KEYS.PROGRAMS, programs.filter(p => p.id !== id));
  const sessions = await getSessions();
  await saveAll(KEYS.SESSIONS, sessions.filter(s => s.programId !== id));
}

// Sessions
export async function getSessions(): Promise<WorkoutSession[]> {
  return getAll<WorkoutSession>(KEYS.SESSIONS);
}

export async function getSessionsByProgram(programId: string): Promise<WorkoutSession[]> {
  const all = await getSessions();
  return all
    .filter(s => s.programId === programId)
    .sort((a, b) => {
      const aDate = a.scheduledDate || a.date;
      const bDate = b.scheduledDate || b.date;
      return aDate.localeCompare(bDate); // עולה — כרונולוגי
    });
}

export async function saveSession(session: WorkoutSession): Promise<void> {
  const all = await getSessions();
  const idx = all.findIndex(s => s.id === session.id);
  if (idx >= 0) all[idx] = session;
  else all.push(session);
  await saveAll(KEYS.SESSIONS, all);
}

export async function saveSessions(sessions: WorkoutSession[]): Promise<void> {
  if (!sessions.length) return;
  const all = await getSessions();
  const idSet = new Set(sessions.map(s => s.id));
  const filtered = all.filter(s => !idSet.has(s.id));
  await saveAll(KEYS.SESSIONS, [...filtered, ...sessions]);
}

export async function deleteSession(id: string): Promise<void> {
  const sessions = await getSessions();
  await saveAll(KEYS.SESSIONS, sessions.filter(s => s.id !== id));
}

export async function deletePlaceholdersByProgram(programId: string): Promise<void> {
  const all = await getSessions();
  await saveAll(KEYS.SESSIONS, all.filter(s => !(s.programId === programId && s.isLogged === false)));
}

// בניית sessions מתוכננים לחודש על בסיס ימי שבוע
export function buildPlaceholderSessions(
  program: Program,
  existingIds: Set<string>,
): WorkoutSession[] {
  if (!program.weeklyDays?.length) return [];
  const [year, mon] = program.month.split('-').map(Number);
  const daysInMonth = new Date(year, mon, 0).getDate();
  const result: WorkoutSession[] = [];

  for (let d = 1; d <= daysInMonth; d++) {
    const dayOfWeek = new Date(year, mon - 1, d).getDay();
    if (!program.weeklyDays.includes(dayOfWeek)) continue;
    const dateStr = `${program.month}-${String(d).padStart(2, '0')}`;
    const id = `ph_${program.id}_${dateStr}`;
    if (existingIds.has(id)) continue;
    // שימוש בצהריים למניעת בעיות אזורי זמן
    const iso = new Date(year, mon - 1, d, 12, 0, 0).toISOString();
    result.push({
      id,
      programId: program.id,
      traineeId: program.traineeId,
      scheduledDate: iso,
      date: iso,
      isLogged: false,
      exerciseLogs: [],
    });
  }
  return result;
}
