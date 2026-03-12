import React, { useMemo } from 'react';
import { View, Text, ScrollView, StyleSheet, Platform } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useAuth } from '@/contexts/AuthContext';
import { useData } from '@/contexts/DataContext';
import { Colors } from '@/constants/colors';

const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const DAYS = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];

export default function AttendanceScreen() {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { attendance } = useData();

  const myAtt = attendance.filter(a => a.studentId === user?.id).sort((a, b) => b.date.localeCompare(a.date));
  const today = new Date();
  const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
  const monthlyAtt = myAtt.filter(a => new Date(a.date) >= monthStart);
  const overallPct = myAtt.length > 0 ? Math.round((myAtt.filter(a => a.status === 'PRESENT').length / myAtt.length) * 100) : 0;
  const monthlyPct = monthlyAtt.length > 0 ? Math.round((monthlyAtt.filter(a => a.status === 'PRESENT').length / monthlyAtt.length) * 100) : 0;

  const grouped = useMemo(() => {
    const g: Record<string, typeof myAtt> = {};
    myAtt.forEach(a => {
      const key = a.date.substring(0, 7);
      if (!g[key]) g[key] = [];
      g[key].push(a);
    });
    return g;
  }, [myAtt]);

  return (
    <View style={{ flex: 1, backgroundColor: Colors.background }}>
      <LinearGradient
        colors={[Colors.primaryDark, Colors.primary]}
        style={[styles.header, { paddingTop: insets.top + (Platform.OS === 'web' ? 67 : 16) }]}
      >
        <Text style={styles.headerTitle}>Attendance</Text>
        <Text style={styles.headerSubtitle}>{myAtt.length} total records</Text>
      </LinearGradient>

      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: Platform.OS === 'web' ? 118 : 100 }]}
        showsVerticalScrollIndicator={false}
      >
        <Animated.View entering={FadeInDown.delay(50).springify()} style={styles.statsCard}>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{myAtt.length}</Text>
            <Text style={styles.statLabel}>Total Classes</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Text style={[styles.statValue, { color: Colors.success }]}>{myAtt.filter(a => a.status === 'PRESENT').length}</Text>
            <Text style={styles.statLabel}>Present</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Text style={[styles.statValue, { color: Colors.danger }]}>{myAtt.filter(a => a.status === 'ABSENT').length}</Text>
            <Text style={styles.statLabel}>Absent</Text>
          </View>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(100).springify()} style={styles.card}>
          <Text style={styles.cardTitle}>Monthly Attendance</Text>
          <View style={styles.pctRow}>
            <Text style={[styles.pctValue, { color: monthlyPct >= 75 ? Colors.success : Colors.danger }]}>{monthlyPct}%</Text>
            <View style={{ flex: 1, marginLeft: 12 }}>
              <View style={styles.progressTrack}>
                <Animated.View style={[styles.progressFill, { width: `${monthlyPct}%` as any, backgroundColor: monthlyPct >= 75 ? Colors.success : Colors.danger }]} />
              </View>
            </View>
          </View>
          <Text style={styles.cardTitle2}>Overall Attendance</Text>
          <View style={styles.pctRow}>
            <Text style={[styles.pctValue, { color: overallPct >= 75 ? Colors.success : Colors.danger }]}>{overallPct}%</Text>
            <View style={{ flex: 1, marginLeft: 12 }}>
              <View style={styles.progressTrack}>
                <Animated.View style={[styles.progressFill, { width: `${overallPct}%` as any, backgroundColor: overallPct >= 75 ? Colors.success : Colors.danger }]} />
              </View>
            </View>
          </View>
          {overallPct < 75 && (
            <View style={styles.warningBanner}>
              <Ionicons name="warning-outline" size={16} color={Colors.warning} />
              <Text style={styles.warningText}>Attendance below 75% threshold</Text>
            </View>
          )}
        </Animated.View>

        {Object.entries(grouped).sort((a, b) => b[0].localeCompare(a[0])).map(([monthKey, records], gi) => {
          const [yr, mo] = monthKey.split('-');
          const monthName = `${MONTHS[parseInt(mo) - 1]} ${yr}`;
          const present = records.filter(r => r.status === 'PRESENT').length;
          return (
            <Animated.View key={monthKey} entering={FadeInDown.delay((gi + 2) * 60).springify()} style={styles.card}>
              <View style={styles.monthHeader}>
                <Text style={styles.monthTitle}>{monthName}</Text>
                <Text style={styles.monthStats}>{present}/{records.length} Present</Text>
              </View>
              {records.map(rec => {
                const d = new Date(rec.date);
                const isPresent = rec.status === 'PRESENT';
                return (
                  <View key={rec.id} style={styles.attRow}>
                    <View style={styles.dateBox}>
                      <Text style={styles.dayText}>{DAYS[d.getDay()]}</Text>
                      <Text style={styles.dateText}>{d.getDate()}</Text>
                    </View>
                    <Text style={styles.dateLabel}>{rec.date}</Text>
                    <View style={[styles.statusBadge, { backgroundColor: isPresent ? '#D1FAE5' : '#FEE2E2' }]}>
                      <Ionicons name={isPresent ? 'checkmark-circle' : 'close-circle'} size={14} color={isPresent ? Colors.success : Colors.danger} />
                      <Text style={[styles.statusText, { color: isPresent ? Colors.success : Colors.danger }]}>{rec.status}</Text>
                    </View>
                  </View>
                );
              })}
            </Animated.View>
          );
        })}

        {myAtt.length === 0 && (
          <View style={styles.emptyState}>
            <Ionicons name="calendar-outline" size={48} color={Colors.textMuted} />
            <Text style={styles.emptyTitle}>No Records</Text>
            <Text style={styles.emptyText}>No attendance records found.</Text>
          </View>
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
  statsCard: { backgroundColor: '#fff', borderRadius: 16, padding: 16, flexDirection: 'row', alignItems: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 2 },
  statItem: { flex: 1, alignItems: 'center' },
  statValue: { fontSize: 24, fontWeight: '700', color: Colors.text, fontFamily: 'Inter_700Bold' },
  statLabel: { fontSize: 11, color: Colors.textSecondary, fontFamily: 'Inter_400Regular', marginTop: 4 },
  statDivider: { width: 1, height: 40, backgroundColor: Colors.border },
  card: { backgroundColor: '#fff', borderRadius: 16, padding: 16, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 2 },
  cardTitle: { fontSize: 13, fontWeight: '600', color: Colors.text, fontFamily: 'Inter_600SemiBold', marginBottom: 10 },
  cardTitle2: { fontSize: 13, fontWeight: '600', color: Colors.text, fontFamily: 'Inter_600SemiBold', marginTop: 14, marginBottom: 10 },
  pctRow: { flexDirection: 'row', alignItems: 'center' },
  pctValue: { fontSize: 20, fontWeight: '700', fontFamily: 'Inter_700Bold', width: 50 },
  progressTrack: { height: 8, backgroundColor: Colors.borderLight, borderRadius: 4, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 4 },
  warningBanner: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#FFFBEB', padding: 12, borderRadius: 10, marginTop: 14 },
  warningText: { fontSize: 12, color: Colors.warning, fontFamily: 'Inter_500Medium' },
  monthHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
  monthTitle: { fontSize: 15, fontWeight: '600', color: Colors.text, fontFamily: 'Inter_600SemiBold' },
  monthStats: { fontSize: 12, color: Colors.textSecondary, fontFamily: 'Inter_400Regular' },
  attRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: Colors.borderLight },
  dateBox: { width: 40, alignItems: 'center', marginRight: 10 },
  dayText: { fontSize: 10, color: Colors.textMuted, fontFamily: 'Inter_400Regular' },
  dateText: { fontSize: 14, fontWeight: '600', color: Colors.text, fontFamily: 'Inter_600SemiBold' },
  dateLabel: { flex: 1, fontSize: 13, color: Colors.textSecondary, fontFamily: 'Inter_400Regular' },
  statusBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  statusText: { fontSize: 11, fontWeight: '600', fontFamily: 'Inter_600SemiBold' },
  emptyState: { alignItems: 'center', justifyContent: 'center', paddingTop: 80, gap: 12 },
  emptyTitle: { fontSize: 18, fontWeight: '600', color: Colors.text, fontFamily: 'Inter_600SemiBold' },
  emptyText: { fontSize: 14, color: Colors.textSecondary, fontFamily: 'Inter_400Regular', textAlign: 'center' },
});
