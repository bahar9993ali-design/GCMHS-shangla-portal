import { useRef, useState } from 'react';
import {
  BookOpen,
  Check,
  Download,
  GraduationCap,
  KeyRound,
  Lock,
  LogOut,
  Search,
  ShieldCheck,
  Upload,
  Users,
} from 'lucide-react';
import {
  ACADEMY_LOCATION,
  ACADEMY_NAME,
  getTeacherSession,
  setTeacherSession,
} from './utils/academyStore';
import {
  downloadPortalBackup,
  restorePortalBackup,
} from './utils/backupStore';
import { AcademyStudentResultView } from './components/AcademyStudentResultView';
import { AcademyTeacherAuthModal } from './components/AcademyTeacherAuthModal';
import { AcademyTeacherDashboard } from './components/AcademyTeacherDashboard';
import { FinalResultsApp } from './components/FinalResultsApp';
import { OfflineBanner } from './components/OfflineBanner';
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
  const [backupToast, setBackupToast] = useState<{ text: string; ok: boolean } | null>(null);
  const restoreInputRef = useRef<HTMLInputElement | null>(null);

  const showBackupToast = (text: string, ok = true) => {
    setBackupToast({ text, ok });
    setTimeout(() => {
      setBackupToast((cur) => (cur?.text === text ? null : cur));
    }, 3600);
  };

  const handleDownloadBackup = () => {
    const res = downloadPortalBackup();
    showBackupToast(res.message, res.ok);
  };

  const handleRestoreFileChange = async (
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const res = restorePortalBackup(text);
      showBackupToast(res.message, res.ok);
    } catch {
      showBackupToast('Please sahi likhein — could not read backup file.', false);
    }
  };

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
      <>
        <AcademyStudentResultView
          onBackHome={() => {
            setView('home');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        />
        <OfflineBanner />
      </>
    );
  }

  // ── 2A. TEACHER FULL ACCESS — SENIOR CLASSES (9th, 10th, 1st & 2nd Year) ──
  if (view === 'teacher-academy' && isTeacherLoggedIn) {
    return (
      <>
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
        <OfflineBanner />
      </>
    );
  }

  // ── 2B. TEACHER FULL ACCESS — SCHOOL PORTAL (6th–10th: Result, Subjects, Attendance, Letters) ──
  if (view === 'teacher-school' && isTeacherLoggedIn) {
    return (
      <div className="min-h-screen overflow-x-hidden bg-[#F2F6F3] text-[#111C16]">
        {/* Teacher Workspace Switcher Strip — Dark Green with Bold Italic text */}
        <div className="border-b-2 border-[#D4AF37] bg-[#0D5C3A] text-white print:hidden">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-2 sm:px-6">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold italic text-[#FFE082] whitespace-nowrap">
                <ShieldCheck className="h-4 w-4" />
                Teacher Mode
              </span>
              <button
                type="button"
                onClick={() => setView('teacher-school')}
                className="btn-wave inline-flex items-center gap-1.5 rounded-[20px] bg-gradient-to-r from-orange-500 via-pink-500 to-purple-600 px-3.5 py-1.5 text-xs font-extrabold italic text-white shadow-sm whitespace-nowrap"
              >
                <BookOpen className="h-3.5 w-3.5" />
                School Portal (6th–10th)
              </button>
              <button
                type="button"
                onClick={() => setView('teacher-academy')}
                className="btn-wave inline-flex items-center gap-1.5 rounded-[20px] bg-gradient-to-r from-pink-600 via-purple-600 to-blue-600 px-3.5 py-1.5 text-xs font-extrabold italic text-white shadow-sm whitespace-nowrap"
              >
                <Users className="h-3.5 w-3.5" />
                Senior Classes (9th–F.Sc)
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={handleDownloadBackup}
                className="btn-wave inline-flex items-center gap-1 rounded-[20px] bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-600 px-3 py-1.5 text-xs font-extrabold italic text-white shadow-sm hover:opacity-95 whitespace-nowrap"
              >
                <Download className="h-3.5 w-3.5" />
                Backup
              </button>
              <button
                type="button"
                onClick={() => restoreInputRef.current?.click()}
                className="btn-wave inline-flex items-center gap-1 rounded-[20px] bg-gradient-to-r from-orange-500 via-amber-500 to-pink-500 px-3 py-1.5 text-xs font-extrabold italic text-white shadow-sm hover:opacity-95 whitespace-nowrap"
              >
                <Upload className="h-3.5 w-3.5" />
                Restore
              </button>
              <input
                ref={restoreInputRef}
                type="file"
                accept=".json,application/json"
                onChange={handleRestoreFileChange}
                className="hidden"
                aria-label="Restore backup file"
              />
              <button
                type="button"
                onClick={() => setShowChangePassword(true)}
                className="btn-wave inline-flex items-center gap-1 rounded-[20px] bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 px-3 py-1.5 text-xs font-extrabold italic text-white shadow-sm hover:opacity-95 whitespace-nowrap"
              >
                <KeyRound className="h-3.5 w-3.5" />
                Change Password
              </button>
              <button
                type="button"
                onClick={() => setView('home')}
                className="btn-wave rounded-[20px] bg-gradient-to-r from-pink-500 via-purple-600 to-indigo-600 px-3 py-1.5 text-xs font-extrabold italic text-white shadow-sm hover:opacity-95 whitespace-nowrap"
              >
                Home
              </button>
              <button
                type="button"
                onClick={handleTeacherLogout}
                className="btn-wave inline-flex items-center gap-1 rounded-[20px] bg-gradient-to-r from-orange-500 via-red-500 to-rose-600 px-3 py-1.5 text-xs font-extrabold italic text-white shadow-sm hover:opacity-95 whitespace-nowrap"
              >
                <LogOut className="h-3.5 w-3.5" />
                Logout
              </button>
            </div>
          </div>
        </div>

        {backupToast && (
          <div
            role="status"
            className={`fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl border px-4 py-3 text-xs font-extrabold text-white shadow-xl print:hidden ${
              backupToast.ok
                ? 'border-emerald-300 bg-[#0D5C3A]'
                : 'border-rose-300 bg-rose-700'
            }`}
          >
            <Check className="h-4 w-4 shrink-0" />
            <span>{backupToast.text}</span>
          </div>
        )}

        <FinalResultsApp />

        {showChangePassword && (
          <TeacherChangePasswordModal
            onClose={() => setShowChangePassword(false)}
          />
        )}
        <OfflineBanner />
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
                className="btn-wave group flex flex-col justify-between gap-4 rounded-[20px] border-2 border-[#D4AF37] bg-gradient-to-r from-orange-500 via-pink-500 to-purple-600 p-6 text-left text-white shadow-lg transition-all hover:opacity-95 sm:p-7"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="inline-flex items-center gap-1.5 text-xs font-extrabold italic text-[#FFE082]">
                    <Search className="h-3.5 w-3.5" />
                    Free · No Password
                  </div>
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/20 backdrop-blur-xs">
                    <GraduationCap className="h-7 w-7 text-white" />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <div className="font-display text-2xl font-black italic tracking-tight text-white sm:text-3xl">
                    Student (Free)
                  </div>
                  <p className="text-xs font-bold italic leading-relaxed text-white/95 sm:text-sm">
                    Select Class (6th to F.Sc) and Section, enter your Name or Roll No, and view your Result (View Only).
                  </p>
                </div>
              </button>

              {/* Option 2: Teacher Login — Password Wala */}
              <button
                type="button"
                onClick={handleOpenTeacherLogin}
                className="btn-wave group flex flex-col justify-between gap-4 rounded-[20px] border-2 border-[#D4AF37] bg-gradient-to-r from-pink-600 via-purple-600 to-blue-600 p-6 text-left text-white shadow-lg transition-all hover:opacity-95 sm:p-7"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="inline-flex items-center gap-1.5 text-xs font-extrabold italic text-[#FFE082]">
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
                  <div className="font-display text-2xl font-black italic tracking-tight text-white sm:text-3xl">
                    Teacher Login
                  </div>
                  <p className="text-xs font-bold italic leading-relaxed text-white/95 sm:text-sm">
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
      <OfflineBanner />
    </div>
  );
}

export default App;
