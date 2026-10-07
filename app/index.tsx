import { useState, useCallback } from 'react';
import {
  View, Text, FlatList, TouchableOpacity, StyleSheet,
  Alert, TextInput, Modal, Pressable,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { Stack } from 'expo-router';
import { getTrainees, saveTrainee, deleteTrainee } from '../src/storage';
import { Trainee } from '../src/types';
import { colors, spacing, radius, font } from '../src/theme';

let idCounter = Date.now();
const newId = () => String(++idCounter);

export default function HomeScreen() {
  const router = useRouter();
  const [trainees, setTrainees] = useState<Trainee[]>([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [name, setName] = useState('');

  useFocusEffect(
    useCallback(() => {
      getTrainees().then(setTrainees);
    }, [])
  );

  const handleAdd = async () => {
    if (!name.trim()) return;
    const trainee: Trainee = {
      id: newId(),
      name: name.trim(),
      createdAt: new Date().toISOString(),
    };
    await saveTrainee(trainee);
    setName('');
    setModalVisible(false);
    getTrainees().then(setTrainees);
  };

  const handleDelete = (id: string, traineName: string) => {
    Alert.alert('מחיקת מתאמן', `למחוק את ${traineName}?`, [
      { text: 'ביטול', style: 'cancel' },
      {
        text: 'מחק',
        style: 'destructive',
        onPress: async () => {
          await deleteTrainee(id);
          getTrainees().then(setTrainees);
        },
      },
    ]);
  };

  return (
    <>
      <Stack.Screen options={{ title: 'המתאמנים שלי' }} />
      <View style={styles.container}>
        {trainees.length === 0 ? (
          <View style={styles.empty}>
            <Text style={styles.emptyText}>אין מתאמנים עדיין</Text>
            <Text style={styles.emptySubtext}>לחץ על + כדי להוסיף מתאמן</Text>
          </View>
        ) : (
          <FlatList
            data={trainees}
            keyExtractor={item => item.id}
            contentContainerStyle={styles.list}
            renderItem={({ item }) => (
              <TouchableOpacity
                style={styles.card}
                onPress={() => router.push(`/trainee/${item.id}?name=${encodeURIComponent(item.name)}`)}
                onLongPress={() => handleDelete(item.id, item.name)}
              >
                <View style={styles.avatar}>
                  <Text style={styles.avatarText}>{item.name.charAt(0)}</Text>
                </View>
                <View style={styles.cardContent}>
                  <Text style={styles.cardName}>{item.name}</Text>
                  <Text style={styles.cardSub}>לחץ לתוכניות · לחץ לחיצה ארוכה למחיקה</Text>
                </View>
                <Text style={styles.chevron}>›</Text>
              </TouchableOpacity>
            )}
          />
        )}

        <TouchableOpacity style={styles.fab} onPress={() => setModalVisible(true)}>
          <Text style={styles.fabText}>+</Text>
        </TouchableOpacity>

        <Modal visible={modalVisible} transparent animationType="fade">
          <Pressable style={styles.overlay} onPress={() => setModalVisible(false)}>
            <Pressable style={styles.modal}>
              <Text style={styles.modalTitle}>הוסף מתאמן</Text>
              <TextInput
                style={styles.input}
                placeholder="שם המתאמן"
                placeholderTextColor={colors.placeholder}
                value={name}
                onChangeText={setName}
                autoFocus
                textAlign="right"
              />
              <TouchableOpacity style={styles.btn} onPress={handleAdd}>
                <Text style={styles.btnText}>הוסף</Text>
              </TouchableOpacity>
            </Pressable>
          </Pressable>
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
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: spacing.md,
  },
  avatarText: { fontSize: font.lg, color: colors.primary, fontWeight: 'bold' },
  cardContent: { flex: 1 },
  cardName: { fontSize: font.md, fontWeight: '600', color: colors.text, textAlign: 'right' },
  cardSub: { fontSize: font.sm, color: colors.textSecondary, marginTop: 2, textAlign: 'right' },
  chevron: { fontSize: 24, color: colors.placeholder, marginRight: spacing.sm },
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
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modal: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: spacing.lg,
    width: '80%',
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
  btn: {
    backgroundColor: colors.primary,
    borderRadius: radius.sm,
    padding: spacing.md,
    alignItems: 'center',
  },
  btnText: { color: '#fff', fontWeight: 'bold', fontSize: font.md },
});
