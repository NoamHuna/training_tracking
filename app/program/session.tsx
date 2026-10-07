import { useState, useEffect } from 'react';
import { View, Text, ScrollView, StyleSheet } from 'react-native';
import { useLocalSearchParams, Stack } from 'expo-router';
import { getSessions } from '../../src/storage';
import { WorkoutSession } from '../../src/types';
import { colors, spacing, radius, font } from '../../src/theme';

function formatDate(iso: string) {
  const d = new Date(iso);
  return `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export default function SessionScreen() {
  const { sessionId } = useLocalSearchParams<{ sessionId: string }>();
  const [session, setSession] = useState<WorkoutSession | null>(null);

  useEffect(() => {
    getSessions().then(all => {
      setSession(all.find(s => s.id === sessionId) ?? null);
    });
  }, [sessionId]);

  if (!session) return null;

  const totalVolume = session.exerciseLogs.reduce((acc, log) =>
    acc + log.sets.reduce((a, s) => a + s.reps * s.weight, 0), 0
  );

  return (
    <>
      <Stack.Screen options={{ title: `אימון ${formatDate(session.date)}` }} />
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        {/* Summary */}
        <View style={styles.summaryRow}>
          <View style={styles.summaryCard}>
            <Text style={styles.summaryValue}>{session.exerciseLogs.length}</Text>
            <Text style={styles.summaryLabel}>תרגילים</Text>
          </View>
          <View style={styles.summaryCard}>
            <Text style={styles.summaryValue}>
              {session.exerciseLogs.reduce((a, l) => a + l.sets.length, 0)}
            </Text>
            <Text style={styles.summaryLabel}>סטים</Text>
          </View>
          <View style={styles.summaryCard}>
            <Text style={styles.summaryValue}>{totalVolume.toLocaleString()}</Text>
            <Text style={styles.summaryLabel}>ק"ג נפח</Text>
          </View>
        </View>

        {session.notes ? (
          <View style={styles.notesCard}>
            <Text style={styles.notesLabel}>הערות</Text>
            <Text style={styles.notesText}>{session.notes}</Text>
          </View>
        ) : null}

        {session.exerciseLogs.map((log, idx) => (
          <View key={log.exerciseId} style={styles.exCard}>
            <Text style={styles.exName}>{log.exerciseName}</Text>

            <View style={styles.setRow}>
              <Text style={[styles.cell, styles.header, { flex: 0.5 }]}>סט</Text>
              <Text style={[styles.cell, styles.header]}>חזרות</Text>
              <Text style={[styles.cell, styles.header]}>משקל (ק"ג)</Text>
              <Text style={[styles.cell, styles.header]}>נפח</Text>
            </View>

            {log.sets.map((set, si) => (
              <View key={si} style={[styles.setRow, si % 2 === 0 && styles.rowEven]}>
                <Text style={[styles.cell, styles.setNum, { flex: 0.5 }]}>{set.setNumber}</Text>
                <Text style={styles.cell}>{set.reps}</Text>
                <Text style={styles.cell}>{set.weight}</Text>
                <Text style={[styles.cell, styles.volume]}>{(set.reps * set.weight).toLocaleString()}</Text>
              </View>
            ))}

            <View style={styles.exTotal}>
              <Text style={styles.exTotalText}>
                נפח כולל: {log.sets.reduce((a, s) => a + s.reps * s.weight, 0).toLocaleString()} ק"ג
              </Text>
            </View>
          </View>
        ))}
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md, gap: spacing.md, paddingBottom: 40 },
  summaryRow: { flexDirection: 'row', gap: spacing.md },
  summaryCard: {
    flex: 1,
    backgroundColor: colors.card,
    borderRadius: radius.md,
    padding: spacing.md,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  summaryValue: { fontSize: font.xxl, fontWeight: 'bold', color: colors.primary },
  summaryLabel: { fontSize: font.sm, color: colors.textSecondary, marginTop: 2 },
  notesCard: {
    backgroundColor: colors.card,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: spacing.xs,
  },
  notesLabel: { fontSize: font.sm, color: colors.textSecondary, fontWeight: '600', textAlign: 'right' },
  notesText: { fontSize: font.md, color: colors.text, textAlign: 'right' },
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
  setRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 4 },
  rowEven: { backgroundColor: colors.background, borderRadius: 4 },
  cell: { flex: 1, textAlign: 'center', fontSize: font.sm, color: colors.text },
  header: { fontWeight: '600', color: colors.textSecondary },
  setNum: { fontWeight: 'bold', color: colors.primary },
  volume: { color: colors.secondary, fontWeight: '600' },
  exTotal: { borderTopWidth: 1, borderTopColor: colors.border, paddingTop: spacing.sm },
  exTotalText: { fontSize: font.sm, fontWeight: '600', color: colors.secondary, textAlign: 'right' },
});
