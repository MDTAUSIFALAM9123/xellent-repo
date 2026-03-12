import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, StyleSheet, Platform, Pressable, Alert, Modal, TextInput } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeInDown } from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useData, Batch } from '@/contexts/DataContext';
import { Colors } from '@/constants/colors';

export default function AdminBatches() {
  const insets = useSafeAreaInsets();
  const { batches, courses, enrollments, addBatch, updateBatch, deleteBatch } = useData();
  const [teachers, setTeachers] = useState<any[]>([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingBatch, setEditingBatch] = useState<Batch | null>(null);
  const [name, setName] = useState('');
  const [selectedCourse, setSelectedCourse] = useState('');
  const [selectedTeacher, setSelectedTeacher] = useState('');

  useEffect(() => {
    AsyncStorage.getItem('@xellent_users').then(raw => {
      const users = raw ? JSON.parse(raw) : [];
      setTeachers(users.filter((u: any) => u.role === 'TEACHER'));
    });
  }, []);

  const openAdd = () => { setEditingBatch(null); setName(''); setSelectedCourse(courses[0]?.id ?? ''); setSelectedTeacher(teachers[0]?.id ?? ''); setModalVisible(true); };
  const openEdit = (batch: Batch) => { setEditingBatch(batch); setName(batch.name); setSelectedCourse(batch.courseId); setSelectedTeacher(batch.teacherId); setModalVisible(true); };

  const handleSave = async () => {
    if (!name.trim() || !selectedCourse || !selectedTeacher) { Alert.alert('Error', 'All fields are required.'); return; }
    if (editingBatch) {
      await updateBatch(editingBatch.id, { name: name.trim(), courseId: selectedCourse, teacherId: selectedTeacher });
    } else {
      await addBatch({ name: name.trim(), courseId: selectedCourse, teacherId: selectedTeacher });
    }
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setModalVisible(false);
  };

  const handleDelete = (id: string, batchName: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    Alert.alert('Delete Batch', `Delete "${batchName}"?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => deleteBatch(id) },
    ]);
  };

  return (
    <View style={{ flex: 1, backgroundColor: Colors.background }}>
      <LinearGradient
        colors={[Colors.primaryDark, Colors.primary]}
        style={[styles.header, { paddingTop: insets.top + (Platform.OS === 'web' ? 67 : 16) }]}
      >
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.headerTitle}>Batches</Text>
            <Text style={styles.headerSubtitle}>{batches.length} active</Text>
          </View>
          <Pressable style={styles.addBtn} onPress={openAdd}>
            <Ionicons name="add" size={20} color="#fff" />
            <Text style={styles.addBtnText}>Add</Text>
          </Pressable>
        </View>
      </LinearGradient>

      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: Platform.OS === 'web' ? 100 : 80 }]}
        showsVerticalScrollIndicator={false}
      >
        {batches.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="layers-outline" size={48} color={Colors.textMuted} />
            <Text style={styles.emptyTitle}>No Batches Yet</Text>
          </View>
        ) : (
          batches.map((batch, i) => {
            const course = courses.find(c => c.id === batch.courseId);
            const teacher = teachers.find(t => t.id === batch.teacherId);
            const studentCount = enrollments.filter(e => e.batchId === batch.id).length;
            return (
              <Animated.View key={batch.id} entering={FadeInDown.delay(i * 50).springify()} style={styles.batchCard}>
                <View style={styles.batchHeader}>
                  <View style={styles.batchIcon}>
                    <Ionicons name="layers" size={20} color={Colors.info} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.batchName}>{batch.name}</Text>
                    <Text style={styles.batchCourse}>{course?.title ?? 'Unknown Course'}</Text>
                  </View>
                  <View style={styles.cardActions}>
                    <Pressable style={[styles.cardBtn, { backgroundColor: '#EEF2FF' }]} onPress={() => openEdit(batch)}>
                      <Ionicons name="pencil-outline" size={15} color={Colors.primary} />
                    </Pressable>
                    <Pressable style={[styles.cardBtn, { backgroundColor: '#FEE2E2' }]} onPress={() => handleDelete(batch.id, batch.name)}>
                      <Ionicons name="trash-outline" size={15} color={Colors.danger} />
                    </Pressable>
                  </View>
                </View>
                <View style={styles.batchMeta}>
                  <MetaTag icon="person-outline" label={teacher?.name ?? 'No Teacher'} color={Colors.success} />
                  <MetaTag icon="people-outline" label={`${studentCount} Students`} color={Colors.primary} />
                </View>
              </Animated.View>
            );
          })
        )}
      </ScrollView>

      <Modal visible={modalVisible} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setModalVisible(false)}>
        <View style={[styles.modalContainer, { paddingTop: 20 }]}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>{editingBatch ? 'Edit Batch' : 'Add Batch'}</Text>
            <Pressable onPress={() => setModalVisible(false)} style={styles.closeBtn}>
              <Ionicons name="close" size={22} color={Colors.text} />
            </Pressable>
          </View>
          <ScrollView contentContainerStyle={styles.modalContent} keyboardShouldPersistTaps="handled">
            <View style={styles.modalField}>
              <Text style={styles.modalLabel}>Batch Name *</Text>
              <TextInput style={styles.modalInput} value={name} onChangeText={setName} placeholder="e.g. Morning Batch A" placeholderTextColor={Colors.textMuted} />
            </View>
            <View style={styles.modalField}>
              <Text style={styles.modalLabel}>Course</Text>
              {courses.map(c => (
                <Pressable key={c.id} style={[styles.selectItem, selectedCourse === c.id && styles.selectedItem]} onPress={() => setSelectedCourse(c.id)}>
                  <Text style={[styles.selectText, selectedCourse === c.id && styles.selectedText]}>{c.title}</Text>
                  {selectedCourse === c.id && <Ionicons name="checkmark-circle" size={16} color={Colors.primary} />}
                </Pressable>
              ))}
            </View>
            <View style={styles.modalField}>
              <Text style={styles.modalLabel}>Teacher</Text>
              {teachers.length === 0 ? (
                <Text style={styles.noTeachersText}>No teachers registered yet.</Text>
              ) : (
                teachers.map(t => (
                  <Pressable key={t.id} style={[styles.selectItem, selectedTeacher === t.id && styles.selectedItem]} onPress={() => setSelectedTeacher(t.id)}>
                    <Text style={[styles.selectText, selectedTeacher === t.id && styles.selectedText]}>{t.name}</Text>
                    {selectedTeacher === t.id && <Ionicons name="checkmark-circle" size={16} color={Colors.primary} />}
                  </Pressable>
                ))
              )}
            </View>
            <Pressable style={({ pressed }) => [styles.saveBtn, pressed && { opacity: 0.8 }]} onPress={handleSave}>
              <LinearGradient colors={[Colors.primary, Colors.primaryLight]} style={styles.saveBtnGradient}>
                <Text style={styles.saveBtnText}>{editingBatch ? 'Update Batch' : 'Add Batch'}</Text>
              </LinearGradient>
            </Pressable>
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}

function MetaTag({ icon, label, color }: { icon: string; label: string; color: string }) {
  return (
    <View style={[styles.metaTag, { backgroundColor: color + '15' }]}>
      <Ionicons name={icon as any} size={12} color={color} />
      <Text style={[styles.metaTagText, { color }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: 20, paddingBottom: 20 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  headerTitle: { fontSize: 24, fontWeight: '700', color: '#fff', fontFamily: 'Inter_700Bold' },
  headerSubtitle: { fontSize: 14, color: 'rgba(255,255,255,0.8)', fontFamily: 'Inter_400Regular', marginTop: 4 },
  addBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(255,255,255,0.25)', paddingHorizontal: 16, paddingVertical: 8, borderRadius: 10 },
  addBtnText: { fontSize: 14, fontWeight: '600', color: '#fff', fontFamily: 'Inter_600SemiBold' },
  content: { padding: 16, gap: 12 },
  emptyState: { alignItems: 'center', justifyContent: 'center', paddingTop: 80, gap: 12 },
  emptyTitle: { fontSize: 18, fontWeight: '600', color: Colors.text, fontFamily: 'Inter_600SemiBold' },
  batchCard: { backgroundColor: '#fff', borderRadius: 16, padding: 14, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 2 },
  batchHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 10 },
  batchIcon: { width: 40, height: 40, borderRadius: 10, backgroundColor: '#F0F9FF', justifyContent: 'center', alignItems: 'center' },
  batchName: { fontSize: 15, fontWeight: '600', color: Colors.text, fontFamily: 'Inter_600SemiBold' },
  batchCourse: { fontSize: 12, color: Colors.textSecondary, fontFamily: 'Inter_400Regular', marginTop: 2 },
  cardActions: { flexDirection: 'row', gap: 6 },
  cardBtn: { width: 32, height: 32, borderRadius: 8, justifyContent: 'center', alignItems: 'center' },
  batchMeta: { flexDirection: 'row', gap: 8 },
  metaTag: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  metaTagText: { fontSize: 11, fontWeight: '600', fontFamily: 'Inter_600SemiBold' },
  modalContainer: { flex: 1, backgroundColor: Colors.background },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingBottom: 16, borderBottomWidth: 1, borderBottomColor: Colors.border },
  modalTitle: { fontSize: 20, fontWeight: '700', color: Colors.text, fontFamily: 'Inter_700Bold' },
  closeBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: Colors.borderLight, justifyContent: 'center', alignItems: 'center' },
  modalContent: { padding: 20, gap: 16 },
  modalField: { gap: 8 },
  modalLabel: { fontSize: 13, fontWeight: '600', color: Colors.text, fontFamily: 'Inter_600SemiBold' },
  modalInput: { backgroundColor: '#fff', borderRadius: 12, borderWidth: 1, borderColor: Colors.border, paddingHorizontal: 14, paddingVertical: 12, fontSize: 15, color: Colors.text, fontFamily: 'Inter_400Regular' },
  selectItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 12, borderRadius: 10, borderWidth: 1, borderColor: Colors.border, backgroundColor: '#fff', marginBottom: 6 },
  selectedItem: { borderColor: Colors.primary, backgroundColor: '#EEF2FF' },
  selectText: { fontSize: 14, color: Colors.text, fontFamily: 'Inter_400Regular' },
  selectedText: { color: Colors.primary, fontFamily: 'Inter_600SemiBold' },
  noTeachersText: { fontSize: 13, color: Colors.textMuted, fontFamily: 'Inter_400Regular', fontStyle: 'italic' },
  saveBtn: { borderRadius: 12, overflow: 'hidden', marginTop: 8 },
  saveBtnGradient: { paddingVertical: 16, alignItems: 'center' },
  saveBtnText: { fontSize: 16, fontWeight: '600', color: '#fff', fontFamily: 'Inter_600SemiBold' },
});
