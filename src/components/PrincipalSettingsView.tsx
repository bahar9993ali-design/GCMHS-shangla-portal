import { useState } from 'react';
import {
  Check,
  Clock,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  LogOut,
  Save,
  ShieldCheck,
  User,
} from 'lucide-react';
import type { LoginHistoryEntry, SectionSummary, StaffMember } from '../../shared/types';
import { apiFetch } from '../utils/api';
import { formatPakistanTime, formatPhoneDisplay, formatReadableDate } from '../utils/whatsapp';
import { SchoolLogo } from './SchoolLogo';

interface PrincipalSettingsViewProps {
  currentStaff: StaffMember;
  staff: StaffMember[];
  sections: SectionSummary[];
  passwordUpdatedAt: string;
  requirePasswordForTeachers: boolean;
  loginHistory: LoginHistoryEntry[];
  onDataChanged: () => void;
  onLogout: () => void;
  onCurrentStaffUpdated: (updated: StaffMember) => void;
}

export function PrincipalSettingsView({
  currentStaff,
  staff,
  sections,
  passwordUpdatedAt,
  requirePasswordForTeachers,
  loginHistory,
  onDataChanged,
  onLogout,
  onCurrentStaffUpdated,
}: PrincipalSettingsViewProps) {
  const isAdmin = currentStaff.id === 'principal-1' && currentStaff.role === 'principal';

  const [selectedStaffId, setSelectedStaffId] = useState(currentStaff.id);
  const targetMember =
    (isAdmin ? staff.find((s) => s.id === selectedStaffId) : currentStaff) ||
    currentStaff;

  const [name, setName] = useState(targetMember.name);
  const [fullName, setFullName] = useState(targetMember.fullName);
  const [subject, setSubject] = useState(targetMember.subject);
  const [phone, setPhone] = useState(targetMember.phone);
  const [email, setEmail] = useState(targetMember.email);
  const [designation, setDesignation] = useState(targetMember.designation);
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [togglingSecurity, setTogglingSecurity] = useState(false);

  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const handleSwitchMember = (id: string) => {
    setSelectedStaffId(id);
    const m = staff.find((s) => s.id === id);
    if (m) {
      setName(m.name);
      setFullName(m.fullName);
      setSubject(m.subject);
      setPhone(m.phone);
      setEmail(m.email);
      setDesignation(m.designation);
    }
    setError('');
    setNotice('');
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    setError('');
    setNotice('');
    try {
      const res = await apiFetch<{ ok: boolean; staff: StaffMember }>(
        `/api/staff/${encodeURIComponent(targetMember.id)}`,
        {
          method: 'PUT',
          body: JSON.stringify({
            name: name.trim(),
            fullName: fullName.trim(),
            subject: subject.trim(),
            phone: phone.trim(),
            email: email.trim(),
            designation: isAdmin ? designation.trim() : undefined,
          }),
        },
      );
      if (res.staff.id === currentStaff.id) {
        onCurrentStaffUpdated(res.staff);
      }
      onDataChanged();
      setNotice(`Profile saved for ${res.staff.name || 'faculty slot'}.`);
      setTimeout(() => setNotice(''), 3000);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSavingProfile(false);
    }
  };

  const handleToggleSecurityMode = async () => {
    setTogglingSecurity(true);
    setError('');
    setNotice('');
    try {
      const res = await apiFetch<{ ok: boolean; message: string }>('/api/auth/security-mode', {
        method: 'POST',
        body: JSON.stringify({
          requirePasswordForTeachers: !requirePasswordForTeachers,
        }),
      });
      setNotice(res.message);
      onDataChanged();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setTogglingSecurity(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');

    if (newPassword.trim() !== confirmPassword.trim()) {
      setError('New password and confirmation do not match.');
      return;
    }
    if (newPassword.trim().length < 4) {
      setError('New password must be at least 4 characters long.');
      return;
    }

    setSavingPassword(true);
    try {
      const res = await apiFetch<{ ok: boolean; message: string }>(
        '/api/auth/password',
        {
          method: 'POST',
          body: JSON.stringify({
            currentPassword: currentPassword.trim(),
            newPassword: newPassword.trim(),
          }),
        },
      );
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setNotice(res.message);
      onDataChanged();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-[#DCE4DF] pb-5">
        <h1 className="font-display text-2xl font-bold text-[#111C16]">
          Security, Password & Login Activity
        </h1>
        <p className="mt-1 text-sm text-[#52635A]">
          Change the portal password after login, view login history in Pakistan Time (PKT), and update your profile.
        </p>
      </div>

      {error && (
        <div className="rounded-lg border border-[#F1C9C9] bg-[#FDF2F2] px-4 py-2.5 text-sm text-[#991B1B]">
          {error}
        </div>
      )}
      {notice && (
        <div className="flex items-center gap-2 rounded-lg border border-[#C8DBD0] bg-[#E6F2EC] px-4 py-2.5 text-sm font-medium text-[#0B4D30]">
          <Check className="h-4 w-4 shrink-0" />
          {notice}
        </div>
      )}

      {/* Mandatory Password Protection Banner */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#C8DBD0] bg-[#F1F7F4] p-5">
        <div className="flex items-start gap-3">
          <Lock className="mt-0.5 h-5 w-5 shrink-0 text-[#0D5C3A]" />
          <div>
            <div className="font-display text-base font-bold text-[#09432A]">
              Password Protection Active — Login Requires Password
            </div>
            <p className="mt-0.5 text-xs text-[#3A614E]">
              Every login requires the portal password. Once logged in, you can change the password below using the current password. All logins are recorded in Pakistan Time (PKT).
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#BDD6C7] bg-white px-3.5 py-2 text-xs font-semibold text-[#0D5C3A]">
          <ShieldCheck className="h-4 w-4" />
          Protected
        </span>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Password Change Card */}
        <div className="rounded-xl border border-[#DCE4DF] bg-white p-6 lg:col-span-5">
          <div className="flex items-center gap-2 border-b border-[#EEF2EF] pb-4">
            <KeyRound className="h-4 w-4 text-[#0D5C3A]" />
            <h2 className="font-display text-lg font-semibold text-[#111C16]">
              Change Portal Password
            </h2>
          </div>

          <form onSubmit={handleChangePassword} className="mt-4 space-y-3.5">
            <p className="text-xs leading-relaxed text-[#52635A]">
              Enter the current password and choose a new password to update portal access. Last updated: {formatReadableDate(passwordUpdatedAt.slice(0, 10))}.
            </p>

            <div>
              <div className="mb-1 flex items-center justify-between">
                <label className="block text-xs font-semibold text-[#111C16]">
                  Current Password
                </label>
                <button
                  type="button"
                  onClick={() => setShowPasswords((prev) => !prev)}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0D5C3A] hover:underline"
                >
                  {showPasswords ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                  {showPasswords ? 'Hide' : 'Show'}
                </button>
              </div>
              <input
                type={showPasswords ? 'text' : 'password'}
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Enter current password"
                className="h-10 w-full rounded-lg border border-[#DCE4DF] px-3 font-mono text-sm focus:border-[#0D5C3A] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#111C16]">
                New Password
              </label>
              <input
                type={showPasswords ? 'text' : 'password'}
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Enter new password (4–32 characters)"
                className="h-10 w-full rounded-lg border border-[#DCE4DF] px-3 font-mono text-sm focus:border-[#0D5C3A] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#111C16]">
                Confirm New Password
              </label>
              <input
                type={showPasswords ? 'text' : 'password'}
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter new password"
                className="h-10 w-full rounded-lg border border-[#DCE4DF] px-3 font-mono text-sm focus:border-[#0D5C3A] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={savingPassword}
              className="flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-[#0D5C3A] text-sm font-semibold text-white transition-colors hover:bg-[#0B4D30] disabled:opacity-60"
            >
              <ShieldCheck className="h-4 w-4" />
              {savingPassword ? 'Updating...' : 'Save New Password'}
            </button>
          </form>
        </div>

        {/* Profile Editor */}
        <form
          onSubmit={handleSaveProfile}
          className="rounded-xl border border-[#DCE4DF] bg-white p-6 lg:col-span-7"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EEF2EF] pb-4">
            <div className="flex items-center gap-2.5">
              <SchoolLogo sizeClass="h-8 w-8" alt="GCMHS Emblem" />
              <div className="flex items-center gap-1.5">
                <User className="h-4 w-4 text-[#0D5C3A]" />
                <h2 className="font-display text-lg font-semibold text-[#111C16]">
                  {isAdmin ? 'Edit Staff Member Profile' : 'My Profile Details'}
                </h2>
              </div>
            </div>

            {isAdmin && (
              <select
                value={selectedStaffId}
                onChange={(e) => handleSwitchMember(e.target.value)}
                aria-label="Select staff member to edit"
                className="h-9 rounded-lg border border-[#DCE4DF] bg-white px-2.5 text-xs font-semibold text-[#111C16] focus:border-[#0D5C3A] focus:outline-none"
              >
                {staff.map((s, idx) => (
                  <option key={s.id} value={s.id}>
                    {s.name || (s.role === 'principal' ? 'Shahid (Admin)' : `Teacher Slot ${idx}`)}
                    {s.subject ? ` — ${s.subject}` : ''}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#111C16]">
                Portal Display Name
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="h-10 w-full rounded-lg border border-[#DCE4DF] px-3 text-sm focus:border-[#0D5C3A] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#111C16]">
                Full Official Name
              </label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="h-10 w-full rounded-lg border border-[#DCE4DF] px-3 text-sm focus:border-[#0D5C3A] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#111C16]">
                Primary Subject
              </label>
              <input
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="h-10 w-full rounded-lg border border-[#DCE4DF] px-3 text-sm focus:border-[#0D5C3A] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#111C16]">
                WhatsApp Number
              </label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="h-10 w-full rounded-lg border border-[#DCE4DF] px-3 font-mono text-sm tabular-nums focus:border-[#0D5C3A] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#111C16]">
                Email Address
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="h-10 w-full rounded-lg border border-[#DCE4DF] px-3 text-sm focus:border-[#0D5C3A] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#111C16]">
                Designation
              </label>
              <input
                type="text"
                value={designation}
                disabled={!isAdmin || targetMember.id === 'principal-1'}
                onChange={(e) => setDesignation(e.target.value)}
                className="h-10 w-full rounded-lg border border-[#DCE4DF] px-3 text-sm focus:border-[#0D5C3A] focus:outline-none disabled:bg-[#F4F7F5] disabled:text-[#52635A]"
              />
            </div>
          </div>

          <div className="mt-5 flex items-center justify-between gap-3 border-t border-[#EEF2EF] pt-4">
            <div className="text-xs text-[#52635A]">
              Assigned:{' '}
              <strong className="font-semibold text-[#111C16]">
                {sections
                  .filter((sec) => sec.teacherId === targetMember.id)
                  .map((sec) => `${sec.classLevel}-${sec.sectionLetter}`)
                  .join(', ') || 'All Classes'}
              </strong>
            </div>
            <button
              type="submit"
              disabled={savingProfile}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0D5C3A] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#0B4D30] disabled:opacity-60"
            >
              <Save className="h-4 w-4" />
              {savingProfile ? 'Saving...' : 'Save Profile'}
            </button>
          </div>
        </form>
      </div>

      {/* Secure Login History Log — Always visible so everyone knows who logged in */}
      <div className="overflow-hidden rounded-xl border border-[#DCE4DF] bg-white">
        <div className="flex items-center justify-between border-b border-[#DCE4DF] bg-[#F8FAF9] px-5 py-4">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-[#0D5C3A]" />
            <h2 className="font-display text-base font-semibold text-[#111C16]">
              Login Activity Log (Who Logged In & When)
            </h2>
          </div>
          <span className="font-mono text-xs tabular-nums text-[#52635A]">
            {loginHistory.length} records
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[600px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#DCE4DF] bg-white text-xs font-semibold text-[#52635A]">
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Login Method</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3 text-right">Time (PKT)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEF2EF]">
              {loginHistory.map((entry) => (
                <tr key={entry.id} className="hover:bg-[#F8FAF9]">
                  <td className="px-4 py-2.5 font-semibold text-[#111C16]">{entry.name}</td>
                  <td className="px-4 py-2.5 text-xs text-[#52635A]">
                    {entry.role === 'principal' ? 'Admin (Shahid)' : 'Teacher'}
                  </td>
                  <td className="px-4 py-2.5 text-xs">
                    {entry.authMethod === 'password' ? (
                      <span className="font-semibold text-[#0D5C3A]">Password Verified</span>
                    ) : (
                      <span className="text-[#52635A]">Name Only (No Password)</span>
                    )}
                  </td>
                  <td className="px-4 py-2.5 font-mono text-xs tabular-nums text-[#52635A]">
                    {entry.loginDateDisplay}
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono text-xs tabular-nums text-[#111C16]">
                    {formatPakistanTime(entry.loginAtIso) || entry.loginTimeDisplay} PKT
                  </td>
                </tr>
              ))}
              {loginHistory.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-sm text-[#52635A]">
                    No logins recorded yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Admin Overview: Faculty Roster */}
      {isAdmin && (
        <div className="rounded-xl border border-[#DCE4DF] bg-white">
          <div className="border-b border-[#DCE4DF] px-5 py-4">
            <h2 className="font-display text-base font-semibold text-[#111C16]">
              Faculty Roster ({staff.length} Members)
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#DCE4DF] bg-[#F8FAF9] text-xs font-semibold text-[#52635A]">
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Subject</th>
                  <th className="px-4 py-3">WhatsApp</th>
                  <th className="px-4 py-3">Assigned Sections</th>
                  <th className="px-4 py-3 text-right">Edit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF2EF]">
                {staff.map((m, idx) => {
                  const assigned = sections
                    .filter((s) => s.teacherId === m.id)
                    .map((s) => `${s.classLevel}-${s.sectionLetter}`)
                    .join(', ');
                  return (
                    <tr key={m.id} className="hover:bg-[#F8FAF9]">
                      <td className="px-4 py-2.5">
                        <div className="flex items-center gap-2.5">
                          <SchoolLogo sizeClass="h-7 w-7" alt="GCMHS Emblem" />
                          <div>
                            <div className="font-semibold text-[#111C16]">
                              {m.name || (
                                <span className="font-normal italic text-[#8A9A91]">
                                  {m.role === 'principal' ? 'Shahid (Admin)' : `Teacher Slot ${idx} (Blank)`}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-2.5 text-[#52635A]">{m.subject || '—'}</td>
                      <td className="px-4 py-2.5 font-mono text-xs tabular-nums text-[#52635A]">
                        {formatPhoneDisplay(m.phone) || '—'}
                      </td>
                      <td className="px-4 py-2.5 text-xs text-[#111C16]">
                        {assigned || (m.role === 'principal' ? 'All Classes' : 'Unassigned')}
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        <button
                          type="button"
                          onClick={() => handleSwitchMember(m.id)}
                          className="text-xs font-semibold text-[#0D5C3A] hover:underline"
                        >
                          Select
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
