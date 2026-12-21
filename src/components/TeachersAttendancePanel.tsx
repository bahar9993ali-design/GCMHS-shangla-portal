import { useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  Check,
  Clock,
  Copy,
  Edit3,
  ExternalLink,
  MessageCircle,
  Plus,
  RotateCcw,
  Save,
  Search,
  Send,
  Trash2,
  UserCheck,
  UserX,
  Users,
  X,
} from 'lucide-react';
import {
  DEFAULT_PARENT_WHATSAPP,
  buildWhatsAppSendUrl,
  deleteFacultyContact,
  formatReadableDatePK,
  formatSingleTeacherAbsentWhatsApp,
  formatTeachersAttendanceSummaryWhatsApp,
  getFacultyContacts,
  getPrincipalSettings,
  getTeacherAttendanceMap,
  getTodayDateKey,
  markAllTeachersPresent,
  saveFacultyContact,
  savePrincipalSettings,
  setTeacherAttendance,
  subscribeSchoolPortal,
  type FacultyContact,
  type TeacherAttendanceMark,
} from '../utils/schoolPortalStore';
import { formatPhoneDisplay, normalizeDigits } from '../utils/whatsapp';
import { SchoolLogo } from './SchoolLogo';

type FilterMode = 'all' | TeacherAttendanceMark | 'unmarked';

