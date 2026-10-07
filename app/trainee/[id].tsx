import { useState, useCallback } from 'react';
import {
  View, Text, FlatList, TouchableOpacity, StyleSheet,
  Alert, TextInput, Modal, Pressable,
} from 'react-native';
import { useRouter, useLocalSearchParams, useFocusEffect, Stack } from 'expo-router';
import { getProgramsByTrainee, saveProgram, deleteProgram } from '../../src/storage';
import { Program } from '../../src/types';
import { colors, spacing, radius, font } from '../../src/theme';

let idCounter = Date.now();
const newId = () => String(++idCounter);

const MONTHS = [
  'ינואר', 'פברואר', 'מרץ', 'אפריל', 'מאי', 'יוני',
  'יולי', 'אוגוסט', 'ספטמבר', 'אוקטובר', 'נובמבר', 'דצמבר',
];

// 0=ראשון(ד׳) … 5=שישי — ללא שבת
const DAYS = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי'];

function currentYear() { return new Date().getFullYear(); }
function currentMonthNum() { return new Date().getMonth() + 1; }

function monthStr(year: number, month: number) {
  return `${year}-${String(month).padStart(2, '0')}`;
}

function formatMonth(m: string) {
  const [year, mon] = m.split('-');
  return `${MONTHS[parseInt(mon) - 1]} ${year}`;
}

function formatWeeklyDays(days: number[]): string {
  return days.map(d => DAYS[d]).join(', ');
}

