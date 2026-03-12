import React, { useState } from 'react';
import { View, Text, ScrollView, StyleSheet, Platform, Pressable, Modal, Alert } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeInDown } from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { useAuth } from '@/contexts/AuthContext';
import { useData, type Course } from '@/contexts/DataContext';
import { Colors } from '@/constants/colors';

type PaymentType = 'admission' | 'full' | 'installment';

export default function StudentCourses() {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { enrollments, courses, batches, allUsers, addEnrollment, addFeeRecord } = useData();

  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);
  const [feeModalVisible, setFeeModalVisible] = useState(false);
  const [paymentModalVisible, setPaymentModalVisible] = useState(false);
  const [paymentType, setPaymentType] = useState<PaymentType>('full');
  const [isEnrolling, setIsEnrolling] = useState(false);

  const myEnrollments = enrollments.filter(e => e.studentId === user?.id);

  const openFeeModal = (course: Course) => {
    setSelectedCourse(course);
    setPaymentType('full');
    setFeeModalVisible(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  };

  const proceedToPayment = () => {
    setFeeModalVisible(false);
    setTimeout(() => setPaymentModalVisible(true), 300);
  };

  const confirmEnrollment = async () => {
    if (!selectedCourse || !user) return;
    setIsEnrolling(true);
    try {
      const availableBatch = batches.find(b => b.courseId === selectedCourse.id);
      if (!availableBatch) {
        Alert.alert('No Batch Available', 'There is no batch available for this course yet. Please check back later.');
        setIsEnrolling(false);
        setPaymentModalVisible(false);
        return;
      }

      const alreadyEnrolled = myEnrollments.some(e => e.courseId === selectedCourse.id);
      if (!alreadyEnrolled) {
        await addEnrollment({ studentId: user.id, courseId: selectedCourse.id, batchId: availableBatch.id });
      }

      let amount = 0;
      let label = '';
      const now = new Date();
      const month = now.toLocaleString('default', { month: 'long', year: 'numeric' });

      if (paymentType === 'admission') {
        amount = selectedCourse.admissionFee ?? 0;
        label = `Admission Fee — ${selectedCourse.title}`;
      } else if (paymentType === 'full') {
        amount = selectedCourse.fullPaymentFee ?? 0;
        label = `Full Payment — ${selectedCourse.title}`;
      } else {
        amount = selectedCourse.installmentFee ?? 0;
        label = `Installment 1/${selectedCourse.installmentCount} — ${selectedCourse.title}`;
      }

      if (amount > 0) {
        await addFeeRecord({ studentId: user.id, amount, status: 'PENDING', month: label });
      }

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setPaymentModalVisible(false);
      Alert.alert('Enrolled!', `You have been enrolled in "${selectedCourse.title}". A fee record has been created. Please complete your payment to activate access.`);
    } catch {
      Alert.alert('Error', 'Failed to enroll. Please try again.');
    } finally {
      setIsEnrolling(false);
    }
  };

  const getPaymentAmount = () => {
    if (!selectedCourse) return 0;
    if (paymentType === 'admission') return selectedCourse.admissionFee ?? 0;
    if (paymentType === 'full') return selectedCourse.fullPaymentFee ?? 0;
    return selectedCourse.installmentFee ?? 0;
  };

  const hasFees = (c: Course) => c.admissionFee || c.fullPaymentFee || c.installmentFee;

  return (
    <View style={{ flex: 1, backgroundColor: Colors.background }}>
      <LinearGradient
        colors={[Colors.primaryDark, Colors.primary]}
        style={[styles.header, { paddingTop: insets.top + (Platform.OS === 'web' ? 67 : 16) }]}
      >
        <Text style={styles.headerTitle}>All Courses</Text>
        <Text style={styles.headerSubtitle}>{courses.length} available · {myEnrollments.length} enrolled</Text>
      </LinearGradient>

      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: Platform.OS === 'web' ? 118 : 100 }]}
        showsVerticalScrollIndicator={false}
      >
        {courses.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="book-outline" size={48} color={Colors.textMuted} />
            <Text style={styles.emptyTitle}>No Courses Available</Text>
            <Text style={styles.emptyText}>No courses have been added yet.</Text>
          </View>
        ) : (
          courses.map((course, i) => {
            const enrollment = myEnrollments.find(e => e.courseId === course.id);
            const batch = enrollment ? batches.find(b => b.id === enrollment.batchId) : null;
            const teacher = batch ? allUsers.find(u => u.id === batch.teacherId) : null;
            const isEnrolled = !!enrollment;

            return (
              <Animated.View key={course.id} entering={FadeInDown.delay(i * 60).springify()} style={styles.courseCard}>
                <LinearGradient
                  colors={isEnrolled ? [Colors.primary, Colors.primaryLight] : ['#64748B', '#94A3B8']}
                  style={styles.courseHeader}
                >
                  <Ionicons name="book" size={26} color="#fff" />
                  <View style={{ flex: 1, marginLeft: 12 }}>
                    <Text style={styles.courseTitle}>{course.title}</Text>
                    <Text style={styles.courseSubject}>{course.subject}</Text>
                  </View>
                  {isEnrolled && (
                    <View style={styles.enrolledBadge}>
                      <Ionicons name="checkmark-circle" size={14} color="#fff" />
                      <Text style={styles.enrolledText}>Enrolled</Text>
                    </View>
                  )}
                </LinearGradient>

                <View style={styles.courseBody}>
                  <Text style={styles.courseDesc}>{course.description}</Text>

                  {hasFees(course) ? (
                    <View style={styles.feeStructureBox}>
                      <View style={styles.feeStructureHeader}>
                        <Ionicons name="card-outline" size={14} color={Colors.primary} />
                        <Text style={styles.feeStructureTitle}>Fee Structure</Text>
                      </View>
                      <View style={styles.feeItems}>
                        {course.admissionFee ? (
                          <FeeItem icon="shield-checkmark-outline" label="Admission Fee" amount={course.admissionFee} color="#059669" bg="#F0FDF4" />
                        ) : null}
                        {course.fullPaymentFee ? (
                          <FeeItem icon="wallet-outline" label="Full Payment" amount={course.fullPaymentFee} color={Colors.primary} bg="#EEF2FF" />
                        ) : null}
                        {course.installmentFee && course.installmentCount ? (
                          <FeeItem
                            icon="repeat-outline"
                            label={`Installment (×${course.installmentCount})`}
                            amount={course.installmentFee}
                            color={Colors.warning}
                            bg="#FFF7ED"
                            suffix={`= ₹${(course.installmentFee * course.installmentCount).toLocaleString()} total`}
                          />
                        ) : null}
                      </View>
                    </View>
                  ) : null}

                  {isEnrolled ? (
                    <View style={styles.metaRow}>
                      {batch && <MetaItem icon="people-outline" label={batch.name} />}
                      {teacher && <MetaItem icon="person-outline" label={teacher.name} />}
                    </View>
                  ) : (
                    <Pressable
                      style={({ pressed }) => [styles.enrollBtn, pressed && { opacity: 0.85 }]}
                      onPress={() => openFeeModal(course)}
                    >
                      <LinearGradient colors={[Colors.primary, Colors.primaryLight]} style={styles.enrollBtnGradient}>
                        <Ionicons name="log-in-outline" size={16} color="#fff" />
                        <Text style={styles.enrollBtnText}>Enroll Now</Text>
                      </LinearGradient>
                    </Pressable>
                  )}

                  <View style={styles.divider} />
                  <Text style={styles.contentLabel}>Course Content</Text>
                  <Text style={styles.contentText}>{course.content}</Text>
                </View>
              </Animated.View>
            );
          })
        )}
      </ScrollView>

      {/* Fee Selection Modal */}
      <Modal visible={feeModalVisible} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setFeeModalVisible(false)}>
        <View style={[styles.modalContainer, { paddingTop: 24 }]}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Choose Payment Plan</Text>
            <Pressable onPress={() => setFeeModalVisible(false)} style={styles.closeBtn}>
              <Ionicons name="close" size={22} color={Colors.text} />
            </Pressable>
          </View>

          {selectedCourse && (
            <ScrollView contentContainerStyle={styles.modalContent}>
              <View style={styles.courseNameBox}>
                <Ionicons name="book" size={18} color={Colors.primary} />
                <Text style={styles.courseNameText}>{selectedCourse.title}</Text>
              </View>

              <Text style={styles.planSectionLabel}>Select a payment option</Text>

              {selectedCourse.admissionFee ? (
                <PaymentOption
                  selected={paymentType === 'admission'}
                  onSelect={() => { setPaymentType('admission'); Haptics.selectionAsync(); }}
                  icon="shield-checkmark-outline"
                  title="Admission Fee"
                  subtitle="Pay only admission to get started"
                  amount={selectedCourse.admissionFee}
                  color="#059669"
                />
              ) : null}

              {selectedCourse.fullPaymentFee ? (
                <PaymentOption
                  selected={paymentType === 'full'}
                  onSelect={() => { setPaymentType('full'); Haptics.selectionAsync(); }}
                  icon="wallet-outline"
                  title="Full Payment"
                  subtitle="Pay complete course fee at once"
                  amount={selectedCourse.fullPaymentFee}
                  color={Colors.primary}
                  badge="Best Value"
                />
              ) : null}

              {selectedCourse.installmentFee && selectedCourse.installmentCount ? (
                <PaymentOption
                  selected={paymentType === 'installment'}
                  onSelect={() => { setPaymentType('installment'); Haptics.selectionAsync(); }}
                  icon="repeat-outline"
                  title={`Installment Plan`}
                  subtitle={`${selectedCourse.installmentCount} installments of ₹${selectedCourse.installmentFee.toLocaleString()} each`}
                  amount={selectedCourse.installmentFee}
                  color={Colors.warning}
                  badge="Pay in Parts"
                />
              ) : null}

              <Pressable
                style={({ pressed }) => [styles.proceedBtn, pressed && { opacity: 0.85 }]}
                onPress={proceedToPayment}
              >
                <LinearGradient colors={[Colors.primary, Colors.primaryLight]} style={styles.proceedBtnGradient}>
                  <Text style={styles.proceedBtnText}>Proceed to Pay ₹{getPaymentAmount().toLocaleString()}</Text>
                  <Ionicons name="arrow-forward" size={18} color="#fff" />
                </LinearGradient>
              </Pressable>
            </ScrollView>
          )}
        </View>
      </Modal>

      {/* UPI Payment Modal */}
      <Modal visible={paymentModalVisible} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setPaymentModalVisible(false)}>
        <View style={[styles.modalContainer, { paddingTop: 24 }]}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>UPI Payment</Text>
            <Pressable onPress={() => setPaymentModalVisible(false)} style={styles.closeBtn}>
              <Ionicons name="close" size={22} color={Colors.text} />
            </Pressable>
          </View>

          {selectedCourse && (
            <ScrollView contentContainerStyle={styles.modalContent} showsVerticalScrollIndicator={false}>
              <View style={styles.amountBox}>
                <Text style={styles.amountLabel}>Amount to Pay</Text>
                <Text style={styles.amountValue}>₹{getPaymentAmount().toLocaleString()}</Text>
                <Text style={styles.amountCourse}>{selectedCourse.title}</Text>
              </View>

              <View style={styles.qrContainer}>
                <View style={styles.qrBox}>
                  <View style={styles.qrPlaceholder}>
                    <Ionicons name="qr-code-outline" size={32} color={Colors.primary} />
                    <Text style={styles.qrText}>UPI QR Code</Text>
                    <Text style={styles.qrSubtext}>xellentclasses@upi</Text>
                  </View>
                </View>
                <Text style={styles.qrInstructions}>Scan with any UPI app to pay</Text>
              </View>

              <View style={styles.upiAppsRow}>
                {['Google Pay', 'PhonePe', 'Paytm', 'BHIM'].map(app => (
                  <View key={app} style={styles.upiApp}>
                    <View style={styles.upiIcon}>
                      <Ionicons name="phone-portrait-outline" size={18} color={Colors.primary} />
                    </View>
                    <Text style={styles.upiAppName}>{app}</Text>
                  </View>
                ))}
              </View>

              <View style={styles.upiIdBox}>
                <Text style={styles.upiIdLabel}>UPI ID</Text>
                <Text style={styles.upiId}>xellentclasses@upi</Text>
              </View>

              <View style={styles.noteBox}>
                <Ionicons name="information-circle-outline" size={18} color={Colors.info} />
                <Text style={styles.noteText}>After payment, tap "I've Paid" below. Your enrollment will be confirmed and fee record created. Admin will verify your payment.</Text>
              </View>

              <Pressable
                style={({ pressed }) => [styles.paidBtn, pressed && { opacity: 0.85 }, isEnrolling && { opacity: 0.6 }]}
                onPress={confirmEnrollment}
                disabled={isEnrolling}
              >
                <LinearGradient colors={['#059669', '#10B981']} style={styles.paidBtnGradient}>
                  <Ionicons name="checkmark-circle-outline" size={18} color="#fff" />
                  <Text style={styles.paidBtnText}>{isEnrolling ? 'Enrolling...' : "I've Paid — Confirm Enrollment"}</Text>
                </LinearGradient>
              </Pressable>
            </ScrollView>
          )}
        </View>
      </Modal>
    </View>
  );
}

