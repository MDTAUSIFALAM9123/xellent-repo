import React, { createContext, useContext, useState, useEffect, useMemo, ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type AttendanceStatus = 'PRESENT' | 'ABSENT';
export type FeeStatus = 'PAID' | 'PENDING';

export interface Course {
  id: string;
  title: string;
  description: string;
  subject: string;
  content: string;
  createdAt: string;
  admissionFee?: number;
  fullPaymentFee?: number;
  installmentFee?: number;
  installmentCount?: number;
}

export interface Batch {
  id: string;
  name: string;
  courseId: string;
  teacherId: string;
  studentCount?: number;
}

export interface Enrollment {
  id: string;
  studentId: string;
  courseId: string;
  batchId: string;
}

export interface AttendanceRecord {
  id: string;
  studentId: string;
  date: string;
  status: AttendanceStatus;
  batchId?: string;
}

export interface TeacherAttendance {
  id: string;
  teacherId: string;
  date: string;
  status: AttendanceStatus;
}

export interface FeeRecord {
  id: string;
  studentId: string;
  amount: number;
  status: FeeStatus;
  paidAt?: string;
  month: string;
}

export interface QuizResult {
  id: string;
  studentId: string;
  quizTitle: string;
  courseId: string;
  score: number;
  totalMarks: number;
  date: string;
}

export interface ClassSchedule {
  id: string;
  subject: string;
  teacherId: string;
  batchId: string;
  date: string;
  time: string;
  meetingLink: string;
  platform: 'Zoom' | 'Google Meet' | 'Loom';
}

export interface AppUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: 'ADMIN' | 'STUDENT' | 'TEACHER';
  createdAt: string;
}

interface DataContextValue {
  courses: Course[];
  batches: Batch[];
  enrollments: Enrollment[];
  attendance: AttendanceRecord[];
  teacherAttendance: TeacherAttendance[];
  fees: FeeRecord[];
  quizResults: QuizResult[];
  schedules: ClassSchedule[];
  allUsers: AppUser[];
  isLoading: boolean;
  addCourse: (c: Omit<Course, 'id' | 'createdAt'>) => Promise<void>;
  updateCourse: (id: string, c: Partial<Course>) => Promise<void>;
  deleteCourse: (id: string) => Promise<void>;
  addBatch: (b: Omit<Batch, 'id'>) => Promise<void>;
  updateBatch: (id: string, b: Partial<Batch>) => Promise<void>;
  deleteBatch: (id: string) => Promise<void>;
  addEnrollment: (e: Omit<Enrollment, 'id'>) => Promise<void>;
  deleteEnrollment: (id: string) => Promise<void>;
  markAttendance: (studentId: string, date: string, status: AttendanceStatus, batchId?: string) => Promise<void>;
  markTeacherAttendance: (teacherId: string, date: string, status: AttendanceStatus) => Promise<void>;
  updateFeeStatus: (id: string, status: FeeStatus) => Promise<void>;
  addFeeRecord: (f: Omit<FeeRecord, 'id'>) => Promise<void>;
  addSchedule: (s: Omit<ClassSchedule, 'id'>) => Promise<void>;
  deleteSchedule: (id: string) => Promise<void>;
  addQuizResult: (q: Omit<QuizResult, 'id'>) => Promise<void>;
  deleteUser: (id: string) => Promise<void>;
  refreshUsers: () => Promise<void>;
}

function genId() { return Date.now().toString() + Math.random().toString(36).substr(2, 9); }

const KEYS = {
  courses: '@xellent_courses',
  batches: '@xellent_batches',
  enrollments: '@xellent_enrollments',
  attendance: '@xellent_attendance',
  teacherAttendance: '@xellent_teacher_attendance',
  fees: '@xellent_fees',
  quizResults: '@xellent_quiz_results',
  schedules: '@xellent_schedules',
  users: '@xellent_users',
};

