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

const PLATFORM_COLORS: Record<string, string> = {
  Zoom: '#2D8CFF',
  'Google Meet': '#00AC47',
  Loom: '#625DF5',
};

export default function LiveClassesScreen() {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { schedules, enrollments, batches, allUsers } = useData();

  const myEnrollment = enrollments.find(e => e.studentId === user?.id);
  const myBatchId = myEnrollment?.batchId;
  const mySchedules = schedules.filter(s => !myBatchId || s.batchId === myBatchId).sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time));

  const today = new Date().toISOString().split('T')[0];
  const todayClasses = mySchedules.filter(s => s.date === today);
  const upcomingClasses = mySchedules.filter(s => s.date > today);
  const pastClasses = mySchedules.filter(s => s.date < today).reverse();

  const handleJoin = async (link: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    try {
      const supported = await Linking.canOpenURL(link);
      if (supported) {
        await Linking.openURL(link);
      } else {
        Alert.alert('Cannot Open', 'Unable to open the meeting link. Please copy and open in your browser.');
      }
    } catch {
      Alert.alert('Error', 'Failed to open the meeting link.');
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: Colors.background }}>
      <LinearGradient
        colors={[Colors.primaryDark, Colors.primary]}
        style={[styles.header, { paddingTop: insets.top + (Platform.OS === 'web' ? 67 : 16) }]}
      >
        <Text style={styles.headerTitle}>Live Classes</Text>
        <Text style={styles.headerSubtitle}>{mySchedules.length} scheduled</Text>
      </LinearGradient>

      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: Platform.OS === 'web' ? 118 : 100 }]}
        showsVerticalScrollIndicator={false}
      >
        {todayClasses.length > 0 && (
          <Section title="Today" icon="radio-button-on" iconColor={Colors.danger}>
            {todayClasses.map((cls, i) => (
              <ClassCard key={cls.id} cls={cls} batches={batches} allUsers={allUsers} onJoin={handleJoin} isToday index={i} />
            ))}
          </Section>
        )}

        {upcomingClasses.length > 0 && (
          <Section title="Upcoming" icon="calendar" iconColor={Colors.primary}>
            {upcomingClasses.map((cls, i) => (
              <ClassCard key={cls.id} cls={cls} batches={batches} allUsers={allUsers} onJoin={handleJoin} isToday={false} index={i} />
            ))}
          </Section>
        )}

        {pastClasses.length > 0 && (
          <Section title="Past Classes" icon="time-outline" iconColor={Colors.textMuted}>
            {pastClasses.slice(0, 3).map((cls, i) => (
              <ClassCard key={cls.id} cls={cls} batches={batches} allUsers={allUsers} onJoin={handleJoin} isToday={false} index={i} isPast />
            ))}
          </Section>
        )}

        {mySchedules.length === 0 && (
          <View style={styles.emptyState}>
            <Ionicons name="videocam-outline" size={48} color={Colors.textMuted} />
            <Text style={styles.emptyTitle}>No Classes Scheduled</Text>
            <Text style={styles.emptyText}>Live classes will appear here when scheduled by admin.</Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

function Section({ title, icon, iconColor, children }: any) {
  return (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <Ionicons name={icon} size={16} color={iconColor} />
        <Text style={styles.sectionTitle}>{title}</Text>
      </View>
      {children}
    </View>
  );
}

function ClassCard({ cls, batches, allUsers, onJoin, isToday, index, isPast }: any) {
  const batch = batches.find((b: any) => b.id === cls.batchId);
  const teacher = allUsers.find((u: any) => u.id === cls.teacherId);
  const platformColor = PLATFORM_COLORS[cls.platform] ?? Colors.primary;

  return (
    <Animated.View entering={FadeInDown.delay(index * 60).springify()} style={[styles.classCard, isPast && styles.classCardPast]}>
      <View style={styles.classCardLeft}>
        <View style={[styles.platformDot, { backgroundColor: platformColor }]} />
        <View style={{ flex: 1 }}>
          <Text style={[styles.classSubject, isPast && styles.textMuted]}>{cls.subject}</Text>
          <Text style={styles.classTime}>{cls.time}</Text>
          <Text style={styles.classMeta}>{cls.date} • {teacher?.name ?? 'TBA'}</Text>
        </View>
      </View>
      <View style={styles.classCardRight}>
        <View style={[styles.platformBadge, { backgroundColor: platformColor + '20' }]}>
          <Text style={[styles.platformText, { color: platformColor }]}>{cls.platform}</Text>
        </View>
        {!isPast && (
          <Pressable style={({ pressed }) => [styles.joinBtn, { backgroundColor: isToday ? Colors.danger : Colors.primary }, pressed && { opacity: 0.8 }]} onPress={() => onJoin(cls.meetingLink)}>
            <Ionicons name="videocam" size={14} color="#fff" />
            <Text style={styles.joinBtnText}>Join</Text>
          </Pressable>
        )}
      </View>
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
  sectionTitle: { fontSize: 15, fontWeight: '600', color: Colors.text, fontFamily: 'Inter_600SemiBold' },
  classCard: { backgroundColor: '#fff', borderRadius: 14, padding: 14, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 2 },
  classCardPast: { opacity: 0.6 },
  classCardLeft: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 },
  platformDot: { width: 4, height: 40, borderRadius: 2 },
  classSubject: { fontSize: 14, fontWeight: '600', color: Colors.text, fontFamily: 'Inter_600SemiBold', marginBottom: 2 },
  textMuted: { color: Colors.textMuted },
  classTime: { fontSize: 12, color: Colors.textSecondary, fontFamily: 'Inter_400Regular', marginBottom: 2 },
  classMeta: { fontSize: 11, color: Colors.textMuted, fontFamily: 'Inter_400Regular' },
  classCardRight: { alignItems: 'flex-end', gap: 8 },
  platformBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
  platformText: { fontSize: 11, fontWeight: '600', fontFamily: 'Inter_600SemiBold' },
  joinBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8 },
  joinBtnText: { fontSize: 12, fontWeight: '600', color: '#fff', fontFamily: 'Inter_600SemiBold' },
  emptyState: { alignItems: 'center', justifyContent: 'center', paddingTop: 80, gap: 12 },
  emptyTitle: { fontSize: 18, fontWeight: '600', color: Colors.text, fontFamily: 'Inter_600SemiBold' },
  emptyText: { fontSize: 14, color: Colors.textSecondary, fontFamily: 'Inter_400Regular', textAlign: 'center' },
});
