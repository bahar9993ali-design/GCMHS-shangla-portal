import { useState } from 'react';
import { ArrowLeft, Eye, EyeOff, KeyRound, Lock, ShieldCheck } from 'lucide-react';
import { SCHOOL_SHORT_NAME, verifyTeacherPassword } from '../utils/resultPortalStore';
import { SchoolLogo } from './SchoolLogo';

interface TeacherLoginModalProps {
  onSuccess: () => void;
  onCancel: () => void;
}

export function TeacherLoginModal({ onSuccess, onCancel }: TeacherLoginModalProps) {
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!password.trim()) {
      setError('Please enter the Teacher Room password.');
      return;
    }
    if (!verifyTeacherPassword(password)) {
      setError('Incorrect password. Please try again.');
      return;
    }
    onSuccess();
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F4F7F5] px-4 py-10">
      <div className="w-full max-w-md rounded-2xl border border-[#DCE4DF] bg-white p-7 shadow-sm sm:p-9">
        <div className="flex flex-col items-center text-center">
          <SchoolLogo sizeClass="h-20 w-20 shadow-sm" alt="GCMHS Shangla Emblem" />
          <div className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-[#E3CBD2] bg-[#FAF2F4] px-3 py-1 text-xs font-semibold text-[#5C2233]">
            <Lock className="h-3.5 w-3.5" />
            Private Area
          </div>
          <h1 className="mt-3 font-display text-2xl font-bold text-[#111C16]">
            Teacher Room Login
          </h1>
          <p className="mt-1 text-xs text-[#52635A]">
            {SCHOOL_SHORT_NAME} — Authorized Faculty Only
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label
              htmlFor="teacher-room-password"
              className="mb-1.5 flex items-center justify-between text-xs font-semibold text-[#111C16]"
            >
              <span>Teacher Password</span>
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#0D5C3A]">
                <ShieldCheck className="h-3.5 w-3.5" />
                Protected
              </span>
            </label>
            <div className="relative">
              <KeyRound className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7A8C82]" />
              <input
                id="teacher-room-password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setError('');
                }}
                autoFocus
                autoComplete="current-password"
                placeholder="Enter Teacher Room password"
                className="h-11 w-full rounded-lg border border-[#DCE4DF] bg-white pl-10 pr-10 font-mono text-sm tracking-wider text-[#111C16] placeholder:font-sans placeholder:tracking-normal placeholder:text-[#8A9A91] focus:border-[#0D5C3A] focus:outline-none"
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
              className="rounded-lg border border-[#F1C9C9] bg-[#FDF2F2] px-3.5 py-2.5 text-xs font-medium text-[#991B1B]"
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#0D5C3A] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#0B4D30]"
          >
            <Lock className="h-4 w-4" />
            Unlock Teacher Room
          </button>

          <button
            type="button"
            onClick={onCancel}
            className="flex h-10 w-full items-center justify-center gap-1.5 rounded-lg border border-[#DCE4DF] bg-white px-4 text-xs font-semibold text-[#52635A] transition-colors hover:bg-[#F8FAF9] hover:text-[#111C16]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Public Result Page
          </button>
        </form>
      </div>
    </div>
  );
}
