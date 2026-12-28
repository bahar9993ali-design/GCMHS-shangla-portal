import { useState } from 'react';
import { Eye, EyeOff, Loader2, Lock, LogIn, ShieldCheck, X } from 'lucide-react';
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
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setTimeout(() => {
      if (validateTeacherCredentials(password)) {
        setError('');
        setSubmitting(false);
        onSuccess();
      } else {
        setSubmitting(false);
        setError('Incorrect password. Please enter the correct Teacher Password.');
      }
    }, 180);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 p-2 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="teacher-login-title"
    >
      <div className="gcmhs-fade-in flex max-h-[90dvh] w-full max-w-md flex-col overflow-hidden rounded-[12px] border border-[#E5E7EB] bg-white shadow-xl">
        <div className="h-1.5 w-full shrink-0 bg-[#0F5132]" />

        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          {/* Header */}
          <div className="flex items-center justify-between gap-4 border-b border-[#E5E7EB] px-6 py-4">
            <div className="flex items-center gap-4 text-left">
              <ShieldCheck className="h-6 w-6 text-[#0F5132]" strokeWidth={1.75} />
              <div>
                <h2
                  id="teacher-login-title"
                  className="text-lg font-bold text-[#0F5132]"
                >
                  Teacher Login
                </h2>
                <p className="text-xs text-[#6B7280]">{ACADEMY_NAME}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close login modal"
              className="btn-wave rounded-lg p-2 text-[#6B7280] hover:bg-[#F3F4F6] hover:text-[#111827]"
            >
              <X className="h-6 w-6" strokeWidth={1.75} />
            </button>
          </div>

          {/* Scrollable Form Body */}
          <div className="portal-scroll flex-1 space-y-4 overflow-y-auto px-6 py-6 text-left">
            <div className="space-y-2">
              <label
                htmlFor="teacher-password"
                className="block text-sm font-semibold text-[#111827]"
              >
                Password
              </label>
              <div className="relative">
                <Lock
                  className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-[#6B7280]"
                  strokeWidth={1.75}
                />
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
                  placeholder="Enter teacher password"
                  className="h-12 w-full rounded-lg border border-[#D1D5DB] bg-[#F3F4F6] pl-10 pr-12 text-sm font-semibold text-[#111827] transition-colors focus:border-[#0F5132] focus:bg-white focus:outline-none"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-2 text-[#6B7280] hover:text-[#0F5132]"
                >
                  {showPassword ? (
                    <EyeOff className="h-5 w-5" strokeWidth={1.75} />
                  ) : (
                    <Eye className="h-5 w-5" strokeWidth={1.75} />
                  )}
                </button>
              </div>
              <p className="text-xs text-[#6B7280]">
                Students do not need a password. Use Student Result for view-only access.
              </p>
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-semibold text-[#991B1B]"
              >
                {error}
              </div>
            )}
          </div>

          {/* Keyboard-aware sticky action bar */}
          <div className="sticky-keyboard-bar flex flex-col-reverse gap-2 px-6 py-4 sm:flex-row">
            <button
              type="button"
              onClick={onClose}
              className="btn-wave inline-flex h-11 flex-1 items-center justify-center rounded-lg border border-[#E5E7EB] bg-white px-4 text-sm font-semibold text-[#111827] hover:bg-[#F3F4F6]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="btn-wave inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-lg bg-[#0F5132] px-4 text-sm font-semibold text-white hover:bg-[#0A3622]"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" strokeWidth={1.75} />
                  Signing in…
                </>
              ) : (
                <>
                  <LogIn className="h-5 w-5" strokeWidth={1.75} />
                  Login
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
