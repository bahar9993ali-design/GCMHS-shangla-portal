import { useRef, useState } from 'react';
import {
  BookOpen,
  Check,
  Download,
  GraduationCap,
  KeyRound,
  Loader2,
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
  const [busyAction, setBusyAction] = useState<'backup' | 'restore' | null>(null);
  const [backupToast, setBackupToast] = useState<{ text: string; ok: boolean } | null>(null);
  const restoreInputRef = useRef<HTMLInputElement | null>(null);

  const showBackupToast = (text: string, ok = true) => {
    setBackupToast({ text, ok });
    setTimeout(() => {
      setBackupToast((cur) => (cur?.text === text ? null : cur));
    }, 3600);
  };

  const handleDownloadBackup = () => {
    setBusyAction('backup');
    const res = downloadPortalBackup();
    showBackupToast(res.message, res.ok);
    setTimeout(() => setBusyAction(null), 300);
  };

  const handleRestoreFileChange = async (
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setBusyAction('restore');
    try {
      const text = await file.text();
      const res = restorePortalBackup(text);
      showBackupToast(res.message, res.ok);
    } catch {
      showBackupToast('Please sahi likhein — could not read backup file.', false);
    } finally {
      setTimeout(() => setBusyAction(null), 300);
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

  // ── 2B. TEACHER FULL ACCESS — SCHOOL PORTAL (6th–10th) ──
  if (view === 'teacher-school' && isTeacherLoggedIn) {
    return (
      <div className="min-h-dvh overflow-x-hidden bg-[#F3F4F6] text-[#111827]">
        {/* Teacher Workspace Bar — solid Deep Green #0F5132 with Gold #B9975B bottom accent */}
        <header className="border-b-2 border-[#B9975B] bg-[#0F5132] text-white print:hidden">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-2 sm:px-6">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-2 text-xs font-semibold text-[#F7F2E7] whitespace-nowrap">
                <ShieldCheck className="h-6 w-6 text-[#B9975B]" strokeWidth={1.75} />
                Teacher Mode
              </span>
              <button
                type="button"
                onClick={() => setView('teacher-school')}
                className="btn-wave inline-flex h-9 items-center gap-2 rounded-lg bg-white px-3 text-xs font-semibold text-[#0F5132] whitespace-nowrap"
              >
                <BookOpen className="h-6 w-6" strokeWidth={1.75} />
                School Portal
              </button>
              <button
                type="button"
                onClick={() => setView('teacher-academy')}
                className="btn-wave inline-flex h-9 items-center gap-2 rounded-lg border border-white/25 bg-transparent px-3 text-xs font-medium text-white hover:bg-white/10 whitespace-nowrap"
              >
                <Users className="h-6 w-6" strokeWidth={1.75} />
                Senior Classes
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleDownloadBackup}
                disabled={busyAction !== null}
                className="btn-wave inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#B9975B] bg-[#B9975B] px-3 text-xs font-semibold text-[#0A3622] hover:opacity-95 whitespace-nowrap"
              >
                {busyAction === 'backup' ? (
                  <Loader2 className="h-5 w-5 animate-spin" strokeWidth={1.75} />
                ) : (
                  <Download className="h-5 w-5" strokeWidth={1.75} />
                )}
                Backup
              </button>
              <button
                type="button"
                onClick={() => restoreInputRef.current?.click()}
                disabled={busyAction !== null}
                className="btn-wave inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#B9975B]/70 bg-transparent px-3 text-xs font-medium text-white hover:bg-white/10 whitespace-nowrap"
              >
                {busyAction === 'restore' ? (
                  <Loader2 className="h-5 w-5 animate-spin" strokeWidth={1.75} />
                ) : (
                  <Upload className="h-5 w-5" strokeWidth={1.75} />
                )}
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
                className="btn-wave inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/25 bg-transparent px-3 text-xs font-medium text-white hover:bg-white/10 whitespace-nowrap"
              >
                <KeyRound className="h-5 w-5" strokeWidth={1.75} />
                Password
              </button>
              <button
                type="button"
                onClick={() => setView('home')}
                className="btn-wave inline-flex h-9 items-center rounded-lg border border-white/25 bg-transparent px-3 text-xs font-medium text-white hover:bg-white/10 whitespace-nowrap"
              >
                Home
              </button>
              <button
                type="button"
                onClick={handleTeacherLogout}
                className="btn-wave inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/30 bg-[#0A3622] px-3 text-xs font-semibold text-white hover:bg-black/30 whitespace-nowrap"
              >
                <LogOut className="h-5 w-5" strokeWidth={1.75} />
                Logout
              </button>
            </div>
          </div>
        </header>

        {backupToast && (
          <div
            role="status"
            className={`gcmhs-fade-in fixed bottom-6 right-4 z-50 flex items-center gap-2 rounded-[12px] border px-4 py-2 text-xs font-semibold text-white shadow-lg print:hidden ${
              backupToast.ok
                ? 'border-[#B9975B] bg-[#0F5132]'
                : 'border-rose-300 bg-[#991B1B]'
            }`}
          >
            <Check className="h-5 w-5 shrink-0 text-[#B9975B]" strokeWidth={1.75} />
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

  // ── 0. HOME GATE: LEFT-ALIGNED, CLEAN, SINGLE-CONTAINER PORTAL ENTRY ──
  return (
    <div className="flex min-h-dvh flex-col justify-center overflow-x-hidden bg-[#F3F4F6] px-4 py-6 text-[#111827] sm:px-6">
      <main className="gcmhs-fade-in mx-auto w-full max-w-3xl">
        <div className="overflow-hidden rounded-[12px] border border-[#E5E7EB] bg-white shadow-sm">
          {/* Thin solid Gold + Green accent strip (no rainbow gradient) */}
          <div className="h-1.5 w-full bg-[#0F5132]" />
          <div className="h-0.5 w-full bg-[#B9975B]" />

          <div className="p-6 sm:p-6 space-y-6">
            {/* Left-aligned Brand Header with consistent 4:3, 12px radius image */}
            <div className="flex flex-col items-start gap-4 border-b border-[#E5E7EB] pb-6 sm:flex-row sm:items-center">
              <SchoolLogo
                sizeClass="w-24 sm:w-28"
                alt={ACADEMY_NAME}
              />

              <div className="space-y-1 text-left">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#B9975B]">
                  {ACADEMY_LOCATION}
                </p>
                <h1 className="text-2xl font-bold leading-tight text-[#0F5132] sm:text-3xl">
                  {ACADEMY_NAME}
                </h1>
                <p className="text-sm text-[#6B7280]">
                  Official student results, DMC, and teacher records portal.
                </p>
              </div>
            </div>

            {/* 2 Clean Access Options — flat tonal hierarchy, no nested clutter */}
            <div className="grid gap-4 sm:grid-cols-2">
              <button
                type="button"
                onClick={handleOpenStudentFreeResult}
                className="btn-wave group flex flex-col justify-between gap-4 rounded-[12px] border border-[#E5E7EB] bg-[#F3F4F6] p-6 text-left hover:border-[#0F5132] hover:bg-white"
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 text-xs font-semibold text-[#0F5132]">
                    <Search className="h-6 w-6 text-[#0F5132]" strokeWidth={1.75} />
                    Free Access
                  </span>
                  <GraduationCap
                    className="h-6 w-6 text-[#B9975B]"
                    strokeWidth={1.75}
                  />
                </div>
                <div className="space-y-2">
                  <div className="text-xl font-bold text-[#0F5132]">
                    Student Result
                  </div>
                  <p className="text-sm leading-relaxed text-[#6B7280]">
                    Select Class 6th–10th or F.Sc to view your result card and DMC (view only).
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={handleOpenTeacherLogin}
                className="btn-wave group flex flex-col justify-between gap-4 rounded-[12px] border border-[#0F5132] bg-[#0F5132] p-6 text-left text-white hover:bg-[#0A3622]"
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 text-xs font-semibold text-[#F7F2E7]">
                    <Lock className="h-6 w-6 text-[#B9975B]" strokeWidth={1.75} />
                    {isTeacherLoggedIn ? 'Signed In' : 'Password Protected'}
                  </span>
                  <ShieldCheck
                    className="h-6 w-6 text-[#B9975B]"
                    strokeWidth={1.75}
                  />
                </div>
                <div className="space-y-2">
                  <div className="text-xl font-bold text-white">
                    Teacher Login
                  </div>
                  <p className="text-sm leading-relaxed text-[#E5E7EB]">
                    Manage students, marks, attendance, letters, backups, and WhatsApp sharing.
                  </p>
                </div>
              </button>
            </div>

            <p className="border-t border-[#E5E7EB] pt-4 text-left text-xs text-[#6B7280]">
              Students can only view results and DMC. Editing, deleting, and backups require Teacher Login.
            </p>
          </div>
        </div>
      </main>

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
