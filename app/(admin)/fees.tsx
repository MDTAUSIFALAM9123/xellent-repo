import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, StyleSheet, Platform, Pressable, Alert, Modal, TextInput } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeInDown } from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useData } from '@/contexts/DataContext';
import { Colors } from '@/constants/colors';

export default function AdminFees() {
  const insets = useSafeAreaInsets();
  const { fees, updateFeeStatus, addFeeRecord } = useData();
  const [students, setStudents] = useState<any[]>([]);
  const [filter, setFilter] = useState<'ALL' | 'PAID' | 'PENDING'>('ALL');
  const [addModalVisible, setAddModalVisible] = useState(false);
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [amount, setAmount] = useState('5000');
  const [month, setMonth] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem('@xellent_users').then(raw => {
      const users = raw ? JSON.parse(raw) : [];
      setStudents(users.filter((u: any) => u.role === 'STUDENT'));
    });
    const now = new Date();
    setMonth(`${now.toLocaleString('default', { month: 'long' })} ${now.getFullYear()}`);
  }, []);

  const filteredFees = fees.filter(f => filter === 'ALL' || f.status === filter);
  const totalPaid = fees.filter(f => f.status === 'PAID').reduce((s, f) => s + f.amount, 0);
  const totalPending = fees.filter(f => f.status === 'PENDING').reduce((s, f) => s + f.amount, 0);

  const handleMarkPaid = (id: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    Alert.alert('Mark as Paid', 'Confirm payment received?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Confirm', onPress: async () => { await updateFeeStatus(id, 'PAID'); Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success); } },
    ]);
  };

  const handleAddFee = async () => {
    if (!selectedStudentId || !amount || !month) { Alert.alert('Error', 'All fields required'); return; }
    setIsSaving(true);
    await addFeeRecord({ studentId: selectedStudentId, amount: parseInt(amount), status: 'PENDING', month });
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setAddModalVisible(false);
    setIsSaving(false);
  };

  return (
    <View style={{ flex: 1, backgroundColor: Colors.background }}>
      <LinearGradient
        colors={[Colors.primaryDark, Colors.primary]}
        style={[styles.header, { paddingTop: insets.top + (Platform.OS === 'web' ? 67 : 16) }]}
      >
        <View style={styles.headerTop}>
          <View>
            <Text style={styles.headerTitle}>Fee Management</Text>
          </View>
          <Pressable style={styles.addBtn} onPress={() => { setSelectedStudentId(students[0]?.id ?? ''); setAddModalVisible(true); }}>
            <Ionicons name="add" size={20} color="#fff" />
            <Text style={styles.addBtnText}>Add</Text>
          </Pressable>
        </View>
        <View style={styles.feeStatsRow}>
          <View style={styles.feeStat}>
            <Text style={styles.feeStatVal}>₹{totalPaid.toLocaleString()}</Text>
            <Text style={styles.feeStatLabel}>Collected</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.feeStat}>
            <Text style={[styles.feeStatVal, { color: '#FCA5A5' }]}>₹{totalPending.toLocaleString()}</Text>
            <Text style={styles.feeStatLabel}>Pending</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.feeStat}>
            <Text style={styles.feeStatVal}>{fees.length}</Text>
            <Text style={styles.feeStatLabel}>Records</Text>
          </View>
        </View>
      </LinearGradient>

      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: Platform.OS === 'web' ? 118 : 100 }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.filterRow}>
          {(['ALL', 'PAID', 'PENDING'] as const).map(f => (
            <Pressable key={f} style={[styles.filterBtn, filter === f && styles.filterBtnActive]} onPress={() => setFilter(f)}>
              <Text style={[styles.filterText, filter === f && styles.filterTextActive]}>{f}</Text>
            </Pressable>
          ))}
        </View>

        {filteredFees.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="card-outline" size={48} color={Colors.textMuted} />
            <Text style={styles.emptyTitle}>No Records</Text>
          </View>
        ) : (
          filteredFees.map((fee, i) => {
            const student = students.find(s => s.id === fee.studentId);
            return (
              <Animated.View key={fee.id} entering={FadeInDown.delay(i * 40).springify()} style={styles.feeCard}>
                <View style={styles.feeCardRow}>
                  <View style={styles.feeAvatar}>
                    <Text style={styles.avatarText}>{student?.name?.[0]?.toUpperCase() ?? '?'}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.studentName}>{student?.name ?? 'Unknown Student'}</Text>
                    <Text style={styles.feeMonth}>{fee.month}</Text>
                    {fee.status === 'PAID' && fee.paidAt && <Text style={styles.paidDate}>Paid: {fee.paidAt}</Text>}
                  </View>
                  <View style={styles.feeRight}>
                    <Text style={styles.feeAmount}>₹{fee.amount.toLocaleString()}</Text>
                    <View style={[styles.statusBadge, { backgroundColor: fee.status === 'PAID' ? '#D1FAE5' : '#FEE2E2' }]}>
                      <Text style={[styles.statusText, { color: fee.status === 'PAID' ? Colors.success : Colors.danger }]}>{fee.status}</Text>
                    </View>
                    {fee.status === 'PENDING' && (
                      <Pressable style={styles.markPaidBtn} onPress={() => handleMarkPaid(fee.id)}>
                        <Text style={styles.markPaidText}>Mark Paid</Text>
                      </Pressable>
                    )}
                  </View>
                </View>
              </Animated.View>
            );
          })
        )}
      </ScrollView>

      <Modal visible={addModalVisible} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setAddModalVisible(false)}>
        <View style={[styles.modalContainer, { paddingTop: 20 }]}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Add Fee Record</Text>
            <Pressable onPress={() => setAddModalVisible(false)} style={styles.closeBtn}>
              <Ionicons name="close" size={22} color={Colors.text} />
            </Pressable>
          </View>
          <ScrollView contentContainerStyle={styles.modalContent} keyboardShouldPersistTaps="handled">
            <View style={styles.modalField}>
              <Text style={styles.modalLabel}>Student</Text>
              {students.map(s => (
                <Pressable key={s.id} style={[styles.selectItem, selectedStudentId === s.id && styles.selectedItem]} onPress={() => setSelectedStudentId(s.id)}>
                  <Text style={[styles.selectText, selectedStudentId === s.id && styles.selectedText]}>{s.name}</Text>
                  {selectedStudentId === s.id && <Ionicons name="checkmark-circle" size={16} color={Colors.primary} />}
                </Pressable>
              ))}
            </View>
            <View style={styles.modalField}>
              <Text style={styles.modalLabel}>Amount (₹)</Text>
              <TextInput style={styles.modalInput} value={amount} onChangeText={setAmount} keyboardType="numeric" placeholder="5000" placeholderTextColor={Colors.textMuted} />
            </View>
            <View style={styles.modalField}>
              <Text style={styles.modalLabel}>Month</Text>
              <TextInput style={styles.modalInput} value={month} onChangeText={setMonth} placeholder="March 2026" placeholderTextColor={Colors.textMuted} />
            </View>
            <Pressable style={({ pressed }) => [styles.saveBtn, pressed && { opacity: 0.8 }, isSaving && { opacity: 0.6 }]} onPress={handleAddFee} disabled={isSaving}>
              <LinearGradient colors={[Colors.primary, Colors.primaryLight]} style={styles.saveBtnGradient}>
                <Text style={styles.saveBtnText}>{isSaving ? 'Saving...' : 'Add Fee Record'}</Text>
              </LinearGradient>
            </Pressable>
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: 20, paddingBottom: 20 },
  headerTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  headerTitle: { fontSize: 24, fontWeight: '700', color: '#fff', fontFamily: 'Inter_700Bold' },
  addBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(255,255,255,0.25)', paddingHorizontal: 16, paddingVertical: 8, borderRadius: 10 },
  addBtnText: { fontSize: 14, fontWeight: '600', color: '#fff', fontFamily: 'Inter_600SemiBold' },
  feeStatsRow: { flexDirection: 'row', backgroundColor: 'rgba(255,255,255,0.15)', borderRadius: 14, padding: 14 },
  feeStat: { flex: 1, alignItems: 'center' },
  feeStatVal: { fontSize: 18, fontWeight: '700', color: '#fff', fontFamily: 'Inter_700Bold' },
  feeStatLabel: { fontSize: 11, color: 'rgba(255,255,255,0.8)', fontFamily: 'Inter_400Regular', marginTop: 4 },
  statDivider: { width: 1, backgroundColor: 'rgba(255,255,255,0.3)', marginHorizontal: 12 },
  content: { padding: 16, gap: 12 },
  filterRow: { flexDirection: 'row', gap: 8 },
  filterBtn: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, backgroundColor: '#fff', borderWidth: 1, borderColor: Colors.border },
  filterBtnActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  filterText: { fontSize: 13, color: Colors.textSecondary, fontFamily: 'Inter_500Medium' },
  filterTextActive: { color: '#fff', fontFamily: 'Inter_600SemiBold' },
  emptyState: { alignItems: 'center', justifyContent: 'center', paddingTop: 80, gap: 12 },
  emptyTitle: { fontSize: 18, fontWeight: '600', color: Colors.text, fontFamily: 'Inter_600SemiBold' },
  feeCard: { backgroundColor: '#fff', borderRadius: 16, padding: 14, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 2 },
  feeCardRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  feeAvatar: { width: 42, height: 42, borderRadius: 21, backgroundColor: Colors.surfaceAlt, justifyContent: 'center', alignItems: 'center', borderWidth: 2, borderColor: Colors.primary + '30' },
  avatarText: { fontSize: 16, fontWeight: '700', color: Colors.primary, fontFamily: 'Inter_700Bold' },
  studentName: { fontSize: 15, fontWeight: '600', color: Colors.text, fontFamily: 'Inter_600SemiBold' },
  feeMonth: { fontSize: 12, color: Colors.textSecondary, fontFamily: 'Inter_400Regular', marginTop: 2 },
  paidDate: { fontSize: 11, color: Colors.textMuted, fontFamily: 'Inter_400Regular' },
  feeRight: { alignItems: 'flex-end', gap: 6 },
  feeAmount: { fontSize: 16, fontWeight: '700', color: Colors.text, fontFamily: 'Inter_700Bold' },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  statusText: { fontSize: 11, fontWeight: '600', fontFamily: 'Inter_600SemiBold' },
  markPaidBtn: { backgroundColor: Colors.success, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8 },
  markPaidText: { fontSize: 12, fontWeight: '600', color: '#fff', fontFamily: 'Inter_600SemiBold' },
  modalContainer: { flex: 1, backgroundColor: Colors.background },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingBottom: 16, borderBottomWidth: 1, borderBottomColor: Colors.border },
  modalTitle: { fontSize: 20, fontWeight: '700', color: Colors.text, fontFamily: 'Inter_700Bold' },
  closeBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: Colors.borderLight, justifyContent: 'center', alignItems: 'center' },
  modalContent: { padding: 20, gap: 16 },
  modalField: { gap: 8 },
  modalLabel: { fontSize: 13, fontWeight: '600', color: Colors.text, fontFamily: 'Inter_600SemiBold' },
  modalInput: { backgroundColor: '#fff', borderRadius: 12, borderWidth: 1, borderColor: Colors.border, paddingHorizontal: 14, paddingVertical: 12, fontSize: 15, color: Colors.text, fontFamily: 'Inter_400Regular' },
  selectItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 12, borderRadius: 10, borderWidth: 1, borderColor: Colors.border, backgroundColor: '#fff', marginBottom: 6 },
  selectedItem: { borderColor: Colors.primary, backgroundColor: '#EEF2FF' },
  selectText: { fontSize: 14, color: Colors.text, fontFamily: 'Inter_400Regular' },
  selectedText: { color: Colors.primary, fontFamily: 'Inter_600SemiBold' },
  saveBtn: { borderRadius: 12, overflow: 'hidden', marginTop: 8 },
  saveBtnGradient: { paddingVertical: 16, alignItems: 'center' },
  saveBtnText: { fontSize: 16, fontWeight: '600', color: '#fff', fontFamily: 'Inter_600SemiBold' },
});
