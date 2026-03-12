import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, StyleSheet, Platform, Pressable, Alert, Modal, TextInput } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeInDown } from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useData, ClassSchedule } from '@/contexts/DataContext';
import { Colors } from '@/constants/colors';

const PLATFORMS = ['Zoom', 'Google Meet', 'Loom'] as const;

export default function AdminLiveClasses() {
  const insets = useSafeAreaInsets();
  const { schedules, batches, courses, addSchedule, deleteSchedule } = useData();
  const [teachers, setTeachers] = useState<any[]>([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [subject, setSubject] = useState('');
  const [selectedTeacher, setSelectedTeacher] = useState('');
  const [selectedBatch, setSelectedBatch] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [time, setTime] = useState('10:00 AM - 11:00 AM');
  const [meetingLink, setMeetingLink] = useState('');
  const [platform, setPlatform] = useState<typeof PLATFORMS[number]>('Zoom');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem('@xellent_users').then(raw => {
      const users = raw ? JSON.parse(raw) : [];
      const t = users.filter((u: any) => u.role === 'TEACHER');
      setTeachers(t);
      if (t.length > 0) setSelectedTeacher(t[0].id);
      if (batches.length > 0) setSelectedBatch(batches[0].id);
    });
  }, [batches]);

  const handleAdd = async () => {
    if (!subject.trim() || !date || !time || !meetingLink.trim()) { Alert.alert('Error', 'All fields are required'); return; }
    setIsSaving(true);
    await addSchedule({ subject: subject.trim(), teacherId: selectedTeacher, batchId: selectedBatch, date, time, meetingLink: meetingLink.trim(), platform });
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setModalVisible(false);
    setSubject(''); setMeetingLink('');
    setIsSaving(false);
  };

  const handleDelete = (id: string, sub: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    Alert.alert('Delete Class', `Delete "${sub}" class?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => deleteSchedule(id) },
    ]);
  };

  const sorted = [...schedules].sort((a, b) => b.date.localeCompare(a.date) || a.time.localeCompare(b.time));
  const today = new Date().toISOString().split('T')[0];

  return (
    <View style={{ flex: 1, backgroundColor: Colors.background }}>
      <LinearGradient
        colors={[Colors.primaryDark, Colors.primary]}
        style={[styles.header, { paddingTop: insets.top + (Platform.OS === 'web' ? 67 : 16) }]}
      >
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.headerTitle}>Live Classes</Text>
            <Text style={styles.headerSubtitle}>{schedules.length} scheduled</Text>
          </View>
          <Pressable style={styles.addBtn} onPress={() => setModalVisible(true)}>
            <Ionicons name="add" size={20} color="#fff" />
            <Text style={styles.addBtnText}>Schedule</Text>
          </Pressable>
        </View>
      </LinearGradient>

      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: Platform.OS === 'web' ? 118 : 100 }]}
        showsVerticalScrollIndicator={false}
      >
        {sorted.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="videocam-outline" size={48} color={Colors.textMuted} />
            <Text style={styles.emptyTitle}>No Classes Scheduled</Text>
            <Pressable style={styles.emptyBtn} onPress={() => setModalVisible(true)}>
              <Text style={styles.emptyBtnText}>Schedule First Class</Text>
            </Pressable>
          </View>
        ) : (
          sorted.map((cls, i) => {
            const batch = batches.find(b => b.id === cls.batchId);
            const teacher = teachers.find(t => t.id === cls.teacherId);
            const isToday = cls.date === today;
            const isFuture = cls.date > today;
            const platformColors: Record<string, string> = { Zoom: '#2D8CFF', 'Google Meet': '#00AC47', Loom: '#625DF5' };
            const pColor = platformColors[cls.platform] ?? Colors.primary;
            return (
              <Animated.View key={cls.id} entering={FadeInDown.delay(i * 40).springify()} style={[styles.classCard, !isFuture && !isToday && styles.pastCard]}>
                <View style={styles.classCardHeader}>
                  <View style={[styles.platformIndicator, { backgroundColor: pColor }]} />
                  <View style={{ flex: 1 }}>
                    <View style={styles.classHeaderRow}>
                      <Text style={styles.classSubject}>{cls.subject}</Text>
                      {isToday && (
                        <View style={styles.todayBadge}>
                          <Text style={styles.todayBadgeText}>TODAY</Text>
                        </View>
                      )}
                    </View>
                    <Text style={styles.classDateTime}>{cls.date} • {cls.time}</Text>
                  </View>
                  <Pressable style={styles.deleteBtn} onPress={() => handleDelete(cls.id, cls.subject)}>
                    <Ionicons name="trash-outline" size={16} color={Colors.danger} />
                  </Pressable>
                </View>
                <View style={styles.classMeta}>
                  {batch && <Tag icon="layers-outline" label={batch.name} color={Colors.info} />}
                  {teacher && <Tag icon="person-outline" label={teacher.name} color={Colors.success} />}
                  <Tag icon="logo-windows" label={cls.platform} color={pColor} />
                </View>
                <Text style={styles.meetingLink} numberOfLines={1}>{cls.meetingLink}</Text>
              </Animated.View>
            );
          })
        )}
      </ScrollView>

      <Modal visible={modalVisible} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setModalVisible(false)}>
        <View style={[styles.modalContainer, { paddingTop: 20 }]}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Schedule Class</Text>
            <Pressable onPress={() => setModalVisible(false)} style={styles.closeBtn}>
              <Ionicons name="close" size={22} color={Colors.text} />
            </Pressable>
          </View>
          <ScrollView contentContainerStyle={styles.modalContent} keyboardShouldPersistTaps="handled">
            <ModalField label="Subject *" value={subject} onChange={setSubject} placeholder="e.g. Mathematics" />
            <ModalField label="Date (YYYY-MM-DD) *" value={date} onChange={setDate} placeholder="2026-03-15" keyboardType="numbers-and-punctuation" />
            <ModalField label="Time *" value={time} onChange={setTime} placeholder="10:00 AM - 11:00 AM" />
            <ModalField label="Meeting Link *" value={meetingLink} onChange={setMeetingLink} placeholder="https://zoom.us/j/..." keyboardType="url" autoCapitalize="none" />

            <View style={styles.modalField}>
              <Text style={styles.modalLabel}>Platform</Text>
              <View style={styles.platformRow}>
                {PLATFORMS.map(p => (
                  <Pressable key={p} style={[styles.platformBtn, platform === p && styles.platformBtnActive]} onPress={() => setPlatform(p)}>
                    <Text style={[styles.platformBtnText, platform === p && styles.platformBtnTextActive]}>{p}</Text>
                  </Pressable>
                ))}
              </View>
            </View>

            <View style={styles.modalField}>
              <Text style={styles.modalLabel}>Batch</Text>
              {batches.map(b => (
                <Pressable key={b.id} style={[styles.selectItem, selectedBatch === b.id && styles.selectedItem]} onPress={() => setSelectedBatch(b.id)}>
                  <Text style={[styles.selectText, selectedBatch === b.id && styles.selectedText]}>{b.name}</Text>
                  {selectedBatch === b.id && <Ionicons name="checkmark-circle" size={16} color={Colors.primary} />}
                </Pressable>
              ))}
            </View>

            <View style={styles.modalField}>
              <Text style={styles.modalLabel}>Teacher</Text>
              {teachers.map(t => (
                <Pressable key={t.id} style={[styles.selectItem, selectedTeacher === t.id && styles.selectedItem]} onPress={() => setSelectedTeacher(t.id)}>
                  <Text style={[styles.selectText, selectedTeacher === t.id && styles.selectedText]}>{t.name}</Text>
                  {selectedTeacher === t.id && <Ionicons name="checkmark-circle" size={16} color={Colors.primary} />}
                </Pressable>
              ))}
            </View>

            <Pressable style={({ pressed }) => [styles.saveBtn, pressed && { opacity: 0.8 }, isSaving && { opacity: 0.6 }]} onPress={handleAdd} disabled={isSaving}>
              <LinearGradient colors={[Colors.primary, Colors.primaryLight]} style={styles.saveBtnGradient}>
                <Text style={styles.saveBtnText}>{isSaving ? 'Scheduling...' : 'Schedule Class'}</Text>
              </LinearGradient>
            </Pressable>
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}

function ModalField({ label, value, onChange, placeholder, keyboardType, autoCapitalize }: any) {
  return (
    <View style={styles.modalField}>
      <Text style={styles.modalLabel}>{label}</Text>
      <TextInput style={styles.modalInput} value={value} onChangeText={onChange} placeholder={placeholder} placeholderTextColor={Colors.textMuted} keyboardType={keyboardType} autoCapitalize={autoCapitalize || 'sentences'} />
    </View>
  );
}

function Tag({ icon, label, color }: any) {
  return (
    <View style={[styles.tag, { backgroundColor: color + '15' }]}>
      <Ionicons name={icon} size={12} color={color} />
      <Text style={[styles.tagText, { color }]}>{label}</Text>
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
  emptyState: { alignItems: 'center', justifyContent: 'center', paddingTop: 80, gap: 16 },
  emptyTitle: { fontSize: 18, fontWeight: '600', color: Colors.text, fontFamily: 'Inter_600SemiBold' },
  emptyBtn: { backgroundColor: Colors.primary, paddingHorizontal: 24, paddingVertical: 12, borderRadius: 12 },
  emptyBtnText: { fontSize: 14, fontWeight: '600', color: '#fff', fontFamily: 'Inter_600SemiBold' },
  classCard: { backgroundColor: '#fff', borderRadius: 16, padding: 14, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 2 },
  pastCard: { opacity: 0.7 },
  classCardHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 10 },
  platformIndicator: { width: 4, height: 44, borderRadius: 2 },
  classHeaderRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  classSubject: { fontSize: 15, fontWeight: '600', color: Colors.text, fontFamily: 'Inter_600SemiBold', flex: 1 },
  todayBadge: { backgroundColor: '#FEE2E2', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 20 },
  todayBadgeText: { fontSize: 10, fontWeight: '700', color: Colors.danger, fontFamily: 'Inter_700Bold', letterSpacing: 0.5 },
  classDateTime: { fontSize: 12, color: Colors.textSecondary, fontFamily: 'Inter_400Regular', marginTop: 2 },
  deleteBtn: { width: 32, height: 32, borderRadius: 8, backgroundColor: '#FEE2E2', justifyContent: 'center', alignItems: 'center' },
  classMeta: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 8 },
  tag: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  tagText: { fontSize: 11, fontWeight: '600', fontFamily: 'Inter_600SemiBold' },
  meetingLink: { fontSize: 11, color: Colors.textMuted, fontFamily: 'Inter_400Regular' },
  modalContainer: { flex: 1, backgroundColor: Colors.background },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingBottom: 16, borderBottomWidth: 1, borderBottomColor: Colors.border },
  modalTitle: { fontSize: 20, fontWeight: '700', color: Colors.text, fontFamily: 'Inter_700Bold' },
  closeBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: Colors.borderLight, justifyContent: 'center', alignItems: 'center' },
  modalContent: { padding: 20, gap: 14 },
  modalField: { gap: 8 },
  modalLabel: { fontSize: 13, fontWeight: '600', color: Colors.text, fontFamily: 'Inter_600SemiBold' },
  modalInput: { backgroundColor: '#fff', borderRadius: 12, borderWidth: 1, borderColor: Colors.border, paddingHorizontal: 14, paddingVertical: 12, fontSize: 15, color: Colors.text, fontFamily: 'Inter_400Regular' },
  platformRow: { flexDirection: 'row', gap: 8 },
  platformBtn: { flex: 1, paddingVertical: 10, borderRadius: 10, alignItems: 'center', borderWidth: 1, borderColor: Colors.border, backgroundColor: '#fff' },
  platformBtnActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  platformBtnText: { fontSize: 12, color: Colors.textSecondary, fontFamily: 'Inter_500Medium' },
  platformBtnTextActive: { color: '#fff', fontFamily: 'Inter_600SemiBold' },
  selectItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 12, borderRadius: 10, borderWidth: 1, borderColor: Colors.border, backgroundColor: '#fff', marginBottom: 6 },
  selectedItem: { borderColor: Colors.primary, backgroundColor: '#EEF2FF' },
  selectText: { fontSize: 14, color: Colors.text, fontFamily: 'Inter_400Regular' },
  selectedText: { color: Colors.primary, fontFamily: 'Inter_600SemiBold' },
  saveBtn: { borderRadius: 12, overflow: 'hidden', marginTop: 8 },
  saveBtnGradient: { paddingVertical: 16, alignItems: 'center' },
  saveBtnText: { fontSize: 16, fontWeight: '600', color: '#fff', fontFamily: 'Inter_600SemiBold' },
});
