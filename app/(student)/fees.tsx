import React, { useState } from 'react';
import { View, Text, ScrollView, StyleSheet, Platform, Modal, Pressable, Alert } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeInDown } from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { useAuth } from '@/contexts/AuthContext';
import { useData } from '@/contexts/DataContext';
import { Colors } from '@/constants/colors';
import { Image } from 'expo-image';

export default function FeesScreen() {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { fees } = useData();
  const [payModalVisible, setPayModalVisible] = useState(false);
  const [selectedFeeId, setSelectedFeeId] = useState<string | null>(null);

  const myFees = fees.filter(f => f.studentId === user?.id).sort((a, b) => b.month.localeCompare(a.month));
  const totalPaid = myFees.filter(f => f.status === 'PAID').reduce((s, f) => s + f.amount, 0);
  const totalPending = myFees.filter(f => f.status === 'PENDING').reduce((s, f) => s + f.amount, 0);

  const openPayModal = (feeId: string) => {
    setSelectedFeeId(feeId);
    setPayModalVisible(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  };

  return (
    <View style={{ flex: 1, backgroundColor: Colors.background }}>
      <LinearGradient
        colors={[Colors.primaryDark, Colors.primary]}
        style={[styles.header, { paddingTop: insets.top + (Platform.OS === 'web' ? 67 : 16) }]}
      >
        <Text style={styles.headerTitle}>Fee Status</Text>
        <View style={styles.feeStats}>
          <View style={styles.feeStat}>
            <Text style={styles.feeStatLabel}>Total Paid</Text>
            <Text style={styles.feeStatValue}>₹{totalPaid.toLocaleString()}</Text>
          </View>
          <View style={styles.feeStatDivider} />
          <View style={styles.feeStat}>
            <Text style={styles.feeStatLabel}>Pending</Text>
            <Text style={[styles.feeStatValue, totalPending > 0 && { color: '#FCA5A5' }]}>₹{totalPending.toLocaleString()}</Text>
          </View>
        </View>
      </LinearGradient>

      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: Platform.OS === 'web' ? 118 : 100 }]}
        showsVerticalScrollIndicator={false}
      >
        {myFees.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="card-outline" size={48} color={Colors.textMuted} />
            <Text style={styles.emptyTitle}>No Fee Records</Text>
          </View>
        ) : (
          myFees.map((fee, i) => (
            <Animated.View key={fee.id} entering={FadeInDown.delay(i * 60).springify()} style={styles.feeCard}>
              <View style={styles.feeCardHeader}>
                <View>
                  <Text style={styles.feeMonth}>{fee.month}</Text>
                  <Text style={styles.feeAmount}>₹{fee.amount.toLocaleString()}</Text>
                </View>
                <View style={[styles.statusBadge, { backgroundColor: fee.status === 'PAID' ? '#D1FAE5' : '#FEE2E2' }]}>
                  <Ionicons name={fee.status === 'PAID' ? 'checkmark-circle' : 'time-outline'} size={14} color={fee.status === 'PAID' ? Colors.success : Colors.danger} />
                  <Text style={[styles.statusText, { color: fee.status === 'PAID' ? Colors.success : Colors.danger }]}>{fee.status}</Text>
                </View>
              </View>
              {fee.status === 'PAID' && fee.paidAt && (
                <Text style={styles.paidDate}>Paid on {fee.paidAt}</Text>
              )}
              {fee.status === 'PENDING' && (
                <Pressable style={({ pressed }) => [styles.payBtn, pressed && { opacity: 0.8 }]} onPress={() => openPayModal(fee.id)}>
                  <Ionicons name="qr-code-outline" size={16} color="#fff" />
                  <Text style={styles.payBtnText}>Pay Now with UPI</Text>
                </Pressable>
              )}
            </Animated.View>
          ))
        )}
      </ScrollView>

      <Modal visible={payModalVisible} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setPayModalVisible(false)}>
        <View style={[styles.modalContainer, { paddingTop: insets.top + 20 }]}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>UPI Payment</Text>
            <Pressable onPress={() => setPayModalVisible(false)} style={styles.closeBtn}>
              <Ionicons name="close" size={22} color={Colors.text} />
            </Pressable>
          </View>

          <ScrollView contentContainerStyle={styles.modalContent} showsVerticalScrollIndicator={false}>
            <View style={styles.qrContainer}>
              <View style={styles.qrBox}>
                <View style={styles.qrPlaceholder}>
                  <Text style={styles.qrText}>UPI QR Code</Text>
                  <Text style={styles.qrSubtext}>xellentclasses@upi</Text>
                  <View style={styles.qrGrid}>
                    {Array(9).fill(0).map((_, i) => (
                      <View key={i} style={[styles.qrCell, (i % 3 === 0 || i === 4) && styles.qrCellFilled]} />
                    ))}
                  </View>
                </View>
              </View>
              <Text style={styles.qrInstructions}>Scan with any UPI app to pay</Text>
            </View>

            <View style={styles.upiApps}>
              <Text style={styles.upiLabel}>Supported Apps</Text>
              <View style={styles.upiRow}>
                {['Google Pay', 'PhonePe', 'Paytm', 'BHIM'].map(app => (
                  <View key={app} style={styles.upiApp}>
                    <View style={styles.upiIcon}>
                      <Ionicons name="phone-portrait-outline" size={20} color={Colors.primary} />
                    </View>
                    <Text style={styles.upiAppName}>{app}</Text>
                  </View>
                ))}
              </View>
            </View>

            <View style={styles.upiIdBox}>
              <Text style={styles.upiIdLabel}>UPI ID</Text>
              <Text style={styles.upiId}>xellentclasses@upi</Text>
            </View>

            <View style={styles.noteBox}>
              <Ionicons name="information-circle-outline" size={18} color={Colors.info} />
              <Text style={styles.noteText}>After payment, please contact admin to mark your fee as paid. Payment verification may take 1-2 working days.</Text>
            </View>
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: 20, paddingBottom: 24 },
  headerTitle: { fontSize: 24, fontWeight: '700', color: '#fff', fontFamily: 'Inter_700Bold', marginBottom: 16 },
  feeStats: { flexDirection: 'row', backgroundColor: 'rgba(255,255,255,0.15)', borderRadius: 14, padding: 16 },
  feeStat: { flex: 1, alignItems: 'center' },
  feeStatLabel: { fontSize: 12, color: 'rgba(255,255,255,0.8)', fontFamily: 'Inter_400Regular' },
  feeStatValue: { fontSize: 20, fontWeight: '700', color: '#fff', fontFamily: 'Inter_700Bold', marginTop: 4 },
  feeStatDivider: { width: 1, backgroundColor: 'rgba(255,255,255,0.3)', marginHorizontal: 16 },
  content: { padding: 16, gap: 12 },
  feeCard: { backgroundColor: '#fff', borderRadius: 16, padding: 16, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 2 },
  feeCardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  feeMonth: { fontSize: 13, color: Colors.textSecondary, fontFamily: 'Inter_400Regular', marginBottom: 4 },
  feeAmount: { fontSize: 22, fontWeight: '700', color: Colors.text, fontFamily: 'Inter_700Bold' },
  statusBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 20 },
  statusText: { fontSize: 12, fontWeight: '600', fontFamily: 'Inter_600SemiBold' },
  paidDate: { fontSize: 12, color: Colors.textMuted, fontFamily: 'Inter_400Regular' },
  payBtn: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: Colors.danger, paddingHorizontal: 16, paddingVertical: 10, borderRadius: 10, alignSelf: 'flex-start', marginTop: 10 },
  payBtnText: { fontSize: 14, fontWeight: '600', color: '#fff', fontFamily: 'Inter_600SemiBold' },
  emptyState: { alignItems: 'center', justifyContent: 'center', paddingTop: 80, gap: 12 },
  emptyTitle: { fontSize: 18, fontWeight: '600', color: Colors.text, fontFamily: 'Inter_600SemiBold' },
  modalContainer: { flex: 1, backgroundColor: Colors.background },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingBottom: 16, borderBottomWidth: 1, borderBottomColor: Colors.border },
  modalTitle: { fontSize: 20, fontWeight: '700', color: Colors.text, fontFamily: 'Inter_700Bold' },
  closeBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: Colors.borderLight, justifyContent: 'center', alignItems: 'center' },
  modalContent: { padding: 20, gap: 20 },
  qrContainer: { alignItems: 'center', gap: 12 },
  qrBox: { padding: 16, backgroundColor: '#fff', borderRadius: 20, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.1, shadowRadius: 12, elevation: 4 },
  qrPlaceholder: { width: 180, height: 180, backgroundColor: '#fff', borderWidth: 2, borderColor: Colors.primary, borderRadius: 12, justifyContent: 'center', alignItems: 'center', gap: 8 },
  qrText: { fontSize: 14, fontWeight: '600', color: Colors.primary, fontFamily: 'Inter_600SemiBold' },
  qrSubtext: { fontSize: 11, color: Colors.textSecondary, fontFamily: 'Inter_400Regular' },
  qrGrid: { flexDirection: 'row', flexWrap: 'wrap', width: 60, gap: 4 },
  qrCell: { width: 16, height: 16, backgroundColor: '#E5E7EB', borderRadius: 2 },
  qrCellFilled: { backgroundColor: Colors.primary },
  qrInstructions: { fontSize: 14, color: Colors.textSecondary, fontFamily: 'Inter_400Regular' },
  upiApps: { backgroundColor: '#fff', borderRadius: 16, padding: 16 },
  upiLabel: { fontSize: 13, fontWeight: '600', color: Colors.text, fontFamily: 'Inter_600SemiBold', marginBottom: 12 },
  upiRow: { flexDirection: 'row', justifyContent: 'space-around' },
  upiApp: { alignItems: 'center', gap: 6 },
  upiIcon: { width: 44, height: 44, borderRadius: 12, backgroundColor: Colors.surfaceAlt, justifyContent: 'center', alignItems: 'center' },
  upiAppName: { fontSize: 10, color: Colors.textSecondary, fontFamily: 'Inter_400Regular', textAlign: 'center' },
  upiIdBox: { backgroundColor: '#fff', borderRadius: 14, padding: 16, borderWidth: 1, borderColor: Colors.border },
  upiIdLabel: { fontSize: 11, color: Colors.textMuted, fontFamily: 'Inter_500Medium', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 6 },
  upiId: { fontSize: 18, fontWeight: '600', color: Colors.primary, fontFamily: 'Inter_600SemiBold' },
  noteBox: { flexDirection: 'row', gap: 10, backgroundColor: '#EFF6FF', padding: 14, borderRadius: 12 },
  noteText: { flex: 1, fontSize: 12, color: Colors.info, fontFamily: 'Inter_400Regular', lineHeight: 18 },
});
