import { useState } from 'react';
import { AlertCircle, Eye, EyeOff, KeyRound, ShieldCheck, User } from 'lucide-react';
import type { AuthResponse, OnlineSessionInfo } from '../../shared/types';
import { apiFetch, setStoredToken } from '../utils/api';
import { formatPakistanTime } from '../utils/whatsapp';
import { SchoolLogo } from './SchoolLogo';

import campusImage from '../assets/images/gcmhs_campus_banner_1797712872180.jpg';

interface PortalAuthScreenProps {
  schoolName: string;
  location: string;
  requirePasswordForTeachers: boolean;
  onlineUsers: OnlineSessionInfo[];
  onAuthenticated: (response: AuthResponse) => void;
  onEnterDemo?: () => void;
}

export function PortalAuthScreen({
  schoolName,
  location,
  requirePasswordForTeachers,
  onlineUsers,
  onAuthenticated,
  onEnterDemo,
}: PortalAuthScreenProps) {
  const [typedName, setTypedName] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [campusFailed, setCampusFailed] = useState(false);

  const normalizedName = typedName.trim().toLowerCase().replace(/\s+/g, ' ');
  const isAdminTyping =
    normalizedName === 'shahid' ||
    normalizedName === 'admin shahid' ||
    normalizedName === 'shahid admin' ||
    normalizedName === 'admin' ||
    normalizedName === 'principal' ||
    normalizedName === 'principal sahib' ||
    normalizedName === 'headmaster';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const cleanName = typedName.trim();
    if (!cleanName) {
      setError('Please type your name first (e.g. Amjad Sir or Shahid).');
      return;
    }
    if (!password.trim()) {
      setError('Please enter the special portal password to log in.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiFetch<AuthResponse>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({
          name: cleanName,
          password: password.trim(),
        }),
      });
      setStoredToken(res.token);
      onAuthenticated(res);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F7F5] lg:grid lg:grid-cols-12 lg:items-stretch">
      {/* Left Campus Visual Column */}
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
                GCMHS Teacher Portal
              </div>
              <div className="text-xs text-white/80">{location}</div>
            </div>
          </div>
        </div>

        <div className="relative z-10 p-10 xl:p-12">
          <h1 className="max-w-xl font-display text-3xl font-bold leading-tight text-white [text-wrap:balance] xl:text-4xl">
            {schoolName}
          </h1>
          <p className="mt-4 max-w-lg text-sm leading-relaxed text-white/85 xl:text-base">
            Unified academic portal for the Principal and 13 faculty members covering
            Classes 6th through 10th (Sections A, B, C), themed class registers,
            formal parent letters, and Teacher Room WhatsApp notices.
          </p>

          <div className="mt-8 grid max-w-lg grid-cols-3 gap-6 border-t border-white/20 pt-6 text-white">
            <div>
              <div className="font-mono text-2xl font-semibold tabular-nums">1,650</div>
              <div className="mt-0.5 text-xs text-white/75">Student capacity</div>
            </div>
            <div>
              <div className="font-mono text-2xl font-semibold tabular-nums">15</div>
              <div className="mt-0.5 text-xs text-white/75">Class sections</div>
            </div>
            <div>
              <div className="font-mono text-2xl font-semibold tabular-nums">14</div>
              <div className="mt-0.5 text-xs text-white/75">Faculty & Principal</div>
            </div>
          </div>
        </div>
      </div>

      {/* Right Simple Secure Login Form Column */}
      <div className="flex min-h-screen flex-col justify-center px-6 py-10 sm:px-10 lg:col-span-6 lg:px-12 xl:col-span-5 xl:px-16">
        <div className="mx-auto w-full max-w-md">
          <div className="rounded-2xl border border-[#DCE4DF] bg-white p-7 shadow-xs sm:p-9">
            <div className="flex flex-col items-center text-center">
              <SchoolLogo
                sizeClass="h-28 w-28 sm:h-32 sm:w-32 shadow-sm"
                alt="Government Centennial Model High School Shangla Main Logo"
              />
              <h2 className="mt-4 font-display text-2xl font-bold text-[#0D5C3A]">
                GCMHS Teacher Portal
              </h2>
              <p className="mt-1 text-xs font-medium text-[#52635A]">
                {location}
              </p>
            </div>

            {/* Active Online Notice on Login Screen */}
            {onlineUsers.length > 0 && (
              <div className="mt-5 rounded-lg border border-[#C8DBD0] bg-[#F1F7F4] px-3.5 py-2.5 text-xs text-[#0B4D30]">
                <div className="font-semibold">Currently Online (Pakistan Time)</div>
                <div className="mt-1 space-y-0.5 text-[#111C16]">
                  {onlineUsers.map((user) => (
                    <div key={user.sessionId} className="tabular-nums">
                      {user.name} is Online — Time:{' '}
                      {formatPakistanTime(user.loginAtIso) || user.loginTimeDisplay} PKT
                    </div>
                  ))}
                </div>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <label
                  htmlFor="teacher-name-input"
                  className="mb-1.5 block text-xs font-semibold text-[#111C16]"
                >
                  Your Name
                </label>
                <div className="relative">
                  <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7A8C82]" />
                  <input
                    id="teacher-name-input"
                    type="text"
                    value={typedName}
                    onChange={(e) => {
                      setTypedName(e.target.value);
                      setError('');
                    }}
                    placeholder="Type your name (e.g. Amjad Sir)"
                    autoComplete="name"
                    autoFocus
                    className="h-11 w-full rounded-lg border border-[#DCE4DF] bg-white pl-10 pr-3 text-sm font-medium text-[#111C16] placeholder:font-normal placeholder:text-[#7A8C82] focus:border-[#0D5C3A] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="portal-password"
                  className="mb-1.5 flex items-center justify-between text-xs font-semibold text-[#111C16]"
                >
                  <span>
                    {isAdminTyping ? 'Admin (Shahid) Password' : 'Special Portal Password'}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#0D5C3A]">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    Required
                  </span>
                </label>
                <div className="relative">
                  <KeyRound className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7A8C82]" />
                  <input
                    id="portal-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      setError('');
                    }}
                    placeholder="Enter special portal password"
                    autoComplete="current-password"
                    className="h-11 w-full rounded-lg border border-[#DCE4DF] bg-white pl-10 pr-10 font-mono text-sm tracking-wider text-[#111C16] placeholder:font-sans placeholder:tracking-normal placeholder:text-[#7A8C82] focus:border-[#0D5C3A] focus:outline-none"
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
                <p className="mt-1.5 text-xs text-[#52635A]">
                  Login is not allowed without the special password. You can change it after logging in.
                </p>
              </div>

              {onlineUsers.length > 0 && (
                <div className="flex items-start gap-2 rounded-lg border border-[#E5D7B8] bg-[#FDF9F0] px-3 py-2 text-xs text-[#6B4F12]">
                  <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  <span>
                    {onlineUsers.map((u) => u.name).join(', ')} currently online.
                  </span>
                </div>
              )}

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
                disabled={submitting}
                className="flex h-11 w-full items-center justify-center rounded-lg bg-[#0D5C3A] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#0B4D30] disabled:opacity-60"
              >
                {submitting ? 'Logging in...' : 'SECURE LOGIN'}
              </button>

              {onEnterDemo && (
                <button
                  type="button"
                  onClick={onEnterDemo}
                  className="flex h-10 w-full items-center justify-center rounded-lg border border-[#DCE4DF] bg-[#F8FAF9] px-5 text-xs font-semibold text-[#0D5C3A] transition-colors hover:bg-[#E6F2EC]"
                >
                  Open Demo Dashboard
                </button>
              )}
            </form>
          </div>

          <p className="mt-5 text-center text-xs text-[#52635A]">
            Students do not log in to this portal. Notices are sent directly via WhatsApp.
          </p>
          <p className="mt-1.5 text-center text-xs text-[#0D5C3A]">
            After logging in, open <strong>Change Password</strong> to update the portal password.
          </p>
        </div>
      </div>
    </div>
  );
}
