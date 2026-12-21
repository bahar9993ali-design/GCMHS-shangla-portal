import { useMemo, useState } from 'react';
import {
  Check,
  Edit3,
  Eye,
  EyeOff,
  ExternalLink,
  KeyRound,
  Lock,
  LogOut,
  Plus,
  Save,
  Search,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import type { ClassLevel, SectionLetter } from '../../shared/types';
import { CLASS_THEMES } from '../utils/classThemes';
import {
  CLASS_LEVELS,
  SCHOOL_SHORT_NAME,
  SECTION_LETTERS,
  changeTeacherPassword,
  computeResultSummary,
  createId,
  deleteStudentResult,
  getDefaultSubjectsForClass,
  upsertStudentResult,
  type StudentResultRecord,
  type SubjectMark,
} from '../utils/resultPortalStore';
import { SchoolLogo } from './SchoolLogo';

interface PrivateTeacherRoomProps {
  students: StudentResultRecord[];
  passwordUpdatedAt: string;
  onViewPublicPage: () => void;
  onLogout: () => void;
}

interface StudentFormDraft {
  id: string;
  isNew: boolean;
  classLevel: ClassLevel;
  section: SectionLetter;
  rollNo: string;
  name: string;
  fatherName: string;
  remarks: string;
  subjects: SubjectMark[];
}

export function PrivateTeacherRoom({
  students,
  onViewPublicPage,
  onLogout,
}: PrivateTeacherRoomProps) {
  const [classFilter, setClassFilter] = useState<'ALL' | ClassLevel>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [toast, setToast] = useState('');
  const [globalError, setGlobalError] = useState('');

  // Add / Edit Student & Result modal
  const [draft, setDraft] = useState<StudentFormDraft | null>(null);
  const [formError, setFormError] = useState('');

  // Delete confirmation modal
  const [deleteTarget, setDeleteTarget] = useState<StudentResultRecord | null>(null);

  // Change Password modal
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [oldPass, setOldPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [confirmPass, setConfirmPass] = useState('');
  const [showPassChars, setShowPassChars] = useState(false);
  const [passError, setPassError] = useState('');

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  };

  const filteredStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return students
      .filter((st) => {
        if (classFilter !== 'ALL' && st.classLevel !== classFilter) return false;
        if (!q) return true;
        return (
          st.name.toLowerCase().includes(q) ||
          st.fatherName.toLowerCase().includes(q) ||
          String(st.rollNo).includes(q) ||
          st.classLevel.toLowerCase().includes(q) ||
          st.section.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        const cDiff = CLASS_LEVELS.indexOf(a.classLevel) - CLASS_LEVELS.indexOf(b.classLevel);
        if (cDiff !== 0) return cDiff;
        return a.rollNo - b.rollNo;
      });
  }, [students, classFilter, searchQuery]);

  const stats = useMemo(() => {
    let passed = 0;
    let totalPct = 0;
    students.forEach((st) => {
      const s = computeResultSummary(st.subjects);
      if (s.passed) passed++;
      totalPct += s.percentage;
    });
    return {
      total: students.length,
      passed,
      failed: students.length - passed,
      avgPct: students.length > 0 ? totalPct / students.length : 0,
    };
  }, [students]);

  const openAddStudent = () => {
    const defaultClass: ClassLevel = classFilter === 'ALL' ? '6th' : classFilter;
    const existingRolls = students
      .filter((st) => st.classLevel === defaultClass)
      .map((st) => st.rollNo);
    const nextRoll = existingRolls.length > 0 ? Math.max(...existingRolls) + 1 : 1;

    setFormError('');
    setDraft({
      id: createId('st'),
      isNew: true,
      classLevel: defaultClass,
      section: 'A',
      rollNo: String(nextRoll),
      name: '',
      fatherName: '',
      remarks: '',
      subjects: getDefaultSubjectsForClass(defaultClass),
    });
  };

  const openEditStudent = (st: StudentResultRecord) => {
    setFormError('');
    setDraft({
      id: st.id,
      isNew: false,
      classLevel: st.classLevel,
      section: st.section,
      rollNo: String(st.rollNo),
      name: st.name,
      fatherName: st.fatherName,
      remarks: st.remarks,
      subjects: st.subjects.map((sub) => ({ ...sub })),
    });
  };

  const handleSaveDraft = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft) return;
    setFormError('');

    const rollNum = Number(draft.rollNo.trim());
    const result = upsertStudentResult({
      id: draft.id,
      classLevel: draft.classLevel,
      section: draft.section,
      rollNo: rollNum,
      name: draft.name,
      fatherName: draft.fatherName,
      remarks: draft.remarks,
      subjects: draft.subjects,
    });

    if (!result.ok) {
      setFormError(result.error || 'Unable to save student result.');
      return;
    }

    setDraft(null);
    showToast(
      `${draft.isNew ? 'Added' : 'Updated'} ${result.student!.name} (Class ${result.student!.classLevel}, Roll #${result.student!.rollNo}). Public Result Card updated automatically!`,
    );
  };

  const handleConfirmDelete = () => {
    if (!deleteTarget) return;
    deleteStudentResult(deleteTarget.id);
    showToast(
      `Deleted ${deleteTarget.name} (Class ${deleteTarget.classLevel}, Roll #${deleteTarget.rollNo}).`,
    );
    setDeleteTarget(null);
  };

  const handleChangePassword = (e: React.FormEvent) => {
    e.preventDefault();
    setPassError('');
    if (newPass.trim() !== confirmPass.trim()) {
      setPassError('New password and confirmation do not match.');
      return;
    }
    const res = changeTeacherPassword(oldPass, newPass);
    if (!res.ok) {
      setPassError(res.error || 'Failed to update password.');
      return;
    }
    setOldPass('');
    setNewPass('');
    setConfirmPass('');
    setShowPasswordModal(false);
    showToast('Teacher Room password updated and saved successfully.');
  };

  const draftSummary = draft ? computeResultSummary(draft.subjects) : null;

  return (
    <div className="min-h-screen bg-[#F4F7F5] text-[#111C16]">
      {/* Sticky Teacher Room Top Bar */}
      <header className="sticky top-0 z-30 border-b border-[#E3CBD2] bg-white">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <SchoolLogo sizeClass="h-10 w-10" alt="GCMHS Shangla Emblem" />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="truncate font-display text-sm font-bold text-[#111C16] sm:text-base">
                  {SCHOOL_SHORT_NAME}
                </span>
                <span className="hidden items-center gap-1 rounded-md border border-[#E3CBD2] bg-[#FAF2F4] px-2 py-0.5 text-[11px] font-semibold text-[#5C2233] sm:inline-flex">
                  <Lock className="h-3 w-3" />
                  Teacher Room
                </span>
              </div>
              <div className="hidden text-[11px] text-[#52635A] sm:block">
                Changes save instantly &amp; update the Public Result Card automatically
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setPassError('');
                setOldPass('');
                setNewPass('');
                setConfirmPass('');
                setShowPasswordModal(true);
              }}
              className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#0D5C3A] px-3 text-xs font-semibold text-white transition-colors hover:bg-[#0B4D30]"
            >
              <KeyRound className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Change Password</span>
              <span className="sm:hidden">Password</span>
            </button>

            <button
              type="button"
              onClick={onViewPublicPage}
              className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#DCE4DF] bg-white px-3 text-xs font-semibold text-[#111C16] transition-colors hover:bg-[#F8FAF9]"
            >
              <ExternalLink className="h-3.5 w-3.5 text-[#0D5C3A]" />
              <span className="hidden md:inline">Public Result Card</span>
              <span className="md:hidden">Public</span>
            </button>

            <button
              type="button"
              onClick={onLogout}
              className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#F1C9C9] bg-[#FDF2F2] px-3 text-xs font-semibold text-[#991B1B] transition-colors hover:bg-[#FCE8E8]"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6">
        {toast && (
          <div className="flex items-center gap-2 rounded-xl border border-[#BBD8C5] bg-[#E6F2EC] px-4 py-3 text-sm font-medium text-[#0B4D30]">
            <Check className="h-4 w-4 shrink-0" />
            {toast}
          </div>
        )}
        {globalError && (
          <div className="rounded-xl border border-[#F1C9C9] bg-[#FDF2F2] px-4 py-3 text-sm text-[#991B1B]">
            {globalError}
          </div>
        )}

        {/* KPI Summary Row */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-[#DCE4DF] bg-white p-5">
            <div className="text-xs font-medium text-[#52635A]">Total Students</div>
            <div className="mt-1.5 font-mono text-3xl font-bold tabular-nums text-[#111C16]">
              {stats.total}
            </div>
          </div>
          <div className="rounded-xl border border-[#C0DFCE] bg-[#ECF7F1] p-5">
            <div className="text-xs font-medium text-[#09432A]">Passed</div>
            <div className="mt-1.5 font-mono text-3xl font-bold tabular-nums text-[#0D5C3A]">
              {stats.passed}
            </div>
          </div>
          <div className="rounded-xl border border-[#F1C9C9] bg-[#FDF2F2] p-5">
            <div className="text-xs font-medium text-[#7F1D1D]">Need Improvement (Fail)</div>
            <div className="mt-1.5 font-mono text-3xl font-bold tabular-nums text-[#991B1B]">
              {stats.failed}
            </div>
          </div>
          <div className="rounded-xl border border-[#DCE4DF] bg-white p-5">
            <div className="text-xs font-medium text-[#52635A]">Average Score</div>
            <div className="mt-1.5 font-mono text-3xl font-bold tabular-nums text-[#0B4F8C]">
              {stats.avgPct.toFixed(1)}%
            </div>
          </div>
        </div>

        {/* Management Table Card */}
        <section className="overflow-hidden rounded-2xl border border-[#DCE4DF] bg-white shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EEF2EF] bg-[#FAFCFB] p-4 sm:p-5">
            <div>
              <h1 className="font-display text-xl font-bold text-[#111C16]">
                Manage Students &amp; Results
              </h1>
              <p className="mt-0.5 text-xs text-[#52635A]">
                Add or delete students and edit subject marks. Public Result Card stays automatically in sync.
              </p>
            </div>
            <button
              type="button"
              onClick={openAddStudent}
              className="inline-flex h-10 items-center gap-2 whitespace-nowrap rounded-lg bg-[#0D5C3A] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#0B4D30]"
            >
              <UserPlus className="h-4 w-4" />
              Add Student
            </button>
          </div>

          {/* Filters */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EEF2EF] px-4 py-3 sm:px-5">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setClassFilter('ALL')}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
                  classFilter === 'ALL'
                    ? 'bg-[#111C16] text-white'
                    : 'border border-[#DCE4DF] bg-white text-[#52635A] hover:text-[#111C16]'
                }`}
              >
                All Classes
              </button>
              {CLASS_LEVELS.map((lvl) => {
                const t = CLASS_THEMES[lvl];
                const isActive = classFilter === lvl;
                return (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setClassFilter(lvl)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
                      isActive
                        ? t.tabActive
                        : 'border border-[#DCE4DF] bg-white text-[#52635A] hover:text-[#111C16]'
                    }`}
                  >
                    Class {lvl}
                  </button>
                );
              })}
            </div>

            <div className="relative min-w-[220px] max-w-xs flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7A8C82]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search Name, Roll No..."
                className="h-9 w-full rounded-lg border border-[#DCE4DF] bg-white pl-9 pr-3 text-sm focus:border-[#0D5C3A] focus:outline-none"
              />
            </div>
          </div>

          <div className="portal-scroll overflow-x-auto">
            <table className="w-full min-w-[780px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#DCE4DF] bg-[#F8FAF9] text-xs font-semibold uppercase tracking-wide text-[#52635A]">
                  <th className="px-4 py-3">Roll No</th>
                  <th className="px-4 py-3">Class &amp; Sec</th>
                  <th className="px-4 py-3">Student Name</th>
                  <th className="px-4 py-3">Father Name</th>
                  <th className="px-4 py-3 text-center">Obtained / Total</th>
                  <th className="px-4 py-3 text-center">% / Grade</th>
                  <th className="px-4 py-3 text-center">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF2EF]">
                {filteredStudents.map((st) => {
                  const s = computeResultSummary(st.subjects);
                  const theme = CLASS_THEMES[st.classLevel];
                  return (
                    <tr key={st.id} className="hover:bg-[#F8FAF9]">
                      <td className="px-4 py-3 font-mono font-bold tabular-nums text-[#111C16]">
                        #{String(st.rollNo).padStart(3, '0')}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`inline-block rounded-md px-2 py-0.5 text-xs font-bold ${theme.badgeClass}`}>
                          {st.classLevel} - {st.section}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-semibold text-[#111C16]">{st.name}</td>
                      <td className="px-4 py-3 text-[#52635A]">{st.fatherName || '—'}</td>
                      <td className="px-4 py-3 text-center font-mono font-semibold tabular-nums text-[#111C16]">
                        {s.totalObtained} / {s.totalMarks}
                      </td>
                      <td className="px-4 py-3 text-center font-mono text-xs font-bold tabular-nums">
                        <span className={s.gradeColor}>
                          {s.percentage.toFixed(1)}% ({s.grade})
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span
                          className={`inline-block rounded-md px-2 py-0.5 text-[11px] font-bold ${
                            s.passed
                              ? 'bg-[#E6F2EC] text-[#0D5C3A]'
                              : 'bg-[#FDF2F2] text-[#991B1B]'
                          }`}
                        >
                          {s.statusLabel}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditStudent(st)}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#C0DFCE] bg-[#F4FAF7] px-2.5 py-1.5 text-xs font-semibold text-[#0D5C3A] transition-colors hover:bg-[#E6F2EC]"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                            Edit Result
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setGlobalError('');
                              setDeleteTarget(st);
                            }}
                            aria-label={`Delete ${st.name}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#F1C9C9] bg-[#FDF2F2] px-2.5 py-1.5 text-xs font-semibold text-[#991B1B] transition-colors hover:bg-[#FCE8E8]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {filteredStudents.length === 0 && (
                  <tr>
                    <td colSpan={8} className="px-4 py-10 text-center text-sm text-[#52635A]">
                      No students found. Click &ldquo;Add Student&rdquo; to add a new student result.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      </main>

      {/* Add / Edit Student & Result Modal */}
      {draft && draftSummary && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/50 p-4 sm:py-8">
          <div className="w-full max-w-3xl overflow-hidden rounded-2xl border border-[#DCE4DF] bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-[#DCE4DF] bg-[#ECF7F1] px-6 py-4">
              <div>
                <h2 className="font-display text-lg font-bold text-[#09432A]">
                  {draft.isNew ? 'Add New Student & Result' : `Edit Result — ${draft.name}`}
                </h2>
                <p className="text-xs text-[#3A614E]">
                  Saved results appear immediately on the Public Result Card.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDraft(null)}
                aria-label="Close modal"
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#C0DFCE] bg-white text-[#52635A] hover:text-[#111C16]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveDraft} className="space-y-5 p-6">
              {formError && (
                <div className="rounded-lg border border-[#F1C9C9] bg-[#FDF2F2] px-3.5 py-2.5 text-xs font-medium text-[#991B1B]">
                  {formError}
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#111C16]">Class</label>
                  <select
                    value={draft.classLevel}
                    onChange={(e) => {
                      const nextClass = e.target.value as ClassLevel;
                      setDraft({
                        ...draft,
                        classLevel: nextClass,
                        subjects: draft.isNew
                          ? getDefaultSubjectsForClass(nextClass)
                          : draft.subjects,
                      });
                    }}
                    className="h-10 w-full rounded-lg border border-[#DCE4DF] bg-white px-3 text-sm font-semibold focus:border-[#0D5C3A] focus:outline-none"
                  >
                    {CLASS_LEVELS.map((lvl) => (
                      <option key={lvl} value={lvl}>
                        Class {lvl}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#111C16]">Section</label>
                  <select
                    value={draft.section}
                    onChange={(e) =>
                      setDraft({ ...draft, section: e.target.value as SectionLetter })
                    }
                    className="h-10 w-full rounded-lg border border-[#DCE4DF] bg-white px-3 text-sm font-semibold focus:border-[#0D5C3A] focus:outline-none"
                  >
                    {SECTION_LETTERS.map((sec) => (
                      <option key={sec} value={sec}>
                        Section {sec}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#111C16]">Roll No *</label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={draft.rollNo}
                    onChange={(e) => setDraft({ ...draft, rollNo: e.target.value })}
                    className="h-10 w-full rounded-lg border border-[#DCE4DF] px-3 font-mono text-sm font-bold focus:border-[#0D5C3A] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#111C16]">
                    Student Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={draft.name}
                    onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                    placeholder="e.g. Ahmad Khan"
                    className="h-10 w-full rounded-lg border border-[#DCE4DF] px-3 text-sm focus:border-[#0D5C3A] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#111C16]">
                    Father Name
                  </label>
                  <input
                    type="text"
                    value={draft.fatherName}
                    onChange={(e) => setDraft({ ...draft, fatherName: e.target.value })}
                    placeholder="e.g. Muhammad Tariq"
                    className="h-10 w-full rounded-lg border border-[#DCE4DF] px-3 text-sm focus:border-[#0D5C3A] focus:outline-none"
                  />
                </div>
              </div>

              {/* Editable Subjects & Marks */}
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-wide text-[#09432A]">
                    Subject Marks ({draft.subjects.length})
                  </h3>
                  <button
                    type="button"
                    onClick={() =>
                      setDraft({
                        ...draft,
                        subjects: [
                          ...draft.subjects,
                          { id: createId('sub'), name: '', obtained: 0, total: 100 },
                        ],
                      })
                    }
                    className="inline-flex items-center gap-1 rounded-md border border-[#C0DFCE] bg-[#F4FAF7] px-2.5 py-1 text-xs font-semibold text-[#0D5C3A] hover:bg-[#E6F2EC]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add Subject
                  </button>
                </div>

                <div className="max-h-72 space-y-2 overflow-y-auto rounded-xl border border-[#DCE4DF] bg-[#FAFCFB] p-3">
                  <div className="grid grid-cols-12 items-center gap-2 px-1 text-[10px] font-bold uppercase tracking-wide text-[#52635A]">
                    <div className="col-span-6">Subject Name</div>
                    <div className="col-span-2 text-center">Obtained</div>
                    <div className="col-span-3 text-center">Total Marks</div>
                    <div className="col-span-1" />
                  </div>
                  {draft.subjects.map((sub, idx) => (
                    <div key={sub.id} className="grid grid-cols-12 items-center gap-2">
                      <input
                        type="text"
                        value={sub.name}
                        onChange={(e) => {
                          const next = draft.subjects.map((s) =>
                            s.id === sub.id ? { ...s, name: e.target.value } : s,
                          );
                          setDraft({ ...draft, subjects: next });
                        }}
                        placeholder={`Subject ${idx + 1}`}
                        className="col-span-6 h-9 rounded-md border border-[#DCE4DF] bg-white px-2.5 text-xs font-medium focus:border-[#0D5C3A] focus:outline-none"
                      />
                      <input
                        type="number"
                        min={0}
                        max={sub.total || 100}
                        step="0.5"
                        value={sub.obtained}
                        onFocus={(e) => e.target.select()}
                        onChange={(e) => {
                          const raw = e.target.value;
                          const val = raw === '' ? 0 : Number(raw);
                          const next = draft.subjects.map((s) =>
                            s.id === sub.id
                              ? { ...s, obtained: Number.isFinite(val) ? val : 0 }
                              : s,
                          );
                          setDraft({ ...draft, subjects: next });
                        }}
                        aria-label={`${sub.name} obtained marks`}
                        placeholder="Obt."
                        className="col-span-2 h-9 rounded-md border border-[#DCE4DF] bg-white px-2 text-center font-mono text-xs font-bold focus:border-[#0D5C3A] focus:outline-none"
                      />
                      <input
                        type="number"
                        min={1}
                        max={1000}
                        value={sub.total}
                        onChange={(e) => {
                          const val = Number(e.target.value);
                          const next = draft.subjects.map((s) =>
                            s.id === sub.id
                              ? { ...s, total: Number.isFinite(val) && val > 0 ? val : 100 }
                              : s,
                          );
                          setDraft({ ...draft, subjects: next });
                        }}
                        aria-label={`${sub.name} total marks`}
                        placeholder="Total"
                        className="col-span-3 h-9 rounded-md border border-[#DCE4DF] bg-white px-2 text-center font-mono text-xs text-[#52635A] focus:border-[#0D5C3A] focus:outline-none"
                      />
                      <button
                        type="button"
                        disabled={draft.subjects.length <= 1}
                        onClick={() =>
                          setDraft({
                            ...draft,
                            subjects: draft.subjects.filter((s) => s.id !== sub.id),
                          })
                        }
                        aria-label="Remove subject"
                        className="col-span-1 flex h-9 items-center justify-center rounded-md text-[#7A8C82] hover:bg-[#FDF2F2] hover:text-[#991B1B] disabled:opacity-30"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Live Auto-Calculation Preview Strip */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#C0DFCE] bg-[#ECF7F1] px-4 py-3 text-xs">
                <div className="font-mono font-bold text-[#09432A] tabular-nums">
                  Total: {draftSummary.totalObtained} / {draftSummary.totalMarks}
                </div>
                <div className={`font-mono font-bold tabular-nums ${draftSummary.gradeColor}`}>
                  Percentage: {draftSummary.percentage.toFixed(1)}% · Grade {draftSummary.grade}
                </div>
                <span
                  className={`rounded-md px-2 py-0.5 font-bold ${
                    draftSummary.passed
                      ? 'bg-[#0D5C3A] text-white'
                      : 'bg-[#991B1B] text-white'
                  }`}
                >
                  {draftSummary.statusLabel}
                </span>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#111C16]">
                  Remarks (Optional)
                </label>
                <input
                  type="text"
                  value={draft.remarks}
                  onChange={(e) => setDraft({ ...draft, remarks: e.target.value })}
                  placeholder="e.g. Excellent performance. Keep it up!"
                  className="h-10 w-full rounded-lg border border-[#DCE4DF] px-3 text-sm focus:border-[#0D5C3A] focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 border-t border-[#EEF2EF] pt-4">
                <button
                  type="button"
                  onClick={() => setDraft(null)}
                  className="h-10 rounded-lg border border-[#DCE4DF] bg-white px-4 text-sm font-semibold text-[#52635A] hover:bg-[#F8FAF9]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#0D5C3A] px-5 text-sm font-semibold text-white hover:bg-[#0B4D30]"
                >
                  <Save className="h-4 w-4" />
                  Save Result
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal (No window.confirm) */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm rounded-2xl border border-[#DCE4DF] bg-white p-6 shadow-xl">
            <h2 className="font-display text-lg font-bold text-[#111C16]">Delete Student?</h2>
            <p className="mt-2 text-sm text-[#52635A]">
              Remove <strong>{deleteTarget.name}</strong> (Class {deleteTarget.classLevel}, Roll #
              {deleteTarget.rollNo})? Their result will also be removed from the Public Result Card.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="h-9 rounded-lg border border-[#DCE4DF] bg-white px-4 text-xs font-semibold text-[#52635A] hover:bg-[#F8FAF9]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="h-9 rounded-lg bg-[#991B1B] px-4 text-xs font-semibold text-white hover:bg-[#7F1D1D]"
              >
                Delete Student
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Change Password Modal */}
      {showPasswordModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md overflow-hidden rounded-2xl border border-[#DCE4DF] bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-[#DCE4DF] bg-[#ECF7F1] px-6 py-4">
              <div className="flex items-center gap-2">
                <KeyRound className="h-4 w-4 text-[#0D5C3A]" />
                <h2 className="font-display text-base font-bold text-[#09432A]">
                  Change Teacher Room Password
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowPasswordModal(false)}
                aria-label="Close modal"
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#C0DFCE] bg-white text-[#52635A]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleChangePassword} className="space-y-4 p-6">
              {passError && (
                <div className="rounded-lg border border-[#F1C9C9] bg-[#FDF2F2] px-3.5 py-2.5 text-xs font-medium text-[#991B1B]">
                  {passError}
                </div>
              )}

              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label className="text-xs font-semibold text-[#111C16]">Old Password</label>
                  <button
                    type="button"
                    onClick={() => setShowPassChars((prev) => !prev)}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0D5C3A] hover:underline"
                  >
                    {showPassChars ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                    {showPassChars ? 'Hide' : 'Show'}
                  </button>
                </div>
                <input
                  type={showPassChars ? 'text' : 'password'}
                  required
                  value={oldPass}
                  onChange={(e) => setOldPass(e.target.value)}
                  placeholder="Enter old password"
                  className="h-10 w-full rounded-lg border border-[#DCE4DF] px-3 font-mono text-sm focus:border-[#0D5C3A] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#111C16]">
                  New Password
                </label>
                <input
                  type={showPassChars ? 'text' : 'password'}
                  required
                  value={newPass}
                  onChange={(e) => setNewPass(e.target.value)}
                  placeholder="Enter new password (min 4 characters)"
                  className="h-10 w-full rounded-lg border border-[#DCE4DF] px-3 font-mono text-sm focus:border-[#0D5C3A] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#111C16]">
                  Confirm New Password
                </label>
                <input
                  type={showPassChars ? 'text' : 'password'}
                  required
                  value={confirmPass}
                  onChange={(e) => setConfirmPass(e.target.value)}
                  placeholder="Re-enter new password"
                  className="h-10 w-full rounded-lg border border-[#DCE4DF] px-3 font-mono text-sm focus:border-[#0D5C3A] focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 border-t border-[#EEF2EF] pt-4">
                <button
                  type="button"
                  onClick={() => setShowPasswordModal(false)}
                  className="h-10 rounded-lg border border-[#DCE4DF] bg-white px-4 text-xs font-semibold text-[#52635A] hover:bg-[#F8FAF9]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-[#0D5C3A] px-5 text-xs font-semibold text-white hover:bg-[#0B4D30]"
                >
                  <Save className="h-3.5 w-3.5" />
                  Save Password
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
