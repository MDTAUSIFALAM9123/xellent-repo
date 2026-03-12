import React, { useState } from 'react';
import { View, Text, ScrollView, StyleSheet, Platform, Pressable, TextInput, Alert, Modal } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeInDown } from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useAuth } from '@/contexts/AuthContext';
import { useData } from '@/contexts/DataContext';
import { Colors } from '@/constants/colors';

export default function TeacherProfile() {
  const insets = useSafeAreaInsets();
  const { user, logout, updateProfile } = useAuth();
  const { batches, enrollments } = useData();
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [editName, setEditName] = useState(user?.name ?? '');
  const [editPhone, setEditPhone] = useState(user?.phone ?? '');
  const [isSaving, setIsSaving] = useState(false);

  const myBatches = batches.filter(b => b.teacherId === user?.id);
  const studentCount = enrollments.filter(e => myBatches.some(b => b.id === e.batchId)).length;

  const handleSave = async () => {
    if (!editName.trim()) { Alert.alert('Error', 'Name cannot be empty'); return; }
    setIsSaving(true);
    try {
      await updateProfile({ name: editName.trim(), phone: editPhone.trim() });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setEditModalVisible(false);
    } catch { Alert.alert('Error', 'Failed to update profile'); }
    finally { setIsSaving(false); }
  };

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
        <View style={styles.avatarContainer}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{user?.name?.[0]?.toUpperCase() ?? 'T'}</Text>
          </View>
        </View>
        <Text style={styles.userName}>{user?.name}</Text>
        <View style={styles.roleBadge}>
          <Ionicons name="book-outline" size={12} color="rgba(255,255,255,0.9)" />
          <Text style={styles.roleText}>Teacher</Text>
        </View>
        <View style={styles.statsRow}>
          <View style={styles.statItem}>
            <Text style={styles.statVal}>{myBatches.length}</Text>
            <Text style={styles.statLabel}>Batches</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Text style={styles.statVal}>{studentCount}</Text>
            <Text style={styles.statLabel}>Students</Text>
          </View>
        </View>
      </LinearGradient>

      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: Platform.OS === 'web' ? 118 : 100 }]}
        showsVerticalScrollIndicator={false}
      >
        <Animated.View entering={FadeInDown.delay(50).springify()} style={styles.infoCard}>
          <Text style={styles.sectionTitle}>Contact Information</Text>
          <InfoRow icon="mail-outline" label="Email" value={user?.email ?? ''} />
          <InfoRow icon="call-outline" label="Phone" value={user?.phone ?? ''} />
          <InfoRow icon="calendar-outline" label="Joined" value={user?.createdAt ? new Date(user.createdAt).toLocaleDateString() : ''} />
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(100).springify()} style={styles.infoCard}>
          <Text style={styles.sectionTitle}>My Batches</Text>
          {myBatches.length === 0 ? (
            <Text style={styles.noBatches}>No batches assigned yet</Text>
          ) : (
            myBatches.map(b => (
              <View key={b.id} style={styles.batchRow}>
                <View style={styles.batchIcon}>
                  <Ionicons name="layers" size={16} color={Colors.info} />
                </View>
                <Text style={styles.batchName}>{b.name}</Text>
              </View>
            ))
          )}
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(150).springify()} style={styles.actionCard}>
          <Pressable style={({ pressed }) => [styles.actionBtn, pressed && { opacity: 0.8 }]} onPress={() => { setEditName(user?.name ?? ''); setEditPhone(user?.phone ?? ''); setEditModalVisible(true); }}>
            <View style={[styles.actionIcon, { backgroundColor: '#EEF2FF' }]}>
              <Ionicons name="pencil-outline" size={20} color={Colors.primary} />
            </View>
            <Text style={styles.actionText}>Edit Profile</Text>
            <Ionicons name="chevron-forward" size={18} color={Colors.textMuted} />
          </Pressable>
          <View style={styles.divider} />
          <Pressable style={({ pressed }) => [styles.actionBtn, pressed && { opacity: 0.8 }]} onPress={handleLogout}>
            <View style={[styles.actionIcon, { backgroundColor: '#FEE2E2' }]}>
              <Ionicons name="log-out-outline" size={20} color={Colors.danger} />
            </View>
            <Text style={[styles.actionText, { color: Colors.danger }]}>Sign Out</Text>
            <Ionicons name="chevron-forward" size={18} color={Colors.danger} />
          </Pressable>
        </Animated.View>
      </ScrollView>

      <Modal visible={editModalVisible} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setEditModalVisible(false)}>
        <View style={[styles.modalContainer, { paddingTop: 20 }]}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Edit Profile</Text>
            <Pressable onPress={() => setEditModalVisible(false)} style={styles.closeBtn}>
              <Ionicons name="close" size={22} color={Colors.text} />
            </Pressable>
          </View>
          <View style={styles.modalContent}>
            <View style={styles.modalField}>
              <Text style={styles.modalLabel}>Full Name</Text>
              <View style={styles.modalInput}>
                <Ionicons name="person-outline" size={18} color={Colors.textMuted} />
                <TextInput style={styles.modalTextInput} value={editName} onChangeText={setEditName} placeholder="Enter full name" placeholderTextColor={Colors.textMuted} />
              </View>
            </View>
            <View style={styles.modalField}>
              <Text style={styles.modalLabel}>Phone</Text>
              <View style={styles.modalInput}>
                <Ionicons name="call-outline" size={18} color={Colors.textMuted} />
                <TextInput style={styles.modalTextInput} value={editPhone} onChangeText={setEditPhone} placeholder="Enter phone number" placeholderTextColor={Colors.textMuted} keyboardType="phone-pad" />
              </View>
            </View>
            <Pressable style={({ pressed }) => [styles.saveBtn, pressed && { opacity: 0.8 }]} onPress={handleSave} disabled={isSaving}>
              <LinearGradient colors={['#059669', '#10B981']} style={styles.saveBtnGradient}>
                <Text style={styles.saveBtnText}>{isSaving ? 'Saving...' : 'Save Changes'}</Text>
              </LinearGradient>
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}

