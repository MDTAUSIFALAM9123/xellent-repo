import React from 'react';
import { View, Text, ScrollView, StyleSheet, Platform, Pressable, Linking, Alert } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeInDown } from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { useAuth } from '@/contexts/AuthContext';
import { useData } from '@/contexts/DataContext';
import { Colors } from '@/constants/colors';

const PLATFORM_COLORS: Record<string, string> = { Zoom: '#2D8CFF', 'Google Meet': '#00AC47', Loom: '#625DF5' };

export default function TeacherSchedule() {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { schedules, batches } = useData();

  const myBatches = batches.filter(b => b.teacherId === user?.id);
  const mySchedules = schedules.filter(s => myBatches.some(b => b.id === s.batchId)).sort((a, b) => b.date.localeCompare(a.date) || a.time.localeCompare(b.time));

  const today = new Date().toISOString().split('T')[0];
  const todayClasses = mySchedules.filter(s => s.date === today);
  const upcoming = mySchedules.filter(s => s.date > today);
  const past = mySchedules.filter(s => s.date < today);

  const handleJoin = async (link: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    try {
      await Linking.openURL(link);
    } catch {
      Alert.alert('Error', 'Cannot open meeting link');
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: Colors.background }}>
      <LinearGradient
        colors={[Colors.primaryDark, Colors.primary]}
        style={[styles.header, { paddingTop: insets.top + (Platform.OS === 'web' ? 67 : 16) }]}
      >
        <Text style={styles.headerTitle}>My Schedule</Text>
        <Text style={styles.headerSubtitle}>{mySchedules.length} classes</Text>
      </LinearGradient>

      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: Platform.OS === 'web' ? 118 : 100 }]}
        showsVerticalScrollIndicator={false}
      >
        {mySchedules.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="calendar-outline" size={48} color={Colors.textMuted} />
            <Text style={styles.emptyTitle}>No Classes Scheduled</Text>
            <Text style={styles.emptyText}>Your classes will appear here once admin schedules them.</Text>
          </View>
        ) : (
          <>
            {todayClasses.length > 0 && (
              <Section title="Today" color={Colors.danger}>
                {todayClasses.map((cls, i) => (
                  <ClassCard key={cls.id} cls={cls} batches={myBatches} onJoin={handleJoin} isToday index={i} />
                ))}
              </Section>
            )}
            {upcoming.length > 0 && (
              <Section title="Upcoming" color={Colors.primary}>
                {upcoming.map((cls, i) => (
                  <ClassCard key={cls.id} cls={cls} batches={myBatches} onJoin={handleJoin} isToday={false} index={i} />
                ))}
              </Section>
            )}
            {past.length > 0 && (
              <Section title="Past" color={Colors.textMuted}>
                {past.slice(0, 5).map((cls, i) => (
                  <ClassCard key={cls.id} cls={cls} batches={myBatches} onJoin={handleJoin} isToday={false} index={i} isPast />
                ))}
              </Section>
            )}
          </>
        )}
      </ScrollView>
    </View>
  );
}

function Section({ title, color, children }: any) {
  return (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <View style={[styles.sectionDot, { backgroundColor: color }]} />
        <Text style={styles.sectionTitle}>{title}</Text>
      </View>
      {children}
    </View>
  );
}

function ClassCard({ cls, batches, onJoin, isToday, index, isPast }: any) {
  const batch = batches.find((b: any) => b.id === cls.batchId);
  const pColor = PLATFORM_COLORS[cls.platform] ?? Colors.primary;
  return (
    <Animated.View entering={FadeInDown.delay(index * 60).springify()} style={[styles.classCard, isPast && { opacity: 0.6 }]}>
      <View style={[styles.platformBar, { backgroundColor: pColor }]} />
      <View style={styles.classContent}>
        <Text style={styles.classSubject}>{cls.subject}</Text>
        <Text style={styles.classMeta}>{cls.date} • {cls.time}</Text>
        {batch && <Text style={styles.classBatch}>{batch.name}</Text>}
      </View>
      {!isPast && (
        <Pressable style={({ pressed }) => [styles.joinBtn, { backgroundColor: isToday ? Colors.danger : Colors.primary }, pressed && { opacity: 0.8 }]} onPress={() => onJoin(cls.meetingLink)}>
          <Ionicons name="videocam" size={14} color="#fff" />
          <Text style={styles.joinBtnText}>Start</Text>
        </Pressable>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: 20, paddingBottom: 24 },
  headerTitle: { fontSize: 24, fontWeight: '700', color: '#fff', fontFamily: 'Inter_700Bold' },
  headerSubtitle: { fontSize: 14, color: 'rgba(255,255,255,0.8)', fontFamily: 'Inter_400Regular', marginTop: 4 },
  content: { padding: 16, gap: 14 },
  section: { gap: 10 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  sectionDot: { width: 8, height: 8, borderRadius: 4 },
  sectionTitle: { fontSize: 15, fontWeight: '600', color: Colors.text, fontFamily: 'Inter_600SemiBold' },
  classCard: { backgroundColor: '#fff', borderRadius: 14, flexDirection: 'row', alignItems: 'center', overflow: 'hidden', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 2 },
  platformBar: { width: 4, height: '100%', alignSelf: 'stretch' },
  classContent: { flex: 1, padding: 14 },
  classSubject: { fontSize: 14, fontWeight: '600', color: Colors.text, fontFamily: 'Inter_600SemiBold', marginBottom: 4 },
  classMeta: { fontSize: 12, color: Colors.textSecondary, fontFamily: 'Inter_400Regular' },
  classBatch: { fontSize: 12, color: Colors.textMuted, fontFamily: 'Inter_400Regular', marginTop: 2 },
  joinBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, margin: 12, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8 },
  joinBtnText: { fontSize: 12, fontWeight: '600', color: '#fff', fontFamily: 'Inter_600SemiBold' },
  emptyState: { alignItems: 'center', justifyContent: 'center', paddingTop: 80, gap: 12 },
  emptyTitle: { fontSize: 18, fontWeight: '600', color: Colors.text, fontFamily: 'Inter_600SemiBold' },
  emptyText: { fontSize: 14, color: Colors.textSecondary, fontFamily: 'Inter_400Regular', textAlign: 'center' },
});
