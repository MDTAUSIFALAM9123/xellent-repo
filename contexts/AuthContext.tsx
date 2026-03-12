import React, { createContext, useContext, useState, useEffect, useMemo, ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type UserRole = 'ADMIN' | 'STUDENT' | 'TEACHER';

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  profileImage?: string;
  createdAt: string;
}

interface AuthContextValue {
  user: User | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (data: RegisterData) => Promise<void>;
  logout: () => Promise<void>;
  updateProfile: (data: Partial<User>) => Promise<void>;
}

export interface RegisterData {
  name: string;
  email: string;
  phone: string;
  password: string;
  role: UserRole;
  adminCode?: string;
}

const ADMIN_SECRET = 'XELLENT2024';
const AUTH_KEY = '@xellent_auth_user';
const USERS_KEY = '@xellent_users';

const AuthContext = createContext<AuthContextValue | null>(null);

function generateId(): string {
  return Date.now().toString() + Math.random().toString(36).substr(2, 9);
}

async function getStoredUsers(): Promise<Array<User & { password: string }>> {
  const raw = await AsyncStorage.getItem(USERS_KEY);
  if (!raw) return getDefaultUsers();
  return JSON.parse(raw);
}

function getDefaultUsers(): Array<User & { password: string }> {
  return [
    {
      id: 'admin001',
      name: 'Admin User',
      email: 'admin@xellent.com',
      phone: '9876543210',
      role: 'ADMIN',
      password: 'admin123',
      createdAt: new Date().toISOString(),
    },
    {
      id: 'student001',
      name: 'Arjun Sharma',
      email: 'arjun@student.com',
      phone: '9876500001',
      role: 'STUDENT',
      password: 'student123',
      createdAt: new Date().toISOString(),
    },
    {
      id: 'teacher001',
      name: 'Rahul Sir',
      email: 'rahul@teacher.com',
      phone: '9876500002',
      role: 'TEACHER',
      password: 'teacher123',
      createdAt: new Date().toISOString(),
    },
  ];
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const storedUser = await AsyncStorage.getItem(AUTH_KEY);
      if (storedUser) setUser(JSON.parse(storedUser));
      const existingUsers = await AsyncStorage.getItem(USERS_KEY);
      if (!existingUsers) {
        await AsyncStorage.setItem(USERS_KEY, JSON.stringify(getDefaultUsers()));
      }
      setIsLoading(false);
    })();
  }, []);

  const login = async (email: string, password: string) => {
    const users = await getStoredUsers();
    const found = users.find(u => u.email.toLowerCase() === email.toLowerCase() && u.password === password);
    if (!found) throw new Error('Invalid email or password');
    const { password: _pw, ...userData } = found;
    await AsyncStorage.setItem(AUTH_KEY, JSON.stringify(userData));
    setUser(userData);
  };

  const register = async (data: RegisterData) => {
    if (data.role === 'ADMIN') {
      if (data.adminCode !== ADMIN_SECRET) throw new Error('Invalid admin code');
    }
    const users = await getStoredUsers();
    const exists = users.find(u => u.email.toLowerCase() === data.email.toLowerCase());
    if (exists) throw new Error('Email already registered');
    const newUser: User & { password: string } = {
      id: generateId(),
      name: data.name,
      email: data.email,
      phone: data.phone,
      role: data.role,
      password: data.password,
      createdAt: new Date().toISOString(),
    };
    users.push(newUser);
    await AsyncStorage.setItem(USERS_KEY, JSON.stringify(users));
    const { password: _pw, ...userData } = newUser;
    await AsyncStorage.setItem(AUTH_KEY, JSON.stringify(userData));
    setUser(userData);
  };

  const logout = async () => {
    await AsyncStorage.removeItem(AUTH_KEY);
    setUser(null);
  };

  const updateProfile = async (data: Partial<User>) => {
    if (!user) return;
    const updated = { ...user, ...data };
    await AsyncStorage.setItem(AUTH_KEY, JSON.stringify(updated));
    const users = await getStoredUsers();
    const idx = users.findIndex(u => u.id === user.id);
    if (idx >= 0) {
      users[idx] = { ...users[idx], ...data };
      await AsyncStorage.setItem(USERS_KEY, JSON.stringify(users));
    }
    setUser(updated);
  };

  const value = useMemo(() => ({ user, isLoading, login, register, logout, updateProfile }), [user, isLoading]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