export function TeachersAttendancePanel() {
  const [dateKey, setDateKey] = useState<string>(getTodayDateKey());
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<FilterMode>('all');
  const [dataVersion, setDataVersion] = useState(0);
  const [toast, setToast] = useState('');

  // Add / Edit Teacher Modal
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingFac, setEditingFac] = useState<FacultyContact | null>(null);
  const [facName, setFacName] = useState('');
  const [facSubject, setFacSubject] = useState('');
  const [facDesig, setFacDesig] = useState('SST');
  const [facPhone, setFacPhone] = useState('');

  useEffect(() => {
    return subscribeSchoolPortal(() => {
      setDataVersion((v) => v + 1);
    });
  }, []);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2500);
  };

  const faculty = useMemo(() => {
    void dataVersion;
    return getFacultyContacts();
  }, [dataVersion]);

  const attMap = useMemo(() => {
    void dataVersion;
    return getTeacherAttendanceMap(dateKey);
  }, [dataVersion, dateKey]);

  const principalSettings = useMemo(() => {
    void dataVersion;
    return getPrincipalSettings();
  }, [dataVersion]);

  const stats = useMemo(() => {
    let present = 0;
    let absent = 0;
    let leave = 0;
    for (const f of faculty) {
      const m = attMap[f.id];
      if (m === 'present') present++;
      else if (m === 'absent') absent++;
      else if (m === 'leave') leave++;
    }
    return {
      total: faculty.length,
      present,
      absent,
      leave,
      unmarked: Math.max(0, faculty.length - present - absent - leave),
    };
  }, [faculty, attMap]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return faculty.filter((f) => {
      const mark = attMap[f.id];
      if (statusFilter === 'present' && mark !== 'present') return false;
      if (statusFilter === 'absent' && mark !== 'absent') return false;
      if (statusFilter === 'leave' && mark !== 'leave') return false;
      if (statusFilter === 'unmarked' && mark !== undefined) return false;
      if (!q) return true;
      return (
        f.name.toLowerCase().includes(q) ||
        f.subject.toLowerCase().includes(q) ||
        f.designation.toLowerCase().includes(q)
      );
    });
  }, [faculty, attMap, searchQuery, statusFilter]);

  const openAddTeacher = () => {
    setEditingFac(null);
    setFacName('');
    setFacSubject('');
    setFacDesig('SST');
    setFacPhone('');
    setShowAddForm(true);
  };

  const openEditTeacher = (fac: FacultyContact) => {
    setEditingFac(fac);
    setFacName(fac.name);
    setFacSubject(fac.subject);
    setFacDesig(fac.designation);
    setFacPhone(fac.whatsapp);
    setShowAddForm(true);
  };

  const handleSaveTeacher = (e: React.FormEvent) => {
    e.preventDefault();
    if (!facName.trim()) return;
    saveFacultyContact({
      id: editingFac?.id,
      name: facName,
      subject: facSubject || 'General',
      designation: facDesig || 'Teacher',
      whatsapp: facPhone,
    });
    setShowAddForm(false);
    showToast(editingFac ? 'Teacher updated.' : 'New teacher added.');
  };

  const [clerkPhone, setClerkPhone] = useState(
    () => getPrincipalSettings().clerkWhatsapp || DEFAULT_PARENT_WHATSAPP,
  );
  const [copiedReport, setCopiedReport] = useState(false);

  const reportMessage = formatTeachersAttendanceSummaryWhatsApp({
    dateKey,
    senderName: principalSettings.senderName,
    faculty,
    attendanceMap: attMap,
  });

  const cleanClerkDigits = normalizeDigits(clerkPhone);
  const encodedReport = encodeURIComponent(reportMessage);
  const reportUrl = cleanClerkDigits
    ? `https://wa.me/${cleanClerkDigits}?text=${encodedReport}`
    : `https://wa.me/?text=${encodedReport}`;
  const chooseContactUrl = `https://wa.me/?text=${encodedReport}`;

  const handleSaveClerkPhone = () => {
    const cleaned = normalizeDigits(clerkPhone);
    savePrincipalSettings({ clerkWhatsapp: cleaned || DEFAULT_PARENT_WHATSAPP });
    showToast(
      `Clerk WhatsApp number saved (${formatPhoneDisplay(cleaned || DEFAULT_PARENT_WHATSAPP)}).`,
    );
  };

  const handleCopyReport = async () => {
    try {
      await navigator.clipboard.writeText(reportMessage);
      setCopiedReport(true);
      showToast('Complete teachers attendance report copied.');
      setTimeout(() => setCopiedReport(false), 2000);
    } catch {
      showToast('Could not copy automatically. Please select text manually.');
    }
  };

  return (
    <div className="space-y-5">
      {toast && (
        <div className="flex items-center gap-2 rounded-xl border border-[#C0DFCE] bg-[#ECF7F1] px-4 py-2.5 text-xs font-semibold text-[#09432A]">
          <Check className="h-4 w-4 shrink-0" />
          {toast}
        </div>
      )}

      {/* Header */}
      <div className="overflow-hidden rounded-2xl border border-[#E3CBD2] bg-white shadow-2xs">
        <div className="h-1.5 w-full bg-gradient-to-r from-[#5C2233] via-[#0D5C3A] to-[#C9A23F]" />
        <div className="flex flex-wrap items-center justify-between gap-4 bg-[#FAF2F4] px-6 py-4">
          <div className="flex items-center gap-3">
            <SchoolLogo sizeClass="h-12 w-12 shadow-xs ring-2 ring-[#C9A23F]/40" alt="GCMHS Logo" />
            <div>
              <h2 className="font-display text-xl font-bold text-[#441825]">
                Teachers Attendance Register
              </h2>
              <p className="text-xs text-[#6E4954]">
                Mark faculty Present / Absent / Leave & send WhatsApp notices directly.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-2 rounded-lg border border-[#E3CBD2] bg-white px-3 py-1.5">
              <Calendar className="h-4 w-4 text-[#5C2233]" />
              <input
                type="date"
                value={dateKey}
                onChange={(e) => setDateKey(e.target.value || getTodayDateKey())}
                className="bg-transparent font-mono text-xs font-bold text-[#111C16] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setDateKey(getTodayDateKey())}
                className="btn-wave inline-flex items-center gap-1 rounded bg-[#FAF2F4] px-2 py-0.5 text-[10px] font-bold text-[#5C2233]"
              >
                <RotateCcw className="h-3 w-3" />
                Today
              </button>
            </div>

            <button
              type="button"
              onClick={openAddTeacher}
              className="btn-wave inline-flex items-center gap-1.5 rounded-lg bg-[#5C2233] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#441825]"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Teacher
            </button>
          </div>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="card-wave rounded-xl border border-[#DCE4DF] bg-white p-4">
          <div className="text-xs font-medium text-[#52635A]">Total Teachers</div>
          <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#111C16]">
            {stats.total}
          </div>
        </div>
        <div className="card-wave rounded-xl border border-[#C0DFCE] bg-[#ECF7F1] p-4">
          <div className="text-xs font-medium text-[#09432A]">Present</div>
          <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#0D5C3A]">
            {stats.present}
          </div>
        </div>
        <div className="card-wave rounded-xl border border-[#F1C9C9] bg-[#FDF2F2] p-4">
          <div className="text-xs font-medium text-[#991B1B]">Absent</div>
          <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#991B1B]">
            {stats.absent}
          </div>
        </div>
        <div className="card-wave rounded-xl border border-[#F2CDB0] bg-[#FFF4EC] p-4">
          <div className="text-xs font-medium text-[#8F3A06]">On Leave</div>
          <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#C2520B]">
            {stats.leave}
          </div>
        </div>
      </div>

      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#DCE4DF] bg-white p-4">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7A8C82]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search teacher name, subject, or designation..."
            className="h-10 w-full rounded-lg border border-[#DCE4DF] bg-[#F8FAF9] pl-9 pr-3 text-sm focus:border-[#5C2233] focus:bg-white focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'all', label: `All (${stats.total})` },
              { id: 'present', label: `Present (${stats.present})` },
              { id: 'absent', label: `Absent (${stats.absent})` },
              { id: 'leave', label: `Leave (${stats.leave})` },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setStatusFilter(f.id)}
              className={`btn-wave rounded-lg px-3 py-1.5 text-xs font-semibold ${
                statusFilter === f.id
                  ? f.id === 'absent'
                    ? 'bg-[#DC2626] text-white'
                    : f.id === 'present'
                      ? 'bg-[#0D5C3A] text-white'
                      : f.id === 'leave'
                        ? 'bg-[#C2520B] text-white'
                        : 'bg-[#111C16] text-white'
                  : 'border border-[#DCE4DF] bg-[#F8FAF9] text-[#52635A] hover:bg-white'
              }`}
            >
              {f.label}
            </button>
          ))}

          <button
            type="button"
            onClick={() => {
              markAllTeachersPresent(dateKey);
              showToast(`All ${faculty.length} teachers marked Present for ${formatReadableDatePK(dateKey)}.`);
            }}
            className="btn-wave inline-flex items-center gap-1.5 rounded-lg border border-[#C0DFCE] bg-[#ECF7F1] px-3 py-1.5 text-xs font-bold text-[#09432A] hover:bg-[#DDF0E6]"
          >
            <UserCheck className="h-3.5 w-3.5" />
            Mark All Present
          </button>
        </div>
      </div>

      {/* Teachers Attendance Table */}
      <div className="overflow-hidden rounded-xl border border-[#DCE4DF] bg-white">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#DCE4DF] bg-[#FAF2F4] text-xs font-semibold text-[#441825]">
                <th className="px-4 py-3">#</th>
                <th className="px-4 py-3">Teacher Name</th>
                <th className="px-4 py-3">Subject & Role</th>
                <th className="px-4 py-3">WhatsApp</th>
                <th className="px-4 py-3 text-center">Attendance</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEF2EF]">
              {filtered.map((fac, idx) => {
                const status = attMap[fac.id];
                const isPresent = status === 'present';
                const isAbsent = status === 'absent';
                const isLeave = status === 'leave';
                const absentMsg = formatSingleTeacherAbsentWhatsApp({
                  teacherName: fac.name,
                  subject: fac.subject,
                  dateKey,
                  senderName: principalSettings.senderName,
                });

                return (
                  <tr
                    key={fac.id}
                    className={
                      isAbsent
                        ? 'bg-[#FEF2F2]/70'
                        : isLeave
                          ? 'bg-[#FFF7ED]/70'
                          : isPresent
                            ? 'bg-[#F0FDF4]/50'
                            : 'hover:bg-[#FAF2F4]/40'
                    }
                  >
                    <td className="px-4 py-2.5 font-mono text-xs text-[#7A8C82] tabular-nums">
                      {idx + 1}
                    </td>
                    <td className="px-4 py-2.5 font-bold text-[#111C16]">{fac.name}</td>
                    <td className="px-4 py-2.5 text-xs text-[#52635A]">
                      {fac.subject} · {fac.designation}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-xs text-[#52635A] tabular-nums">
                      {formatPhoneDisplay(fac.whatsapp) || fac.whatsapp}
                    </td>
                    <td className="px-4 py-2.5">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setTeacherAttendance(dateKey, fac.id, 'present')}
                          className={`btn-wave inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold ${
                            isPresent
                              ? 'bg-[#0D5C3A] text-white'
                              : 'border border-[#DCE4DF] bg-white text-[#52635A] hover:border-[#0D5C3A]'
                          }`}
                        >
                          <UserCheck className="h-3.5 w-3.5" />
                          Present
                        </button>
                        <button
                          type="button"
                          onClick={() => setTeacherAttendance(dateKey, fac.id, 'absent')}
                          className={`btn-wave inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold ${
                            isAbsent
                              ? 'bg-[#DC2626] text-white'
                              : 'border border-[#DCE4DF] bg-white text-[#52635A] hover:border-[#DC2626]'
                          }`}
                        >
                          <UserX className="h-3.5 w-3.5" />
                          Absent
                        </button>
                        <button
                          type="button"
                          onClick={() => setTeacherAttendance(dateKey, fac.id, 'leave')}
                          className={`btn-wave inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold ${
                            isLeave
                              ? 'bg-[#C2520B] text-white'
                              : 'border border-[#DCE4DF] bg-white text-[#52635A] hover:border-[#C2520B]'
                          }`}
                        >
                          <Clock className="h-3.5 w-3.5" />
                          Leave
                        </button>
                      </div>
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {isAbsent && (
                          <a
                            href={buildWhatsAppSendUrl(fac.whatsapp, absentMsg)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn-wave inline-flex items-center gap-1 rounded-lg bg-[#16A34A] px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-[#15803D]"
                          >
                            <MessageCircle className="h-3.5 w-3.5" />
                            WhatsApp
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => openEditTeacher(fac)}
                          className="btn-wave inline-flex items-center gap-1 rounded-lg border border-[#DCE4DF] bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#111C16] hover:bg-[#FAF2F4]"
                          title="Edit Teacher"
                        >
                          <Edit3 className="h-3 w-3" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            deleteFacultyContact(fac.id);
                            showToast(`Removed ${fac.name}.`);
                          }}
                          className="rounded-lg border border-[#F1C9C9] bg-[#FDF2F2] p-1.5 text-[#991B1B] hover:bg-[#FEE2E2]"
                          title="Delete Teacher"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Clerk WhatsApp Number + Bottom One-Click Send Report to One Person */}
      <div className="sticky bottom-3 z-20 space-y-2 rounded-2xl border border-[#C0DFCE] bg-white/95 p-3 shadow-lg backdrop-blur-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 px-1">
          <div className="text-xs font-bold text-[#14532D]">
            Send Complete Teachers Attendance to One Person (Clerk WhatsApp):
          </div>
          <div className="flex items-center gap-1.5">
            <input
              type="text"
              value={clerkPhone}
              onChange={(e) => setClerkPhone(e.target.value)}
              onBlur={() => {
                const cleaned = normalizeDigits(clerkPhone);
                if (cleaned) savePrincipalSettings({ clerkWhatsapp: cleaned });
              }}
              placeholder="Clerk WhatsApp (03xx...)"
              className="h-8 w-44 rounded-lg border border-[#C0DFCE] bg-[#F0FDF4] px-2.5 font-mono text-xs font-semibold text-[#111C16] focus:border-[#16A34A] focus:outline-none"
            />
            <button
              type="button"
              onClick={handleSaveClerkPhone}
              className="btn-wave inline-flex h-8 items-center gap-1 rounded-lg border border-[#C0DFCE] bg-[#ECF7F1] px-2.5 text-xs font-bold text-[#09432A] hover:bg-[#DDF0E6]"
            >
              <Save className="h-3.5 w-3.5" />
              Save
            </button>
          </div>
        </div>

        <a
          href={reportUrl}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => {
            const cleaned = normalizeDigits(clerkPhone);
            if (cleaned) savePrincipalSettings({ clerkWhatsapp: cleaned });
            showToast(
              `Opening WhatsApp with all ${stats.total} teachers' attendance (${stats.present}P / ${stats.absent}A / ${stats.leave}L).`,
            );
          }}
          className="btn-wave flex w-full items-center justify-center gap-3 rounded-xl bg-[#16A34A] px-6 py-3.5 text-sm font-bold text-white shadow-sm hover:bg-[#15803D] sm:text-base"
        >
          <Send className="h-5 w-5" />
          <span>
            Send All Teachers Attendance to{' '}
            {cleanClerkDigits ? formatPhoneDisplay(cleanClerkDigits) : 'Clerk'} — {stats.present}P /{' '}
            {stats.absent}A / {stats.leave}L
            {stats.unmarked > 0 ? ` / ${stats.unmarked}U` : ''}
          </span>
          <ExternalLink className="h-4 w-4" />
        </a>

        <div className="flex flex-wrap items-center justify-end gap-2 px-1">
          <button
            type="button"
            onClick={handleCopyReport}
            className="btn-wave inline-flex items-center gap-1.5 rounded-lg border border-[#86EFAC] bg-white px-3 py-1.5 text-xs font-semibold text-[#166534] hover:bg-[#DCFCE7]"
          >
            {copiedReport ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            {copiedReport ? 'Report Copied!' : 'Copy Attendance Report'}
          </button>
          <a
            href={chooseContactUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() =>
              showToast(`Opening WhatsApp contact picker with all ${stats.total} teachers' attendance.`)
            }
            className="btn-wave inline-flex items-center gap-1.5 rounded-lg bg-[#0D5C3A] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#09432A]"
          >
            <MessageCircle className="h-3.5 w-3.5" />
            Choose Any Person on WhatsApp
            <ExternalLink className="h-3 w-3" />
          </a>
        </div>
      </div>

      {/* Add / Edit Teacher Modal */}
      {showAddForm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1710]/65 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleSaveTeacher}
            className="w-full max-w-md overflow-hidden rounded-2xl border border-[#E3CBD2] bg-white shadow-2xl"
          >
            <div className="h-2 w-full bg-gradient-to-r from-[#5C2233] to-[#C9A23F]" />
            <div className="flex items-center justify-between border-b border-[#EEF2EF] bg-[#FAF2F4] px-6 py-4">
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-[#5C2233]" />
                <h3 className="font-display text-base font-bold text-[#441825]">
                  {editingFac ? 'Edit Teacher' : 'Add New Teacher'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="rounded-lg p-1 text-[#6E4954] hover:bg-white/80"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-3.5 p-6">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#111C16]">
                  Teacher Name
                </label>
                <input
                  type="text"
                  required
                  value={facName}
                  onChange={(e) => setFacName(e.target.value)}
                  placeholder="e.g. Sir Amjad Ali"
                  className="h-10 w-full rounded-lg border border-[#DCE4DF] px-3 text-sm focus:border-[#5C2233] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#111C16]">
                  Subject
                </label>
                <input
                  type="text"
                  required
                  value={facSubject}
                  onChange={(e) => setFacSubject(e.target.value)}
                  placeholder="e.g. Mathematics"
                  className="h-10 w-full rounded-lg border border-[#DCE4DF] px-3 text-sm focus:border-[#5C2233] focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#111C16]">
                    Designation
                  </label>
                  <input
                    type="text"
                    value={facDesig}
                    onChange={(e) => setFacDesig(e.target.value)}
                    placeholder="SST / CT / TT"
                    className="h-10 w-full rounded-lg border border-[#DCE4DF] px-3 text-sm focus:border-[#5C2233] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#111C16]">
                    WhatsApp Number
                  </label>
                  <input
                    type="text"
                    value={facPhone}
                    onChange={(e) => setFacPhone(e.target.value)}
                    placeholder="03xx..."
                    className="h-10 w-full rounded-lg border border-[#DCE4DF] px-3 font-mono text-sm focus:border-[#5C2233] focus:outline-none"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className="btn-wave rounded-lg border border-[#DCE4DF] px-4 py-2 text-xs font-semibold text-[#111C16] hover:bg-[#F4F7F5]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn-wave inline-flex items-center gap-1.5 rounded-lg bg-[#0D5C3A] px-5 py-2 text-xs font-bold text-white hover:bg-[#09432A]"
                >
                  <Save className="h-3.5 w-3.5" />
                  Save Teacher
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
