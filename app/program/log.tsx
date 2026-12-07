import { useState, useEffect, useRef, useMemo } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet,
  TextInput, KeyboardAvoidingView, Platform,
  InputAccessoryView, Keyboard, Modal, Pressable,
} from 'react-native';
import { useRouter, useLocalSearchParams, Stack } from 'expo-router';
import { getPrograms, saveSession, getSessions } from '../../src/storage';
import { Program, WorkoutSession, ExerciseLog } from '../../src/types';
import { colors, spacing, radius, font } from '../../src/theme';
import { notify } from '../../src/dialogs';

let idCounter = Date.now();
const newId = () => String(++idCounter);

function formatDMY(iso: string): string {
  const d = new Date(iso);
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
}

function parseDMY(dmy: string): string | null {
  const parts = dmy.trim().split('/');
  if (parts.length !== 3) return null;
  const [d, m, y] = parts.map(Number);
  if ([d, m, y].some(isNaN)) return null;
  const date = new Date(y, m - 1, d, 12, 0, 0);
  if (isNaN(date.getTime()) || date.getMonth() !== m - 1) return null;
  return date.toISOString();
}

// מקלדת מספרים בלי "/" — הלוכסנים מתווספים אוטומטית
function maskDMY(text: string): string {
  const digits = text.replace(/\D/g, '').slice(0, 8);
  return [digits.slice(0, 2), digits.slice(2, 4), digits.slice(4)].filter(Boolean).join('/');
}

