import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Edit3,
  MessageSquare,
  Save,
  Search,
  Send,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import type {
  AttendanceStatus,
  SectionDetailPayload,
  StaffMember,
  Student,
} from '../../shared/types';
import { apiFetch } from '../utils/api';
import { CLASS_THEMES } from '../utils/classThemes';
import {
  buildWhatsAppHref,
  formatAbsentParentLetter,
  formatClassLetter,
  formatPhoneDisplay,
  normalizeDigits,
} from '../utils/whatsapp';
import { WhatsAppDispatchModal } from './WhatsAppDispatchModal';
import { SchoolLogo } from './SchoolLogo';
import {
  CLASS_6_7_BANNER_URL,
  CLASS_8_SCIENCE_BANNER_URL,
  CLASS_9_10_SUCCESS_BANNER_URL,
} from './ClassesView';

function SafeBanner({ url, alt, borderClass, bgClass }: { url: string; alt: string; borderClass: string; bgClass?: string }) {
  const [failed, setFailed] = useState(false);
  if (failed) return null;
  return (
    <div className={`overflow-hidden rounded-2xl border shadow-xs ${borderClass} ${bgClass || 'bg-white'}`}>
      <img
        src={url}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="block h-auto w-full object-contain"
      />
    </div>
  );
}

interface SectionDetailViewProps {
  schoolName: string;
  sectionId: string;
  todayDate: string;
  currentStaff: StaffMember;
  allStaff: StaffMember[];
  onBack: () => void;
  onDataChanged: () => void;
}

