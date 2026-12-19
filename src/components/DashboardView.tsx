import { ArrowRight, BookOpen, Clock, MessageSquare, ShieldCheck, Users } from 'lucide-react';
import type {
  AttendanceSummary,
  BroadcastLog,
  ClassLevel,
  LoginHistoryEntry,
  OnlineSessionInfo,
  SectionSummary,
  StaffMember,
} from '../../shared/types';
import { CLASS_THEMES, TEACHER_ROOM_THEME } from '../utils/classThemes';
import { formatPakistanTime, formatReadableDate } from '../utils/whatsapp';
import { SchoolLogo } from './SchoolLogo';

const CLASS_ORDER: ClassLevel[] = ['6th', '7th', '8th', '9th', '10th'];

interface DashboardViewProps {
  currentStaff: StaffMember;
  summary: AttendanceSummary;
  onlineUsers: OnlineSessionInfo[];
  loginHistory: LoginHistoryEntry[];
  sections: SectionSummary[];
  broadcastLogs: BroadcastLog[];
  onOpenSection: (sectionId: string) => void;
  onOpenClassLevel: (level: ClassLevel) => void;
  onNavigateTab: (tab: 'classes' | 'teacher-room' | 'settings') => void;
}

export function DashboardView({
  currentStaff,
  summary,
  onlineUsers,
  loginHistory,
  sections,
  broadcastLogs,
  onOpenSection,
  onOpenClassLevel,
  onNavigateTab,
}: DashboardViewProps) {
  return (
    <div className="space-y-8">
      {/* Header Welcome Strip */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#DCE4DF] pb-5">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#111C16] sm:text-3xl">
            School Dashboard
          </h1>
          <p className="mt-1 text-sm text-[#52635A]">
            {formatReadableDate(summary.date)} · Welcome, {currentStaff.name} ({currentStaff.designation})
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => onNavigateTab('classes')}
            className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg bg-[#0D5C3A] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0B4D30]"
          >
            Open Classes (6th–10th)
            <ArrowRight className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => onNavigateTab('teacher-room')}
            className={`inline-flex items-center gap-2 whitespace-nowrap rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors ${TEACHER_ROOM_THEME.primaryBtn}`}
          >
            <MessageSquare className="h-4 w-4" />
            Teacher Room
          </button>
          <button
            type="button"
            onClick={() => onNavigateTab('settings')}
            className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg border border-[#DCE4DF] bg-white px-4 py-2.5 text-sm font-medium text-[#111C16] transition-colors hover:bg-[#F1F7F4]"
          >
            <ShieldCheck className="h-4 w-4 text-[#0D5C3A]" />
            Security & Password
          </button>
        </div>
      </div>

      {/* Core KPIs Row — No Present / Absent counts */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-[#DCE4DF] bg-white p-5">
          <div className="text-xs font-medium text-[#52635A]">Total Students</div>
          <div className="mt-2 font-mono text-3xl font-semibold tabular-nums text-[#111C16]">
            {summary.totalStudents.toLocaleString()}
          </div>
          <div className="mt-1 text-xs text-[#52635A]">15 sections × 110 capacity</div>
        </div>

        <div className="rounded-xl border border-[#DCE4DF] bg-white p-5">
          <div className="text-xs font-medium text-[#52635A]">Total Teachers</div>
          <div className="mt-2 font-mono text-3xl font-semibold tabular-nums text-[#111C16]">
            {summary.totalTeachers}
          </div>
          <div className="mt-1 text-xs text-[#52635A]">Plus 1 Admin (Shahid)</div>
        </div>

        <div className="rounded-xl border border-[#C8DBD0] bg-[#F1F7F4] p-5">
          <div className="text-xs font-medium text-[#0B4D30]">Who is Online Now</div>
          <div className="mt-2 font-mono text-3xl font-semibold tabular-nums text-[#0D5C3A]">
            {onlineUsers.length}
          </div>
          <div className="mt-1 truncate text-xs text-[#111C16]">
            {onlineUsers.length > 0
              ? onlineUsers.map((u) => u.name).join(', ')
              : 'No active sessions'}
          </div>
        </div>
      </div>

      {/* Main Content Split */}
      <div className="grid gap-8 lg:grid-cols-12">
        {/* Left: Sequence-wise Classes Table with Unique Theme Per Class */}
        <div className="lg:col-span-8">
          <div className="mb-3 flex items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#111C16]">
                Classes Sequence (6th to 10th)
              </h2>
              <p className="text-xs text-[#52635A]">
                Each class now has its own distinct professional color theme. Click any section to open its register.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('classes')}
              className="whitespace-nowrap text-xs font-semibold text-[#0D5C3A] hover:underline"
            >
              View full directory
            </button>
          </div>

          <div className="overflow-hidden rounded-xl border border-[#DCE4DF] bg-white">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[#DCE4DF] bg-[#F8FAF9] text-xs font-semibold text-[#52635A]">
                    <th className="px-4 py-3">Class & Theme</th>
                    <th className="px-4 py-3">Section A</th>
                    <th className="px-4 py-3">Section B</th>
                    <th className="px-4 py-3">Section C</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEF2EF]">
                  {CLASS_ORDER.map((level) => {
                    const theme = CLASS_THEMES[level];
                    const rowSections = sections
                      .filter((s) => s.classLevel === level)
                      .sort((a, b) => a.sectionLetter.localeCompare(b.sectionLetter));

                    return (
                      <tr key={level} className={theme.rowHover}>
                        <td className="px-4 py-3.5 align-top">
                          <button
                            type="button"
                            onClick={() => onOpenClassLevel(level)}
                            className="group text-left"
                          >
                            <div className={`flex items-center gap-2 font-display font-bold ${theme.titleText}`}>
                              <span
                                className="inline-block h-2.5 w-2.5 shrink-0 rounded-full"
                                style={{ backgroundColor: theme.accentHex }}
                              />
                              <BookOpen className={`h-4 w-4 ${theme.iconColor}`} />
                              <span className="group-hover:underline">Class {level}</span>
                            </div>
                            <div className={`mt-1 text-[11px] font-medium ${theme.mutedText}`}>
                              {theme.label}
                            </div>
                            <div className="mt-0.5 text-xs text-[#52635A] tabular-nums">
                              {rowSections.reduce((sum, s) => sum + s.studentCount, 0)} students
                            </div>
                          </button>
                        </td>
                        {rowSections.map((sec) => (
                          <td key={sec.id} className="px-3 py-2.5 align-top">
                            <button
                              type="button"
                              onClick={() => onOpenSection(sec.id)}
                              className={`w-full overflow-hidden rounded-lg border bg-white text-left transition-colors ${theme.cardBorder} ${theme.cardHoverBorder}`}
                            >
                              <div className={`h-1 w-full ${theme.topBarClass}`} />
                              <div className="p-2.5">
                                <div className="flex items-center justify-between gap-2">
                                  <span className={`text-xs font-bold ${theme.titleText}`}>
                                    {sec.classLevel} - {sec.sectionLetter}
                                  </span>
                                  <span className={`font-mono text-[11px] font-semibold tabular-nums ${theme.iconColor}`}>
                                    {sec.studentCount}
                                  </span>
                                </div>
                                <div className="mt-1 truncate text-xs text-[#52635A]">
                                  {sec.subject || 'Subject: —'}
                                </div>
                                <div className="mt-0.5 truncate text-[11px] text-[#7A8C82]">
                                  {sec.teacherName || 'Teacher: —'}
                                </div>
                              </div>
                            </button>
                          </td>
                        ))}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Right: Active Staff Online + Recent Login Activity + Recent Class Letters */}
        <div className="space-y-6 lg:col-span-4">
          <div className="rounded-xl border border-[#DCE4DF] bg-white p-5">
            <div className="flex items-center justify-between gap-2 border-b border-[#EEF2EF] pb-3">
              <h2 className="font-display text-base font-semibold text-[#111C16]">
                Online Faculty
              </h2>
              <span className="font-mono text-xs tabular-nums text-[#0D5C3A]">
                {onlineUsers.length} active
              </span>
            </div>
            <div className="mt-3 divide-y divide-[#EEF2EF]">
              {onlineUsers.map((user) => (
                <div key={user.sessionId} className="flex items-center justify-between gap-3 py-2.5">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <SchoolLogo sizeClass="h-8 w-8" alt="GCMHS Emblem" />
                    <div className="min-w-0">
                      <div className="truncate text-sm font-medium text-[#111C16]">
                        {user.name}
                      </div>
                      <div className="text-xs text-[#52635A]">
                        {user.role === 'principal' ? 'Admin (Shahid)' : 'Faculty Teacher'}
                      </div>
                    </div>
                  </div>
                  <div className="shrink-0 font-mono text-xs tabular-nums text-[#0D5C3A]">
                    {formatPakistanTime(user.loginAtIso) || user.loginTimeDisplay} PKT
                  </div>
                </div>
              ))}
              {onlineUsers.length === 0 && (
                <div className="py-4 text-sm text-[#52635A]">No active users logged in.</div>
              )}
            </div>
          </div>

          <div className="rounded-xl border border-[#DCE4DF] bg-white p-5">
            <div className="flex items-center justify-between gap-2 border-b border-[#EEF2EF] pb-3">
              <h2 className="font-display text-base font-semibold text-[#111C16]">
                Recent Login Activity
              </h2>
              <Clock className="h-4 w-4 text-[#0D5C3A]" />
            </div>
            {loginHistory.length === 0 ? (
              <p className="mt-3 text-sm text-[#52635A]">
                Login entries will appear here automatically.
              </p>
            ) : (
              <div className="mt-3 divide-y divide-[#EEF2EF]">
                {loginHistory.slice(0, 5).map((entry) => (
                  <div key={entry.id} className="flex items-center justify-between gap-2 py-2 text-xs">
                    <div className="min-w-0">
                      <div className="truncate font-semibold text-[#111C16]">{entry.name}</div>
                      <div className="text-[11px] text-[#52635A]">
                        {entry.role === 'principal' ? 'Admin (Password)' : entry.authMethod === 'password' ? 'Teacher (Password)' : 'Teacher (Name Only)'}
                      </div>
                    </div>
                    <div className="shrink-0 text-right font-mono text-[11px] tabular-nums text-[#52635A]">
                      <div>{formatPakistanTime(entry.loginAtIso) || entry.loginTimeDisplay} PKT</div>
                      <div className="text-[#7A8C82]">{entry.loginDateDisplay}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-xl border border-[#DCE4DF] bg-white p-5">
            <div className="flex items-center justify-between gap-2 border-b border-[#EEF2EF] pb-3">
              <h2 className="font-display text-base font-semibold text-[#111C16]">
                Recent Class Letters
              </h2>
              <Users className="h-4 w-4 text-[#52635A]" />
            </div>
            {broadcastLogs.length === 0 ? (
              <p className="mt-3 text-sm text-[#52635A]">
                No class WhatsApp letters sent yet. Open any class section to write and send a formal letter.
              </p>
            ) : (
              <div className="mt-3 divide-y divide-[#EEF2EF]">
                {broadcastLogs.slice(0, 4).map((log) => (
                  <div key={log.id} className="py-2.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-[#111C16]">
                        {log.classLabel}{log.subject ? ` · ${log.subject}` : ''}
                      </span>
                      <span className="font-mono tabular-nums text-[#52635A]">
                        {log.recipientCount} sent
                      </span>
                    </div>
                    <p className="mt-1 line-clamp-2 text-xs text-[#52635A]">{log.shortLine}</p>
                    <div className="mt-1 text-[11px] text-[#7A8C82]">
                      Sent by {log.teacherName}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
