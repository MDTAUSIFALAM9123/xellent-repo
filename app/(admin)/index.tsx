import React from 'react';
import { View, Text, ScrollView, StyleSheet, Platform, Pressable, Alert } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { useAuth } from '@/contexts/AuthContext';
import { useData } from '@/contexts/DataContext';
import { Colors } from '@/constants/colors';

export default function AdminDashboard() {
  const insets = useSafeAreaInsets();
  const { user, logout } = useAuth();
  const { courses, batches, enrollments, fees, allUsers, schedules, attendance } = useData();

  const students = allUsers.filter(u => u.role === 'STUDENT');
  const teachers = allUsers.filter(u => u.role === 'TEACHER');
  const totalFeeCollection = fees.filter(f => f.status === 'PAID').reduce((s, f) => s + f.amount, 0);
  const pendingFees = fees.filter(f => f.status === 'PENDING').reduce((s, f) => s + f.amount, 0);
  const activeBatches = batches.length;
  const today = new Date().toISOString().split('T')[0];
  const todayClasses = schedules.filter(s => s.date === today);
  const totalPresent = attendance.filter(a => a.date === today && a.status === 'PRESENT').length;

  const handleLogout = () => {
    Alert.alert('Sign Out', 'Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign Out', style: 'destructive', onPress: () => { logout(); router.replace('/(auth)/login'); } },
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
            <Text style={styles.headerGreeting}>Admin Panel</Text>
            <Text style={styles.headerName}>{user?.name}</Text>
          </View>
          <Pressable onPress={handleLogout} style={styles.logoutBtn}>
            <Ionicons name="log-out-outline" size={20} color="rgba(255,255,255,0.8)" />
          </Pressable>
        </View>
      </LinearGradient>

      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: Platform.OS === 'web' ? 118 : 100 }]}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.sectionTitle}>Overview</Text>
        <View style={styles.statsGrid}>
          <StatCard label="Students" value={students.length} icon="people" bg="#EEF2FF" color={Colors.primary} delay={50} />
          <StatCard label="Teachers" value={teachers.length} icon="person" bg="#F0FDF4" color={Colors.success} delay={100} />
          <StatCard label="Courses" value={courses.length} icon="book" bg="#FFF7ED" color={Colors.warning} delay={150} />
          <StatCard label="Batches" value={activeBatches} icon="layers" bg="#F0F9FF" color={Colors.info} delay={200} />
        </View>

        <Animated.View entering={FadeInDown.delay(250).springify()} style={styles.feeCard}>
          <Text style={styles.feeTitle}>Fee Collection</Text>
          <View style={styles.feeRow}>
            <View style={styles.feeStat}>
              <Text style={styles.feeStatValue}>₹{totalFeeCollection.toLocaleString()}</Text>
              <Text style={styles.feeStatLabel}>Total Collected</Text>
            </View>
            <View style={styles.feeDivider} />
            <View style={styles.feeStat}>
              <Text style={[styles.feeStatValue, { color: Colors.danger }]}>₹{pendingFees.toLocaleString()}</Text>
              <Text style={styles.feeStatLabel}>Pending</Text>
            </View>
            <View style={styles.feeDivider} />
            <View style={styles.feeStat}>
              <Text style={[styles.feeStatValue, { color: Colors.success }]}>{fees.filter(f => f.status === 'PAID').length}</Text>
              <Text style={styles.feeStatLabel}>Paid Count</Text>
            </View>
          </View>
        </Animated.View>

        {todayClasses.length > 0 && (
          <Animated.View entering={FadeInDown.delay(300).springify()} style={styles.card}>
            <View style={styles.cardHeaderRow}>
              <Text style={styles.cardTitle}>Today's Classes</Text>
              <View style={styles.liveChip}>
                <View style={styles.liveDot} />
                <Text style={styles.liveText}>LIVE</Text>
              </View>
            </View>
            {todayClasses.map(cls => (
              <View key={cls.id} style={styles.classRow}>
                <View style={[styles.classDot, { backgroundColor: Colors.danger }]} />
                <Text style={styles.classSubject}>{cls.subject}</Text>
                <Text style={styles.classTime}>{cls.time}</Text>
              </View>
            ))}
          </Animated.View>
        )}

        <Text style={styles.sectionTitle}>Quick Actions</Text>
        <View style={styles.actionsGrid}>
          {ADMIN_ACTIONS.map((action, i) => (
            <Animated.View key={action.label} entering={FadeInDown.delay(350 + i * 40).springify()}>
              <Pressable style={({ pressed }) => [styles.actionCard, pressed && { opacity: 0.8 }]} onPress={() => { Haptics.selectionAsync(); router.push(action.route as any); }}>
                <View style={[styles.actionIcon, { backgroundColor: action.bg }]}>
                  <Ionicons name={action.icon as any} size={24} color={action.color} />
                </View>
                <Text style={styles.actionLabel}>{action.label}</Text>
                <Text style={styles.actionCount}>{action.getCount({ students, teachers, courses, batches, fees, attendance, schedules })}</Text>
              </Pressable>
            </Animated.View>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

function StatCard({ label, value, icon, bg, color, delay }: any) {
  return (
    <Animated.View entering={FadeInDown.delay(delay).springify()} style={styles.statCard}>
      <View style={[styles.statIconBg, { backgroundColor: bg }]}>
        <Ionicons name={icon} size={22} color={color} />
      </View>
      <Text style={[styles.statValue, { color }]}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </Animated.View>
  );
}

const ADMIN_ACTIONS = [
  { label: 'Students', icon: 'people-outline', bg: '#EEF2FF', color: Colors.primary, route: '/(admin)/students', getCount: (d: any) => `${d.students.length} total` },
  { label: 'Teachers', icon: 'person-outline', bg: '#F0FDF4', color: Colors.success, route: '/(admin)/teachers', getCount: (d: any) => `${d.teachers.length} total` },
  { label: 'Courses', icon: 'book-outline', bg: '#FFF7ED', color: Colors.warning, route: '/(admin)/courses', getCount: (d: any) => `${d.courses.length} active` },
  { label: 'Batches', icon: 'layers-outline', bg: '#F0F9FF', color: Colors.info, route: '/(admin)/batches', getCount: (d: any) => `${d.batches.length} active` },
  { label: 'Attendance', icon: 'calendar-outline', bg: '#FEF9C3', color: '#CA8A04', route: '/(admin)/attendance', getCount: (d: any) => `Mark today` },
  { label: 'Fees', icon: 'card-outline', bg: '#FEE2E2', color: Colors.danger, route: '/(admin)/fees', getCount: (d: any) => `${d.fees.filter((f: any) => f.status === 'PENDING').length} pending` },
];

const styles = StyleSheet.create({
  header: { paddingHorizontal: 20, paddingBottom: 20 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  headerGreeting: { fontSize: 14, color: 'rgba(255,255,255,0.8)', fontFamily: 'Inter_400Regular' },
  headerName: { fontSize: 22, fontWeight: '700', color: '#fff', fontFamily: 'Inter_700Bold', marginTop: 2 },
  logoutBtn: { width: 40, height: 40, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.2)', justifyContent: 'center', alignItems: 'center' },
  content: { padding: 16, gap: 14 },
  sectionTitle: { fontSize: 15, fontWeight: '600', color: Colors.text, fontFamily: 'Inter_600SemiBold' },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  statCard: { flex: 1, minWidth: '45%', backgroundColor: '#fff', borderRadius: 14, padding: 14, alignItems: 'flex-start', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 2 },
  statIconBg: { width: 40, height: 40, borderRadius: 12, justifyContent: 'center', alignItems: 'center', marginBottom: 10 },
  statValue: { fontSize: 26, fontWeight: '700', fontFamily: 'Inter_700Bold' },
  statLabel: { fontSize: 12, color: Colors.textSecondary, fontFamily: 'Inter_400Regular', marginTop: 2 },
  feeCard: { backgroundColor: '#fff', borderRadius: 16, padding: 16, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 2 },
  feeTitle: { fontSize: 14, fontWeight: '600', color: Colors.text, fontFamily: 'Inter_600SemiBold', marginBottom: 14 },
  feeRow: { flexDirection: 'row', alignItems: 'center' },
  feeStat: { flex: 1, alignItems: 'center' },
  feeStatValue: { fontSize: 18, fontWeight: '700', color: Colors.text, fontFamily: 'Inter_700Bold' },
  feeStatLabel: { fontSize: 11, color: Colors.textMuted, fontFamily: 'Inter_400Regular', marginTop: 4 },
  feeDivider: { width: 1, height: 40, backgroundColor: Colors.border },
  card: { backgroundColor: '#fff', borderRadius: 16, padding: 16, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 2 },
  cardHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  cardTitle: { fontSize: 14, fontWeight: '600', color: Colors.text, fontFamily: 'Inter_600SemiBold' },
  liveChip: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: '#FEE2E2', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  liveDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: Colors.danger },
  liveText: { fontSize: 11, fontWeight: '700', color: Colors.danger, fontFamily: 'Inter_700Bold', letterSpacing: 0.5 },
  classRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 6 },
  classDot: { width: 8, height: 8, borderRadius: 4 },
  classSubject: { flex: 1, fontSize: 13, color: Colors.text, fontFamily: 'Inter_500Medium' },
  classTime: { fontSize: 12, color: Colors.textSecondary, fontFamily: 'Inter_400Regular' },
  actionsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  actionCard: { flex: 1, minWidth: '31%', backgroundColor: '#fff', borderRadius: 14, padding: 14, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 2 },
  actionIcon: { width: 44, height: 44, borderRadius: 12, justifyContent: 'center', alignItems: 'center', marginBottom: 10 },
  actionLabel: { fontSize: 13, fontWeight: '600', color: Colors.text, fontFamily: 'Inter_600SemiBold', marginBottom: 4 },
  actionCount: { fontSize: 11, color: Colors.textMuted, fontFamily: 'Inter_400Regular' },
});
