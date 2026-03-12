import React, { useMemo } from 'react';
import {
  View, Text, ScrollView, StyleSheet, Pressable, Platform,
} from 'react-native';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useAuth } from '@/contexts/AuthContext';
import { useData } from '@/contexts/DataContext';
import { Colors } from '@/constants/colors';

function ProgressBar({ value, color }: { value: number; color: string }) {
  return (
    <View style={styles.progressTrack}>
      <Animated.View style={[styles.progressFill, { width: `${Math.min(value, 100)}%` as any, backgroundColor: color }]} />
    </View>
  );
}

export default function StudentDashboard() {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { enrollments, courses, batches, attendance, fees, quizResults, schedules, allUsers } = useData();

  const myEnrollment = enrollments.find(e => e.studentId === user?.id);
  const myCourse = myEnrollment ? courses.find(c => c.id === myEnrollment.courseId) : null;
  const myBatch = myEnrollment ? batches.find(b => b.id === myEnrollment.batchId) : null;
  const myTeacher = myBatch ? allUsers.find(u => u.id === myBatch.teacherId) : null;

  const myAttendance = attendance.filter(a => a.studentId === user?.id);
  const today = new Date();
  const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
  const monthlyAtt = myAttendance.filter(a => new Date(a.date) >= monthStart);
  const monthlyPct = monthlyAtt.length > 0 ? Math.round((monthlyAtt.filter(a => a.status === 'PRESENT').length / monthlyAtt.length) * 100) : 0;
  const overallPct = myAttendance.length > 0 ? Math.round((myAttendance.filter(a => a.status === 'PRESENT').length / myAttendance.length) * 100) : 0;

  const myQuizzes = quizResults.filter(q => q.studentId === user?.id).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  const avgScore = myQuizzes.length > 0 ? Math.round(myQuizzes.reduce((sum, q) => sum + q.score, 0) / myQuizzes.length) : 0;
  const lastQuiz = myQuizzes[0];

  const pendingFee = fees.find(f => f.studentId === user?.id && f.status === 'PENDING');
  const lastPaidFee = fees.filter(f => f.studentId === user?.id && f.status === 'PAID').sort((a, b) => new Date(b.paidAt!).getTime() - new Date(a.paidAt!).getTime())[0];

  const todayStr = today.toISOString().split('T')[0];
  const currentClass = schedules.find(s => s.date === todayStr && myBatch && s.batchId === myBatch.id);
  const nextClass = schedules.filter(s => s.date > todayStr && myBatch && s.batchId === myBatch.id).sort((a, b) => a.date.localeCompare(b.date))[0];

  const hour = today.getHours();
  const greeting = hour < 12 ? 'Good Morning' : hour < 17 ? 'Good Afternoon' : 'Good Evening';

  return (
    <View style={{ flex: 1, backgroundColor: Colors.background }}>
      <LinearGradient
        colors={[Colors.primaryDark, Colors.primary]}
        style={[styles.header, { paddingTop: insets.top + (Platform.OS === 'web' ? 67 : 16) }]}
      >
        <View style={styles.headerContent}>
          <View>
            <Text style={styles.greetingText}>{greeting},</Text>
            <Text style={styles.nameText}>{user?.name?.split(' ')[0] ?? 'Student'}</Text>
          </View>
          <View style={styles.headerRight}>
            <Pressable style={styles.notifBtn}>
              <Ionicons name="notifications-outline" size={22} color="#fff" />
            </Pressable>
            <Pressable style={styles.avatarBtn} onPress={() => router.push('/(student)/profile')}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>{user?.name?.[0]?.toUpperCase() ?? 'S'}</Text>
              </View>
            </Pressable>
          </View>
        </View>
        {myCourse && (
          <View style={styles.courseChip}>
            <Ionicons name="school-outline" size={14} color="rgba(255,255,255,0.9)" />
            <Text style={styles.courseChipText}>{myCourse.title}</Text>
          </View>
        )}
      </LinearGradient>

      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: Platform.OS === 'web' ? 118 : 100 }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.row}>
          <Animated.View entering={FadeInDown.delay(50).springify()} style={[styles.card, styles.halfCard]}>
            <View style={[styles.cardIcon, { backgroundColor: '#EEF2FF' }]}>
              <Ionicons name="play-circle" size={20} color={Colors.primary} />
            </View>
            <Text style={styles.cardLabel}>Current Class</Text>
            {currentClass ? (
              <>
                <Text style={styles.cardValue}>{currentClass.subject}</Text>
                <Text style={styles.cardSmall}>{currentClass.time}</Text>
                <Pressable style={styles.joinBtn} onPress={() => router.push('/(student)/live-classes')}>
                  <Text style={styles.joinBtnText}>Join</Text>
                </Pressable>
              </>
            ) : (
              <Text style={styles.cardSmall}>No class today</Text>
            )}
          </Animated.View>

          <Animated.View entering={FadeInDown.delay(100).springify()} style={[styles.card, styles.halfCard]}>
            <View style={[styles.cardIcon, { backgroundColor: '#F0FDF4' }]}>
              <Ionicons name="calendar" size={20} color={Colors.success} />
            </View>
            <Text style={styles.cardLabel}>Next Class</Text>
            {nextClass ? (
              <>
                <Text style={styles.cardValue}>{nextClass.subject}</Text>
                <Text style={styles.cardSmall}>{nextClass.date}</Text>
                <Text style={styles.cardTiny}>{nextClass.time}</Text>
              </>
            ) : (
              <Text style={styles.cardSmall}>None scheduled</Text>
            )}
          </Animated.View>
        </View>

        <Animated.View entering={FadeInDown.delay(150).springify()} style={styles.card}>
          <View style={styles.cardRow}>
            <View style={[styles.cardIcon, { backgroundColor: '#EEF2FF' }]}>
              <Ionicons name="school" size={20} color={Colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.cardLabel}>Enrolled Course</Text>
              <Text style={styles.cardValue}>{myCourse?.title ?? 'Not Enrolled'}</Text>
              <Text style={styles.cardSmall}>{myCourse?.subject ?? ''}</Text>
            </View>
          </View>
          {myBatch && (
            <View style={styles.metaRow}>
              <MetaChip icon="people-outline" label={myBatch.name} />
              <MetaChip icon="person-outline" label={myTeacher?.name ?? 'TBA'} />
            </View>
          )}
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(200).springify()} style={styles.card}>
          <View style={styles.cardRow}>
            <View style={[styles.cardIcon, { backgroundColor: '#FFF7ED' }]}>
              <Ionicons name="checkmark-circle" size={20} color={Colors.warning} />
            </View>
            <Text style={styles.cardLabel}>Attendance</Text>
          </View>
          <View style={styles.attRow}>
            <Text style={styles.attLabel}>Monthly</Text>
            <Text style={[styles.attPct, { color: monthlyPct >= 75 ? Colors.success : Colors.danger }]}>{monthlyPct}%</Text>
          </View>
          <ProgressBar value={monthlyPct} color={monthlyPct >= 75 ? Colors.success : Colors.danger} />
          <View style={[styles.attRow, { marginTop: 12 }]}>
            <Text style={styles.attLabel}>Overall</Text>
            <Text style={[styles.attPct, { color: overallPct >= 75 ? Colors.success : Colors.danger }]}>{overallPct}%</Text>
          </View>
          <ProgressBar value={overallPct} color={overallPct >= 75 ? Colors.success : Colors.danger} />
        </Animated.View>

        <View style={styles.row}>
          <Animated.View entering={FadeInDown.delay(250).springify()} style={[styles.card, styles.halfCard]}>
            <View style={[styles.cardIcon, { backgroundColor: '#F0F9FF' }]}>
              <Ionicons name="analytics" size={20} color={Colors.info} />
            </View>
            <Text style={styles.cardLabel}>Quiz Performance</Text>
            <Text style={styles.bigNumber}>{avgScore}<Text style={styles.bigNumberUnit}>%</Text></Text>
            <Text style={styles.cardSmall}>Avg score</Text>
            <Text style={styles.cardTiny}>{myQuizzes.length} quizzes taken</Text>
            {lastQuiz && <Text style={styles.cardTiny}>Last: {lastQuiz.score}/{lastQuiz.totalMarks}</Text>}
          </Animated.View>

          <Animated.View entering={FadeInDown.delay(300).springify()} style={[styles.card, styles.halfCard]}>
            <View style={[styles.cardIcon, { backgroundColor: pendingFee ? '#FEF2F2' : '#F0FDF4' }]}>
              <Ionicons name="card" size={20} color={pendingFee ? Colors.danger : Colors.success} />
            </View>
            <Text style={styles.cardLabel}>Fee Status</Text>
            <View style={[styles.statusBadge, { backgroundColor: pendingFee ? '#FEE2E2' : '#D1FAE5' }]}>
              <Text style={[styles.statusText, { color: pendingFee ? Colors.danger : Colors.success }]}>
                {pendingFee ? 'PENDING' : 'PAID'}
              </Text>
            </View>
            {pendingFee && (
              <>
                <Text style={[styles.cardValue, { color: Colors.danger }]}>₹{pendingFee.amount}</Text>
                <Pressable style={styles.payBtn} onPress={() => router.push('/(student)/fees')}>
                  <Text style={styles.payBtnText}>Pay Now</Text>
                </Pressable>
              </>
            )}
            {lastPaidFee && !pendingFee && (
              <>
                <Text style={styles.cardSmall}>Paid: ₹{lastPaidFee.amount}</Text>
                <Text style={styles.cardTiny}>{lastPaidFee.paidAt}</Text>
              </>
            )}
          </Animated.View>
        </View>

        <Animated.View entering={FadeInDown.delay(350).springify()} style={styles.quickActions}>
          <Text style={styles.sectionTitle}>Quick Access</Text>
          <View style={styles.quickRow}>
            {QUICK_ACTIONS.map((qa, i) => (
              <Pressable key={i} style={({ pressed }) => [styles.qaBtn, pressed && styles.pressed]} onPress={() => router.push(qa.route as any)}>
                <View style={[styles.qaIcon, { backgroundColor: qa.bg }]}>
                  <Ionicons name={qa.icon as any} size={22} color={qa.color} />
                </View>
                <Text style={styles.qaLabel}>{qa.label}</Text>
              </Pressable>
            ))}
          </View>
        </Animated.View>
      </ScrollView>
    </View>
  );
}

