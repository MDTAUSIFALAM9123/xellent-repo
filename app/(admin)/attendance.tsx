import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, StyleSheet, Platform, Pressable, Alert } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeInDown } from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useData, AttendanceStatus } from '@/contexts/DataContext';
import { Colors } from '@/constants/colors';

export default function AdminAttendance() {
  const insets = useSafeAreaInsets();
  const { batches, enrollments, attendance, markAttendance, markTeacherAttendance, teacherAttendance } = useData();
  const [students, setStudents] = useState<any[]>([]);
  const [teachers, setTeachers] = useState<any[]>([]);
  const [selectedBatch, setSelectedBatch] = useState<string>('all');
  const [savingId, setSavingId] = useState<string | null>(null);

  const today = new Date().toISOString().split('T')[0];

  useEffect(() => {
    AsyncStorage.getItem('@xellent_users').then(raw => {
      const users = raw ? JSON.parse(raw) : [];
      setStudents(users.filter((u: any) => u.role === 'STUDENT'));
      setTeachers(users.filter((u: any) => u.role === 'TEACHER'));
    });
  }, []);

  const relevantEnrollments = selectedBatch === 'all' ? enrollments : enrollments.filter(e => e.batchId === selectedBatch);
  const batchStudents = students.filter(s => relevantEnrollments.some(e => e.studentId === s.id));

  const getTodayStatus = (studentId: string) => {
    return attendance.find(a => a.studentId === studentId && a.date === today)?.status ?? null;
  };

  const getTeacherTodayStatus = (teacherId: string) => {
    return teacherAttendance.find(a => a.teacherId === teacherId && a.date === today)?.status ?? null;
  };

  const handleMark = async (studentId: string, status: AttendanceStatus) => {
    setSavingId(studentId);
    Haptics.selectionAsync();
    await markAttendance(studentId, today, status, selectedBatch !== 'all' ? selectedBatch : undefined);
    setSavingId(null);
  };

  const handleMarkTeacher = async (teacherId: string, status: AttendanceStatus) => {
    setSavingId(`t_${teacherId}`);
    Haptics.selectionAsync();
    await markTeacherAttendance(teacherId, today, status);
    setSavingId(null);
  };

  return (
    <View style={{ flex: 1, backgroundColor: Colors.background }}>
      <LinearGradient
        colors={[Colors.primaryDark, Colors.primary]}
        style={[styles.header, { paddingTop: insets.top + (Platform.OS === 'web' ? 67 : 16) }]}
      >
        <Text style={styles.headerTitle}>Attendance</Text>
        <Text style={styles.headerSubtitle}>Today: {today}</Text>
      </LinearGradient>

      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: Platform.OS === 'web' ? 100 : 80 }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.filterRow}>
          <Pressable style={[styles.filterBtn, selectedBatch === 'all' && styles.filterBtnActive]} onPress={() => setSelectedBatch('all')}>
            <Text style={[styles.filterText, selectedBatch === 'all' && styles.filterTextActive]}>All</Text>
          </Pressable>
          {batches.map(b => (
            <Pressable key={b.id} style={[styles.filterBtn, selectedBatch === b.id && styles.filterBtnActive]} onPress={() => setSelectedBatch(b.id)}>
              <Text style={[styles.filterText, selectedBatch === b.id && styles.filterTextActive]}>{b.name}</Text>
            </Pressable>
          ))}
        </View>

        <Animated.View entering={FadeInDown.delay(50).springify()} style={styles.section}>
          <Text style={styles.sectionTitle}>Student Attendance</Text>
          {batchStudents.length === 0 ? (
            <View style={styles.emptyInCard}>
              <Text style={styles.emptyText}>No students in this batch</Text>
            </View>
          ) : (
            batchStudents.map((student, i) => {
              const status = getTodayStatus(student.id);
              const isSaving = savingId === student.id;
              return (
                <Animated.View key={student.id} entering={FadeInDown.delay(100 + i * 40).springify()} style={styles.attRow}>
                  <View style={styles.attAvatar}>
                    <Text style={styles.attAvatarText}>{student.name[0]?.toUpperCase()}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.attName}>{student.name}</Text>
                    {status && (
                      <Text style={[styles.attStatus, { color: status === 'PRESENT' ? Colors.success : Colors.danger }]}>{status}</Text>
                    )}
                  </View>
                  <View style={styles.attBtns}>
                    <Pressable
                      style={[styles.attBtn, styles.presentBtn, status === 'PRESENT' && styles.presentBtnActive, isSaving && styles.disabled]}
                      onPress={() => handleMark(student.id, 'PRESENT')}
                      disabled={!!isSaving}
                    >
                      <Ionicons name="checkmark" size={16} color={status === 'PRESENT' ? '#fff' : Colors.success} />
                    </Pressable>
                    <Pressable
                      style={[styles.attBtn, styles.absentBtn, status === 'ABSENT' && styles.absentBtnActive, isSaving && styles.disabled]}
                      onPress={() => handleMark(student.id, 'ABSENT')}
                      disabled={!!isSaving}
                    >
                      <Ionicons name="close" size={16} color={status === 'ABSENT' ? '#fff' : Colors.danger} />
                    </Pressable>
                  </View>
                </Animated.View>
              );
            })
          )}
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(300).springify()} style={styles.section}>
          <Text style={styles.sectionTitle}>Teacher Attendance</Text>
          {teachers.length === 0 ? (
            <View style={styles.emptyInCard}>
              <Text style={styles.emptyText}>No teachers registered</Text>
            </View>
          ) : (
            teachers.map((teacher, i) => {
              const status = getTeacherTodayStatus(teacher.id);
              const isSaving = savingId === `t_${teacher.id}`;
              return (
                <View key={teacher.id} style={styles.attRow}>
                  <View style={[styles.attAvatar, { backgroundColor: '#F0FDF4', borderColor: Colors.success + '40' }]}>
                    <Text style={[styles.attAvatarText, { color: Colors.success }]}>{teacher.name[0]?.toUpperCase()}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.attName}>{teacher.name}</Text>
                    {status && (
                      <Text style={[styles.attStatus, { color: status === 'PRESENT' ? Colors.success : Colors.danger }]}>{status}</Text>
                    )}
                  </View>
                  <View style={styles.attBtns}>
                    <Pressable style={[styles.attBtn, styles.presentBtn, status === 'PRESENT' && styles.presentBtnActive]} onPress={() => handleMarkTeacher(teacher.id, 'PRESENT')}>
                      <Ionicons name="checkmark" size={16} color={status === 'PRESENT' ? '#fff' : Colors.success} />
                    </Pressable>
                    <Pressable style={[styles.attBtn, styles.absentBtn, status === 'ABSENT' && styles.absentBtnActive]} onPress={() => handleMarkTeacher(teacher.id, 'ABSENT')}>
                      <Ionicons name="close" size={16} color={status === 'ABSENT' ? '#fff' : Colors.danger} />
                    </Pressable>
                  </View>
                </View>
              );
            })
          )}
        </Animated.View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: 20, paddingBottom: 20 },
  headerTitle: { fontSize: 24, fontWeight: '700', color: '#fff', fontFamily: 'Inter_700Bold' },
  headerSubtitle: { fontSize: 14, color: 'rgba(255,255,255,0.8)', fontFamily: 'Inter_400Regular', marginTop: 4 },
  content: { padding: 16, gap: 14 },
  filterRow: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  filterBtn: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, backgroundColor: '#fff', borderWidth: 1, borderColor: Colors.border },
  filterBtnActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  filterText: { fontSize: 13, color: Colors.textSecondary, fontFamily: 'Inter_500Medium' },
  filterTextActive: { color: '#fff', fontFamily: 'Inter_600SemiBold' },
  section: { backgroundColor: '#fff', borderRadius: 16, padding: 16, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 2 },
  sectionTitle: { fontSize: 14, fontWeight: '600', color: Colors.text, fontFamily: 'Inter_600SemiBold', marginBottom: 14 },
  emptyInCard: { alignItems: 'center', paddingVertical: 20 },
  emptyText: { fontSize: 14, color: Colors.textMuted, fontFamily: 'Inter_400Regular' },
  attRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: Colors.borderLight },
  attAvatar: { width: 38, height: 38, borderRadius: 19, backgroundColor: Colors.surfaceAlt, justifyContent: 'center', alignItems: 'center', borderWidth: 2, borderColor: Colors.primary + '30' },
  attAvatarText: { fontSize: 15, fontWeight: '700', color: Colors.primary, fontFamily: 'Inter_700Bold' },
  attName: { fontSize: 14, fontWeight: '500', color: Colors.text, fontFamily: 'Inter_500Medium' },
  attStatus: { fontSize: 11, fontFamily: 'Inter_600SemiBold', marginTop: 2 },
  attBtns: { flexDirection: 'row', gap: 8 },
  attBtn: { width: 36, height: 36, borderRadius: 10, justifyContent: 'center', alignItems: 'center', borderWidth: 1.5 },
  presentBtn: { borderColor: Colors.success },
  presentBtnActive: { backgroundColor: Colors.success, borderColor: Colors.success },
  absentBtn: { borderColor: Colors.danger },
  absentBtnActive: { backgroundColor: Colors.danger, borderColor: Colors.danger },
  disabled: { opacity: 0.5 },
});