function InfoRow({ icon, label, value }: { icon: string; label: string; value: string }) {
  return (
    <View style={styles.infoRow}>
      <View style={styles.infoIcon}>
        <Ionicons name={icon as any} size={16} color={Colors.success} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.infoLabel}>{label}</Text>
        <Text style={styles.infoValue}>{value}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: 20, paddingBottom: 28, alignItems: 'center' },
  avatarContainer: { marginBottom: 12 },
  avatar: { width: 80, height: 80, borderRadius: 40, backgroundColor: 'rgba(255,255,255,0.3)', justifyContent: 'center', alignItems: 'center', borderWidth: 3, borderColor: 'rgba(255,255,255,0.5)' },
  avatarText: { fontSize: 32, fontWeight: '700', color: '#fff', fontFamily: 'Inter_700Bold' },
  userName: { fontSize: 22, fontWeight: '700', color: '#fff', fontFamily: 'Inter_700Bold', marginBottom: 8 },
  roleBadge: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(255,255,255,0.2)', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, marginBottom: 16 },
  roleText: { fontSize: 12, color: 'rgba(255,255,255,0.9)', fontFamily: 'Inter_500Medium' },
  statsRow: { flexDirection: 'row', backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 14, padding: 14, width: '80%' },
  statItem: { flex: 1, alignItems: 'center' },
  statVal: { fontSize: 22, fontWeight: '700', color: '#fff', fontFamily: 'Inter_700Bold' },
  statLabel: { fontSize: 11, color: 'rgba(255,255,255,0.8)', fontFamily: 'Inter_400Regular', marginTop: 4 },
  statDivider: { width: 1, backgroundColor: 'rgba(255,255,255,0.3)' },
  content: { padding: 16, gap: 14 },
  infoCard: { backgroundColor: '#fff', borderRadius: 16, padding: 16, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 2 },
  sectionTitle: { fontSize: 14, fontWeight: '600', color: Colors.text, fontFamily: 'Inter_600SemiBold', marginBottom: 14 },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: Colors.borderLight },
  infoIcon: { width: 32, height: 32, borderRadius: 8, backgroundColor: '#F0FDF4', justifyContent: 'center', alignItems: 'center' },
  infoLabel: { fontSize: 11, color: Colors.textMuted, fontFamily: 'Inter_400Regular', marginBottom: 2 },
  infoValue: { fontSize: 14, color: Colors.text, fontFamily: 'Inter_500Medium' },
  noBatches: { fontSize: 14, color: Colors.textMuted, fontFamily: 'Inter_400Regular', paddingVertical: 8 },
  batchRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: Colors.borderLight },
  batchIcon: { width: 32, height: 32, borderRadius: 8, backgroundColor: '#F0F9FF', justifyContent: 'center', alignItems: 'center' },
  batchName: { fontSize: 14, color: Colors.text, fontFamily: 'Inter_500Medium' },
  actionCard: { backgroundColor: '#fff', borderRadius: 16, overflow: 'hidden', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 2 },
  actionBtn: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16 },
  actionIcon: { width: 36, height: 36, borderRadius: 10, justifyContent: 'center', alignItems: 'center' },
  actionText: { flex: 1, fontSize: 15, fontWeight: '500', color: Colors.text, fontFamily: 'Inter_500Medium' },
  divider: { height: 1, backgroundColor: Colors.borderLight, marginLeft: 64 },
  modalContainer: { flex: 1, backgroundColor: Colors.background },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingBottom: 16, borderBottomWidth: 1, borderBottomColor: Colors.border },
  modalTitle: { fontSize: 20, fontWeight: '700', color: Colors.text, fontFamily: 'Inter_700Bold' },
  closeBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: Colors.borderLight, justifyContent: 'center', alignItems: 'center' },
  modalContent: { padding: 20, gap: 16 },
  modalField: { gap: 8 },
  modalLabel: { fontSize: 13, fontWeight: '600', color: Colors.text, fontFamily: 'Inter_600SemiBold' },
  modalInput: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#fff', borderRadius: 12, borderWidth: 1, borderColor: Colors.border, paddingHorizontal: 14 },
  modalTextInput: { flex: 1, paddingVertical: 14, fontSize: 15, color: Colors.text, fontFamily: 'Inter_400Regular' },
  saveBtn: { borderRadius: 12, overflow: 'hidden', marginTop: 8 },
  saveBtnGradient: { paddingVertical: 16, alignItems: 'center' },
  saveBtnText: { fontSize: 16, fontWeight: '600', color: '#fff', fontFamily: 'Inter_600SemiBold' },
});