function MetaChip({ icon, label }: { icon: string; label: string }) {
  return (
    <View style={styles.chip}>
      <Ionicons name={icon as any} size={12} color={Colors.textSecondary} />
      <Text style={styles.chipText}>{label}</Text>
    </View>
  );
}

const QUICK_ACTIONS = [
  { label: 'Attendance', icon: 'calendar-outline', bg: '#FFF7ED', color: Colors.warning, route: '/(student)/attendance' },
  { label: 'Quizzes', icon: 'trophy-outline', bg: '#F0F9FF', color: Colors.info, route: '/(student)/quiz' },
  { label: 'Live', icon: 'videocam-outline', bg: '#EEF2FF', color: Colors.primary, route: '/(student)/live-classes' },
  { label: 'Profile', icon: 'person-outline', bg: '#F0FDF4', color: Colors.success, route: '/(student)/profile' },
];

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  greetingText: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.8)',
    fontFamily: 'Inter_400Regular',
  },
  nameText: {
    fontSize: 22,
    fontWeight: '700',
    color: '#fff',
    fontFamily: 'Inter_700Bold',
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  notifBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarBtn: {},
  avatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255,255,255,0.3)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.5)',
  },
  avatarText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#fff',
    fontFamily: 'Inter_700Bold',
  },
  courseChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255,255,255,0.15)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    alignSelf: 'flex-start',
  },
  courseChipText: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.9)',
    fontFamily: 'Inter_500Medium',
  },
  content: {
    padding: 16,
    gap: 12,
  },
  row: {
    flexDirection: 'row',
    gap: 12,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  halfCard: {
    flex: 1,
  },
  cardIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
  },
  cardLabel: {
    fontSize: 11,
    color: Colors.textSecondary,
    fontFamily: 'Inter_500Medium',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  cardValue: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.text,
    fontFamily: 'Inter_600SemiBold',
    marginBottom: 2,
  },
  cardSmall: {
    fontSize: 12,
    color: Colors.textSecondary,
    fontFamily: 'Inter_400Regular',
  },
  cardTiny: {
    fontSize: 11,
    color: Colors.textMuted,
    fontFamily: 'Inter_400Regular',
    marginTop: 2,
  },
  cardRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    marginBottom: 8,
  },
  metaRow: {
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'wrap',
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.background,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  chipText: {
    fontSize: 11,
    color: Colors.textSecondary,
    fontFamily: 'Inter_500Medium',
  },
  attRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  attLabel: {
    fontSize: 13,
    color: Colors.textSecondary,
    fontFamily: 'Inter_400Regular',
  },
  attPct: {
    fontSize: 13,
    fontWeight: '600',
    fontFamily: 'Inter_600SemiBold',
  },
  progressTrack: {
    height: 8,
    backgroundColor: Colors.borderLight,
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 4,
  },
  bigNumber: {
    fontSize: 32,
    fontWeight: '700',
    color: Colors.text,
    fontFamily: 'Inter_700Bold',
    marginTop: 4,
  },
  bigNumberUnit: {
    fontSize: 16,
    color: Colors.textSecondary,
    fontFamily: 'Inter_400Regular',
  },
  statusBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
    marginVertical: 6,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '700',
    fontFamily: 'Inter_700Bold',
    letterSpacing: 0.5,
  },
  joinBtn: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 8,
    alignSelf: 'flex-start',
    marginTop: 8,
  },
  joinBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#fff',
    fontFamily: 'Inter_600SemiBold',
  },
  payBtn: {
    backgroundColor: Colors.danger,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 8,
    alignSelf: 'flex-start',
    marginTop: 8,
  },
  payBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#fff',
    fontFamily: 'Inter_600SemiBold',
  },
  quickActions: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.text,
    fontFamily: 'Inter_600SemiBold',
    marginBottom: 14,
  },
  quickRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  qaBtn: {
    alignItems: 'center',
    gap: 8,
  },
  qaIcon: {
    width: 52,
    height: 52,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  qaLabel: {
    fontSize: 12,
    color: Colors.textSecondary,
    fontFamily: 'Inter_500Medium',
  },
  pressed: {
    opacity: 0.7,
  },
});
