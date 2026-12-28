import { useState } from 'react';
import { CheckCircle2, Eye, EyeOff, KeyRound, Loader2, X } from 'lucide-react';
import { changeTeacherPassword } from '../utils/academyStore';

interface TeacherChangePasswordModalProps {
  onClose: () => void;
}

export function TeacherChangePasswordModal({
  onClose,
}: TeacherChangePasswordModalProps) {
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setError('');
    if (newPassword.trim() !== confirmPassword.trim()) {
      setError('New password and Confirm password do not match.');
      return;
    }
    setSaving(true);
    setTimeout(() => {
      const result = changeTeacherPassword(oldPassword, newPassword);
      setSaving(false);
      if (!result.ok) {
        setError(result.error || 'Could not change password. Please try again.');
        return;
      }
      setSaved(true);
      setOldPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setTimeout(() => {
        onClose();
      }, 1200);
    }, 180);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 p-2 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="change-password-title"
    >
      <div className="gcmhs-fade-in flex max-h-[90dvh] w-full max-w-md flex-col overflow-hidden rounded-[12px] border border-[#E5E7EB] bg-white shadow-xl">
        <div className="h-1.5 w-full shrink-0 bg-[#0F5132]" />

        <div className="flex items-center justify-between gap-4 border-b border-[#E5E7EB] px-6 py-4">
          <div className="flex items-center gap-4 text-left">
            <KeyRound className="h-6 w-6 text-[#0F5132]" strokeWidth={1.75} />
            <div>
              <h2
                id="change-password-title"
                className="text-lg font-bold text-[#0F5132]"
              >
                Change Password
              </h2>
              <p className="text-xs text-[#6B7280]">Teacher security settings</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="btn-wave rounded-lg p-2 text-[#6B7280] hover:bg-[#F3F4F6]"
          >
            <X className="h-6 w-6" strokeWidth={1.75} />
          </button>
        </div>

        {saved ? (
          <div className="flex flex-col items-center gap-2 p-6 text-center text-[#0F5132]">
            <CheckCircle2 className="h-8 w-8 text-[#0F5132]" strokeWidth={1.75} />
            <div className="text-base font-bold">Password Updated</div>
            <p className="text-xs text-[#6B7280]">
              Use your new password the next time you log in.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
            <div className="portal-scroll flex-1 space-y-4 overflow-y-auto px-6 py-6 text-left">
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-[#111827]">
                  Current Password
                </label>
                <input
                  type={showPasswords ? 'text' : 'password'}
                  value={oldPassword}
                  onChange={(e) => setOldPassword(e.target.value)}
                  placeholder="Enter current password"
                  className="h-11 w-full rounded-lg border border-[#D1D5DB] bg-[#F3F4F6] px-4 text-sm font-medium focus:border-[#0F5132] focus:bg-white focus:outline-none"
                  required
                />
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-semibold text-[#111827]">
                  New Password
                </label>
                <input
                  type={showPasswords ? 'text' : 'password'}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Enter new password"
                  className="h-11 w-full rounded-lg border border-[#D1D5DB] bg-[#F3F4F6] px-4 text-sm font-medium focus:border-[#0F5132] focus:bg-white focus:outline-none"
                  required
                />
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-semibold text-[#111827]">
                  Confirm New Password
                </label>
                <input
                  type={showPasswords ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter new password"
                  className="h-11 w-full rounded-lg border border-[#D1D5DB] bg-[#F3F4F6] px-4 text-sm font-medium focus:border-[#0F5132] focus:bg-white focus:outline-none"
                  required
                />
              </div>

              <button
                type="button"
                onClick={() => setShowPasswords((v) => !v)}
                className="inline-flex items-center gap-2 text-xs font-semibold text-[#0F5132] hover:underline"
              >
                {showPasswords ? (
                  <EyeOff className="h-5 w-5" strokeWidth={1.75} />
                ) : (
                  <Eye className="h-5 w-5" strokeWidth={1.75} />
                )}
                {showPasswords ? 'Hide passwords' : 'Show passwords'}
              </button>

              {error && (
                <div
                  role="alert"
                  className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-semibold text-[#991B1B]"
                >
                  {error}
                </div>
              )}
            </div>

            {/* Keyboard-aware sticky Save bar */}
            <div className="sticky-keyboard-bar flex flex-col-reverse gap-2 px-6 py-4 sm:flex-row">
              <button
                type="button"
                onClick={onClose}
                className="btn-wave inline-flex h-11 flex-1 items-center justify-center rounded-lg border border-[#E5E7EB] bg-white text-sm font-semibold text-[#111827] hover:bg-[#F3F4F6]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="btn-wave inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-lg bg-[#0F5132] text-sm font-semibold text-white hover:bg-[#0A3622]"
              >
                {saving && <Loader2 className="h-5 w-5 animate-spin" strokeWidth={1.75} />}
                {saving ? 'Saving…' : 'Save Password'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