function FeeItem({ icon, label, amount, color, bg, suffix }: { icon: string; label: string; amount: number; color: string; bg: string; suffix?: string }) {
  return (
    <View style={[styles.feeItem, { backgroundColor: bg }]}>
      <Ionicons name={icon as any} size={14} color={color} />
      <View style={{ flex: 1 }}>
        <Text style={[styles.feeItemLabel, { color }]}>{label}</Text>
        {suffix ? <Text style={[styles.feeItemSuffix, { color }]}>{suffix}</Text> : null}
      </View>
      <Text style={[styles.feeItemAmount, { color }]}>₹{amount.toLocaleString()}</Text>
    </View>
  );
}

function MetaItem({ icon, label }: { icon: string; label: string }) {
  return (
    <View style={styles.metaItem}>
      <Ionicons name={icon as any} size={14} color={Colors.primary} />
      <Text style={styles.metaText}>{label}</Text>
    </View>
  );
}

function PaymentOption({ selected, onSelect, icon, title, subtitle, amount, color, badge }: any) {
  return (
    <Pressable
      style={[styles.paymentOption, selected && { borderColor: color, backgroundColor: `${color}08` }]}
      onPress={onSelect}
    >
      <View style={[styles.paymentOptionIcon, { backgroundColor: `${color}18` }]}>
        <Ionicons name={icon} size={20} color={color} />
      </View>
      <View style={{ flex: 1 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Text style={styles.paymentOptionTitle}>{title}</Text>
          {badge ? <View style={[styles.badgePill, { backgroundColor: color }]}><Text style={styles.badgePillText}>{badge}</Text></View> : null}
        </View>
        <Text style={styles.paymentOptionSubtitle}>{subtitle}</Text>
      </View>
      <View style={{ alignItems: 'flex-end', gap: 4 }}>
        <Text style={[styles.paymentOptionAmount, { color }]}>₹{amount.toLocaleString()}</Text>
        <View style={[styles.radioOuter, selected && { borderColor: color }]}>
          {selected && <View style={[styles.radioInner, { backgroundColor: color }]} />}
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: 20, paddingBottom: 24 },
  headerTitle: { fontSize: 24, fontWeight: '700', color: '#fff', fontFamily: 'Inter_700Bold' },
  headerSubtitle: { fontSize: 14, color: 'rgba(255,255,255,0.8)', fontFamily: 'Inter_400Regular', marginTop: 4 },
  content: { padding: 16, gap: 14 },
  emptyState: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: 80, gap: 12 },
  emptyTitle: { fontSize: 18, fontWeight: '600', color: Colors.text, fontFamily: 'Inter_600SemiBold' },
  emptyText: { fontSize: 14, color: Colors.textSecondary, fontFamily: 'Inter_400Regular', textAlign: 'center' },
  courseCard: { backgroundColor: '#fff', borderRadius: 16, overflow: 'hidden', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 2 },
  courseHeader: { flexDirection: 'row', alignItems: 'center', padding: 16 },
  courseTitle: { fontSize: 16, fontWeight: '700', color: '#fff', fontFamily: 'Inter_700Bold' },
  courseSubject: { fontSize: 12, color: 'rgba(255,255,255,0.8)', fontFamily: 'Inter_400Regular', marginTop: 2 },
  enrolledBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: 'rgba(255,255,255,0.25)', borderRadius: 20, paddingHorizontal: 8, paddingVertical: 4 },
  enrolledText: { fontSize: 11, fontWeight: '600', color: '#fff', fontFamily: 'Inter_600SemiBold' },
  courseBody: { padding: 16 },
  courseDesc: { fontSize: 13, color: Colors.textSecondary, fontFamily: 'Inter_400Regular', marginBottom: 12 },
  feeStructureBox: { backgroundColor: Colors.background, borderRadius: 12, padding: 12, marginBottom: 14, borderWidth: 1, borderColor: Colors.border },
  feeStructureHeader: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 10 },
  feeStructureTitle: { fontSize: 12, fontWeight: '700', color: Colors.text, fontFamily: 'Inter_700Bold', textTransform: 'uppercase', letterSpacing: 0.5 },
  feeItems: { gap: 8 },
  feeItem: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 10, borderRadius: 10 },
  feeItemLabel: { fontSize: 13, fontWeight: '600', fontFamily: 'Inter_600SemiBold' },
  feeItemSuffix: { fontSize: 11, fontFamily: 'Inter_400Regular', opacity: 0.8 },
  feeItemAmount: { fontSize: 15, fontWeight: '700', fontFamily: 'Inter_700Bold' },
  metaRow: { flexDirection: 'row', gap: 16, marginBottom: 12 },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  metaText: { fontSize: 13, color: Colors.text, fontFamily: 'Inter_500Medium' },
  enrollBtn: { borderRadius: 12, overflow: 'hidden', marginBottom: 14 },
  enrollBtnGradient: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 13 },
  enrollBtnText: { fontSize: 15, fontWeight: '600', color: '#fff', fontFamily: 'Inter_600SemiBold' },
  divider: { height: 1, backgroundColor: Colors.border, marginVertical: 12 },
  contentLabel: { fontSize: 12, fontWeight: '600', color: Colors.textSecondary, fontFamily: 'Inter_600SemiBold', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 6 },
  contentText: { fontSize: 13, color: Colors.text, fontFamily: 'Inter_400Regular', lineHeight: 20 },
  modalContainer: { flex: 1, backgroundColor: Colors.background },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingBottom: 16, borderBottomWidth: 1, borderBottomColor: Colors.border },
  modalTitle: { fontSize: 20, fontWeight: '700', color: Colors.text, fontFamily: 'Inter_700Bold' },
  closeBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: Colors.borderLight, justifyContent: 'center', alignItems: 'center' },
  modalContent: { padding: 20, gap: 14 },
  courseNameBox: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#EEF2FF', padding: 12, borderRadius: 12 },
  courseNameText: { fontSize: 15, fontWeight: '600', color: Colors.primary, fontFamily: 'Inter_600SemiBold', flex: 1 },
  planSectionLabel: { fontSize: 13, fontWeight: '600', color: Colors.textSecondary, fontFamily: 'Inter_600SemiBold' },
  paymentOption: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#fff', borderRadius: 16, padding: 14, borderWidth: 2, borderColor: Colors.border },
  paymentOptionIcon: { width: 44, height: 44, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  paymentOptionTitle: { fontSize: 15, fontWeight: '600', color: Colors.text, fontFamily: 'Inter_600SemiBold' },
  paymentOptionSubtitle: { fontSize: 12, color: Colors.textSecondary, fontFamily: 'Inter_400Regular', marginTop: 2 },
  paymentOptionAmount: { fontSize: 18, fontWeight: '700', fontFamily: 'Inter_700Bold' },
  badgePill: { paddingHorizontal: 7, paddingVertical: 2, borderRadius: 10 },
  badgePillText: { fontSize: 10, fontWeight: '700', color: '#fff', fontFamily: 'Inter_700Bold' },
  radioOuter: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: Colors.border, justifyContent: 'center', alignItems: 'center' },
  radioInner: { width: 10, height: 10, borderRadius: 5 },
  proceedBtn: { borderRadius: 14, overflow: 'hidden', marginTop: 8 },
  proceedBtnGradient: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, paddingVertical: 16 },
  proceedBtnText: { fontSize: 16, fontWeight: '600', color: '#fff', fontFamily: 'Inter_600SemiBold' },
  amountBox: { backgroundColor: '#EEF2FF', borderRadius: 16, padding: 20, alignItems: 'center', gap: 4 },
  amountLabel: { fontSize: 13, color: Colors.textSecondary, fontFamily: 'Inter_400Regular' },
  amountValue: { fontSize: 36, fontWeight: '700', color: Colors.primary, fontFamily: 'Inter_700Bold' },
  amountCourse: { fontSize: 13, color: Colors.textSecondary, fontFamily: 'Inter_400Regular' },
  qrContainer: { alignItems: 'center', gap: 12 },
  qrBox: { padding: 16, backgroundColor: '#fff', borderRadius: 20, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.1, shadowRadius: 12, elevation: 4 },
  qrPlaceholder: { width: 160, height: 160, backgroundColor: '#fff', borderWidth: 2, borderColor: Colors.primary, borderRadius: 12, justifyContent: 'center', alignItems: 'center', gap: 8 },
  qrText: { fontSize: 14, fontWeight: '600', color: Colors.primary, fontFamily: 'Inter_600SemiBold' },
  qrSubtext: { fontSize: 11, color: Colors.textSecondary, fontFamily: 'Inter_400Regular' },
  qrInstructions: { fontSize: 14, color: Colors.textSecondary, fontFamily: 'Inter_400Regular' },
  upiAppsRow: { flexDirection: 'row', justifyContent: 'space-around', backgroundColor: '#fff', borderRadius: 16, padding: 16 },
  upiApp: { alignItems: 'center', gap: 6 },
  upiIcon: { width: 44, height: 44, borderRadius: 12, backgroundColor: Colors.surfaceAlt, justifyContent: 'center', alignItems: 'center' },
  upiAppName: { fontSize: 10, color: Colors.textSecondary, fontFamily: 'Inter_400Regular', textAlign: 'center' },
  upiIdBox: { backgroundColor: '#fff', borderRadius: 14, padding: 16, borderWidth: 1, borderColor: Colors.border },
  upiIdLabel: { fontSize: 11, color: Colors.textMuted, fontFamily: 'Inter_500Medium', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 6 },
  upiId: { fontSize: 18, fontWeight: '600', color: Colors.primary, fontFamily: 'Inter_600SemiBold' },
  noteBox: { flexDirection: 'row', gap: 10, backgroundColor: '#EFF6FF', padding: 14, borderRadius: 12 },
  noteText: { flex: 1, fontSize: 12, color: Colors.info, fontFamily: 'Inter_400Regular', lineHeight: 18 },
  paidBtn: { borderRadius: 14, overflow: 'hidden' },
  paidBtnGradient: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, paddingVertical: 16 },
  paidBtnText: { fontSize: 16, fontWeight: '600', color: '#fff', fontFamily: 'Inter_600SemiBold' },
});
