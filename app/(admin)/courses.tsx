import React, { useState } from 'react';
import { View, Text, ScrollView, StyleSheet, Platform, Pressable, TextInput, Alert, Modal } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeInDown } from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { useData } from '@/contexts/DataContext';
import { Colors } from '@/constants/colors';

export default function AdminCourses() {
  const insets = useSafeAreaInsets();
  const { courses, batches, addCourse, updateCourse, deleteCourse } = useData();
  const [modalVisible, setModalVisible] = useState(false);
  const [editingCourse, setEditingCourse] = useState<any>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [subject, setSubject] = useState('');
  const [content, setContent] = useState('');
  const [admissionFee, setAdmissionFee] = useState('');
  const [fullPaymentFee, setFullPaymentFee] = useState('');
  const [installmentFee, setInstallmentFee] = useState('');
  const [installmentCount, setInstallmentCount] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const openAdd = () => {
    setEditingCourse(null);
    setTitle(''); setDescription(''); setSubject(''); setContent('');
    setAdmissionFee(''); setFullPaymentFee(''); setInstallmentFee(''); setInstallmentCount('');
    setModalVisible(true);
  };

  const openEdit = (course: any) => {
    setEditingCourse(course);
    setTitle(course.title); setDescription(course.description);
    setSubject(course.subject); setContent(course.content);
    setAdmissionFee(course.admissionFee?.toString() ?? '');
    setFullPaymentFee(course.fullPaymentFee?.toString() ?? '');
    setInstallmentFee(course.installmentFee?.toString() ?? '');
    setInstallmentCount(course.installmentCount?.toString() ?? '');
    setModalVisible(true);
  };

  const handleSave = async () => {
    if (!title.trim() || !subject.trim()) { Alert.alert('Error', 'Title and subject are required.'); return; }
    setIsSaving(true);
    try {
      const feeData = {
        admissionFee: admissionFee ? parseFloat(admissionFee) : undefined,
        fullPaymentFee: fullPaymentFee ? parseFloat(fullPaymentFee) : undefined,
        installmentFee: installmentFee ? parseFloat(installmentFee) : undefined,
        installmentCount: installmentCount ? parseInt(installmentCount) : undefined,
      };
      if (editingCourse) {
        await updateCourse(editingCourse.id, { title: title.trim(), description: description.trim(), subject: subject.trim(), content: content.trim(), ...feeData });
      } else {
        await addCourse({ title: title.trim(), description: description.trim(), subject: subject.trim(), content: content.trim(), ...feeData });
      }
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setModalVisible(false);
    } catch { Alert.alert('Error', 'Failed to save course'); }
    finally { setIsSaving(false); }
  };

  const handleDelete = (id: string, title: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    Alert.alert('Delete Course', `Delete "${title}"?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => deleteCourse(id) },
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
            <Text style={styles.headerTitle}>Courses</Text>
            <Text style={styles.headerSubtitle}>{courses.length} total</Text>
          </View>
          <Pressable style={styles.addBtn} onPress={openAdd}>
            <Ionicons name="add" size={20} color="#fff" />
            <Text style={styles.addBtnText}>Add</Text>
          </Pressable>
        </View>
      </LinearGradient>

      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: Platform.OS === 'web' ? 118 : 100 }]}
        showsVerticalScrollIndicator={false}
      >
        {courses.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="book-outline" size={48} color={Colors.textMuted} />
            <Text style={styles.emptyTitle}>No Courses Yet</Text>
            <Pressable style={styles.emptyBtn} onPress={openAdd}>
              <Text style={styles.emptyBtnText}>Add First Course</Text>
            </Pressable>
          </View>
        ) : (
          courses.map((course, i) => {
            const batchCount = batches.filter(b => b.courseId === course.id).length;
            return (
              <Animated.View key={course.id} entering={FadeInDown.delay(i * 50).springify()} style={styles.courseCard}>
                <View style={styles.courseCardHeader}>
                  <View style={[styles.courseIcon, { backgroundColor: Colors.surfaceAlt }]}>
                    <Ionicons name="book" size={20} color={Colors.primary} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.courseTitle}>{course.title}</Text>
                    <Text style={styles.courseSubject}>{course.subject}</Text>
                  </View>
                  <View style={styles.cardActions}>
                    <Pressable style={[styles.cardBtn, { backgroundColor: '#EEF2FF' }]} onPress={() => openEdit(course)}>
                      <Ionicons name="pencil-outline" size={15} color={Colors.primary} />
                    </Pressable>
                    <Pressable style={[styles.cardBtn, { backgroundColor: '#FEE2E2' }]} onPress={() => handleDelete(course.id, course.title)}>
                      <Ionicons name="trash-outline" size={15} color={Colors.danger} />
                    </Pressable>
                  </View>
                </View>
                <Text style={styles.courseDesc} numberOfLines={2}>{course.description}</Text>

                {(course.admissionFee || course.fullPaymentFee || course.installmentFee) ? (
                  <View style={styles.feeRow}>
                    {course.admissionFee ? (
                      <View style={styles.feeTag}>
                        <Ionicons name="shield-checkmark-outline" size={11} color="#059669" />
                        <Text style={[styles.feeTagText, { color: '#059669' }]}>Admission ₹{course.admissionFee.toLocaleString()}</Text>
                      </View>
                    ) : null}
                    {course.fullPaymentFee ? (
                      <View style={[styles.feeTag, { backgroundColor: '#EEF2FF' }]}>
                        <Ionicons name="wallet-outline" size={11} color={Colors.primary} />
                        <Text style={[styles.feeTagText, { color: Colors.primary }]}>Full ₹{course.fullPaymentFee.toLocaleString()}</Text>
                      </View>
                    ) : null}
                    {course.installmentFee ? (
                      <View style={[styles.feeTag, { backgroundColor: '#FFF7ED' }]}>
                        <Ionicons name="repeat-outline" size={11} color={Colors.warning} />
                        <Text style={[styles.feeTagText, { color: Colors.warning }]}>₹{course.installmentFee.toLocaleString()}×{course.installmentCount}</Text>
                      </View>
                    ) : null}
                  </View>
                ) : null}

                <View style={styles.courseFooter}>
                  <View style={styles.footerTag}>
                    <Ionicons name="layers-outline" size={12} color={Colors.info} />
                    <Text style={styles.footerTagText}>{batchCount} Batches</Text>
                  </View>
                  <Text style={styles.createdAt}>{new Date(course.createdAt).toLocaleDateString()}</Text>
                </View>
              </Animated.View>
            );
          })
        )}
      </ScrollView>

      <Modal visible={modalVisible} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setModalVisible(false)}>
        <View style={[styles.modalContainer, { paddingTop: 20 }]}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>{editingCourse ? 'Edit Course' : 'Add Course'}</Text>
            <Pressable onPress={() => setModalVisible(false)} style={styles.closeBtn}>
              <Ionicons name="close" size={22} color={Colors.text} />
            </Pressable>
          </View>
          <ScrollView contentContainerStyle={styles.modalContent} keyboardShouldPersistTaps="handled">
            <ModalField label="Course Title *" value={title} onChangeText={setTitle} placeholder="e.g. JEE Advanced Prep" />
            <ModalField label="Subject *" value={subject} onChangeText={setSubject} placeholder="e.g. Physics, Chemistry, Maths" />
            <ModalField label="Description" value={description} onChangeText={setDescription} placeholder="Brief description" multiline />
            <ModalField label="Course Content" value={content} onChangeText={setContent} placeholder="Topics covered..." multiline />

            <View style={styles.sectionDivider}>
              <Ionicons name="card-outline" size={16} color={Colors.primary} />
              <Text style={styles.sectionLabel}>Fee Structure</Text>
            </View>

            <View style={styles.feeGrid}>
              <View style={styles.feeGridItem}>
                <ModalField label="Admission Fee (₹)" value={admissionFee} onChangeText={setAdmissionFee} placeholder="e.g. 2000" keyboardType="numeric" />
              </View>
              <View style={styles.feeGridItem}>
                <ModalField label="Full Payment Fee (₹)" value={fullPaymentFee} onChangeText={setFullPaymentFee} placeholder="e.g. 18000" keyboardType="numeric" />
              </View>
              <View style={styles.feeGridItem}>
                <ModalField label="Per Installment (₹)" value={installmentFee} onChangeText={setInstallmentFee} placeholder="e.g. 6000" keyboardType="numeric" />
              </View>
              <View style={styles.feeGridItem}>
                <ModalField label="No. of Installments" value={installmentCount} onChangeText={setInstallmentCount} placeholder="e.g. 3" keyboardType="numeric" />
              </View>
            </View>

            <Pressable style={({ pressed }) => [styles.saveBtn, pressed && { opacity: 0.8 }, isSaving && { opacity: 0.6 }]} onPress={handleSave} disabled={isSaving}>
              <LinearGradient colors={[Colors.primary, Colors.primaryLight]} style={styles.saveBtnGradient}>
                <Text style={styles.saveBtnText}>{isSaving ? 'Saving...' : editingCourse ? 'Update Course' : 'Add Course'}</Text>
              </LinearGradient>
            </Pressable>
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}

function ModalField({ label, value, onChangeText, placeholder, multiline, keyboardType }: any) {
  return (
    <View style={styles.modalField}>
      <Text style={styles.modalLabel}>{label}</Text>
      <TextInput
        style={[styles.modalInput, multiline && styles.multilineInput]}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={Colors.textMuted}
        multiline={multiline}
        numberOfLines={multiline ? 3 : 1}
        keyboardType={keyboardType || 'default'}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: 20, paddingBottom: 20 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  headerTitle: { fontSize: 24, fontWeight: '700', color: '#fff', fontFamily: 'Inter_700Bold' },
  headerSubtitle: { fontSize: 14, color: 'rgba(255,255,255,0.8)', fontFamily: 'Inter_400Regular', marginTop: 4 },
  addBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(255,255,255,0.25)', paddingHorizontal: 16, paddingVertical: 8, borderRadius: 10 },
  addBtnText: { fontSize: 14, fontWeight: '600', color: '#fff', fontFamily: 'Inter_600SemiBold' },
  content: { padding: 16, gap: 12 },
  emptyState: { alignItems: 'center', justifyContent: 'center', paddingTop: 80, gap: 16 },
  emptyTitle: { fontSize: 18, fontWeight: '600', color: Colors.text, fontFamily: 'Inter_600SemiBold' },
  emptyBtn: { backgroundColor: Colors.primary, paddingHorizontal: 24, paddingVertical: 12, borderRadius: 12 },
  emptyBtnText: { fontSize: 14, fontWeight: '600', color: '#fff', fontFamily: 'Inter_600SemiBold' },
  courseCard: { backgroundColor: '#fff', borderRadius: 16, padding: 14, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 2 },
  courseCardHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 8 },
  courseIcon: { width: 40, height: 40, borderRadius: 10, justifyContent: 'center', alignItems: 'center' },
  courseTitle: { fontSize: 15, fontWeight: '600', color: Colors.text, fontFamily: 'Inter_600SemiBold' },
  courseSubject: { fontSize: 12, color: Colors.textSecondary, fontFamily: 'Inter_400Regular', marginTop: 2 },
  cardActions: { flexDirection: 'row', gap: 6 },
  cardBtn: { width: 32, height: 32, borderRadius: 8, justifyContent: 'center', alignItems: 'center' },
  courseDesc: { fontSize: 13, color: Colors.textSecondary, fontFamily: 'Inter_400Regular', lineHeight: 18, marginBottom: 10 },
  feeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 10 },
  feeTag: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#F0FDF4', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
  feeTagText: { fontSize: 11, fontWeight: '600', fontFamily: 'Inter_600SemiBold' },
  courseFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  footerTag: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  footerTagText: { fontSize: 12, color: Colors.info, fontFamily: 'Inter_400Regular' },
  createdAt: { fontSize: 11, color: Colors.textMuted, fontFamily: 'Inter_400Regular' },
  modalContainer: { flex: 1, backgroundColor: Colors.background },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingBottom: 16, borderBottomWidth: 1, borderBottomColor: Colors.border },
  modalTitle: { fontSize: 20, fontWeight: '700', color: Colors.text, fontFamily: 'Inter_700Bold' },
  closeBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: Colors.borderLight, justifyContent: 'center', alignItems: 'center' },
  modalContent: { padding: 20, gap: 14 },
  modalField: { gap: 6 },
  modalLabel: { fontSize: 13, fontWeight: '600', color: Colors.text, fontFamily: 'Inter_600SemiBold' },
  modalInput: { backgroundColor: '#fff', borderRadius: 12, borderWidth: 1, borderColor: Colors.border, paddingHorizontal: 14, paddingVertical: 12, fontSize: 15, color: Colors.text, fontFamily: 'Inter_400Regular' },
  multilineInput: { height: 80, textAlignVertical: 'top' },
  sectionDivider: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 4, borderTopWidth: 1, borderTopColor: Colors.border, marginTop: 4 },
  sectionLabel: { fontSize: 14, fontWeight: '700', color: Colors.text, fontFamily: 'Inter_700Bold' },
  feeGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  feeGridItem: { width: '47%' },
  saveBtn: { borderRadius: 12, overflow: 'hidden', marginTop: 8 },
  saveBtnGradient: { paddingVertical: 16, alignItems: 'center' },
  saveBtnText: { fontSize: 16, fontWeight: '600', color: '#fff', fontFamily: 'Inter_600SemiBold' },
});
