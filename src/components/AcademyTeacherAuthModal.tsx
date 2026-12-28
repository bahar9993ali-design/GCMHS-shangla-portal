import { useState } from 'react';
import { Eye, EyeOff, Lock, LogIn, ShieldCheck, X } from 'lucide-react';
import {
  ACADEMY_NAME,
  validateTeacherCredentials,
} from '../utils/academyStore';

interface AcademyTeacherAuthModalProps {
  onClose: () => void;
  onSuccess: () => void;
}

export function AcademyTeacherAuthModal({
  onClose,
  onSuccess,
}: AcademyTeacherAuthModalProps) {
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (validateTeacherCredentials(password)) {
      setError('');
      onSuccess();
    } else {
      setError('Incorrect password. Please enter the correct Teacher Password and try again.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="teacher-login-title"
    >
      <div className="w-full max-w-md overflow-hidden rounded-3xl border border-purple-200 bg-white shadow-2xl">
        <div className="h-2 w-full bg-gradient-to-r from-pink-500 via-purple-600 via-blue-600 to-orange-500" />

        <div className="p-6 sm:p-7">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-pink-500 via-purple-600 to-blue-600 text-white shadow-md">
                <ShieldCheck className="h-6 w-6" />
              </div>
              <div>
                <h2
                  id="teacher-login-title"
                  className="heading-gradient text-2xl leading-tight"
                >
                  Teacher Login
                </h2>
                <p className="text-xs font-medium text-[#52635A]">
                  {ACADEMY_NAME}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close login modal"
              className="rounded-xl p-2 text-[#64756B] transition-colors hover:bg-[#F2F6F3] hover:text-[#111C16]"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="teacher-password"
                className="block text-xs font-bold text-[#183024]"
              >
                Teacher Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64756B]" />
                <input
                  id="teacher-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  autoFocus
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (error) setError('');
                  }}
                  placeholder="Enter Teacher Password"
                  className="h-12 w-full rounded-xl border-2 border-[#CBD5E1] bg-[#F8FAF9] pl-10 pr-11 text-sm font-bold text-[#111C16] transition-colors focus:border-purple-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-200"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-[#64756B] hover:text-purple-700"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
              <p className="text-[11px] font-medium text-[#64756B]">
                Only Teachers can use this password to edit results, manage students, attendance, and letters.
              </p>
            </div>

            {error && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-bold text-rose-700">
                {error}
              </div>
            )}

            <div className="flex flex-col-reverse gap-2.5 pt-2 sm:flex-row">
              <button
                type="button"
                onClick={onClose}
                className="inline-flex h-11 flex-1 items-center justify-center rounded-xl border border-[#D4DFD8] bg-white px-4 text-sm font-bold text-[#334155] transition-colors hover:bg-[#F2F6F3]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn-wave inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-pink-600 via-purple-600 to-blue-600 px-4 text-sm font-extrabold text-white shadow-md hover:opacity-95"
              >
                <LogIn className="h-4 w-4" />
                Login
              </button>
            </div>
          </form>

          <p className="mt-4 text-center text-[11px] font-medium text-[#64756B]">
            Students can view their result without a password using &ldquo;Student (Free)&rdquo;.
          </p>
        </div>
      </div>
    </div>
  );
}
