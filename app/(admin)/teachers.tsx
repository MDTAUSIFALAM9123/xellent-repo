import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, StyleSheet, Platform, Pressable, TextInput, Alert } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeInDown } from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useData } from '@/contexts/DataContext';
import { Colors } from '@/constants/colors';

interface StoredUser { id: string; name: string; email: string; phone: string; role: string; createdAt: string; }

export default function AdminTeachers() {
  const insets = useSafeAreaInsets();
  const { batches, teacherAttendance, refreshUsers } = useData();
  const [teachers, setTeachers] = useState<StoredUser[]>([]);
  const [search, setSearch] = useState('');

  const loadTeachers = async () => {
    const raw = await AsyncStorage.getItem('@xellent_users');
    const users: StoredUser[] = raw ? JSON.parse(raw) : [];
    setTeachers(users.filter(u => u.role === 'TEACHER'));
  };

  useEffect(() => { loadTeachers(); }, []);

  const filtered = teachers.filter(t =>
    t.name.toLowerCase().includes(search.toLowerCase()) ||
    t.email.toLowerCase().includes(search.toLowerCase())
  );

  const handleDelete = (teacher: StoredUser) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    Alert.alert('Remove Teacher', `Remove ${teacher.name}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove', style: 'destructive', onPress: async () => {
          const raw = await AsyncStorage.getItem('@xellent_users');
          const users: StoredUser[] = raw ? JSON.parse(raw) : [];
          const updated = users.filter(u => u.id !== teacher.id);
          await AsyncStorage.setItem('@xellent_users', JSON.stringify(updated));
          await refreshUsers();
          loadTeachers();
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
        <Text style={styles.headerTitle}>Teachers</Text>
        <Text style={styles.headerSubtitle}>{teachers.length} registered</Text>
        <View style={styles.searchBox}>
          <Ionicons name="search-outline" size={18} color="rgba(255,255,255,0.7)" />
          <TextInput
            style={styles.searchInput}
            placeholder="Search teachers..."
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
            <Ionicons name="person-outline" size={48} color={Colors.textMuted} />
            <Text style={styles.emptyTitle}>No Teachers Found</Text>
            <Text style={styles.emptyText}>Teachers who register will appear here.</Text>
          </View>
        ) : (
          filtered.map((teacher, i) => {
            const myBatches = batches.filter(b => b.teacherId === teacher.id);
            const attRecords = teacherAttendance.filter(a => a.teacherId === teacher.id);
            const attPct = attRecords.length > 0 ? Math.round((attRecords.filter(a => a.status === 'PRESENT').length / attRecords.length) * 100) : 0;
            return (
              <Animated.View key={teacher.id} entering={FadeInDown.delay(i * 50).springify()} style={styles.teacherCard}>
                <View style={styles.teacherHeader}>
                  <View style={styles.teacherAvatar}>
                    <Text style={styles.avatarText}>{teacher.name[0]?.toUpperCase()}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.teacherName}>{teacher.name}</Text>
                    <Text style={styles.teacherEmail}>{teacher.email}</Text>
                    <Text style={styles.teacherPhone}>{teacher.phone}</Text>
                  </View>
                  <Pressable style={styles.deleteBtn} onPress={() => handleDelete(teacher)}>
                    <Ionicons name="trash-outline" size={16} color={Colors.danger} />
                  </Pressable>
                </View>
                <View style={styles.metaRow}>
                  <MetaTag icon="layers-outline" label={`${myBatches.length} Batches`} color={Colors.primary} />
                  {attRecords.length > 0 && <MetaTag icon="calendar-outline" label={`${attPct}% Att.`} color={attPct >= 75 ? Colors.success : Colors.danger} />}
                </View>
                {myBatches.length > 0 && (
                  <View style={styles.batchList}>
                    {myBatches.map(b => (
                      <View key={b.id} style={styles.batchChip}>
                        <Text style={styles.batchChipText}>{b.name}</Text>
                      </View>
                    ))}
                  </View>
                )}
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
  teacherCard: { backgroundColor: '#fff', borderRadius: 16, padding: 14, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 2 },
  teacherHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 10 },
  teacherAvatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#F0FDF4', justifyContent: 'center', alignItems: 'center', borderWidth: 2, borderColor: Colors.success + '40' },
  avatarText: { fontSize: 18, fontWeight: '700', color: Colors.success, fontFamily: 'Inter_700Bold' },
  teacherName: { fontSize: 15, fontWeight: '600', color: Colors.text, fontFamily: 'Inter_600SemiBold' },
  teacherEmail: { fontSize: 12, color: Colors.textSecondary, fontFamily: 'Inter_400Regular' },
  teacherPhone: { fontSize: 12, color: Colors.textMuted, fontFamily: 'Inter_400Regular' },
  deleteBtn: { width: 34, height: 34, borderRadius: 8, backgroundColor: '#FEE2E2', justifyContent: 'center', alignItems: 'center' },
  metaRow: { flexDirection: 'row', gap: 8, marginBottom: 8 },
  metaTag: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  metaTagText: { fontSize: 11, fontWeight: '600', fontFamily: 'Inter_600SemiBold' },
  batchList: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  batchChip: { backgroundColor: Colors.surfaceAlt, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10, borderWidth: 1, borderColor: Colors.border },
  batchChipText: { fontSize: 12, color: Colors.text, fontFamily: 'Inter_400Regular' },
});