export default function TraineeScreen() {
  const router = useRouter();
  const { id, name } = useLocalSearchParams<{ id: string; name: string }>();
  const [programs, setPrograms] = useState<Program[]>([]);

  // מצב מודל יצירת תוכנית
  const [modalVisible, setModalVisible] = useState(false);
  const [progName, setProgName] = useState('');
  const [weeklyDays, setWeeklyDays] = useState<number[]>([]);

  // בוחר חודש
  const [pickerYear, setPickerYear] = useState(currentYear());
  const [pickerMonth, setPickerMonth] = useState(currentMonthNum());
  const [showMonthPicker, setShowMonthPicker] = useState(false);

  useFocusEffect(
    useCallback(() => {
      getProgramsByTrainee(id).then(setPrograms);
    }, [id])
  );

  const toggleDay = (d: number) =>
    setWeeklyDays(prev =>
      prev.includes(d) ? prev.filter(x => x !== d) : [...prev, d].sort((a, b) => a - b)
    );

  const resetModal = () => {
    setProgName('');
    setWeeklyDays([]);
    setPickerYear(currentYear());
    setPickerMonth(currentMonthNum());
    setModalVisible(false);
  };

  const handleAdd = async () => {
    if (!progName.trim()) return;
    const program: Program = {
      id: newId(),
      traineeId: id,
      name: progName.trim(),
      month: monthStr(pickerYear, pickerMonth),
      exercises: [],
      weeklyDays: weeklyDays.length > 0 ? weeklyDays : undefined,
      createdAt: new Date().toISOString(),
    };
    await saveProgram(program);
    // Placeholders יוצרו רק לאחר הוספת תרגילים (ב-program/[id].tsx)
    resetModal();
    getProgramsByTrainee(id).then(setPrograms);
  };

  const handleDelete = (pid: string, pname: string) => {
    Alert.alert('מחיקת תוכנית', `למחוק את "${pname}"?`, [
      { text: 'ביטול', style: 'cancel' },
      {
        text: 'מחק', style: 'destructive',
        onPress: async () => {
          await deleteProgram(pid);
          getProgramsByTrainee(id).then(setPrograms);
        },
      },
    ]);
  };

  return (
    <>
      <Stack.Screen options={{ title: decodeURIComponent(name ?? '') }} />
      <View style={styles.container}>
        {programs.length === 0 ? (
          <View style={styles.empty}>
            <Text style={styles.emptyText}>אין תוכניות עדיין</Text>
            <Text style={styles.emptySubtext}>לחץ על + להוסיף תוכנית חודשית</Text>
          </View>
        ) : (
          <FlatList
            data={programs}
            keyExtractor={item => item.id}
            contentContainerStyle={styles.list}
            renderItem={({ item }) => (
              <TouchableOpacity
                style={styles.card}
                onPress={() => router.push(`/program/${item.id}?name=${encodeURIComponent(item.name)}`)}
                onLongPress={() => handleDelete(item.id, item.name)}
              >
                <View style={styles.monthBadge}>
                  <Text style={styles.monthText}>{formatMonth(item.month)}</Text>
                </View>
                <View style={styles.cardContent}>
                  <Text style={styles.cardName}>{item.name}</Text>
                  <Text style={styles.cardSub}>{item.exercises.length} תרגילים</Text>
                  {item.weeklyDays?.length ? (
                    <Text style={styles.cardDays}>{formatWeeklyDays(item.weeklyDays)}</Text>
                  ) : null}
                </View>
                <Text style={styles.chevron}>›</Text>
              </TouchableOpacity>
            )}
          />
        )}

        <TouchableOpacity style={styles.fab} onPress={() => setModalVisible(true)}>
          <Text style={styles.fabText}>+</Text>
        </TouchableOpacity>

        {/* מודל יצירת תוכנית */}
        <Modal visible={modalVisible} transparent animationType="fade">
          <Pressable style={styles.overlay} onPress={resetModal}>
            <Pressable style={styles.modal}>
              <Text style={styles.modalTitle}>תוכנית חדשה</Text>

              <TextInput
                style={styles.input}
                placeholder="שם התוכנית (למשל: כוח + נפח)"
                placeholderTextColor={colors.placeholder}
                value={progName}
                onChangeText={setProgName}
                autoFocus
                textAlign="right"
              />

              {/* בחירת חודש */}
              <Text style={styles.label}>חודש</Text>
              <TouchableOpacity
                style={styles.monthPickerTrigger}
                onPress={() => setShowMonthPicker(true)}
              >
                <Text style={styles.monthPickerTriggerText}>
                  {MONTHS[pickerMonth - 1]} {pickerYear}
                </Text>
                <Text style={styles.monthPickerArrow}>▾</Text>
              </TouchableOpacity>

              {/* ימי אימון */}
              <Text style={styles.label}>ימי אימון קבועים (אופציונלי)</Text>
              <View style={styles.daysRow}>
                {DAYS.map((day, i) => (
                  <TouchableOpacity
                    key={i}
                    style={[styles.dayBtn, weeklyDays.includes(i) && styles.dayBtnActive]}
                    onPress={() => toggleDay(i)}
                  >
                    <Text style={[styles.dayText, weeklyDays.includes(i) && styles.dayTextActive]}>
                      {day}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <TouchableOpacity style={styles.btn} onPress={handleAdd}>
                <Text style={styles.btnText}>צור תוכנית</Text>
              </TouchableOpacity>
            </Pressable>
          </Pressable>

          {/* בוחר חודש — מקונן בתוך המודל הראשי */}
          <Modal visible={showMonthPicker} transparent animationType="slide">
            <Pressable style={styles.pickerOverlay} onPress={() => setShowMonthPicker(false)}>
              <Pressable style={styles.pickerSheet}>
                <View style={styles.pickerHandle} />
                <Text style={styles.modalTitle}>בחר חודש ושנה</Text>

                {/* בחירת שנה */}
                <View style={styles.yearRow}>
                  <TouchableOpacity onPress={() => setPickerYear(y => y + 1)} style={styles.yearArrowBtn}>
                    <Text style={styles.yearArrow}>›</Text>
                  </TouchableOpacity>
                  <Text style={styles.yearText}>{pickerYear}</Text>
                  <TouchableOpacity onPress={() => setPickerYear(y => y - 1)} style={styles.yearArrowBtn}>
                    <Text style={styles.yearArrow}>‹</Text>
                  </TouchableOpacity>
                </View>

                {/* גריד חודשים */}
                <View style={styles.monthGrid}>
                  {MONTHS.map((m, i) => (
                    <TouchableOpacity
                      key={i}
                      style={[styles.monthGridBtn, pickerMonth === i + 1 && styles.monthGridBtnActive]}
                      onPress={() => {
                        setPickerMonth(i + 1);
                        setShowMonthPicker(false);
                      }}
                    >
                      <Text style={[styles.monthGridText, pickerMonth === i + 1 && styles.monthGridTextActive]}>
                        {m}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </Pressable>
            </Pressable>
          </Modal>
        </Modal>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  list: { padding: spacing.md, gap: spacing.sm },
  empty: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: spacing.sm },
  emptyText: { fontSize: font.lg, color: colors.text, fontWeight: '600' },
  emptySubtext: { fontSize: font.md, color: colors.textSecondary },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.md,
    padding: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 }, elevation: 2,
  },
  monthBadge: {
    backgroundColor: colors.secondaryLight,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    marginLeft: spacing.md,
  },
  monthText: { fontSize: font.sm, color: colors.secondary, fontWeight: '600' },
  cardContent: { flex: 1 },
  cardName: { fontSize: font.md, fontWeight: '600', color: colors.text, textAlign: 'right' },
  cardSub: { fontSize: font.sm, color: colors.textSecondary, marginTop: 2, textAlign: 'right' },
  cardDays: { fontSize: font.sm, color: colors.primary, marginTop: 2, textAlign: 'right' },
  chevron: { fontSize: 24, color: colors.placeholder, marginRight: spacing.sm },
  fab: {
    position: 'absolute', bottom: 32, left: 24,
    width: 56, height: 56, borderRadius: 28,
    backgroundColor: colors.primary, justifyContent: 'center', alignItems: 'center',
    shadowColor: colors.primary, shadowOpacity: 0.4, shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 }, elevation: 6,
  },
  fabText: { fontSize: 30, color: '#fff', lineHeight: 34 },

  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'center', alignItems: 'center' },
  modal: {
    backgroundColor: colors.card, borderRadius: radius.lg,
    padding: spacing.lg, width: '90%', gap: spacing.md,
  },
  modalTitle: { fontSize: font.lg, fontWeight: 'bold', color: colors.text, textAlign: 'right' },
  label: { fontSize: font.sm, color: colors.textSecondary, textAlign: 'right', marginBottom: -spacing.xs },
  input: {
    borderWidth: 1, borderColor: colors.border,
    borderRadius: radius.sm, padding: spacing.md,
    fontSize: font.md, color: colors.text,
  },

  // בוחר חודש — trigger
  monthPickerTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1, borderColor: colors.border,
    borderRadius: radius.sm, padding: spacing.md,
  },
  monthPickerTriggerText: { fontSize: font.md, color: colors.text, fontWeight: '500' },
  monthPickerArrow: { fontSize: font.md, color: colors.textSecondary },

  // ימי שבוע — מאוחד LTR
  daysRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    direction: 'ltr',  // ראשון בשמאל
  } as any,
  dayBtn: {
    paddingHorizontal: spacing.sm, paddingVertical: spacing.xs,
    borderRadius: 20, borderWidth: 1, borderColor: colors.border,
  },
  dayBtnActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  dayText: { fontSize: font.sm, color: colors.text },
  dayTextActive: { color: '#fff', fontWeight: '600' },

  btn: { backgroundColor: colors.primary, borderRadius: radius.sm, padding: spacing.md, alignItems: 'center' },
  btnText: { color: '#fff', fontWeight: 'bold', fontSize: font.md },

  // Bottom sheet של בוחר חודש
  pickerOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  pickerSheet: {
    backgroundColor: colors.card,
    borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg,
    padding: spacing.lg, paddingBottom: 36, gap: spacing.md,
  },
  pickerHandle: {
    width: 40, height: 4, borderRadius: 2,
    backgroundColor: colors.border, alignSelf: 'center',
  },

  // בחירת שנה
  yearRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.lg },
  yearArrowBtn: { padding: spacing.sm },
  yearArrow: { fontSize: font.xxl, color: colors.primary, fontWeight: 'bold' },
  yearText: { fontSize: font.xl, fontWeight: 'bold', color: colors.text, minWidth: 60, textAlign: 'center' },

  // גריד חודשים
  monthGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  monthGridBtn: {
    width: '30%',
    paddingVertical: spacing.sm,
    borderRadius: radius.sm,
    borderWidth: 1, borderColor: colors.border,
    alignItems: 'center',
  },
  monthGridBtnActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  monthGridText: { fontSize: font.sm, color: colors.text },
  monthGridTextActive: { color: '#fff', fontWeight: '600' },
});
