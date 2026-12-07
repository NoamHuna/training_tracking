import { useState, useCallback, useMemo, useRef } from 'react';
import {
  View, Text, FlatList, TouchableOpacity, StyleSheet,
  TextInput, Modal, Pressable, SectionList,
  InputAccessoryView, Keyboard, Platform,
} from 'react-native';
import { useRouter, useLocalSearchParams, useFocusEffect, Stack } from 'expo-router';
import { getPrograms, saveProgram, getSessionsByProgram, deleteSession, buildPlaceholderSessions, saveSessions } from '../../src/storage';
import { Program, Exercise, WorkoutSession } from '../../src/types';
import { colors, spacing, radius, font } from '../../src/theme';
import { EXERCISE_BANK } from '../../src/exerciseBank';
import { confirmDelete } from '../../src/dialogs';

let idCounter = Date.now();
const newId = () => String(++idCounter);

function formatDate(iso: string) {
  const d = new Date(iso);
  return `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}`;
}

export default function ProgramScreen() {
  const router = useRouter();
  const { id, name } = useLocalSearchParams<{ id: string; name: string }>();
  const [program, setProgram] = useState<Program | null>(null);
  const [sessions, setSessions] = useState<WorkoutSession[]>([]);
  const [tab, setTab] = useState<'exercises' | 'sessions'>('exercises');

  // Exercise modal
  const [exModal, setExModal] = useState(false);
  const [exName, setExName] = useState('');
  const [exSets, setExSets] = useState('3');
  const [exReps, setExReps] = useState('10');
  const [exNotes, setExNotes] = useState('');

  // Refs for number-pad navigation in exercise modal
  const setsRef = useRef<TextInput>(null);
  const repsRef = useRef<TextInput>(null);
  const [focusedExField, setFocusedExField] = useState<'sets' | 'reps' | null>(null);

  // Exercise bank picker
  const [bankModal, setBankModal] = useState(false);
  const [bankSearch, setBankSearch] = useState('');

  const filteredBank = useMemo(() =>
    EXERCISE_BANK
      .map(({ group, exercises }) => ({
        title: group,
        data: bankSearch.trim()
          ? exercises.filter(ex => ex.includes(bankSearch.trim()))
          : exercises,
      }))
      .filter(g => g.data.length > 0),
    [bankSearch]
  );

  const pickFromBank = (name: string) => {
    setExName(name);
    setBankModal(false);
    setBankSearch('');
  };

  useFocusEffect(
    useCallback(() => {
      getPrograms().then(all => {
        const p = all.find(p => p.id === id) ?? null;
        setProgram(p);
      });
      getSessionsByProgram(id).then(setSessions);
    }, [id])
  );

  const addExercise = async () => {
    if (!exName.trim() || !program) return;
    const exercise: Exercise = {
      id: newId(),
      name: exName.trim(),
      targetSets: parseInt(exSets) || 3,
      targetReps: parseInt(exReps) || 10,
      notes: exNotes.trim() || undefined,
    };
    const updated = { ...program, exercises: [...program.exercises, exercise] };
    await saveProgram(updated);
    setProgram(updated);

    // צור placeholders בפעם הראשונה שתרגיל נוסף, אם ימי שבוע מוגדרים
    if (updated.weeklyDays?.length) {
      const currentSessions = await getSessionsByProgram(id);
      const existingIds = new Set(currentSessions.map(s => s.id));
      const newPlaceholders = buildPlaceholderSessions(updated, existingIds);
      if (newPlaceholders.length > 0) {
        await saveSessions(newPlaceholders);
        getSessionsByProgram(id).then(setSessions);
      }
    }

    setExName(''); setExSets('3'); setExReps('10'); setExNotes('');
    setExModal(false);
  };

  const removeExercise = (exId: string, exName: string) => {
    confirmDelete('מחיקת תרגיל', `למחוק את "${exName}"?`, async () => {
      if (!program) return;
      const updated = { ...program, exercises: program.exercises.filter(e => e.id !== exId) };
      await saveProgram(updated);
      setProgram(updated);
    });
  };

  const removeSession = (sid: string) => {
    confirmDelete('מחיקת אימון', 'למחוק את האימון הזה?', async () => {
      await deleteSession(sid);
      getSessionsByProgram(id).then(setSessions);
    });
  };

  const loggedCount = sessions.filter(s => s.isLogged !== false).length;

  return (
    <>
      <Stack.Screen
        options={{
          title: decodeURIComponent(name ?? ''),
          headerRight: () => program ? (
            <TouchableOpacity
              onPress={() => router.push(`/program/log?programId=${id}&programName=${encodeURIComponent(name ?? '')}`)}
              style={{ marginLeft: 12 }}
            >
              <Text style={{ color: '#fff', fontWeight: 'bold', fontSize: 16 }}>+ אימון</Text>
            </TouchableOpacity>
          ) : null,
        }}
      />
      <View style={styles.container}>
        {/* Tabs */}
        <View style={styles.tabs}>
          <TouchableOpacity
            style={[styles.tab, tab === 'exercises' && styles.tabActive]}
            onPress={() => setTab('exercises')}
          >
            <Text style={[styles.tabText, tab === 'exercises' && styles.tabTextActive]}>תרגילים</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, tab === 'sessions' && styles.tabActive]}
            onPress={() => setTab('sessions')}
          >
            <Text style={[styles.tabText, tab === 'sessions' && styles.tabTextActive]}>
              אימונים ({loggedCount}/{sessions.length})
            </Text>
          </TouchableOpacity>
        </View>

        {tab === 'exercises' ? (
          <>
            {!program || program.exercises.length === 0 ? (
              <View style={styles.empty}>
                <Text style={styles.emptyText}>אין תרגילים בתוכנית</Text>
                <Text style={styles.emptySubtext}>לחץ + להוסיף תרגיל</Text>
              </View>
            ) : (
              <FlatList
                data={program.exercises}
                keyExtractor={item => item.id}
                contentContainerStyle={styles.list}
                renderItem={({ item, index }) => (
                  <TouchableOpacity
                    style={styles.exCard}
                    onLongPress={() => removeExercise(item.id, item.name)}
                  >
                    <View style={styles.exNum}>
                      <Text style={styles.exNumText}>{index + 1}</Text>
                    </View>
                    <View style={styles.exContent}>
                      <Text style={styles.exName}>{item.name}</Text>
                      <View style={styles.exStats}>
                        <View style={styles.statChip}>
                          <Text style={styles.statText}>{item.targetSets} סטים</Text>
                        </View>
                        <View style={styles.statChip}>
                          <Text style={styles.statText}>{item.targetReps} חזרות</Text>
                        </View>
                      </View>
                      {item.notes ? (
                        <Text style={styles.exNotes}>{item.notes}</Text>
                      ) : null}
                    </View>
                  </TouchableOpacity>
                )}
              />
            )}
            <TouchableOpacity style={styles.fab} onPress={() => setExModal(true)}>
              <Text style={styles.fabText}>+</Text>
            </TouchableOpacity>
          </>
        ) : (
          <>
            {sessions.length === 0 ? (
              <View style={styles.empty}>
                <Text style={styles.emptyText}>אין אימונים מוקלטים</Text>
                <Text style={styles.emptySubtext}>לחץ "+ אימון" למעלה להוסיף</Text>
              </View>
            ) : (
              <FlatList
                data={sessions}
                keyExtractor={item => item.id}
                contentContainerStyle={styles.list}
                renderItem={({ item }) => {
                  const isPlaceholder = item.isLogged === false;
                  // אימון שנרשם מציג את התאריך בפועל, מתוכנן — את התאריך המתוכנן
                  const displayDate = isPlaceholder ? (item.scheduledDate || item.date) : item.date;
                  // "לא בוצע" רק מהיום שאחרי — אימון של היום עדיין מתוכנן
                  const startOfToday = new Date();
                  startOfToday.setHours(0, 0, 0, 0);
                  const isPast = isPlaceholder && new Date(displayDate) < startOfToday;
                  return (
                    <TouchableOpacity
                      style={[
                        styles.sessionCard,
                        isPlaceholder && (isPast ? styles.sessionMissed : styles.sessionPlanned),
                      ]}
                      onPress={() => {
                        if (isPlaceholder) {
                          router.push(
                            `/program/log?sessionId=${encodeURIComponent(item.id)}&programId=${id}&programName=${encodeURIComponent(name ?? '')}`
                          );
                        } else {
                          router.push(`/program/session?sessionId=${item.id}`);
                        }
                      }}
                      onLongPress={() => removeSession(item.id)}
                    >
                      <View style={styles.sessionHeader}>
                        <Text style={styles.sessionDate}>{formatDate(displayDate)}</Text>
                        {isPlaceholder && (
                          <View style={[styles.badge, isPast ? styles.badgeMissed : styles.badgePlanned]}>
                            <Text style={styles.badgeText}>{isPast ? 'לא בוצע' : 'מתוכנן'}</Text>
                          </View>
                        )}
                      </View>
                      {isPlaceholder ? (
                        <Text style={styles.sessionSub}>
                          {program?.exercises.length
                            ? program.exercises.map(e => e.name).join(' · ')
                            : 'לחץ לרישום האימון'}
                        </Text>
                      ) : (
                        <>
                          <Text style={styles.sessionSub}>{item.exerciseLogs.length} תרגילים בוצעו</Text>
                          {item.notes ? <Text style={styles.sessionNotes}>{item.notes}</Text> : null}
                        </>
                      )}
                    </TouchableOpacity>
                  );
                }}
              />
            )}
          </>
        )}

        {/* Exercise modal */}
        <Modal visible={exModal} transparent animationType="fade">
          <Pressable style={styles.overlay} onPress={() => setExModal(false)}>
            <Pressable style={styles.modal}>
              <Text style={styles.modalTitle}>הוסף תרגיל</Text>

              <TouchableOpacity style={styles.bankPickerBtn} onPress={() => setBankModal(true)}>
                <Text style={styles.bankPickerBtnText}>בחר מהבנק</Text>
              </TouchableOpacity>

              <TextInput
                style={styles.input}
                placeholder="או הקלד שם תרגיל"
                placeholderTextColor={colors.placeholder}
                value={exName}
                onChangeText={setExName}
                textAlign="right"
              />
              <View style={styles.row}>
                <View style={styles.half}>
                  <Text style={styles.label}>סטים</Text>
                  <TextInput
                    ref={setsRef}
                    style={styles.input}
                    keyboardType="number-pad"
                    inputAccessoryViewID="numDone"
                    value={exSets}
                    onChangeText={setExSets}
                    onFocus={() => setFocusedExField('sets')}
                    textAlign="center"
                  />
                </View>
                <View style={styles.half}>
                  <Text style={styles.label}>חזרות</Text>
                  <TextInput
                    ref={repsRef}
                    style={styles.input}
                    keyboardType="number-pad"
                    inputAccessoryViewID="numDone"
                    value={exReps}
                    onChangeText={setExReps}
                    onFocus={() => setFocusedExField('reps')}
                    textAlign="center"
                  />
                </View>
              </View>
              <TextInput
                style={styles.input}
                placeholder="הערות (אופציונלי)"
                placeholderTextColor={colors.placeholder}
                value={exNotes}
                onChangeText={setExNotes}
                textAlign="right"
              />
              <TouchableOpacity style={styles.btn} onPress={addExercise}>
                <Text style={styles.btnText}>הוסף</Text>
              </TouchableOpacity>
            </Pressable>
          </Pressable>

          {/* Bank picker nested inside exercise modal so iOS can stack them */}
          <Modal visible={bankModal} transparent animationType="slide">
            <Pressable style={styles.bankOverlay} onPress={() => { setBankModal(false); setBankSearch(''); }}>
              <Pressable style={styles.bankSheet}>
                <View style={styles.bankHandle} />
                <Text style={styles.modalTitle}>בנק תרגילים</Text>
                <TextInput
                  style={[styles.input, styles.bankSearch]}
                  placeholder="חפש תרגיל..."
                  placeholderTextColor={colors.placeholder}
                  value={bankSearch}
                  onChangeText={setBankSearch}
                  textAlign="right"
                  autoFocus
                />
                <SectionList
                  sections={filteredBank}
                  keyExtractor={(item, idx) => item + idx}
                  stickySectionHeadersEnabled
                  renderSectionHeader={({ section: { title } }) => (
                    <View style={styles.bankGroupHeader}>
                      <Text style={styles.bankGroupText}>{title}</Text>
                    </View>
                  )}
                  renderItem={({ item }) => (
                    <TouchableOpacity style={styles.bankItem} onPress={() => pickFromBank(item)}>
                      <Text style={styles.bankItemText}>{item}</Text>
                    </TouchableOpacity>
                  )}
                  ItemSeparatorComponent={() => <View style={styles.bankSeparator} />}
                />
              </Pressable>
            </Pressable>
          </Modal>
        </Modal>

        {Platform.OS === 'ios' && (
          <InputAccessoryView nativeID="numDone">
            <View style={styles.keyboardAccessory}>
              <TouchableOpacity
                onPress={() => {
                  if (focusedExField === 'sets') {
                    repsRef.current?.focus();
                  } else {
                    Keyboard.dismiss();
                  }
                }}
                style={styles.keyboardDoneBtn}
              >
                <Text style={styles.keyboardDoneText}>
                  {focusedExField === 'sets' ? 'הבא ›' : '✓ אשר'}
                </Text>
              </TouchableOpacity>
            </View>
          </InputAccessoryView>
        )}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  tabs: { flexDirection: 'row', backgroundColor: colors.card, borderBottomWidth: 1, borderBottomColor: colors.border },
  tab: { flex: 1, paddingVertical: spacing.md, alignItems: 'center' },
  tabActive: { borderBottomWidth: 2, borderBottomColor: colors.primary },
  tabText: { fontSize: font.md, color: colors.textSecondary, fontWeight: '500' },
  tabTextActive: { color: colors.primary, fontWeight: 'bold' },
  list: { padding: spacing.md, gap: spacing.sm },
  empty: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: spacing.sm },
  emptyText: { fontSize: font.lg, color: colors.text, fontWeight: '600' },
  emptySubtext: { fontSize: font.md, color: colors.textSecondary },
  exCard: {
    backgroundColor: colors.card,
    borderRadius: radius.md,
    padding: spacing.md,
    flexDirection: 'row',
    alignItems: 'flex-start',
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  exNum: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: spacing.md,
  },
  exNumText: { fontSize: font.sm, color: colors.primary, fontWeight: 'bold' },
  exContent: { flex: 1 },
  exName: { fontSize: font.md, fontWeight: '600', color: colors.text, textAlign: 'right' },
  exStats: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.xs, justifyContent: 'flex-end' },
  statChip: {
    backgroundColor: colors.secondaryLight,
    borderRadius: 20,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
  },
  statText: { fontSize: font.sm, color: colors.secondary, fontWeight: '600' },
  exNotes: { fontSize: font.sm, color: colors.textSecondary, marginTop: spacing.xs, textAlign: 'right' },
  sessionCard: {
    backgroundColor: colors.card,
    borderRadius: radius.md,
    padding: spacing.md,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  sessionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sessionPlanned: { borderRightWidth: 4, borderRightColor: colors.primary },
  sessionMissed: { borderRightWidth: 4, borderRightColor: colors.danger },
  badge: { paddingHorizontal: spacing.sm, paddingVertical: 2, borderRadius: 10 },
  badgePlanned: { backgroundColor: colors.primaryLight },
  badgeMissed: { backgroundColor: colors.dangerLight },
  badgeText: { fontSize: font.sm - 1, fontWeight: '600', color: colors.text },
  sessionDate: { fontSize: font.md, fontWeight: 'bold', color: colors.text, textAlign: 'right' },
  sessionSub: { fontSize: font.sm, color: colors.textSecondary, marginTop: 2, textAlign: 'right' },
  sessionNotes: { fontSize: font.sm, color: colors.textSecondary, marginTop: spacing.xs, fontStyle: 'italic', textAlign: 'right' },
  fab: {
    position: 'absolute',
    bottom: 32,
    left: 24,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: colors.primary,
    shadowOpacity: 0.4,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  fabText: { fontSize: 30, color: '#fff', lineHeight: 34 },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'center', alignItems: 'center' },
  modal: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: spacing.lg,
    width: '85%',
    gap: spacing.md,
  },
  modalTitle: { fontSize: font.lg, fontWeight: 'bold', color: colors.text, textAlign: 'right' },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    padding: spacing.md,
    fontSize: font.md,
    color: colors.text,
  },
  row: { flexDirection: 'row', gap: spacing.md },
  half: { flex: 1, gap: spacing.xs },
  label: { fontSize: font.sm, color: colors.textSecondary, textAlign: 'right' },
  btn: { backgroundColor: colors.primary, borderRadius: radius.sm, padding: spacing.md, alignItems: 'center' },
  btnText: { color: '#fff', fontWeight: 'bold', fontSize: font.md },

  bankPickerBtn: {
    borderWidth: 1.5,
    borderColor: colors.primary,
    borderRadius: radius.sm,
    padding: spacing.md,
    alignItems: 'center',
  },
  bankPickerBtnText: { color: colors.primary, fontWeight: '600', fontSize: font.md },

  bankOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  bankSheet: {
    backgroundColor: colors.card,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    padding: spacing.lg,
    paddingBottom: 36,
    maxHeight: '80%',
  },
  bankHandle: {
    width: 40, height: 4, borderRadius: 2,
    backgroundColor: colors.border,
    alignSelf: 'center', marginBottom: spacing.md,
  },
  bankSearch: { marginBottom: spacing.sm },
  bankGroupHeader: {
    backgroundColor: colors.primaryLight,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
  },
  bankGroupText: { fontSize: font.sm, fontWeight: 'bold', color: colors.primary, textAlign: 'right' },
  bankItem: { paddingVertical: spacing.md, paddingHorizontal: spacing.md },
  bankItemText: { fontSize: font.md, color: colors.text, textAlign: 'right' },
  bankSeparator: { height: 1, backgroundColor: colors.border, marginHorizontal: spacing.md },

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
});
