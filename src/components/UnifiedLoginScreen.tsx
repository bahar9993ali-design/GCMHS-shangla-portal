import { useState } from 'react';
import {
  AlertCircle,
  Eye,
  EyeOff,
  GraduationCap,
  KeyRound,
  Lock,
  ShieldCheck,
} from 'lucide-react';
import campusImage from '../assets/images/gcmhs_campus_banner_1797712872180.jpg';
import {
  SCHOOL_FULL_NAME,
  SCHOOL_LOCATION,
  SCHOOL_SHORT_NAME,
  verifyStudentPassword,
  verifyTeacherPassword,
} from '../utils/schoolPortalStore';
import { SchoolLogo } from './SchoolLogo';

export type LoginRole = 'student' | 'teacher';

interface UnifiedLoginScreenProps {
  onLoginSuccess: (role: LoginRole) => void;
}

export function UnifiedLoginScreen({ onLoginSuccess }: UnifiedLoginScreenProps) {
  const [selectedRole, setSelectedRole] = useState<LoginRole | null>(null);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [campusFailed, setCampusFailed] = useState(false);

  const handleSelectRole = (role: LoginRole) => {
    setSelectedRole(role);
    setPassword('');
    setShowPassword(false);
    setError('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRole) return;
    setError('');

    const clean = password.trim();
    if (!clean) {
      setError('Please enter your password to continue.');
      return;
    }

    if (selectedRole === 'student') {
      if (!verifyStudentPassword(clean)) {
        setError('Incorrect Student password. Access denied.');
        return;
      }
      onLoginSuccess('student');
    } else {
      if (!verifyTeacherPassword(clean)) {
        setError('Incorrect Teacher password. Access denied.');
        return;
      }
      onLoginSuccess('teacher');
    }
  };

  const isTeacher = selectedRole === 'teacher';

  return (
    <div className="min-h-screen bg-[#F4F7F5] lg:grid lg:grid-cols-12 lg:items-stretch">
      {/* Left Campus Visual Column — Preserves Original GCMHS Design */}
      <div className="relative hidden overflow-hidden bg-[#083B25] lg:col-span-6 lg:flex lg:flex-col lg:justify-between xl:col-span-7">
        {!campusFailed && (
          <img
            src={campusImage}
            alt="Government Centennial Model High School Shangla Campus"
            referrerPolicy="no-referrer"
            onError={() => setCampusFailed(true)}
            className="absolute inset-0 h-full w-full object-cover"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[#062B1B]/95 via-[#083B25]/70 to-[#062B1B]/60" />

        <div className="relative z-10 p-10 xl:p-12">
          <div className="flex items-center gap-3.5 text-white">
            <SchoolLogo
              sizeClass="h-14 w-14 shadow-md ring-2 ring-white/40"
              alt="GCMHS Shangla Emblem"
            />
            <div>
              <div className="font-display text-sm font-semibold tracking-wide text-white/95">
                {SCHOOL_SHORT_NAME} Portal
              </div>
              <div className="text-xs text-white/80">{SCHOOL_LOCATION}</div>
            </div>
          </div>
        </div>

        <div className="relative z-10 p-10 xl:p-12">
          <h1 className="max-w-xl font-display text-3xl font-bold leading-tight text-white [text-wrap:balance] xl:text-4xl">
            {SCHOOL_FULL_NAME}
          </h1>
          <p className="mt-4 max-w-lg text-sm leading-relaxed text-white/85 xl:text-base">
            Official school portal for Classes 6th through 10th (Sections A, B, C).
            Students view official result cards while Teachers manage results, daily
            attendance, and instant WhatsApp absent parent notices.
          </p>

          <div className="mt-8 grid max-w-lg grid-cols-3 gap-6 border-t border-white/20 pt-6 text-white">
            <div>
              <div className="font-mono text-2xl font-semibold tabular-nums">1,650</div>
              <div className="mt-0.5 text-xs text-white/75">Total Students</div>
            </div>
            <div>
              <div className="font-mono text-2xl font-semibold tabular-nums">15</div>
              <div className="mt-0.5 text-xs text-white/75">Sections (A, B, C)</div>
            </div>
            <div>
              <div className="font-mono text-2xl font-semibold tabular-nums">6th–10th</div>
              <div className="mt-0.5 text-xs text-white/75">Classes</div>
            </div>
          </div>
        </div>
      </div>

      {/* Right Login Column */}
      <div className="flex min-h-screen flex-col justify-center px-6 py-10 sm:px-10 lg:col-span-6 lg:px-12 xl:col-span-5 xl:px-16">
        <div className="mx-auto w-full max-w-md">
          <div className="overflow-hidden rounded-2xl border border-[#DCE4DF] bg-white shadow-xs">
            <div
              className={`h-1.5 w-full ${
                isTeacher
                  ? 'bg-gradient-to-r from-[#5C2233] via-[#5C2233] to-[#B5841A]'
                  : 'bg-gradient-to-r from-[#0D5C3A] via-[#0D5C3A] to-[#C9A23F]'
              }`}
            />

            <div className="p-7 sm:p-9">
              <div className="flex flex-col items-center text-center">
                <SchoolLogo
                  sizeClass="h-24 w-24 shadow-sm sm:h-28 sm:w-28"
                  alt="Government Centennial Model High School Shangla Main Logo"
                />
                <h2 className="mt-4 font-display text-2xl font-bold text-[#0D5C3A]">
                  {SCHOOL_SHORT_NAME} Portal
                </h2>
                <p className="mt-1 text-xs font-medium text-[#52635A]">{SCHOOL_LOCATION}</p>
              </div>

              {/* Two Clear Separate Login Buttons */}
              <div className="mt-7 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => handleSelectRole('student')}
                  className={`flex flex-col items-center justify-center gap-2 rounded-xl border-2 px-4 py-4 text-center transition-all ${
                    selectedRole === 'student'
                      ? 'border-[#0D5C3A] bg-[#ECF7F1] text-[#09432A] shadow-xs'
                      : 'border-[#DCE4DF] bg-[#F8FAF9] text-[#111C16] hover:border-[#0D5C3A]/60 hover:bg-[#ECF7F1]/60'
                  }`}
                >
                  <div
                    className={`flex h-10 w-10 items-center justify-center rounded-full ${
                      selectedRole === 'student'
                        ? 'bg-[#0D5C3A] text-white'
                        : 'bg-white text-[#0D5C3A] ring-1 ring-[#DCE4DF]'
                    }`}
                  >
                    <GraduationCap className="h-5 w-5" />
                  </div>
                  <span className="font-display text-xs font-bold tracking-wide">
                    STUDENT LOGIN
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => handleSelectRole('teacher')}
                  className={`flex flex-col items-center justify-center gap-2 rounded-xl border-2 px-4 py-4 text-center transition-all ${
                    selectedRole === 'teacher'
                      ? 'border-[#5C2233] bg-[#FAF2F4] text-[#441825] shadow-xs'
                      : 'border-[#DCE4DF] bg-[#F8FAF9] text-[#111C16] hover:border-[#5C2233]/60 hover:bg-[#FAF2F4]/60'
                  }`}
                >
                  <div
                    className={`flex h-10 w-10 items-center justify-center rounded-full ${
                      selectedRole === 'teacher'
                        ? 'bg-[#5C2233] text-white'
                        : 'bg-white text-[#5C2233] ring-1 ring-[#DCE4DF]'
                    }`}
                  >
                    <Lock className="h-5 w-5" />
                  </div>
                  <span className="font-display text-xs font-bold tracking-wide">
                    TEACHER LOGIN
                  </span>
                </button>
              </div>

              {selectedRole ? (
                <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                  <div
                    className={`rounded-lg border px-3.5 py-2.5 text-xs ${
                      isTeacher
                        ? 'border-[#E3CBD2] bg-[#FAF2F4] text-[#441825]'
                        : 'border-[#C0DFCE] bg-[#ECF7F1] text-[#09432A]'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 font-semibold">
                      <ShieldCheck className="h-4 w-4 shrink-0" />
                      {isTeacher
                        ? 'Private Teacher Room Login'
                        : 'Student Result Portal Login (View Only)'}
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="portal-login-password"
                      className="mb-1.5 block text-xs font-semibold text-[#111C16]"
                    >
                      {isTeacher ? 'Teacher Password' : 'Student Password'}
                    </label>
                    <div className="relative">
                      <KeyRound className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7A8C82]" />
                      <input
                        id="portal-login-password"
                        type={showPassword ? 'text' : 'password'}
                        value={password}
                        onChange={(e) => {
                          setPassword(e.target.value);
                          setError('');
                        }}
                        placeholder={
                          isTeacher ? 'Enter Teacher Login Password' : 'Enter Student Login Password'
                        }
                        autoComplete="current-password"
                        autoFocus
                        className={`h-11 w-full rounded-lg border border-[#DCE4DF] bg-white pl-10 pr-10 font-mono text-sm tracking-wider text-[#111C16] placeholder:font-sans placeholder:tracking-normal placeholder:text-[#7A8C82] focus:outline-none ${
                          isTeacher ? 'focus:border-[#5C2233]' : 'focus:border-[#0D5C3A]'
                        }`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        className="absolute right-2.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-[#52635A] hover:bg-[#F4F7F5]"
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>

                  {error && (
                    <div
                      role="alert"
                      className="flex items-start gap-2 rounded-lg border border-[#F1C9C9] bg-[#FDF2F2] px-3.5 py-2.5 text-xs font-medium text-[#991B1B]"
                    >
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                      <span>{error}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    className={`flex h-11 w-full items-center justify-center rounded-lg px-5 text-sm font-semibold text-white transition-colors ${
                      isTeacher
                        ? 'bg-[#5C2233] hover:bg-[#441825]'
                        : 'bg-[#0D5C3A] hover:bg-[#0B4D30]'
                    }`}
                  >
                    {isTeacher ? 'LOGIN TO TEACHER ROOM' : 'LOGIN AS STUDENT'}
                  </button>
                </form>
              ) : (
                <div className="mt-6 rounded-xl border border-dashed border-[#C5D4CB] bg-[#F8FAF9] px-4 py-5 text-center text-xs text-[#52635A]">
                  Please select <strong>STUDENT LOGIN</strong> or <strong>TEACHER LOGIN</strong>{' '}
                  above and enter your password.
                </div>
              )}
            </div>
          </div>

          <p className="mt-5 text-center text-xs text-[#52635A]">
            Students have View-Only Result access. Editing is strictly restricted to Teacher Room.
          </p>
        </div>
      </div>
    </div>
  );
}
