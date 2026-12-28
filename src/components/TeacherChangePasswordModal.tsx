import { useState } from 'react';
import { CheckCircle2, Eye, EyeOff, KeyRound, X } from 'lucide-react';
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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (newPassword.trim() !== confirmPassword.trim()) {
      setError('New password and Confirm password do not match.');
      return;
    }
    const result = changeTeacherPassword(oldPassword, newPassword);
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
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="change-password-title"
    >
      <div className="w-full max-w-md overflow-hidden rounded-3xl border border-purple-200 bg-white shadow-2xl">
        <div className="h-2 w-full bg-gradient-to-r from-pink-500 via-purple-600 via-blue-600 to-orange-500" />
        <div className="p-6">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-purple-600 to-blue-600 text-white shadow-sm">
                <KeyRound className="h-5 w-5" />
              </div>
              <div>
                <h2
                  id="change-password-title"
                  className="heading-gradient text-xl leading-tight"
                >
                  Change Password
                </h2>
                <p className="text-xs font-medium text-[#52635A]">
                  Teacher Login Settings
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close settings"
              className="rounded-xl p-2 text-[#64756B] hover:bg-[#F2F6F3]"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {saved ? (
            <div className="mt-6 flex flex-col items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-center text-emerald-900">
              <CheckCircle2 className="h-10 w-10 text-emerald-600" />
              <div className="text-base font-extrabold">
                Password Updated Successfully!
              </div>
              <p className="text-xs font-medium text-emerald-700">
                Please use your new password the next time you sign in.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
              <div className="space-y-1">
                <label className="block text-xs font-bold text-[#183024]">
                  Current Password
                </label>
                <input
                  type={showPasswords ? 'text' : 'password'}
                  value={oldPassword}
                  onChange={(e) => setOldPassword(e.target.value)}
                  placeholder="Enter current password"
                  className="h-11 w-full rounded-xl border border-[#CBD5E1] bg-[#F8FAF9] px-3.5 text-sm font-semibold focus:border-purple-600 focus:bg-white focus:outline-none"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-bold text-[#183024]">
                  New Password
                </label>
                <input
                  type={showPasswords ? 'text' : 'password'}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Enter new password"
                  className="h-11 w-full rounded-xl border border-[#CBD5E1] bg-[#F8FAF9] px-3.5 text-sm font-semibold focus:border-purple-600 focus:bg-white focus:outline-none"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-bold text-[#183024]">
                  Confirm New Password
                </label>
                <input
                  type={showPasswords ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter new password"
                  className="h-11 w-full rounded-xl border border-[#CBD5E1] bg-[#F8FAF9] px-3.5 text-sm font-semibold focus:border-purple-600 focus:bg-white focus:outline-none"
                  required
                />
              </div>

              <button
                type="button"
                onClick={() => setShowPasswords((v) => !v)}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-purple-700 hover:underline"
              >
                {showPasswords ? (
                  <EyeOff className="h-3.5 w-3.5" />
                ) : (
                  <Eye className="h-3.5 w-3.5" />
                )}
                {showPasswords ? 'Hide Passwords' : 'Show Passwords'}
              </button>

              {error && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700">
                  {error}
                </div>
              )}

              <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row">
                <button
                  type="button"
                  onClick={onClose}
                  className="inline-flex h-11 flex-1 items-center justify-center rounded-xl border border-[#CBD5E1] bg-white text-sm font-bold text-[#334155] hover:bg-[#F2F6F3]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn-wave inline-flex h-11 flex-1 items-center justify-center rounded-xl bg-gradient-to-r from-pink-600 via-purple-600 to-blue-600 text-sm font-extrabold text-white shadow-md"
                >
                  Save New Password
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
