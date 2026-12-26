import { useState } from 'react';
import {
  BookOpen,
  GraduationCap,
  KeyRound,
  Lock,
  LogOut,
  Search,
  ShieldCheck,
  Users,
} from 'lucide-react';
import {
  ACADEMY_LOCATION,
  ACADEMY_NAME,
  getTeacherSession,
  setTeacherSession,
} from './utils/academyStore';
import { AcademyStudentResultView } from './components/AcademyStudentResultView';
import { AcademyTeacherAuthModal } from './components/AcademyTeacherAuthModal';
import { AcademyTeacherDashboard } from './components/AcademyTeacherDashboard';
import { FinalResultsApp } from './components/FinalResultsApp';
import { SchoolLogo } from './components/SchoolLogo';
import { TeacherChangePasswordModal } from './components/TeacherChangePasswordModal';

type AppView =
  | 'home'
  | 'student-result'
  | 'teacher-school'
  | 'teacher-academy';

export function App() {
  const [view, setView] = useState<AppView>('home');
  const [showTeacherAuth, setShowTeacherAuth] = useState(false);
  const [showChangePassword, setShowChangePassword] = useState(false);
  const [isTeacherLoggedIn, setIsTeacherLoggedIn] = useState<boolean>(
    () => getTeacherSession(),
  );

  const handleOpenTeacherLogin = () => {
    if (isTeacherLoggedIn) {
      setView('teacher-school');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      setShowTeacherAuth(true);
    }
  };

  const handleTeacherLoginSuccess = () => {
    setTeacherSession(true);
    setIsTeacherLoggedIn(true);
    setShowTeacherAuth(false);
    setView('teacher-school');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleTeacherLogout = () => {
    setTeacherSession(false);
    setIsTeacherLoggedIn(false);
    setView('home');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenStudentFreeResult = () => {
    setView('student-result');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // ── 1. STUDENT VIEW (FREE, NO PASSWORD, STRICTLY VIEW-ONLY) ──
  if (view === 'student-result') {
    return (
      <AcademyStudentResultView
        onBackHome={() => {
          setView('home');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />
    );
  }

  // ── 2A. TEACHER FULL ACCESS — COACHING ACADEMY (9th, 10th, 1st & 2nd Year) ──
  if (view === 'teacher-academy' && isTeacherLoggedIn) {
    return (
      <AcademyTeacherDashboard
        onBackHome={() => {
          setView('home');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onLogout={handleTeacherLogout}
        onOpenLegacySchoolPortal={() => {
          setView('teacher-school');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />
    );
  }

  // ── 2B. TEACHER FULL ACCESS — SCHOOL PORTAL (6th–10th: Result, Subjects, Attendance, Letters) ──
  if (view === 'teacher-school' && isTeacherLoggedIn) {
    return (
      <div className="min-h-screen overflow-x-hidden bg-[#F2F6F3] text-[#111C16]">
        {/* Teacher Workspace Switcher Strip */}
        <div className="border-b border-purple-200 bg-gradient-to-r from-[#4C1D95] via-[#1E3A8A] to-[#831843] text-white print:hidden">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-2 sm:px-6">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-amber-200 whitespace-nowrap">
                <ShieldCheck className="h-4 w-4" />
                Teacher Mode
              </span>
              <button
                type="button"
                onClick={() => setView('teacher-school')}
                className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-xs font-extrabold text-purple-900 shadow-xs whitespace-nowrap"
              >
                <BookOpen className="h-3.5 w-3.5" />
                School Portal (6th–10th)
              </button>
              <button
                type="button"
                onClick={() => setView('teacher-academy')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/30 bg-white/15 px-3 py-1.5 text-xs font-bold text-white hover:bg-white/25 whitespace-nowrap"
              >
                <Users className="h-3.5 w-3.5" />
                Senior Classes (9th–F.Sc)
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowChangePassword(true)}
                className="inline-flex items-center gap-1 rounded-lg border border-white/25 bg-white/10 px-3 py-1.5 text-xs font-bold text-white hover:bg-white/20 whitespace-nowrap"
              >
                <KeyRound className="h-3.5 w-3.5" />
                Change Password
              </button>
              <button
                type="button"
                onClick={() => setView('home')}
                className="rounded-lg border border-white/25 bg-white/10 px-3 py-1.5 text-xs font-bold text-white hover:bg-white/20 whitespace-nowrap"
              >
                Home
              </button>
              <button
                type="button"
                onClick={handleTeacherLogout}
                className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-rose-700 whitespace-nowrap"
              >
                <LogOut className="h-3.5 w-3.5" />
                Logout
              </button>
            </div>
          </div>
        </div>

        <FinalResultsApp />

        {showChangePassword && (
          <TeacherChangePasswordModal
            onClose={() => setShowChangePassword(false)}
          />
        )}
      </div>
    );
  }

  // ── 0. FIRST PAGE (LOCKED GATE): ONLY STUDENT (FREE) & TEACHER (PASSWORD) ──
  return (
    <div className="flex min-h-screen flex-col items-center justify-center overflow-x-hidden bg-[#F2F6F3] px-4 py-10 text-[#111C16] sm:px-6">
      <main className="w-full max-w-4xl">
        <div className="overflow-hidden rounded-3xl border-2 border-purple-200 bg-white shadow-xl">
          {/* Colorful Pink → Purple → Blue → Orange Gradient Accent Bar */}
          <div className="h-2.5 w-full bg-gradient-to-r from-pink-500 via-purple-600 via-blue-600 to-orange-500" />

          <div className="p-6 sm:p-10">
            {/* Brand Header */}
            <div className="flex flex-col items-center gap-4 text-center">
              <div className="rounded-full bg-gradient-to-br from-pink-500 via-purple-600 to-orange-500 p-1 shadow-lg">
                <div className="rounded-full bg-white p-1">
                  <SchoolLogo
                    sizeClass="h-18 w-18 sm:h-22 sm:w-22"
                    alt={ACADEMY_NAME}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <p className="text-xs font-bold text-purple-700 sm:text-sm">
                  {ACADEMY_LOCATION}
                </p>
                <h1 className="heading-gradient text-2xl leading-tight sm:text-4xl text-balance">
                  {ACADEMY_NAME}
                </h1>
              </div>

              <p className="max-w-lg text-sm font-semibold text-[#475569]">
                Choose your login option — unauthorized visitors cannot view or edit records without signing in.
              </p>
            </div>

            {/* 2 BIG LOGIN BUTTONS */}
            <div className="mt-8 grid gap-5 sm:grid-cols-2">
              {/* Option 1: Student Login — Free */}
              <button
                type="button"
                onClick={handleOpenStudentFreeResult}
                className="btn-wave group flex flex-col justify-between gap-4 rounded-2xl bg-gradient-to-r from-orange-500 via-pink-500 to-purple-600 p-6 text-left text-white shadow-lg transition-all hover:opacity-95 sm:p-7"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-100">
                    <Search className="h-3.5 w-3.5" />
                    Free · No Password
                  </div>
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/20 backdrop-blur-xs">
                    <GraduationCap className="h-7 w-7 text-white" />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <div className="font-display text-2xl font-black italic tracking-tight sm:text-3xl">
                    Student (Free)
                  </div>
                  <p className="text-xs font-medium leading-relaxed text-amber-50 sm:text-sm">
                    Select Class (6th to F.Sc) and Section, enter your Name or Roll No, and view your Result (View Only).
                  </p>
                </div>
              </button>

              {/* Option 2: Teacher Login — Password Wala */}
              <button
                type="button"
                onClick={handleOpenTeacherLogin}
                className="btn-wave group flex flex-col justify-between gap-4 rounded-2xl bg-gradient-to-r from-pink-600 via-purple-600 to-blue-600 p-6 text-left text-white shadow-lg transition-all hover:opacity-95 sm:p-7"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="inline-flex items-center gap-1.5 text-xs font-bold text-pink-100">
                    <Lock className="h-3.5 w-3.5" />
                    {isTeacherLoggedIn
                      ? 'Logged In · Open Portal'
                      : 'Password Required'}
                  </div>
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/20 backdrop-blur-xs">
                    <ShieldCheck className="h-7 w-7 text-white" />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <div className="font-display text-2xl font-black italic tracking-tight sm:text-3xl">
                    Teacher Login
                  </div>
                  <p className="text-xs font-medium leading-relaxed text-blue-100 sm:text-sm">
                    Sign in with password for full access: Edit Results, Add / Delete Students, Attendance, Letters, and WhatsApp Share.
                  </p>
                </div>
              </button>
            </div>

            <p className="mt-6 text-center text-xs font-semibold text-[#64756B]">
              Protected Portal · Students can only view their own Result; Edit and Delete are reserved for Teachers
            </p>
          </div>
        </div>
      </main>

      {/* Password Login Modal for Teachers */}
      {showTeacherAuth && (
        <AcademyTeacherAuthModal
          onClose={() => setShowTeacherAuth(false)}
          onSuccess={handleTeacherLoginSuccess}
        />
      )}
    </div>
  );
}

export default App;