export default function LogWorkoutScreen() {
  const router = useRouter();
  const { programId, programName, sessionId } = useLocalSearchParams<{
    programId: string;
    programName: string;
    sessionId?: string;
  }>();

  const [program, setProgram] = useState<Program | null>(null);
  const [existingSession, setExistingSession] = useState<WorkoutSession | null>(null);
  const [logs, setLogs] = useState<ExerciseLog[]>([]);
  const [rawText, setRawText] = useState<Record<string, string>>({});
  const [sessionNotes, setSessionNotes] = useState('');
  const [actualDate, setActualDate] = useState(new Date().toISOString());
  const [showDateModal, setShowDateModal] = useState(false);
  const [dateInput, setDateInput] = useState('');

  useEffect(() => {
    const init = async () => {
      const programs = await getPrograms();
      const p = programs.find(p => p.id === programId) ?? null;
      setProgram(p);

      let baseDate = new Date().toISOString();

      if (sessionId) {
        const sessions = await getSessions();
        const s = sessions.find(s => s.id === sessionId) ?? null;
        if (s) {
          setExistingSession(s);
          baseDate = s.scheduledDate || s.date;
          setActualDate(baseDate);
          setDateInput(formatDMY(baseDate));
          if (s.exerciseLogs.length > 0) {
            setLogs(s.exerciseLogs);
            return;
          }
        }
      } else {
        setDateInput(formatDMY(baseDate));
      }

      if (p) {
        setLogs(
          p.exercises.map(ex => ({
            exerciseId: ex.id,
            exerciseName: ex.name,
            sets: Array.from({ length: ex.targetSets }, (_, i) => ({
              setNumber: i + 1,
              reps: ex.targetReps,
              weight: 0,
            })),
          }))
        );
      }
    };
    init();
  }, [programId, sessionId]);

  // ---- ניהול refs לניווט בין שדות ----
  const inputRefs = useRef<Record<string, TextInput | null>>({});
  const [focusedKey, setFocusedKey] = useState<string | null>(null);

  const inputKeys = useMemo(() => {
    const keys: string[] = [];
    logs.forEach((log, exIdx) => {
      log.sets.forEach((_, setIdx) => {
        keys.push(`${exIdx}-${setIdx}-reps`);
        keys.push(`${exIdx}-${setIdx}-weight`);
      });
    });
    return keys;
  }, [logs]);

  const focusedIdx = focusedKey ? inputKeys.indexOf(focusedKey) : -1;
  const isLastFocused = focusedIdx < 0 || focusedIdx === inputKeys.length - 1;

  const handleNext = () => {
    if (!isLastFocused) {
      inputRefs.current[inputKeys[focusedIdx + 1]]?.focus();
    } else {
      Keyboard.dismiss();
    }
  };

  // ---- עדכון משקל / חזרות ----
  // הטקסט הגולמי נשמר בזמן ההקלדה כדי שאפשר יהיה לרוקן שדה או להקליד "7."
  const repsKey = (exIdx: number, setIdx: number) => `${exIdx}-${setIdx}-reps`;
  const weightKey = (exIdx: number, setIdx: number) => `${exIdx}-${setIdx}-weight`;

  const updateReps = (exIdx: number, setIdx: number, value: string) => {
    const cleaned = value.replace(/\D/g, '');
    setRawText(prev => ({ ...prev, [repsKey(exIdx, setIdx)]: cleaned }));
    const num = parseInt(cleaned, 10);
    setLogs(prev => prev.map((log, i) => i !== exIdx ? log : {
      ...log,
      sets: log.sets.map((s, j) => j !== setIdx ? s : { ...s, reps: isNaN(num) ? 0 : num }),
    }));
  };

  const updateWeight = (exIdx: number, setIdx: number, value: string) => {
    const cleaned = value.replace(',', '.');
    setRawText(prev => ({ ...prev, [weightKey(exIdx, setIdx)]: cleaned }));
    const num = parseFloat(cleaned);
    setLogs(prev => prev.map((log, i) => i !== exIdx ? log : {
      ...log,
      sets: log.sets.map((s, j) => j !== setIdx ? s : { ...s, weight: isNaN(num) ? 0 : num }),
    }));
  };

  const commitText = (key: string) => {
    setRawText(prev => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const getRepsText = (exIdx: number, setIdx: number) => {
    const key = repsKey(exIdx, setIdx);
    if (key in rawText) return rawText[key];
    return String(logs[exIdx]?.sets[setIdx]?.reps ?? 0);
  };

  const getWeightText = (exIdx: number, setIdx: number) => {
    const key = weightKey(exIdx, setIdx);
    if (key in rawText) return rawText[key];
    const w = logs[exIdx]?.sets[setIdx]?.weight;
    return w === 0 ? '' : String(w);
  };

  const addSet = (exIdx: number) => {
    setLogs(prev =>
      prev.map((log, i) => {
        if (i !== exIdx) return log;
        const last = log.sets[log.sets.length - 1];
        return {
          ...log,
          sets: [
            ...log.sets,
            { setNumber: log.sets.length + 1, reps: last?.reps ?? 10, weight: last?.weight ?? 0 },
          ],
        };
      })
    );
  };

  const removeSet = (exIdx: number, setIdx: number) => {
    setLogs(prev =>
      prev.map((log, i) => {
        if (i !== exIdx) return log;
        const sets = log.sets.filter((_, j) => j !== setIdx).map((s, j) => ({ ...s, setNumber: j + 1 }));
        return { ...log, sets };
      })
    );
  };

  const confirmDateChange = () => {
    const iso = parseDMY(dateInput);
    if (!iso) {
      notify('תאריך לא תקין', 'הזן תאריך בפורמט DD/MM/YYYY');
      return;
    }
    setActualDate(iso);
    setShowDateModal(false);
  };

  const saveWorkout = async () => {
    if (!program) return;
    const session: WorkoutSession = {
      id: existingSession?.id ?? newId(),
      programId: program.id,
      traineeId: program.traineeId,
      scheduledDate: existingSession?.scheduledDate ?? actualDate,
      date: actualDate,
      isLogged: true,
      exerciseLogs: logs,
      notes: sessionNotes.trim() || undefined,
    };
    await saveSession(session);
    const goBack = () => {
      if (router.canGoBack()) router.back();
      else router.replace(`/program/${program.id}?name=${encodeURIComponent(program.name)}`);
    };
    // בדפדפן חוזרים ישר לרשימה — בלי חלון קופץ שחוסם את המסך
    if (Platform.OS === 'web') goBack();
    else notify('נשמר!', 'האימון נשמר בהצלחה', goBack);
  };

  if (!program) return null;

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <Stack.Screen options={{ title: 'רישום אימון' }} />
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.programName}>{decodeURIComponent(programName ?? '')}</Text>

        {/* תאריך */}
        <View style={styles.dateRow}>
          <TouchableOpacity onPress={() => { setDateInput(formatDMY(actualDate)); setShowDateModal(true); }}>
            <Text style={styles.dateEdit}>שנה</Text>
          </TouchableOpacity>
          <Text style={styles.dateText}>תאריך אימון: {formatDMY(actualDate)}</Text>
        </View>

        {logs.map((log, exIdx) => (
          <View key={log.exerciseId} style={styles.exCard}>
            <Text style={styles.exName}>{log.exerciseName}</Text>

            <View style={styles.setRow}>
              <Text style={[styles.setCell, styles.setHeader, { flex: 0.5 }]}>סט</Text>
              <Text style={[styles.setCell, styles.setHeader]}>חזרות</Text>
              <Text style={[styles.setCell, styles.setHeader]}>משקל (ק"ג)</Text>
              <View style={{ width: 28 }} />
            </View>

            {log.sets.map((set, setIdx) => (
              <View key={setIdx} style={styles.setRow}>
                <Text style={[styles.setCell, styles.setNum, { flex: 0.5 }]}>{set.setNumber}</Text>
                <TextInput
                  ref={r => { inputRefs.current[`${exIdx}-${setIdx}-reps`] = r; }}
                  style={[styles.setCell, styles.setInput]}
                  keyboardType="number-pad"
                  inputAccessoryViewID="numDone"
                  value={getRepsText(exIdx, setIdx)}
                  onChangeText={v => updateReps(exIdx, setIdx, v)}
                  onFocus={() => setFocusedKey(repsKey(exIdx, setIdx))}
                  onBlur={() => commitText(repsKey(exIdx, setIdx))}
                  selectTextOnFocus
                  textAlign="center"
                />
                <TextInput
                  ref={r => { inputRefs.current[`${exIdx}-${setIdx}-weight`] = r; }}
                  style={[styles.setCell, styles.setInput]}
                  keyboardType="decimal-pad"
                  inputAccessoryViewID="numDone"
                  value={getWeightText(exIdx, setIdx)}
                  placeholder="0"
                  placeholderTextColor={colors.placeholder}
                  onChangeText={v => updateWeight(exIdx, setIdx, v)}
                  onFocus={() => setFocusedKey(`${exIdx}-${setIdx}-weight`)}
                  onBlur={() => commitText(weightKey(exIdx, setIdx))}
                  selectTextOnFocus
                  textAlign="center"
                />
                <TouchableOpacity onPress={() => removeSet(exIdx, setIdx)} style={styles.removeSetBtn}>
                  <Text style={styles.removeSetText}>✕</Text>
                </TouchableOpacity>
              </View>
            ))}

            <TouchableOpacity style={styles.addSetBtn} onPress={() => addSet(exIdx)}>
              <Text style={styles.addSetText}>+ הוסף סט</Text>
            </TouchableOpacity>
          </View>
        ))}

        <View style={styles.notesSection}>
          <Text style={styles.notesLabel}>הערות לאימון</Text>
          <TextInput
            style={styles.notesInput}
            placeholder="הערות (אופציונלי)"
            placeholderTextColor={colors.placeholder}
            value={sessionNotes}
            onChangeText={setSessionNotes}
            multiline
            textAlign="right"
            textAlignVertical="top"
          />
        </View>

        <TouchableOpacity style={styles.saveBtn} onPress={saveWorkout}>
          <Text style={styles.saveBtnText}>שמור אימון</Text>
        </TouchableOpacity>
      </ScrollView>

      {Platform.OS === 'ios' && (
        <InputAccessoryView nativeID="numDone">
          <View style={styles.keyboardAccessory}>
            <TouchableOpacity onPress={handleNext} style={styles.keyboardDoneBtn}>
              <Text style={styles.keyboardDoneText}>
                {isLastFocused ? '✓ אשר' : 'הבא ›'}
              </Text>
            </TouchableOpacity>
          </View>
        </InputAccessoryView>
      )}

      {/* מודל עריכת תאריך */}
      <Modal visible={showDateModal} transparent animationType="fade">
        <Pressable style={styles.dateOverlay} onPress={() => setShowDateModal(false)}>
          <Pressable style={styles.dateModal}>
            <Text style={styles.dateModalTitle}>שנה תאריך אימון</Text>
            <TextInput
              style={styles.dateInput}
              placeholder="DD/MM/YYYY"
              placeholderTextColor={colors.placeholder}
              value={dateInput}
              onChangeText={v => setDateInput(maskDMY(v))}
              keyboardType="number-pad"
              textAlign="center"
              autoFocus
            />
            <TouchableOpacity style={styles.dateConfirmBtn} onPress={confirmDateChange}>
              <Text style={styles.dateConfirmText}>אשר</Text>
            </TouchableOpacity>
          </Pressable>
        </Pressable>
      </Modal>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md, gap: spacing.md, paddingBottom: 40 },
  programName: { fontSize: font.lg, fontWeight: 'bold', color: colors.textSecondary, textAlign: 'right' },

  dateRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  dateText: { fontSize: font.md, color: colors.text, textAlign: 'right' },
  dateEdit: { fontSize: font.sm, color: colors.primary, fontWeight: '600' },

  exCard: {
    backgroundColor: colors.card,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: spacing.sm,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  exName: { fontSize: font.md, fontWeight: 'bold', color: colors.text, textAlign: 'right' },
  setRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  // minWidth: 0 — בדפדפן שדה קלט לא מתכווץ בלי זה והשורה גולשת
  setCell: { flex: 1, minWidth: 0, textAlign: 'center' },
  setHeader: { fontSize: font.sm, color: colors.textSecondary, fontWeight: '600' },
  setNum: { fontSize: font.md, color: colors.primary, fontWeight: 'bold' },
  setInput: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    padding: spacing.sm,
    fontSize: font.md,
    color: colors.text,
  },
  removeSetBtn: { width: 28, alignItems: 'center' },
  removeSetText: { color: colors.danger, fontSize: font.md },
  addSetBtn: { alignSelf: 'flex-start' },
  addSetText: { color: colors.primary, fontSize: font.sm, fontWeight: '600' },
  notesSection: { gap: spacing.sm },
  notesLabel: { fontSize: font.md, fontWeight: '600', color: colors.text, textAlign: 'right' },
  notesInput: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.md,
    fontSize: font.md,
    color: colors.text,
    minHeight: 80,
  },
  saveBtn: {
    backgroundColor: colors.secondary,
    borderRadius: radius.md,
    padding: spacing.md + 4,
    alignItems: 'center',
  },
  saveBtnText: { color: '#fff', fontWeight: 'bold', fontSize: font.lg },

  keyboardAccessory: {
    backgroundColor: colors.card,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    alignItems: 'flex-end',
  },
  keyboardDoneBtn: { paddingHorizontal: spacing.md, paddingVertical: spacing.xs },
  keyboardDoneText: { color: colors.primary, fontWeight: '600', fontSize: font.md },

  dateOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'center', alignItems: 'center' },
  dateModal: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: spacing.lg,
    width: '80%',
    gap: spacing.md,
    alignItems: 'stretch',
  },
  dateModalTitle: { fontSize: font.lg, fontWeight: 'bold', color: colors.text, textAlign: 'right' },
  dateInput: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    padding: spacing.md,
    fontSize: font.xl,
    color: colors.text,
    letterSpacing: 2,
  },
  dateConfirmBtn: {
    backgroundColor: colors.primary,
    borderRadius: radius.sm,
    padding: spacing.md,
    alignItems: 'center',
  },
  dateConfirmText: { color: '#fff', fontWeight: 'bold', fontSize: font.md },
});
