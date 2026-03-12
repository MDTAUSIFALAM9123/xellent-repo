import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, StyleSheet, Platform, Pressable, Alert } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeInDown } from 'react-native-reanimated';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { router } from 'expo-router';
import { useAuth } from '@/contexts/AuthContext';
import { useData } from '@/contexts/DataContext';
import { Colors } from '@/constants/colors';

export default function TeacherDashboard() {
  const insets = useSafeAreaInsets();
  const { user, logout } = useAuth();
  const { batches, schedules, enrollments, attendance } = useData();
  const [studentCount, setStudentCount] = useState(0);

  const myBatches = batches.filter(b => b.teacherId === user?.id);
  const today = new Date().toISOString().split('T')[0];
  const todayClasses = schedules.filter(s => s.date === today && myBatches.some(b => b.id === s.batchId));
  const nextClasses = schedules.filter(s => s.date > today && myBatches.some(b => b.id === s.batchId)).sort((a, b) => a.date.localeCompare(b.date));

  useEffect(() => {
    const batchIds = myBatches.map(b => b.id);
    const count = enrollments.filter(e => batchIds.includes(e.batchId)).length;
    setStudentCount(count);
  }, [enrollments, myBatches]);

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good Morning' : hour < 17 ? 'Good Afternoon' : 'Good Evening';

  return (
    <View style={{ flex: 1, backgroundColor: Colors.background }}>
      <LinearGradient
        colors={[Colors.primaryDark, Colors.primary]}
        style={[styles.header, { paddingTop: insets.top + (Platform.OS === 'web' ? 67 : 16) }]}
      >
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.greetingText}>{greeting},</Text>
            <Text style={styles.nameText}>{user?.name}</Text>
          </View>
          <Pressable onPress={() => Alert.alert('Sign Out', 'Are you sure?', [{ text: 'Cancel', style: 'cancel' }, { text: 'Sign Out', style: 'destructive', onPress: () => { logout(); router.replace('/(auth)/login'); } }])} style={styles.logoutBtn}>
            <Ionicons name="log-out-outline" size={20} color="rgba(255,255,255,0.8)" />
          </Pressable>
        </View>
        <View style={styles.roleBadge}>
          <Ionicons name="book-outline" size={12} color="rgba(255,255,255,0.9)" />
          <Text style={styles.roleText}>Teacher</Text>
        </View>
      </LinearGradient>

      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: Platform.OS === 'web' ? 118 : 100 }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.statsRow}>
          <Animated.View entering={FadeInDown.delay(50).springify()} style={styles.statCard}>
            <View style={[styles.statIcon, { backgroundColor: '#EEF2FF' }]}>
              <Ionicons name="layers" size={20} color={Colors.primary} />
            </View>
            <Text style={styles.statValue}>{myBatches.length}</Text>
            <Text style={styles.statLabel}>My Batches</Text>
          </Animated.View>
          <Animated.View entering={FadeInDown.delay(100).springify()} style={styles.statCard}>
            <View style={[styles.statIcon, { backgroundColor: '#F0FDF4' }]}>
              <Ionicons name="people" size={20} color={Colors.success} />
            </View>
            <Text style={[styles.statValue, { color: Colors.success }]}>{studentCount}</Text>
            <Text style={styles.statLabel}>Students</Text>
          </Animated.View>
          <Animated.View entering={FadeInDown.delay(150).springify()} style={styles.statCard}>
            <View style={[styles.statIcon, { backgroundColor: '#FFF7ED' }]}>
              <Ionicons name="videocam" size={20} color={Colors.warning} />
            </View>
            <Text style={[styles.statValue, { color: Colors.warning }]}>{todayClasses.length}</Text>
            <Text style={styles.statLabel}>Today</Text>
          </Animated.View>
        </View>

        {todayClasses.length > 0 && (
          <Animated.View entering={FadeInDown.delay(200).springify()} style={styles.card}>
            <View style={styles.cardHeaderRow}>
              <Text style={styles.cardTitle}>Today's Classes</Text>
              <View style={styles.liveChip}>
                <View style={styles.liveDot} />
                <Text style={styles.liveText}>LIVE</Text>
              </View>
            </View>
            {todayClasses.map(cls => {
              const batch = myBatches.find(b => b.id === cls.batchId);
              return (
                <View key={cls.id} style={styles.classRow}>
                  <View style={styles.classDot} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.classSubject}>{cls.subject}</Text>
                    <Text style={styles.classBatch}>{batch?.name ?? ''}</Text>
                  </View>
                  <Text style={styles.classTime}>{cls.time}</Text>
                </View>
              );
            })}
          </Animated.View>
        )}

        {nextClasses.length > 0 && (
          <Animated.View entering={FadeInDown.delay(250).springify()} style={styles.card}>
            <Text style={styles.cardTitle}>Upcoming Classes</Text>
            {nextClasses.slice(0, 3).map(cls => {
              const batch = myBatches.find(b => b.id === cls.batchId);
              return (
                <View key={cls.id} style={styles.upcomingRow}>
                  <View style={styles.dateBox}>
                    <Text style={styles.dateDay}>{new Date(cls.date).toLocaleDateString('default', { weekday: 'short' })}</Text>
                    <Text style={styles.dateNum}>{new Date(cls.date).getDate()}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.classSubject}>{cls.subject}</Text>
                    <Text style={styles.classBatch}>{batch?.name ?? ''} • {cls.time}</Text>
                  </View>
                </View>
              );
            })}
          </Animated.View>
        )}

        <Animated.View entering={FadeInDown.delay(300).springify()} style={styles.card}>
          <Text style={styles.cardTitle}>My Batches</Text>
          {myBatches.length === 0 ? (
            <Text style={styles.noBatches}>No batches assigned yet</Text>
          ) : (
            myBatches.map(batch => {
              const students = enrollments.filter(e => e.batchId === batch.id).length;
              const attRecords = attendance.filter(a => enrollments.filter(e => e.batchId === batch.id).some(e => e.studentId === a.studentId));
              return (
                <View key={batch.id} style={styles.batchRow}>
                  <View style={styles.batchIcon}>
                    <Ionicons name="layers" size={18} color={Colors.info} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.batchName}>{batch.name}</Text>
                    <Text style={styles.batchMeta}>{students} students</Text>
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
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  greetingText: { fontSize: 14, color: 'rgba(255,255,255,0.8)', fontFamily: 'Inter_400Regular' },
  nameText: { fontSize: 22, fontWeight: '700', color: '#fff', fontFamily: 'Inter_700Bold', marginTop: 2 },
  logoutBtn: { width: 40, height: 40, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.2)', justifyContent: 'center', alignItems: 'center' },
  roleBadge: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(255,255,255,0.2)', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, alignSelf: 'flex-start' },
  roleText: { fontSize: 12, color: 'rgba(255,255,255,0.9)', fontFamily: 'Inter_500Medium' },
  content: { padding: 16, gap: 14 },
  statsRow: { flexDirection: 'row', gap: 12 },
  statCard: { flex: 1, backgroundColor: '#fff', borderRadius: 14, padding: 14, alignItems: 'flex-start', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 2 },
  statIcon: { width: 36, height: 36, borderRadius: 10, justifyContent: 'center', alignItems: 'center', marginBottom: 8 },
  statValue: { fontSize: 24, fontWeight: '700', color: Colors.text, fontFamily: 'Inter_700Bold' },
  statLabel: { fontSize: 11, color: Colors.textSecondary, fontFamily: 'Inter_400Regular', marginTop: 2 },
  card: { backgroundColor: '#fff', borderRadius: 16, padding: 16, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 2 },
  cardHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  cardTitle: { fontSize: 14, fontWeight: '600', color: Colors.text, fontFamily: 'Inter_600SemiBold', marginBottom: 12 },
  liveChip: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: '#FEE2E2', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  liveDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: Colors.danger },
  liveText: { fontSize: 10, fontWeight: '700', color: Colors.danger, fontFamily: 'Inter_700Bold', letterSpacing: 0.5 },
  classRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: Colors.borderLight },
  classDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: Colors.primary },
  classSubject: { fontSize: 14, fontWeight: '500', color: Colors.text, fontFamily: 'Inter_500Medium' },
  classBatch: { fontSize: 12, color: Colors.textMuted, fontFamily: 'Inter_400Regular', marginTop: 2 },
  classTime: { fontSize: 12, color: Colors.textSecondary, fontFamily: 'Inter_400Regular' },
  upcomingRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: Colors.borderLight },
  dateBox: { width: 40, alignItems: 'center' },
  dateDay: { fontSize: 10, color: Colors.textMuted, fontFamily: 'Inter_400Regular' },
  dateNum: { fontSize: 18, fontWeight: '700', color: Colors.primary, fontFamily: 'Inter_700Bold' },
  noBatches: { fontSize: 14, color: Colors.textMuted, fontFamily: 'Inter_400Regular', textAlign: 'center', paddingVertical: 16 },
  batchRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: Colors.borderLight },
  batchIcon: { width: 36, height: 36, borderRadius: 10, backgroundColor: '#F0F9FF', justifyContent: 'center', alignItems: 'center' },
  batchName: { fontSize: 14, fontWeight: '500', color: Colors.text, fontFamily: 'Inter_500Medium' },
  batchMeta: { fontSize: 12, color: Colors.textMuted, fontFamily: 'Inter_400Regular', marginTop: 2 },
});
