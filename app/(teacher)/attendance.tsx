import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, StyleSheet, Platform, Pressable } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeInDown } from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuth } from '@/contexts/AuthContext';
import { useData, AttendanceStatus } from '@/contexts/DataContext';
import { Colors } from '@/constants/colors';

export default function TeacherAttendance() {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { batches, enrollments, attendance, markAttendance } = useData();
  const [students, setStudents] = useState<any[]>([]);
  const [selectedBatch, setSelectedBatch] = useState('');
  const [savingId, setSavingId] = useState<string | null>(null);

  const myBatches = batches.filter(b => b.teacherId === user?.id);
  const today = new Date().toISOString().split('T')[0];

  useEffect(() => {
    if (myBatches.length > 0 && !selectedBatch) setSelectedBatch(myBatches[0].id);
    AsyncStorage.getItem('@xellent_users').then(raw => {
      const users = raw ? JSON.parse(raw) : [];
      setStudents(users.filter((u: any) => u.role === 'STUDENT'));
    });
  }, [myBatches.length]);

  const batchEnrollments = enrollments.filter(e => e.batchId === selectedBatch);
  const batchStudents = students.filter(s => batchEnrollments.some(e => e.studentId === s.id));

  const getTodayStatus = (studentId: string) => attendance.find(a => a.studentId === studentId && a.date === today)?.status ?? null;

  const handleMark = async (studentId: string, status: AttendanceStatus) => {
    setSavingId(studentId);
    Haptics.selectionAsync();
    await markAttendance(studentId, today, status, selectedBatch);
    setSavingId(null);
  };

  const presentCount = batchStudents.filter(s => getTodayStatus(s.id) === 'PRESENT').length;
  const absentCount = batchStudents.filter(s => getTodayStatus(s.id) === 'ABSENT').length;

  return (
    <View style={{ flex: 1, backgroundColor: Colors.background }}>
      <LinearGradient
        colors={[Colors.primaryDark, Colors.primary]}
        style={[styles.header, { paddingTop: insets.top + (Platform.OS === 'web' ? 67 : 16) }]}
      >
        <Text style={styles.headerTitle}>Mark Attendance</Text>
        <Text style={styles.headerSubtitle}>Today: {today}</Text>
      </LinearGradient>

      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: Platform.OS === 'web' ? 118 : 100 }]}
        showsVerticalScrollIndicator={false}
      >
        {myBatches.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="layers-outline" size={48} color={Colors.textMuted} />
            <Text style={styles.emptyTitle}>No Batches Assigned</Text>
          </View>
        ) : (
          <>
            <View style={styles.batchTabs}>
              {myBatches.map(b => (
                <Pressable key={b.id} style={[styles.batchTab, selectedBatch === b.id && styles.batchTabActive]} onPress={() => setSelectedBatch(b.id)}>
                  <Text style={[styles.batchTabText, selectedBatch === b.id && styles.batchTabTextActive]}>{b.name}</Text>
                </Pressable>
              ))}
            </View>

            <View style={styles.statsRow}>
              <View style={[styles.statCard, { backgroundColor: '#D1FAE5' }]}>
                <Text style={[styles.statValue, { color: Colors.success }]}>{presentCount}</Text>
                <Text style={styles.statLabel}>Present</Text>
              </View>
              <View style={[styles.statCard, { backgroundColor: '#FEE2E2' }]}>
                <Text style={[styles.statValue, { color: Colors.danger }]}>{absentCount}</Text>
                <Text style={styles.statLabel}>Absent</Text>
              </View>
              <View style={[styles.statCard, { backgroundColor: Colors.surfaceAlt }]}>
                <Text style={styles.statValue}>{batchStudents.length - presentCount - absentCount}</Text>
                <Text style={styles.statLabel}>Pending</Text>
              </View>
            </View>

            <View style={styles.section}>
              {batchStudents.length === 0 ? (
                <View style={styles.emptyInSection}>
                  <Text style={styles.emptyText}>No students in this batch</Text>
                </View>
              ) : (
                batchStudents.map((student, i) => {
                  const status = getTodayStatus(student.id);
                  const isSaving = savingId === student.id;
                  return (
                    <Animated.View key={student.id} entering={FadeInDown.delay(i * 40).springify()} style={styles.studentRow}>
                      <View style={styles.studentAvatar}>
                        <Text style={styles.avatarText}>{student.name[0]?.toUpperCase()}</Text>
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.studentName}>{student.name}</Text>
                        {status && <Text style={[styles.statusText, { color: status === 'PRESENT' ? Colors.success : Colors.danger }]}>{status}</Text>}
                      </View>
                      <View style={styles.attBtns}>
                        <Pressable style={[styles.attBtn, styles.presentBtn, status === 'PRESENT' && styles.presentActive]} onPress={() => handleMark(student.id, 'PRESENT')} disabled={!!isSaving}>
                          <Ionicons name="checkmark" size={16} color={status === 'PRESENT' ? '#fff' : Colors.success} />
                        </Pressable>
                        <Pressable style={[styles.attBtn, styles.absentBtn, status === 'ABSENT' && styles.absentActive]} onPress={() => handleMark(student.id, 'ABSENT')} disabled={!!isSaving}>
                          <Ionicons name="close" size={16} color={status === 'ABSENT' ? '#fff' : Colors.danger} />
                        </Pressable>
                      </View>
                    </Animated.View>
                  );
                })
              )}
            </View>
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: 20, paddingBottom: 24 },
  headerTitle: { fontSize: 24, fontWeight: '700', color: '#fff', fontFamily: 'Inter_700Bold' },
  headerSubtitle: { fontSize: 14, color: 'rgba(255,255,255,0.8)', fontFamily: 'Inter_400Regular', marginTop: 4 },
  content: { padding: 16, gap: 14 },
  emptyState: { alignItems: 'center', justifyContent: 'center', paddingTop: 80, gap: 12 },
  emptyTitle: { fontSize: 18, fontWeight: '600', color: Colors.text, fontFamily: 'Inter_600SemiBold' },
  batchTabs: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  batchTab: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, backgroundColor: '#fff', borderWidth: 1, borderColor: Colors.border },
  batchTabActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  batchTabText: { fontSize: 13, color: Colors.textSecondary, fontFamily: 'Inter_500Medium' },
  batchTabTextActive: { color: '#fff', fontFamily: 'Inter_600SemiBold' },
  statsRow: { flexDirection: 'row', gap: 12 },
  statCard: { flex: 1, borderRadius: 12, padding: 12, alignItems: 'center' },
  statValue: { fontSize: 22, fontWeight: '700', color: Colors.text, fontFamily: 'Inter_700Bold' },
  statLabel: { fontSize: 11, color: Colors.textSecondary, fontFamily: 'Inter_400Regular', marginTop: 4 },
  section: { backgroundColor: '#fff', borderRadius: 16, padding: 14, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 2 },
  emptyInSection: { alignItems: 'center', paddingVertical: 20 },
  emptyText: { fontSize: 14, color: Colors.textMuted, fontFamily: 'Inter_400Regular' },
  studentRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: Colors.borderLight },
  studentAvatar: { width: 38, height: 38, borderRadius: 19, backgroundColor: Colors.surfaceAlt, justifyContent: 'center', alignItems: 'center', borderWidth: 2, borderColor: Colors.primary + '30' },
  avatarText: { fontSize: 15, fontWeight: '700', color: Colors.primary, fontFamily: 'Inter_700Bold' },
  studentName: { fontSize: 14, fontWeight: '500', color: Colors.text, fontFamily: 'Inter_500Medium' },
  statusText: { fontSize: 11, fontFamily: 'Inter_600SemiBold', marginTop: 2 },
  attBtns: { flexDirection: 'row', gap: 8 },
  attBtn: { width: 36, height: 36, borderRadius: 10, justifyContent: 'center', alignItems: 'center', borderWidth: 1.5 },
  presentBtn: { borderColor: Colors.success },
  presentActive: { backgroundColor: Colors.success, borderColor: Colors.success },
  absentBtn: { borderColor: Colors.danger },
  absentActive: { backgroundColor: Colors.danger, borderColor: Colors.danger },
});
