import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, StyleSheet, Platform, Pressable, TextInput, Alert, Modal } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeInDown } from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useData } from '@/contexts/DataContext';
import { Colors } from '@/constants/colors';

interface StoredUser { id: string; name: string; email: string; phone: string; role: string; createdAt: string; password?: string; }

export default function AdminStudents() {
  const insets = useSafeAreaInsets();
  const { enrollments, batches, attendance, fees, refreshUsers } = useData();
  const [students, setStudents] = useState<StoredUser[]>([]);
  const [search, setSearch] = useState('');
  const [selectedStudent, setSelectedStudent] = useState<StoredUser | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const loadStudents = async () => {
    const raw = await AsyncStorage.getItem('@xellent_users');
    const users: StoredUser[] = raw ? JSON.parse(raw) : [];
    setStudents(users.filter(u => u.role === 'STUDENT'));
  };

  useEffect(() => { loadStudents(); }, []);

  const filtered = students.filter(s =>
    s.name.toLowerCase().includes(search.toLowerCase()) ||
    s.email.toLowerCase().includes(search.toLowerCase())
  );

  const handleDelete = (student: StoredUser) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    Alert.alert('Delete Student', `Remove ${student.name} from the system?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete', style: 'destructive', onPress: async () => {
          const raw = await AsyncStorage.getItem('@xellent_users');
          const users: StoredUser[] = raw ? JSON.parse(raw) : [];
          const updated = users.filter(u => u.id !== student.id);
          await AsyncStorage.setItem('@xellent_users', JSON.stringify(updated));
          await refreshUsers();
          loadStudents();
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        },
      },
    ]);
  };

  return (
    <View style={{ flex: 1, backgroundColor: Colors.background }}>
      <LinearGradient
        colors={[Colors.primaryDark, Colors.primary]}
        style={[styles.header, { paddingTop: insets.top + (Platform.OS === 'web' ? 67 : 16) }]}
      >
        <Text style={styles.headerTitle}>Students</Text>
        <Text style={styles.headerSubtitle}>{students.length} registered</Text>
        <View style={styles.searchBox}>
          <Ionicons name="search-outline" size={18} color={Colors.textMuted} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search students..."
            placeholderTextColor="rgba(255,255,255,0.6)"
            value={search}
            onChangeText={setSearch}
          />
        </View>
      </LinearGradient>

      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: Platform.OS === 'web' ? 118 : 100 }]}
        showsVerticalScrollIndicator={false}
      >
        {filtered.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="people-outline" size={48} color={Colors.textMuted} />
            <Text style={styles.emptyTitle}>No Students Found</Text>
            <Text style={styles.emptyText}>Students who register will appear here.</Text>
          </View>
        ) : (
          filtered.map((student, i) => {
            const enr = enrollments.find(e => e.studentId === student.id);
            const batch = enr ? batches.find(b => b.id === enr.batchId) : null;
            const attRecords = attendance.filter(a => a.studentId === student.id);
            const attPct = attRecords.length > 0 ? Math.round((attRecords.filter(a => a.status === 'PRESENT').length / attRecords.length) * 100) : 0;
            const feeStatus = fees.find(f => f.studentId === student.id && f.status === 'PENDING') ? 'PENDING' : 'PAID';

            return (
              <Animated.View key={student.id} entering={FadeInDown.delay(i * 50).springify()} style={styles.studentCard}>
                <View style={styles.studentHeader}>
                  <View style={styles.studentAvatar}>
                    <Text style={styles.avatarText}>{student.name[0]?.toUpperCase()}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.studentName}>{student.name}</Text>
                    <Text style={styles.studentEmail}>{student.email}</Text>
                    <Text style={styles.studentPhone}>{student.phone}</Text>
                  </View>
                  <View style={styles.actions}>
                    <Pressable style={[styles.actionBtn, { backgroundColor: '#FEE2E2' }]} onPress={() => handleDelete(student)}>
                      <Ionicons name="trash-outline" size={16} color={Colors.danger} />
                    </Pressable>
                  </View>
                </View>
                <View style={styles.studentMeta}>
                  {batch && <MetaTag icon="layers-outline" label={batch.name} color={Colors.primary} />}
                  <MetaTag icon="calendar-outline" label={`${attPct}% Att.`} color={attPct >= 75 ? Colors.success : Colors.danger} />
                  <MetaTag icon="card-outline" label={feeStatus} color={feeStatus === 'PAID' ? Colors.success : Colors.danger} />
                </View>
              </Animated.View>
            );
          })
        )}
      </ScrollView>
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
  headerTitle: { fontSize: 24, fontWeight: '700', color: '#fff', fontFamily: 'Inter_700Bold' },
  headerSubtitle: { fontSize: 14, color: 'rgba(255,255,255,0.8)', fontFamily: 'Inter_400Regular', marginTop: 4, marginBottom: 14 },
  searchBox: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10 },
  searchInput: { flex: 1, fontSize: 14, color: '#fff', fontFamily: 'Inter_400Regular' },
  content: { padding: 16, gap: 12 },
  emptyState: { alignItems: 'center', justifyContent: 'center', paddingTop: 80, gap: 12 },
  emptyTitle: { fontSize: 18, fontWeight: '600', color: Colors.text, fontFamily: 'Inter_600SemiBold' },
  emptyText: { fontSize: 14, color: Colors.textSecondary, fontFamily: 'Inter_400Regular', textAlign: 'center' },
  studentCard: { backgroundColor: '#fff', borderRadius: 16, padding: 14, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 2 },
  studentHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 10 },
  studentAvatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: Colors.surfaceAlt, justifyContent: 'center', alignItems: 'center', borderWidth: 2, borderColor: Colors.primary + '30' },
  avatarText: { fontSize: 18, fontWeight: '700', color: Colors.primary, fontFamily: 'Inter_700Bold' },
  studentName: { fontSize: 15, fontWeight: '600', color: Colors.text, fontFamily: 'Inter_600SemiBold' },
  studentEmail: { fontSize: 12, color: Colors.textSecondary, fontFamily: 'Inter_400Regular' },
  studentPhone: { fontSize: 12, color: Colors.textMuted, fontFamily: 'Inter_400Regular' },
  actions: { flexDirection: 'row', gap: 6 },
  actionBtn: { width: 34, height: 34, borderRadius: 8, justifyContent: 'center', alignItems: 'center' },
  studentMeta: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  metaTag: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  metaTagText: { fontSize: 11, fontWeight: '600', fontFamily: 'Inter_600SemiBold' },
});
