# Xellent Classes — Coaching Management App

## Overview
A polished mobile coaching management app built with Expo React Native, featuring role-based access for Admin, Student, and Teacher users.

## Tech Stack
- **Frontend**: Expo SDK 54, Expo Router (file-based routing), React Native
- **Backend**: Express + TypeScript (port 5000)
- **Database**: Neon PostgreSQL (`NEON_DATABASE_URL`), Drizzle ORM, schema in `shared/schema.ts`
- **State**: React Context (AuthContext, DataContext) + AsyncStorage persistence
- **UI**: LinearGradient headers, Ionicons, Inter font, FadeInDown animations, NativeTabs (iOS 26+ liquid glass)
- **Networking**: TanStack React Query

## Architecture

### Routing
- `app/index.tsx` — role-based router (redirects to admin/student/teacher)
- `app/(auth)/` — login + register screens
- `app/(admin)/` — 5-tab admin layout
- `app/(student)/` — 5-tab student layout
- `app/(teacher)/` — 4-tab teacher layout

### Roles & Demo Credentials
- **Admin**: admin@xellent.com / admin123 (secret code: XELLENT2024)
- **Student**: arjun@student.com / student123
- **Teacher**: rahul@teacher.com / teacher123

### Data Storage (AsyncStorage keys)
- `@xellent_users` — all registered users
- `@xellent_courses` — courses
- `@xellent_batches` — batches
- `@xellent_enrollments` — student-batch enrollments
- `@xellent_attendance` — student attendance records
- `@xellent_teacher_attendance` — teacher attendance records
- `@xellent_fees` — fee records
- `@xellent_quiz_results` — quiz scores
- `@xellent_schedules` — live class schedules

## Features
### Admin
- Dashboard with analytics (students, teachers, courses, revenue)
- Student management (view, delete)
- Teacher management (view, delete)
- Course CRUD
- Batch CRUD (assign teacher, course)
- Attendance marking (students and teachers)
- Fee management (add records, mark paid)
- Live class scheduling

### Student
- Dashboard (current/next class, attendance bars, quiz stats, fee status)
- Courses with enrollment
- Attendance history
- Quiz performance
- Fee payment with UPI/QR modal
- Live classes with join links
- Profile with edit

### Teacher
- Dashboard (batches, student count, today's classes)
- Schedule (today/upcoming/past classes, join link)
- Attendance marking for own batches
- Profile with edit

## Design System
- Primary: #4F46E5 (indigo)
- Colors defined in `constants/colors.ts`
- No emojis — Ionicons only
- Inter font family (400/500/600/700)
- NativeTabs for iOS 26+ liquid glass; classic Tabs fallback with BlurView