export function SectionDetailView({
  schoolName,
  sectionId,
  todayDate,
  currentStaff,
  onBack,
  onDataChanged,
}: SectionDetailViewProps) {
  const [date, setDate] = useState(todayDate);
  const [detail, setDetail] = useState<SectionDetailPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [searchQuery, setSearchQuery] = useState('');
  const [visibleLimit, setVisibleLimit] = useState<50 | 110>(110);

  // Class Formal Letter composer (NO live preview panel — direct write/edit + WhatsApp!)
  const [letterText, setLetterText] = useState('');
  const [editingLetter, setEditingLetter] = useState(true);
  const [showLetterModal, setShowLetterModal] = useState(false);

  const [absentModalStudent, setAbsentModalStudent] = useState<Student | null>(null);

  const [editingRowId, setEditingRowId] = useState<string | null>(null);
  const [rowDraft, setRowDraft] = useState<{ name: string; fatherName: string; whatsapp: string }>({
    name: '',
    fatherName: '',
    whatsapp: '',
  });
  const [bulkEditMode, setBulkEditMode] = useState(false);
  const [bulkDrafts, setBulkDrafts] = useState<
    Record<string, { name: string; fatherName: string; whatsapp: string }>
  >({});
  const [savingRow, setSavingRow] = useState(false);
  const [savingBulk, setSavingBulk] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);

  const [editingHeader, setEditingHeader] = useState(false);
  const [headerSubject, setHeaderSubject] = useState('');
  const [headerTeacherName, setHeaderTeacherName] = useState('');
  const [headerRoom, setHeaderRoom] = useState('');
  const [headerCapacity, setHeaderCapacity] = useState('110');

  const [markingId, setMarkingId] = useState<string | null>(null);

  const loadSection = async (targetDate: string) => {
    setLoading(true);
    setError('');
    try {
      const data = await apiFetch<SectionDetailPayload>(
        `/api/sections/${encodeURIComponent(sectionId)}?date=${encodeURIComponent(targetDate)}`,
      );
      setDetail(data);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSection(date);
    setEditingRowId(null);
    setBulkEditMode(false);
  }, [sectionId, date]);

  const showToast = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(''), 2500);
  };

  const teacherName =
    detail?.section.teacherName || detail?.teacher?.name || currentStaff.name || 'Class Teacher';

  const filteredStudents = useMemo(() => {
    if (!detail) return [];
    const q = searchQuery.trim().toLowerCase();
    if (!q) return detail.section.students;
    return detail.section.students.filter(
      (st) =>
        st.name.toLowerCase().includes(q) ||
        st.fatherName.toLowerCase().includes(q) ||
        String(st.rollNo).includes(q) ||
        st.whatsapp.includes(q),
    );
  }, [detail, searchQuery]);

  const startEditRow = (student: Student) => {
    setEditingRowId(student.id);
    setRowDraft({
      name: student.name,
      fatherName: student.fatherName,
      whatsapp: student.whatsapp,
    });
  };

  const handleSaveRow = async (student: Student) => {
    if (!detail) return;
    setSavingRow(true);
    setError('');
    try {
      const res = await apiFetch<{ ok: boolean; student: Student }>(
        `/api/sections/${encodeURIComponent(detail.section.id)}/students/${encodeURIComponent(student.id)}`,
        {
          method: 'PUT',
          body: JSON.stringify({
            name: rowDraft.name.trim(),
            fatherName: rowDraft.fatherName.trim(),
            whatsapp: rowDraft.whatsapp.trim(),
          }),
        },
      );
      setDetail({
        ...detail,
        section: {
          ...detail.section,
          students: detail.section.students.map((st) =>
            st.id === res.student.id ? res.student : st,
          ),
        },
      });
      setEditingRowId(null);
      showToast(`Saved Roll #${String(res.student.rollNo).padStart(3, '0')}.`);
      onDataChanged();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSavingRow(false);
    }
  };

  const startBulkEdit = () => {
    if (!detail) return;
    const drafts: Record<string, { name: string; fatherName: string; whatsapp: string }> = {};
    for (const st of detail.section.students) {
      drafts[st.id] = {
        name: st.name,
        fatherName: st.fatherName,
        whatsapp: st.whatsapp,
      };
    }
    setBulkDrafts(drafts);
    setEditingRowId(null);
    setBulkEditMode(true);
  };

  const handleSaveBulk = async () => {
    if (!detail) return;
    setSavingBulk(true);
    setError('');
    try {
      const payload = detail.section.students.map((st) => ({
        id: st.id,
        name: (bulkDrafts[st.id]?.name ?? st.name).trim(),
        fatherName: (bulkDrafts[st.id]?.fatherName ?? st.fatherName).trim(),
        whatsapp: (bulkDrafts[st.id]?.whatsapp ?? st.whatsapp).trim(),
      }));
      const res = await apiFetch<{ ok: boolean; students: Student[] }>(
        `/api/sections/${encodeURIComponent(detail.section.id)}/students-batch`,
        {
          method: 'PUT',
          body: JSON.stringify({ students: payload }),
        },
      );
      setDetail({
        ...detail,
        section: {
          ...detail.section,
          students: res.students,
        },
      });
      setBulkEditMode(false);
      showToast(`Saved all ${res.students.length} rows in ${detail.section.id}.`);
      onDataChanged();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSavingBulk(false);
    }
  };

  const handleClearRegister = async () => {
    if (!detail) return;
    setError('');
    try {
      const res = await apiFetch<{ ok: boolean; students: Student[] }>(
        `/api/sections/${encodeURIComponent(detail.section.id)}/clear-students`,
        { method: 'POST' },
      );
      setDetail({
        ...detail,
        section: { ...detail.section, students: res.students },
        attendance: {},
      });
      setConfirmClear(false);
      setBulkEditMode(false);
      setEditingRowId(null);
      showToast(`Cleared all rows in ${detail.section.id}.`);
      onDataChanged();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handleMarkAttendance = async (student: Student, status: AttendanceStatus) => {
    if (!detail) return;
    const currentStatus = detail.attendance[student.id];
    const nextStatus: AttendanceStatus | 'clear' = currentStatus === status ? 'clear' : status;

    setMarkingId(student.id);
    setError('');

    const updatedAtt = { ...detail.attendance };
    if (nextStatus === 'clear') delete updatedAtt[student.id];
    else updatedAtt[student.id] = nextStatus;
    setDetail({ ...detail, attendance: updatedAtt });

    try {
      await apiFetch('/api/attendance', {
        method: 'POST',
        body: JSON.stringify({
          sectionId: detail.section.id,
          studentId: student.id,
          status: nextStatus,
          date,
        }),
      });
      onDataChanged();

      if (nextStatus === 'absent' && student.whatsapp) {
        setAbsentModalStudent(student);
      }
    } catch (err) {
      await loadSection(date);
      setError((err as Error).message);
    } finally {
      setMarkingId(null);
    }
  };

  const openEditHeader = () => {
    if (!detail) return;
    setHeaderSubject(detail.section.subject || '');
    setHeaderTeacherName(detail.section.teacherName ?? detail.teacher?.name ?? '');
    setHeaderRoom(detail.section.room || '');
    setHeaderCapacity(String(detail.section.students.length || 110));
    setEditingHeader(true);
  };

  const handleSaveHeader = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!detail) return;
    setError('');
    try {
      await apiFetch(`/api/sections/${encodeURIComponent(detail.section.id)}`, {
        method: 'PUT',
        body: JSON.stringify({
          subject: headerSubject.trim(),
          teacherName: headerTeacherName.trim(),
          room: headerRoom.trim(),
          capacity: Number(headerCapacity) || 110,
        }),
      });
      setEditingHeader(false);
      await loadSection(date);
      onDataChanged();
      showToast('Class section details saved.');
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handleLogBroadcast = async () => {
    if (!detail || !letterText.trim()) return;
    const formatted = formatClassLetter({
      classLevel: detail.section.classLevel,
      sectionLetter: detail.section.sectionLetter,
      subject: detail.section.subject,
      teacherName,
      shortLine: letterText.trim(),
      date,
    });
    const recipientsWithPhone = detail.section.students.filter((st) => st.whatsapp.trim());
    try {
      await apiFetch('/api/broadcasts', {
        method: 'POST',
        body: JSON.stringify({
          sectionId: detail.section.id,
          shortLine: letterText.trim(),
          formattedLetter: formatted,
          recipientCount: recipientsWithPhone.length,
        }),
      });
      onDataChanged();
    } catch {
      // non-fatal
    }
  };

  if (loading && !detail) {
    return (
      <div className="space-y-4">
        <div className="h-28 animate-pulse rounded-xl border border-[#DCE4DF] bg-white" />
        <div className="h-96 animate-pulse rounded-xl border border-[#DCE4DF] bg-white" />
      </div>
    );
  }

  if (!detail) {
    return (
      <div className="rounded-xl border border-[#F1C9C9] bg-[#FDF2F2] p-6 text-sm text-[#991B1B]">
        {error || 'Unable to load class section.'}
        <button type="button" onClick={onBack} className="ml-4 font-semibold underline">
          Back to Classes
        </button>
      </div>
    );
  }

  const theme = CLASS_THEMES[detail.section.classLevel];

  const formattedClassLetterForWhatsApp = formatClassLetter({
    classLevel: detail.section.classLevel,
    sectionLetter: detail.section.sectionLetter,
    subject: detail.section.subject,
    teacherName,
    shortLine: letterText.trim(),
    date,
  });

  const recipientsWithNumbers = detail.section.students
    .filter((st) => st.whatsapp.trim())
    .map((st) => ({
      id: st.id,
      name: st.name ? `${st.name} (Roll #${st.rollNo})` : `Roll #${st.rollNo}`,
      subtitle: st.fatherName ? `S/O ${st.fatherName}` : 'Student Contact',
      phone: st.whatsapp,
    }));

  const uniqueRecipientMap = new Map<string, (typeof recipientsWithNumbers)[number]>();
  for (const rec of recipientsWithNumbers) {
    const key = normalizeDigits(rec.phone);
    if (key && !uniqueRecipientMap.has(key)) {
      uniqueRecipientMap.set(key, rec);
    }
  }
  const uniqueRecipients = Array.from(uniqueRecipientMap.values());
  const singleDirectTarget = uniqueRecipients.length === 1 ? uniqueRecipients[0] : null;
  const canSendLetter = Boolean(letterText.trim()) && uniqueRecipients.length > 0;

  const displayedStudents = filteredStudents.slice(0, visibleLimit);

  return (
    <div className="space-y-6">
      {(detail.section.classLevel === '6th' || detail.section.classLevel === '7th') && (
        <SafeBanner
          url={CLASS_6_7_BANNER_URL}
          alt="Class 6th & 7th — LEARN • GROW • ACHIEVE"
          borderClass={theme.bannerBorder}
        />
      )}

      {detail.section.classLevel === '8th' && (
        <SafeBanner
          url={CLASS_8_SCIENCE_BANNER_URL}
          alt="Class 8th SCIENCE — LEARN • EXPLORE • DISCOVER"
          borderClass={theme.bannerBorder}
        />
      )}

      {(detail.section.classLevel === '9th' || detail.section.classLevel === '10th') && (
        <SafeBanner
          url={CLASS_9_10_SUCCESS_BANNER_URL}
          alt="CLASS 9th & 10th SUCCESS"
          borderClass={theme.bannerBorder}
          bgClass="bg-[#0A1E3D]"
        />
      )}

      {/* Themed Section Header — NO present/absent counts */}
      <div className={`overflow-hidden rounded-xl border bg-white ${theme.cardBorder}`}>
        <div className={`h-2 w-full ${theme.topBarClass}`} />
        <div className={`p-5 sm:p-6 ${theme.cardHeaderBg}`}>
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <button
                type="button"
                onClick={onBack}
                className={`mb-3 inline-flex items-center gap-1.5 text-xs font-semibold hover:underline ${theme.iconColor}`}
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back to Classes Sequence
              </button>
              <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#52635A]">
                <SchoolLogo sizeClass="h-6 w-6" alt="GCMHS Shangla Emblem" />
                <span>{schoolName}</span>
                <span className={`rounded-md px-2 py-0.5 text-[11px] font-semibold ${theme.badgeClass}`}>
                  {theme.label}
                </span>
              </div>
              <h1 className={`mt-1.5 font-display text-2xl font-bold sm:text-3xl ${theme.titleText}`}>
                Class {detail.section.classLevel} — Section {detail.section.sectionLetter}
              </h1>
              <div className={`mt-2 flex flex-wrap items-center gap-2 text-sm ${theme.mutedText}`}>
                <span>
                  Subject:{' '}
                  <strong className="font-semibold text-[#111C16]">
                    {detail.section.subject || 'Not set'}
                  </strong>
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  Teacher:{' '}
                  <strong className="font-semibold text-[#111C16]">
                    {detail.section.teacherName || detail.teacher?.name || 'Not set'}
                  </strong>
                </span>
                {detail.section.room && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{detail.section.room}</span>
                  </>
                )}
                <span aria-hidden="true">·</span>
                <span className="font-mono font-semibold tabular-nums text-[#111C16]">
                  Total Students: {detail.section.students.length}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={openEditHeader}
              className={`inline-flex items-center gap-1.5 rounded-lg border bg-white px-3.5 py-2 text-xs font-semibold transition-colors ${theme.secondaryBtn}`}
            >
              <Edit3 className={`h-3.5 w-3.5 ${theme.iconColor}`} />
              Edit Class Info
            </button>
          </div>
        </div>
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

      {/* Class Formal Letter — Direct Write Text, Edit & One-Click WhatsApp Send */}
      <div className={`overflow-hidden rounded-xl border bg-white ${theme.cardBorder}`}>
        <div className={`border-b border-[#EEF2EF] px-5 py-4 sm:px-6 ${theme.cardHeaderBg}`}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className={`font-display text-lg font-bold ${theme.titleText}`}>
                Class Formal Letter (WhatsApp)
              </h2>
              <p className={`mt-0.5 text-xs ${theme.mutedText}`}>
                Write your notice in English. Pressing the WhatsApp button formats it as an official school letter and sends it immediately.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setEditingLetter((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 rounded-lg border bg-white px-3 py-1.5 text-xs font-semibold ${theme.secondaryBtn}`}
            >
              <Edit3 className={`h-3.5 w-3.5 ${theme.iconColor}`} />
              {editingLetter ? 'Lock Text' : 'Edit Text'}
            </button>
          </div>
        </div>

        <div className="p-5 sm:p-6">
          <textarea
            rows={4}
            value={letterText}
            onChange={(e) => setLetterText(e.target.value)}
            disabled={!editingLetter}
            placeholder="Write your official message here (e.g., Tomorrow there will be a Science test at 9:00 AM. All students must come prepared)..."
            className={`w-full rounded-lg border border-[#DCE4DF] bg-white p-3.5 text-sm text-[#111C16] placeholder:text-[#7A8C82] focus:outline-none disabled:bg-[#F8FAF9] ${theme.inputFocus}`}
          />

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-[#52635A] tabular-nums">
              {recipientsWithNumbers.length} student rows · {uniqueRecipients.length} unique WhatsApp{' '}
              {uniqueRecipients.length === 1 ? 'number' : 'numbers'}
            </span>
            <div className="flex flex-wrap items-center gap-2">
              {!editingLetter && (
                <button
                  type="button"
                  onClick={() => setEditingLetter(true)}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-4 py-2.5 text-xs font-semibold ${theme.secondaryBtn}`}
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  Edit
                </button>
              )}
              {singleDirectTarget && canSendLetter ? (
                <a
                  href={buildWhatsAppHref(singleDirectTarget.phone, formattedClassLetterForWhatsApp)}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => {
                    handleLogBroadcast();
                    showToast('Opening WhatsApp with your formal English letter for all students.');
                  }}
                  className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg bg-[#16A34A] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#15803D]"
                >
                  <Send className="h-4 w-4" />
                  Send to All on WhatsApp
                </a>
              ) : (
                <button
                  type="button"
                  disabled={!canSendLetter}
                  onClick={() => {
                    handleLogBroadcast();
                    setShowLetterModal(true);
                  }}
                  className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg bg-[#16A34A] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#15803D] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Send className="h-4 w-4" />
                  Send to All on WhatsApp
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Themed Attendance Register */}
      <div className={`overflow-hidden rounded-xl border bg-white ${theme.cardBorder}`}>
        <div className={`flex flex-wrap items-center justify-between gap-4 border-b border-[#DCE4DF] p-4 sm:p-5 ${theme.cardHeaderBg}`}>
          <div>
            <h2 className={`font-display text-lg font-bold ${theme.titleText}`}>
              Student Attendance Register ({detail.section.students.length} Slots)
            </h2>
            <p className={`mt-0.5 text-xs ${theme.mutedText}`}>
              Teachers can edit and save Student Name, Father Name, and WhatsApp Number on every row.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              aria-label="Attendance date"
              className={`h-9 rounded-lg border border-[#DCE4DF] bg-white px-2.5 text-xs font-medium text-[#111C16] tabular-nums focus:outline-none ${theme.inputFocus}`}
            />

            {!bulkEditMode ? (
              <button
                type="button"
                onClick={startBulkEdit}
                className={`inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-lg border px-3 text-xs font-semibold ${theme.secondaryBtn}`}
              >
                <Edit3 className="h-3.5 w-3.5" />
                Edit All Rows
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => setBulkEditMode(false)}
                  className="h-9 rounded-lg border border-[#DCE4DF] bg-white px-3 text-xs font-semibold text-[#111C16] hover:bg-[#F4F7F5]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={savingBulk}
                  onClick={handleSaveBulk}
                  className={`inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-lg px-3.5 text-xs font-semibold disabled:opacity-60 ${theme.primaryBtn}`}
                >
                  <Save className="h-3.5 w-3.5" />
                  {savingBulk ? 'Saving...' : 'Save All'}
                </button>
              </>
            )}

            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#EBC4C4] bg-white px-3 text-xs font-semibold text-[#991B1B] hover:bg-[#FDF2F2]"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear All
            </button>
          </div>
        </div>

        {confirmClear && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EBC4C4] bg-[#FDF2F2] px-5 py-3 text-xs text-[#991B1B]">
            <span className="font-medium">
              Are you sure you want to clear all names, numbers, and attendance in {detail.section.id}?
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="rounded-md border border-[#DCE4DF] bg-white px-3 py-1 font-semibold text-[#111C16]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleClearRegister}
                className="rounded-md bg-[#991B1B] px-3 py-1 font-semibold text-white"
              >
                Yes, Clear All
              </button>
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EEF2EF] bg-[#FAFCFB] px-4 py-3 sm:px-5">
          <div className="relative min-w-[220px] max-w-md flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7A8C82]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search student by Name, Father Name, or Roll No..."
              className={`h-9 w-full rounded-lg border border-[#DCE4DF] bg-white pl-9 pr-3 text-sm text-[#111C16] placeholder:text-[#7A8C82] focus:outline-none ${theme.inputFocus}`}
            />
          </div>
          <div className="text-xs text-[#52635A] tabular-nums">
            {detail.section.students.length} total slots (Roll 001 – {String(detail.section.students.length).padStart(3, '0')})
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] border-collapse text-left text-sm">
            <thead>
              <tr className={`border-b border-[#DCE4DF] text-xs font-semibold ${theme.tableHeaderBg} ${theme.tableHeaderText}`}>
                <th className="w-20 px-4 py-3">Roll No</th>
                <th className="px-4 py-3">Student Name</th>
                <th className="px-4 py-3">Father Name</th>
                <th className="w-48 px-4 py-3">WhatsApp Number</th>
                <th className="w-56 px-4 py-3">Attendance</th>
                <th className="w-32 px-4 py-3 text-right">Edit / Save</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEF2EF]">
              {displayedStudents.map((student) => {
                const status = detail.attendance[student.id];
                const isBusy = markingId === student.id;
                const isEditingThis = editingRowId === student.id;
                const bulkVal = bulkDrafts[student.id] || {
                  name: student.name,
                  fatherName: student.fatherName,
                  whatsapp: student.whatsapp,
                };

                return (
                  <tr
                    key={student.id}
                    className={`transition-colors ${
                      status === 'absent'
                        ? 'bg-[#FEF7F7]'
                        : status === 'present'
                          ? 'bg-[#F8FCF9]'
                          : theme.rowHover
                    }`}
                  >
                    <td className={`px-4 py-2 font-mono text-xs font-semibold tabular-nums ${theme.iconColor}`}>
                      {String(student.rollNo).padStart(3, '0')}
                    </td>

                    <td className="px-3 py-1.5">
                      {bulkEditMode ? (
                        <input
                          type="text"
                          value={bulkVal.name}
                          onChange={(e) =>
                            setBulkDrafts((prev) => ({
                              ...prev,
                              [student.id]: { ...bulkVal, name: e.target.value },
                            }))
                          }
                          placeholder="Student Name"
                          className={`h-8 w-full rounded-md border border-[#DCE4DF] bg-white px-2.5 text-sm focus:outline-none ${theme.inputFocus}`}
                        />
                      ) : isEditingThis ? (
                        <input
                          type="text"
                          value={rowDraft.name}
                          onChange={(e) => setRowDraft({ ...rowDraft, name: e.target.value })}
                          placeholder="Student Name"
                          className={`h-8 w-full rounded-md border bg-white px-2.5 text-sm focus:outline-none ${theme.cardBorder} ${theme.inputFocus}`}
                        />
                      ) : (
                        <span className={student.name ? 'font-medium text-[#111C16]' : 'text-[#A0B0A7]'}>
                          {student.name || '—'}
                        </span>
                      )}
                    </td>

                    <td className="px-3 py-1.5">
                      {bulkEditMode ? (
                        <input
                          type="text"
                          value={bulkVal.fatherName}
                          onChange={(e) =>
                            setBulkDrafts((prev) => ({
                              ...prev,
                              [student.id]: { ...bulkVal, fatherName: e.target.value },
                            }))
                          }
                          placeholder="Father Name"
                          className={`h-8 w-full rounded-md border border-[#DCE4DF] bg-white px-2.5 text-sm focus:outline-none ${theme.inputFocus}`}
                        />
                      ) : isEditingThis ? (
                        <input
                          type="text"
                          value={rowDraft.fatherName}
                          onChange={(e) => setRowDraft({ ...rowDraft, fatherName: e.target.value })}
                          placeholder="Father Name"
                          className={`h-8 w-full rounded-md border bg-white px-2.5 text-sm focus:outline-none ${theme.cardBorder} ${theme.inputFocus}`}
                        />
                      ) : (
                        <span className={student.fatherName ? 'text-[#52635A]' : 'text-[#A0B0A7]'}>
                          {student.fatherName || '—'}
                        </span>
                      )}
                    </td>

                    <td className="px-3 py-1.5">
                      {bulkEditMode ? (
                        <input
                          type="text"
                          value={bulkVal.whatsapp}
                          onChange={(e) =>
                            setBulkDrafts((prev) => ({
                              ...prev,
                              [student.id]: { ...bulkVal, whatsapp: e.target.value },
                            }))
                          }
                          placeholder="03492827867"
                          className={`h-8 w-full rounded-md border border-[#DCE4DF] bg-white px-2.5 font-mono text-xs tabular-nums focus:outline-none ${theme.inputFocus}`}
                        />
                      ) : isEditingThis ? (
                        <input
                          type="text"
                          value={rowDraft.whatsapp}
                          onChange={(e) => setRowDraft({ ...rowDraft, whatsapp: e.target.value })}
                          placeholder="03492827867"
                          className={`h-8 w-full rounded-md border bg-white px-2.5 font-mono text-xs tabular-nums focus:outline-none ${theme.cardBorder} ${theme.inputFocus}`}
                        />
                      ) : (
                        <span className={`font-mono text-xs tabular-nums ${student.whatsapp ? 'text-[#111C16]' : 'text-[#A0B0A7]'}`}>
                          {student.whatsapp ? formatPhoneDisplay(student.whatsapp) : '—'}
                        </span>
                      )}
                    </td>

                    <td className="px-4 py-1.5">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleMarkAttendance(student, 'present')}
                          className={`inline-flex items-center gap-1 whitespace-nowrap rounded-md border px-2.5 py-1 text-xs font-semibold transition-colors disabled:opacity-60 ${
                            status === 'present'
                              ? 'border-[#0D5C3A] bg-[#0D5C3A] text-white'
                              : 'border-[#C8DBD0] bg-white text-[#0D5C3A] hover:bg-[#E6F2EC]'
                          }`}
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Present
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleMarkAttendance(student, 'absent')}
                          className={`inline-flex items-center gap-1 whitespace-nowrap rounded-md border px-2.5 py-1 text-xs font-semibold transition-colors disabled:opacity-60 ${
                            status === 'absent'
                              ? 'border-[#B91C1C] bg-[#B91C1C] text-white'
                              : 'border-[#EBC4C4] bg-white text-[#991B1B] hover:bg-[#FDF2F2]'
                          }`}
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          Absent
                        </button>
                      </div>
                    </td>

                    <td className="px-4 py-1.5 text-right">
                      {!bulkEditMode && (
                        <div className="inline-flex items-center gap-1">
                          {isEditingThis ? (
                            <>
                              <button
                                type="button"
                                disabled={savingRow}
                                onClick={() => handleSaveRow(student)}
                                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold ${theme.primaryBtn}`}
                              >
                                <Save className="h-3 w-3" />
                                Save
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingRowId(null)}
                                aria-label="Cancel edit"
                                className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[#DCE4DF] bg-white text-[#52635A] hover:bg-[#F4F7F5]"
                              >
                                <X className="h-3.5 w-3.5" />
                              </button>
                            </>
                          ) : (
                            <>
                              {status === 'absent' && student.whatsapp && (
                                <button
                                  type="button"
                                  onClick={() => setAbsentModalStudent(student)}
                                  title="Send absent letter to father on WhatsApp"
                                  className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[#C8DBD0] bg-white text-[#16A34A] hover:bg-[#E6F2EC]"
                                >
                                  <MessageSquare className="h-3.5 w-3.5" />
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => startEditRow(student)}
                                className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-xs font-semibold ${theme.secondaryBtn}`}
                              >
                                <Edit3 className={`h-3 w-3 ${theme.iconColor}`} />
                                Edit
                              </button>
                            </>
                          )}
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}

              {displayedStudents.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-sm text-[#52635A]">
                    No rows matched your search.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#DCE4DF] bg-[#FAFCFB] px-5 py-3 text-xs text-[#52635A]">
          <span className="tabular-nums">
            Showing {displayedStudents.length} of {filteredStudents.length} rows
          </span>
          {filteredStudents.length > 50 && (
            <button
              type="button"
              onClick={() => setVisibleLimit(visibleLimit === 50 ? 110 : 50)}
              className={`font-semibold hover:underline ${theme.iconColor}`}
            >
              {visibleLimit === 50 ? 'Show All 110 Rows' : 'Show First 50'}
            </button>
          )}
        </div>
      </div>

      {absentModalStudent && (
        <WhatsAppDispatchModal
          title={`Parent Absent Letter — ${absentModalStudent.name || `Roll #${absentModalStudent.rollNo}`}`}
          subtitle={`Formal WhatsApp notice for ${absentModalStudent.fatherName || 'Parent'} (${detail.section.classLevel} - ${detail.section.sectionLetter})`}
          formattedLetter={formatAbsentParentLetter({
            classLevel: detail.section.classLevel,
            sectionLetter: detail.section.sectionLetter,
            studentName: absentModalStudent.name,
            fatherName: absentModalStudent.fatherName,
            teacherName,
            date,
          })}
          recipients={[
            {
              id: absentModalStudent.id,
              name: absentModalStudent.fatherName
                ? `Mr. ${absentModalStudent.fatherName}`
                : `Parent of Roll #${absentModalStudent.rollNo}`,
              subtitle: `Class ${detail.section.classLevel} - ${detail.section.sectionLetter}`,
              phone: absentModalStudent.whatsapp,
            },
          ]}
          onClose={() => setAbsentModalStudent(null)}
        />
      )}

      {showLetterModal && (
        <WhatsAppDispatchModal
          title={`Send Formal Letter — ${detail.section.classLevel} - ${detail.section.sectionLetter}`}
          subtitle={`Official English letter ready for ${uniqueRecipients.length} unique WhatsApp ${uniqueRecipients.length === 1 ? 'number' : 'numbers'} (${recipientsWithNumbers.length} student rows)`}
          formattedLetter={formattedClassLetterForWhatsApp}
          recipients={uniqueRecipients}
          onClose={() => setShowLetterModal(false)}
        />
      )}

      {editingHeader && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1710]/60 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleSaveHeader}
            className={`w-full max-w-md overflow-hidden rounded-xl border bg-white shadow-xl ${theme.cardBorder}`}
          >
            <div className={`h-1.5 w-full ${theme.topBarClass}`} />
            <div className={`flex items-center justify-between border-b border-[#EEF2EF] px-6 py-4 ${theme.modalHeaderBg}`}>
              <h3 className={`font-display text-lg font-bold ${theme.titleText}`}>
                Edit Class {detail.section.classLevel} - {detail.section.sectionLetter}
              </h3>
              <button
                type="button"
                onClick={() => setEditingHeader(false)}
                className="rounded-md p-1 text-[#52635A] hover:bg-white/80"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-3.5 p-6">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#111C16]">
                  Subject Name
                </label>
                <input
                  type="text"
                  value={headerSubject}
                  onChange={(e) => setHeaderSubject(e.target.value)}
                  placeholder="e.g. Urdu, Science, Maths"
                  className={`h-10 w-full rounded-lg border border-[#DCE4DF] px-3 text-sm focus:outline-none ${theme.inputFocus}`}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#111C16]">
                  Teacher Name
                </label>
                <input
                  type="text"
                  value={headerTeacherName}
                  onChange={(e) => setHeaderTeacherName(e.target.value)}
                  placeholder="Type teacher name"
                  className={`h-10 w-full rounded-lg border border-[#DCE4DF] px-3 text-sm focus:outline-none ${theme.inputFocus}`}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#111C16]">
                    Room
                  </label>
                  <input
                    type="text"
                    value={headerRoom}
                    onChange={(e) => setHeaderRoom(e.target.value)}
                    placeholder="e.g. Room 201"
                    className={`h-10 w-full rounded-lg border border-[#DCE4DF] px-3 text-sm focus:outline-none ${theme.inputFocus}`}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#111C16]">
                    Total Students
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={200}
                    value={headerCapacity}
                    onChange={(e) => setHeaderCapacity(e.target.value)}
                    className={`h-10 w-full rounded-lg border border-[#DCE4DF] px-3 font-mono text-sm tabular-nums focus:outline-none ${theme.inputFocus}`}
                  />
                </div>
              </div>
              <div className="flex items-center justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setEditingHeader(false)}
                  className="rounded-lg border border-[#DCE4DF] px-4 py-2 text-sm font-medium text-[#111C16] hover:bg-[#F4F7F5]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-semibold ${theme.primaryBtn}`}
                >
                  <Save className="h-4 w-4" />
                  Save Class Details
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