function seedData() {
  const today = new Date();
  const fmt = (d: Date) => d.toISOString().split('T')[0];
  const tomorrow = new Date(today); tomorrow.setDate(today.getDate() + 1);
  const yesterday = new Date(today); yesterday.setDate(today.getDate() - 1);

  const courses: Course[] = [
    { id: 'c001', title: 'JEE Advanced Prep', description: 'Complete preparation for JEE Advanced', subject: 'Physics, Chemistry, Maths', content: 'Mechanics, Algebra, Organic Chemistry...', createdAt: new Date().toISOString(), admissionFee: 2000, fullPaymentFee: 18000, installmentFee: 6000, installmentCount: 3 },
    { id: 'c002', title: 'NEET Biology', description: 'NEET Biology mastery course', subject: 'Biology', content: 'Cell Biology, Genetics, Ecology...', createdAt: new Date().toISOString(), admissionFee: 1500, fullPaymentFee: 14000, installmentFee: 5000, installmentCount: 3 },
    { id: 'c003', title: 'Class 10 Board Prep', description: 'Board exam preparation for class 10', subject: 'All Subjects', content: 'Maths, Science, English, Hindi...', createdAt: new Date().toISOString(), admissionFee: 1000, fullPaymentFee: 10000, installmentFee: 3500, installmentCount: 3 },
  ];

  const batches: Batch[] = [
    { id: 'b001', name: 'JEE Morning Batch', courseId: 'c001', teacherId: 'teacher001', studentCount: 28 },
    { id: 'b002', name: 'NEET Evening Batch', courseId: 'c002', teacherId: 'teacher001', studentCount: 22 },
    { id: 'b003', name: 'Board Afternoon Batch', courseId: 'c003', teacherId: 'teacher001', studentCount: 35 },
  ];

  const enrollments: Enrollment[] = [
    { id: 'e001', studentId: 'student001', courseId: 'c001', batchId: 'b001' },
  ];

  const attendance: AttendanceRecord[] = [
    { id: 'a001', studentId: 'student001', date: fmt(yesterday), status: 'PRESENT', batchId: 'b001' },
    { id: 'a002', studentId: 'student001', date: fmt(new Date(today.getFullYear(), today.getMonth(), today.getDate() - 2)), status: 'PRESENT', batchId: 'b001' },
    { id: 'a003', studentId: 'student001', date: fmt(new Date(today.getFullYear(), today.getMonth(), today.getDate() - 3)), status: 'ABSENT', batchId: 'b001' },
    { id: 'a004', studentId: 'student001', date: fmt(new Date(today.getFullYear(), today.getMonth(), today.getDate() - 4)), status: 'PRESENT', batchId: 'b001' },
    { id: 'a005', studentId: 'student001', date: fmt(new Date(today.getFullYear(), today.getMonth(), today.getDate() - 5)), status: 'PRESENT', batchId: 'b001' },
  ];

  const fees: FeeRecord[] = [
    { id: 'f001', studentId: 'student001', amount: 5000, status: 'PAID', paidAt: fmt(yesterday), month: 'February 2026' },
    { id: 'f002', studentId: 'student001', amount: 5000, status: 'PENDING', month: 'March 2026' },
  ];

  const quizResults: QuizResult[] = [
    { id: 'q001', studentId: 'student001', quizTitle: 'Mechanics Basics', courseId: 'c001', score: 85, totalMarks: 100, date: fmt(new Date(today.getFullYear(), today.getMonth(), today.getDate() - 7)) },
    { id: 'q002', studentId: 'student001', quizTitle: 'Algebra Chapter 1', courseId: 'c001', score: 72, totalMarks: 100, date: fmt(new Date(today.getFullYear(), today.getMonth(), today.getDate() - 5)) },
    { id: 'q003', studentId: 'student001', quizTitle: 'Organic Chemistry', courseId: 'c001', score: 91, totalMarks: 100, date: fmt(yesterday) },
  ];

  const schedules: ClassSchedule[] = [
    { id: 's001', subject: 'Mathematics', teacherId: 'teacher001', batchId: 'b001', date: fmt(today), time: '04:00 PM - 05:00 PM', meetingLink: 'https://zoom.us/j/1234567890', platform: 'Zoom' },
    { id: 's002', subject: 'Physics', teacherId: 'teacher001', batchId: 'b001', date: fmt(tomorrow), time: '10:00 AM - 11:00 AM', meetingLink: 'https://zoom.us/j/0987654321', platform: 'Zoom' },
    { id: 's003', subject: 'Chemistry', teacherId: 'teacher001', batchId: 'b001', date: fmt(new Date(today.getFullYear(), today.getMonth(), today.getDate() + 2)), time: '02:00 PM - 03:00 PM', meetingLink: 'https://meet.google.com/abc-def-ghi', platform: 'Google Meet' },
  ];

  return { courses, batches, enrollments, attendance, fees, quizResults, schedules };
}

