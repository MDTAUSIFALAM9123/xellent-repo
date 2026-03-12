import React from 'react';
import { View, Text, ScrollView, StyleSheet, Platform } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useAuth } from '@/contexts/AuthContext';
import { useData } from '@/contexts/DataContext';
import { Colors } from '@/constants/colors';

export default function QuizScreen() {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { quizResults } = useData();

  const myQuizzes = quizResults.filter(q => q.studentId === user?.id).sort((a, b) => b.date.localeCompare(a.date));
  const avgScore = myQuizzes.length > 0 ? Math.round(myQuizzes.reduce((s, q) => s + q.score, 0) / myQuizzes.length) : 0;
  const lastScore = myQuizzes[0]?.score ?? 0;
  const highScore = myQuizzes.length > 0 ? Math.max(...myQuizzes.map(q => q.score)) : 0;

  function getGrade(score: number) {
    if (score >= 90) return { grade: 'A+', color: Colors.success };
    if (score >= 80) return { grade: 'A', color: Colors.success };
    if (score >= 70) return { grade: 'B', color: Colors.info };
    if (score >= 60) return { grade: 'C', color: Colors.warning };
    return { grade: 'D', color: Colors.danger };
  }

  return (
    <View style={{ flex: 1, backgroundColor: Colors.background }}>
      <LinearGradient
        colors={[Colors.primaryDark, Colors.primary]}
        style={[styles.header, { paddingTop: insets.top + (Platform.OS === 'web' ? 67 : 16) }]}
      >
        <Text style={styles.headerTitle}>Quiz Performance</Text>
        <Text style={styles.headerSubtitle}>{myQuizzes.length} quizzes attempted</Text>
      </LinearGradient>

      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: Platform.OS === 'web' ? 118 : 100 }]}
        showsVerticalScrollIndicator={false}
      >
        <Animated.View entering={FadeInDown.delay(50).springify()} style={styles.statsCard}>
          <StatTile label="Attempted" value={myQuizzes.length.toString()} color={Colors.primary} icon="list-outline" />
          <StatTile label="Average" value={`${avgScore}%`} color={Colors.info} icon="analytics-outline" />
          <StatTile label="Last Score" value={`${lastScore}%`} color={Colors.warning} icon="time-outline" />
          <StatTile label="Highest" value={`${highScore}%`} color={Colors.success} icon="trophy-outline" />
        </Animated.View>

        {myQuizzes.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="trophy-outline" size={48} color={Colors.textMuted} />
            <Text style={styles.emptyTitle}>No Quizzes Yet</Text>
            <Text style={styles.emptyText}>Your quiz results will appear here.</Text>
          </View>
        ) : (
          <View style={styles.listSection}>
            <Text style={styles.sectionTitle}>Quiz History</Text>
            {myQuizzes.map((q, i) => {
              const { grade, color } = getGrade(q.score);
              const pct = Math.round((q.score / q.totalMarks) * 100);
              return (
                <Animated.View key={q.id} entering={FadeInDown.delay(100 + i * 60).springify()} style={styles.quizCard}>
                  <View style={styles.quizLeft}>
                    <View style={[styles.gradeBadge, { backgroundColor: color + '20' }]}>
                      <Text style={[styles.gradeText, { color }]}>{grade}</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.quizTitle}>{q.quizTitle}</Text>
                      <Text style={styles.quizDate}>{q.date}</Text>
                    </View>
                  </View>
                  <View style={styles.quizRight}>
                    <Text style={[styles.quizScore, { color }]}>{q.score}/{q.totalMarks}</Text>
                    <View style={styles.miniProgressTrack}>
                      <View style={[styles.miniProgressFill, { width: `${pct}%` as any, backgroundColor: color }]} />
                    </View>
                    <Text style={styles.quizPct}>{pct}%</Text>
                  </View>
                </Animated.View>
              );
            })}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

function StatTile({ label, value, color, icon }: { label: string; value: string; color: string; icon: string }) {
  return (
    <View style={styles.statTile}>
      <View style={[styles.statIcon, { backgroundColor: color + '15' }]}>
        <Ionicons name={icon as any} size={16} color={color} />
      </View>
      <Text style={[styles.statValue, { color }]}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: 20, paddingBottom: 24 },
  headerTitle: { fontSize: 24, fontWeight: '700', color: '#fff', fontFamily: 'Inter_700Bold' },
  headerSubtitle: { fontSize: 14, color: 'rgba(255,255,255,0.8)', fontFamily: 'Inter_400Regular', marginTop: 4 },
  content: { padding: 16, gap: 14 },
  statsCard: { backgroundColor: '#fff', borderRadius: 16, padding: 16, flexDirection: 'row', justifyContent: 'space-around', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 2 },
  statTile: { alignItems: 'center', gap: 6 },
  statIcon: { width: 36, height: 36, borderRadius: 10, justifyContent: 'center', alignItems: 'center' },
  statValue: { fontSize: 18, fontWeight: '700', fontFamily: 'Inter_700Bold' },
  statLabel: { fontSize: 10, color: Colors.textMuted, fontFamily: 'Inter_400Regular', textAlign: 'center' },
  listSection: { gap: 10 },
  sectionTitle: { fontSize: 15, fontWeight: '600', color: Colors.text, fontFamily: 'Inter_600SemiBold' },
  quizCard: { backgroundColor: '#fff', borderRadius: 14, padding: 14, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 6, elevation: 2 },
  quizLeft: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 },
  gradeBadge: { width: 36, height: 36, borderRadius: 10, justifyContent: 'center', alignItems: 'center' },
  gradeText: { fontSize: 14, fontWeight: '700', fontFamily: 'Inter_700Bold' },
  quizTitle: { fontSize: 14, fontWeight: '600', color: Colors.text, fontFamily: 'Inter_600SemiBold', marginBottom: 2 },
  quizDate: { fontSize: 12, color: Colors.textMuted, fontFamily: 'Inter_400Regular' },
  quizRight: { alignItems: 'flex-end', gap: 4 },
  quizScore: { fontSize: 15, fontWeight: '700', fontFamily: 'Inter_700Bold' },
  miniProgressTrack: { width: 60, height: 4, backgroundColor: Colors.borderLight, borderRadius: 2, overflow: 'hidden' },
  miniProgressFill: { height: '100%', borderRadius: 2 },
  quizPct: { fontSize: 11, color: Colors.textMuted, fontFamily: 'Inter_400Regular' },
  emptyState: { alignItems: 'center', justifyContent: 'center', paddingTop: 80, gap: 12 },
  emptyTitle: { fontSize: 18, fontWeight: '600', color: Colors.text, fontFamily: 'Inter_600SemiBold' },
  emptyText: { fontSize: 14, color: Colors.textSecondary, fontFamily: 'Inter_400Regular', textAlign: 'center' },
});