const DataContext = createContext<DataContextValue | null>(null);

async function load<T>(key: string, defaultVal: T[]): Promise<T[]> {
  const raw = await AsyncStorage.getItem(key);
  return raw ? JSON.parse(raw) : defaultVal;
}

async function save<T>(key: string, data: T[]): Promise<void> {
  await AsyncStorage.setItem(key, JSON.stringify(data));
}

export function DataProvider({ children }: { children: ReactNode }) {
  const [courses, setCourses] = useState<Course[]>([]);
  const [batches, setBatches] = useState<Batch[]>([]);
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [teacherAttendance, setTeacherAttendance] = useState<TeacherAttendance[]>([]);
  const [fees, setFees] = useState<FeeRecord[]>([]);
  const [quizResults, setQuizResults] = useState<QuizResult[]>([]);
  const [schedules, setSchedules] = useState<ClassSchedule[]>([]);
  const [allUsers, setAllUsers] = useState<AppUser[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const seed = seedData();
      const [c, b, e, a, ta, f, q, s, u] = await Promise.all([
        load<Course>(KEYS.courses, seed.courses),
        load<Batch>(KEYS.batches, seed.batches),
        load<Enrollment>(KEYS.enrollments, seed.enrollments),
        load<AttendanceRecord>(KEYS.attendance, seed.attendance),
        load<TeacherAttendance>(KEYS.teacherAttendance, []),
        load<FeeRecord>(KEYS.fees, seed.fees),
        load<QuizResult>(KEYS.quizResults, seed.quizResults),
        load<ClassSchedule>(KEYS.schedules, seed.schedules),
        load<AppUser>(KEYS.users, []),
      ]);
      setCourses(c); setBatches(b); setEnrollments(e); setAttendance(a);
      setTeacherAttendance(ta); setFees(f); setQuizResults(q); setSchedules(s); setAllUsers(u);
      if (!await AsyncStorage.getItem(KEYS.courses)) {
        await Promise.all([
          save(KEYS.courses, seed.courses), save(KEYS.batches, seed.batches),
          save(KEYS.enrollments, seed.enrollments), save(KEYS.attendance, seed.attendance),
          save(KEYS.fees, seed.fees), save(KEYS.quizResults, seed.quizResults),
          save(KEYS.schedules, seed.schedules),
        ]);
      }
      setIsLoading(false);
    })();
  }, []);

  const refreshUsers = async () => {
    const u = await load<AppUser>(KEYS.users, []);
    setAllUsers(u);
  };

  const addCourse = async (c: Omit<Course, 'id' | 'createdAt'>) => {
    const newC = { ...c, id: genId(), createdAt: new Date().toISOString() };
    const updated = [...courses, newC];
    setCourses(updated); await save(KEYS.courses, updated);
  };
  const updateCourse = async (id: string, c: Partial<Course>) => {
    const updated = courses.map(x => x.id === id ? { ...x, ...c } : x);
    setCourses(updated); await save(KEYS.courses, updated);
  };
  const deleteCourse = async (id: string) => {
    const updated = courses.filter(x => x.id !== id);
    setCourses(updated); await save(KEYS.courses, updated);
  };

  const addBatch = async (b: Omit<Batch, 'id'>) => {
    const newB = { ...b, id: genId() };
    const updated = [...batches, newB];
    setBatches(updated); await save(KEYS.batches, updated);
  };
  const updateBatch = async (id: string, b: Partial<Batch>) => {
    const updated = batches.map(x => x.id === id ? { ...x, ...b } : x);
    setBatches(updated); await save(KEYS.batches, updated);
  };
  const deleteBatch = async (id: string) => {
    const updated = batches.filter(x => x.id !== id);
    setBatches(updated); await save(KEYS.batches, updated);
  };

  const addEnrollment = async (e: Omit<Enrollment, 'id'>) => {
    const newE = { ...e, id: genId() };
    const updated = [...enrollments, newE];
    setEnrollments(updated); await save(KEYS.enrollments, updated);
  };
  const deleteEnrollment = async (id: string) => {
    const updated = enrollments.filter(x => x.id !== id);
    setEnrollments(updated); await save(KEYS.enrollments, updated);
  };

  const markAttendance = async (studentId: string, date: string, status: AttendanceStatus, batchId?: string) => {
    const existing = attendance.findIndex(a => a.studentId === studentId && a.date === date);
    let updated;
    if (existing >= 0) {
      updated = attendance.map((a, i) => i === existing ? { ...a, status, batchId } : a);
    } else {
      updated = [...attendance, { id: genId(), studentId, date, status, batchId }];
    }
    setAttendance(updated); await save(KEYS.attendance, updated);
  };

  const markTeacherAttendance = async (teacherId: string, date: string, status: AttendanceStatus) => {
    const existing = teacherAttendance.findIndex(a => a.teacherId === teacherId && a.date === date);
    let updated;
    if (existing >= 0) {
      updated = teacherAttendance.map((a, i) => i === existing ? { ...a, status } : a);
    } else {
      updated = [...teacherAttendance, { id: genId(), teacherId, date, status }];
    }
    setTeacherAttendance(updated); await save(KEYS.teacherAttendance, updated);
  };

  const updateFeeStatus = async (id: string, status: FeeStatus) => {
    const updated = fees.map(f => f.id === id ? { ...f, status, paidAt: status === 'PAID' ? new Date().toISOString().split('T')[0] : f.paidAt } : f);
    setFees(updated); await save(KEYS.fees, updated);
  };

  const addFeeRecord = async (f: Omit<FeeRecord, 'id'>) => {
    const newF = { ...f, id: genId() };
    const updated = [...fees, newF];
    setFees(updated); await save(KEYS.fees, updated);
  };

  const addSchedule = async (s: Omit<ClassSchedule, 'id'>) => {
    const newS = { ...s, id: genId() };
    const updated = [...schedules, newS];
    setSchedules(updated); await save(KEYS.schedules, updated);
  };

  const deleteSchedule = async (id: string) => {
    const updated = schedules.filter(s => s.id !== id);
    setSchedules(updated); await save(KEYS.schedules, updated);
  };

  const addQuizResult = async (q: Omit<QuizResult, 'id'>) => {
    const newQ = { ...q, id: genId() };
    const updated = [...quizResults, newQ];
    setQuizResults(updated); await save(KEYS.quizResults, updated);
  };

  const deleteUser = async (id: string) => {
    const usersRaw = await AsyncStorage.getItem(KEYS.users);
    if (!usersRaw) return;
    const users = JSON.parse(usersRaw);
    const updated = users.filter((u: AppUser) => u.id !== id);
    await AsyncStorage.setItem(KEYS.users, JSON.stringify(updated));
    setAllUsers(updated);
  };

  const value = useMemo(() => ({
    courses, batches, enrollments, attendance, teacherAttendance, fees, quizResults, schedules, allUsers,
    isLoading, addCourse, updateCourse, deleteCourse, addBatch, updateBatch, deleteBatch,
    addEnrollment, deleteEnrollment, markAttendance, markTeacherAttendance, updateFeeStatus,
    addFeeRecord, addSchedule, deleteSchedule, addQuizResult, deleteUser, refreshUsers,
  }), [courses, batches, enrollments, attendance, teacherAttendance, fees, quizResults, schedules, allUsers, isLoading]);

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function useData() {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData must be used within DataProvider');
  return ctx;
}
