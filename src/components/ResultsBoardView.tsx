import { useEffect, useMemo, useState } from 'react';
import {
  Award,
  Check,
  Copy,
  Edit3,
  MessageSquare,
  Plus,
  Save,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import type {
  ClassLevel,
  SectionDetailPayload,
  SectionSummary,
  StaffMember,
  Student,
} from '../../shared/types';
import { apiFetch } from '../utils/api';
import { CLASS_THEMES } from '../utils/classThemes';
import {
  buildWhatsAppHref,
  formatAllStudentsResultReport,
  formatCombinedSemesterResultLetter,
  formatPhoneDisplay,
  formatStudentResultLetter,
  normalizeDigits,
} from '../utils/whatsapp';
import {
  CLASS_6_7_BANNER_URL,
  CLASS_8_SCIENCE_BANNER_URL,
  CLASS_9_10_SUCCESS_BANNER_URL,
} from './ClassesView';
import { SchoolLogo } from './SchoolLogo';

interface ResultsBoardViewProps {
  currentStaff: StaffMember;
  sections: SectionSummary[];
  todayDate: string;
  onOpenSection: (sectionId: string) => void;
}

interface SubjectSlot {
  id: string;
  name: string;
  maxMarks: number;
}

type SemesterTab = 'sem1' | 'sem2' | 'combined';
type EditableSemester = 'sem1' | 'sem2';

interface StoredResultsState {
  // Used by Classes 9th & 10th (unchanged) + legacy fallback for 6th–8th Sem 1
  subjectsBySection: Record<string, SubjectSlot[]>;
  marksBySection: Record<string, Record<string, Record<string, string>>>;
  // Used exclusively by Classes 6th, 7th & 8th (Sections A, B, C)
  semesterSubjectsBySection: Record<string, Partial<Record<EditableSemester, SubjectSlot[]>>>;
  semesterMarksBySection: Record<
    string,
    Partial<Record<EditableSemester, Record<string, Record<string, string>>>>
  >;
}

const STORAGE_KEY = 'gcmhs_board_results_v2';
const CLASS_ORDER: ClassLevel[] = ['6th', '7th', '8th', '9th', '10th'];

function isSemesterClassLevel(level: ClassLevel): boolean {
  return level === '6th' || level === '7th' || level === '8th';
}

function createDefaultSubjects(): SubjectSlot[] {
  return Array.from({ length: 10 }, (_, idx) => ({
    id: `sub-${idx + 1}`,
    name: '',
    maxMarks: 100,
  }));
}

function loadStoredState(): StoredResultsState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return {
        subjectsBySection: {},
        marksBySection: {},
        semesterSubjectsBySection: {},
        semesterMarksBySection: {},
      };
    }
    const parsed = JSON.parse(raw) as Partial<StoredResultsState>;
    return {
      subjectsBySection: parsed.subjectsBySection || {},
      marksBySection: parsed.marksBySection || {},
      semesterSubjectsBySection: parsed.semesterSubjectsBySection || {},
      semesterMarksBySection: parsed.semesterMarksBySection || {},
    };
  } catch {
    return {
      subjectsBySection: {},
      marksBySection: {},
      semesterSubjectsBySection: {},
      semesterMarksBySection: {},
    };
  }
}

function computeTotals(
  subjectList: SubjectSlot[],
  studentMarks: Record<string, string>,
): {
  filledSubjects: Array<{ label: string; obtained: number; maxMarks: number }>;
  totalObtained: number;
  totalMax: number;
  percentage: number;
  hasMarks: boolean;
} {
  const filledSubjects: Array<{ label: string; obtained: number; maxMarks: number }> = [];
  let totalObtained = 0;
  let totalMax = 0;

  subjectList.forEach((sub, idx) => {
    const rawVal = studentMarks[sub.id];
    if (rawVal !== undefined && rawVal.trim() !== '') {
      const num = Number(rawVal);
      if (Number.isFinite(num)) {
        const clamped = Math.max(0, Math.min(sub.maxMarks, num));
        totalObtained += clamped;
        totalMax += sub.maxMarks;
        filledSubjects.push({
          label: sub.name.trim() || `Subject ${idx + 1}`,
          obtained: clamped,
          maxMarks: sub.maxMarks,
        });
      }
    }
  });

  const hasMarks = totalMax > 0;
  const percentage = hasMarks ? (totalObtained / totalMax) * 100 : 0;
  return { filledSubjects, totalObtained, totalMax, percentage, hasMarks };
}

function computeGradeLabel(pct: number): { label: string; colorClass: string } {
  if (pct >= 80) return { label: 'A+', colorClass: 'text-[#0D5C3A]' };
  if (pct >= 70) return { label: 'A', colorClass: 'text-[#0B4F8C]' };
  if (pct >= 60) return { label: 'B', colorClass: 'text-[#0F5E59]' };
  if (pct >= 50) return { label: 'C', colorClass: 'text-[#8F3A06]' };
  if (pct >= 40) return { label: 'D', colorClass: 'text-[#9A6200]' };
  return { label: 'F', colorClass: 'text-[#991B1B]' };
}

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

export function ResultsBoardView({
  currentStaff,
  sections,
  todayDate,
}: ResultsBoardViewProps) {
  const [selectedClass, setSelectedClass] = useState<ClassLevel>('6th');
  const [selectedSectionId, setSelectedSectionId] = useState<string>('6th-A');
  const [detail, setDetail] = useState<SectionDetailPayload | null>(null);
  const [loading, setLoading] = useState(false);

  const [store, setStore] = useState<StoredResultsState>(loadStoredState);
  const [activeSemester, setActiveSemester] = useState<SemesterTab>('sem1');
  const [searchQuery, setSearchQuery] = useState('');
  const [editingSubjects, setEditingSubjects] = useState(false);

  // Inline student Name / Father Name / WhatsApp editor synced with backend
  const [editingStudentId, setEditingStudentId] = useState<string | null>(null);
  const [studentDraft, setStudentDraft] = useState<{
    name: string;
    fatherName: string;
    whatsapp: string;
  }>({ name: '', fatherName: '', whatsapp: '' });
  const [savingStudent, setSavingStudent] = useState(false);

  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [bulkWhatsappPhone, setBulkWhatsappPhone] = useState('03492827867');
  const [onlyWithMarks, setOnlyWithMarks] = useState(true);
  const [copiedBulk, setCopiedBulk] = useState(false);

  const sectionsForClass = useMemo(
    () =>
      sections
        .filter((s) => s.classLevel === selectedClass)
        .sort((a, b) => a.sectionLetter.localeCompare(b.sectionLetter)),
    [sections, selectedClass],
  );

  // Keep selectedSectionId aligned when switching class tabs
  useEffect(() => {
    if (!sectionsForClass.some((s) => s.id === selectedSectionId)) {
      const first = sectionsForClass[0];
      if (first) setSelectedSectionId(first.id);
    }
  }, [sectionsForClass, selectedSectionId]);

  // Fetch full student list for active section
  useEffect(() => {
    if (!selectedSectionId) return;
    let active = true;
    setLoading(true);
    setError('');
    setEditingStudentId(null);
    apiFetch<SectionDetailPayload>(`/api/sections/${encodeURIComponent(selectedSectionId)}`)
      .then((d) => {
        if (active) setDetail(d);
      })
      .catch((err) => {
        if (active) setError((err as Error).message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [selectedSectionId]);

  // Auto-save marks & subject configs into localStorage
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
    } catch {
      // ignore storage errors
    }
  }, [store]);

  const showToast = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(''), 2500);
  };

  const activeTheme = CLASS_THEMES[selectedClass];
  const isSemesterClass = isSemesterClassLevel(selectedClass);
  const editableSem: EditableSemester = activeSemester === 'sem2' ? 'sem2' : 'sem1';
  const isCombinedView = isSemesterClass && activeSemester === 'combined';

  const getSubjectsFor = (sectionId: string, sem?: EditableSemester): SubjectSlot[] => {
    if (!sem) {
      return store.subjectsBySection[sectionId] || createDefaultSubjects();
    }
    const existingSem = store.semesterSubjectsBySection[sectionId]?.[sem];
    if (existingSem) return existingSem;
    if (sem === 'sem1' && store.subjectsBySection[sectionId]) {
      return store.subjectsBySection[sectionId];
    }
    return createDefaultSubjects();
  };

  const getMarksFor = (
    sectionId: string,
    sem?: EditableSemester,
  ): Record<string, Record<string, string>> => {
    if (!sem) {
      return store.marksBySection[sectionId] || {};
    }
    const existingSem = store.semesterMarksBySection[sectionId]?.[sem];
    if (existingSem) return existingSem;
    if (sem === 'sem1' && store.marksBySection[sectionId]) {
      return store.marksBySection[sectionId];
    }
    return {};
  };

  const subjects: SubjectSlot[] = isSemesterClass
    ? getSubjectsFor(selectedSectionId, editableSem)
    : getSubjectsFor(selectedSectionId);
  const sectionMarks: Record<string, Record<string, string>> = isSemesterClass
    ? getMarksFor(selectedSectionId, editableSem)
    : getMarksFor(selectedSectionId);

  const sem1Subjects = isSemesterClass ? getSubjectsFor(selectedSectionId, 'sem1') : [];
  const sem2Subjects = isSemesterClass ? getSubjectsFor(selectedSectionId, 'sem2') : [];
  const sem1Marks = isSemesterClass ? getMarksFor(selectedSectionId, 'sem1') : {};
  const sem2Marks = isSemesterClass ? getMarksFor(selectedSectionId, 'sem2') : {};

  const activeSemesterLabel = isSemesterClass
    ? activeSemester === 'sem2'
      ? '2nd Semester'
      : '1st Semester'
    : undefined;

  const updateSubjects = (next: SubjectSlot[]) => {
    setStore((prev) => {
      if (!isSemesterClass) {
        return {
          ...prev,
          subjectsBySection: {
            ...prev.subjectsBySection,
            [selectedSectionId]: next,
          },
        };
      }
      const prevSec = prev.semesterSubjectsBySection[selectedSectionId] || {};
      return {
        ...prev,
        semesterSubjectsBySection: {
          ...prev.semesterSubjectsBySection,
          [selectedSectionId]: {
            ...prevSec,
            [editableSem]: next,
          },
        },
      };
    });
  };

  const handleSubjectChange = (
    subjectId: string,
    field: 'name' | 'maxMarks',
    value: string,
  ) => {
    const next = subjects.map((s) => {
      if (s.id !== subjectId) return s;
      if (field === 'maxMarks') {
        const num = Number(value);
        return {
          ...s,
          maxMarks: Number.isFinite(num) && num > 0 ? Math.min(1000, Math.round(num)) : 100,
        };
      }
      return { ...s, name: value };
    });
    updateSubjects(next);
  };

  const handleAddSubject = () => {
    const nextIndex = subjects.length + 1;
    updateSubjects([
      ...subjects,
      {
        id: `sub-${Date.now()}-${nextIndex}`,
        name: '',
        maxMarks: 100,
      },
    ]);
    showToast(
      `Added Subject slot #${nextIndex}${activeSemesterLabel ? ` (${activeSemesterLabel})` : ''}.`,
    );
  };

  const handleRemoveSubject = (subjectId: string) => {
    if (subjects.length <= 1) return;
    updateSubjects(subjects.filter((s) => s.id !== subjectId));
  };

  const handleMarkChange = (studentId: string, subjectId: string, value: string) => {
    // Allow blank or digits/decimal only
    const cleaned = value.replace(/[^0-9.]/g, '');
    setStore((prev) => {
      if (!isSemesterClass) {
        const secMap = prev.marksBySection[selectedSectionId] || {};
        const stMap = secMap[studentId] || {};
        return {
          ...prev,
          marksBySection: {
            ...prev.marksBySection,
            [selectedSectionId]: {
              ...secMap,
              [studentId]: {
                ...stMap,
                [subjectId]: cleaned,
              },
            },
          },
        };
      }
      const prevSecSem = prev.semesterMarksBySection[selectedSectionId] || {};
      const fallbackSem1 =
        editableSem === 'sem1' ? prev.marksBySection[selectedSectionId] || {} : {};
      const semMap = prevSecSem[editableSem] || fallbackSem1;
      const stMap = semMap[studentId] || {};
      return {
        ...prev,
        semesterMarksBySection: {
          ...prev.semesterMarksBySection,
          [selectedSectionId]: {
            ...prevSecSem,
            [editableSem]: {
              ...semMap,
              [studentId]: {
                ...stMap,
                [subjectId]: cleaned,
              },
            },
          },
        },
      };
    });
  };

  const handleSaveAllNotice = () => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
      showToast('All subjects and marks saved successfully.');
    } catch {
      setError('Unable to save marks in browser storage.');
    }
  };

  const startEditStudent = (st: Student) => {
    setEditingStudentId(st.id);
    setStudentDraft({
      name: st.name,
      fatherName: st.fatherName,
      whatsapp: st.whatsapp,
    });
  };

  const handleSaveStudent = async (st: Student) => {
    if (!detail) return;
    setSavingStudent(true);
    setError('');
    try {
      const res = await apiFetch<{ ok: boolean; student: Student }>(
        `/api/sections/${encodeURIComponent(detail.section.id)}/students/${encodeURIComponent(st.id)}`,
        {
          method: 'PUT',
          body: JSON.stringify({
            name: studentDraft.name.trim(),
            fatherName: studentDraft.fatherName.trim(),
            whatsapp: studentDraft.whatsapp.trim(),
          }),
        },
      );
      setDetail({
        ...detail,
        section: {
          ...detail.section,
          students: detail.section.students.map((item) =>
            item.id === res.student.id ? res.student : item,
          ),
        },
      });
      setEditingStudentId(null);
      showToast(`Saved details for Roll #${String(res.student.rollNo).padStart(3, '0')}.`);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSavingStudent(false);
    }
  };

  const filteredStudents = useMemo(() => {
    const list = detail?.section.students || [];
    const q = searchQuery.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (st) =>
        st.name.toLowerCase().includes(q) ||
        st.fatherName.toLowerCase().includes(q) ||
        String(st.rollNo).includes(q) ||
        st.whatsapp.includes(q),
    );
  }, [detail, searchQuery]);

  const activeTeacherName =
    detail?.section.teacherName || detail?.teacher?.name || currentStaff.name || 'Class Teacher';

  const activeBanner =
    selectedClass === '6th' || selectedClass === '7th'
      ? {
          url: CLASS_6_7_BANNER_URL,
          alt: 'Class 6th & 7th — LEARN • GROW • ACHIEVE',
          bgClass: 'bg-white',
        }
      : selectedClass === '8th'
        ? {
            url: CLASS_8_SCIENCE_BANNER_URL,
            alt: 'Class 8th SCIENCE — LEARN • EXPLORE • DISCOVER',
            bgClass: 'bg-white',
          }
        : {
            url: CLASS_9_10_SUCCESS_BANNER_URL,
            alt: 'CLASS 9th & 10th SUCCESS',
            bgClass: 'bg-[#0A1E3D]',
          };

  return (
    <div className="space-y-6">
      {/* Dynamic Class Banner */}
      <SafeBanner
        url={activeBanner.url}
        alt={activeBanner.alt}
        borderClass={activeTheme.bannerBorder}
        bgClass={activeBanner.bgClass}
      />

      {/* Themed Header + Class (6th–10th) & Section (A/B/C) Selector */}
      <div className={`overflow-hidden rounded-xl border bg-white ${activeTheme.cardBorder}`}>
        <div className={`h-2 w-full ${activeTheme.topBarClass}`} />
        <div className={`p-5 sm:p-6 ${activeTheme.cardHeaderBg}`}>
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <SchoolLogo sizeClass="h-8 w-8" alt="GCMHS Shangla Emblem" />
                <Award className={`h-5 w-5 ${activeTheme.iconColor}`} />
                <h1 className={`font-display text-2xl font-bold ${activeTheme.titleText}`}>
                  School Results & Mark Sheet (Classes 6th–10th)
                </h1>
              </div>
              <p className={`mt-1 text-sm ${activeTheme.mutedText}`}>
                {isSemesterClass
                  ? 'Semester system enabled for Classes 6th–8th (Sections A, B, C): edit 1st Semester & 2nd Semester marks separately, view Combined Totals, and share on WhatsApp.'
                  : '10 editable blank subject slots (+ Add More), automatic total & percentage calculation, and per-student WhatsApp result sharing with Name and Father Name.'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {!isCombinedView && (
                <>
                  <button
                    type="button"
                    onClick={() => setEditingSubjects((prev) => !prev)}
                    className={`inline-flex h-10 items-center gap-1.5 whitespace-nowrap rounded-lg border px-3.5 text-xs font-semibold ${activeTheme.secondaryBtn}`}
                  >
                    <Edit3 className={`h-3.5 w-3.5 ${activeTheme.iconColor}`} />
                    {editingSubjects ? 'Done Editing Subjects' : `Edit Subjects (${subjects.length})`}
                  </button>
                  <button
                    type="button"
                    onClick={handleAddSubject}
                    className={`inline-flex h-10 items-center gap-1.5 whitespace-nowrap rounded-lg border px-3.5 text-xs font-semibold ${activeTheme.secondaryBtn}`}
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add Subject
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={handleSaveAllNotice}
                className={`inline-flex h-10 items-center gap-1.5 whitespace-nowrap rounded-lg px-4 text-xs font-semibold ${activeTheme.primaryBtn}`}
              >
                <Save className="h-4 w-4" />
                Save Results
              </button>
            </div>
          </div>

          {/* Class 6th–10th Tabs */}
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-black/5 pt-4">
            <div className="flex flex-wrap items-center gap-1.5">
              {CLASS_ORDER.map((lvl) => {
                const t = CLASS_THEMES[lvl];
                const isActive = selectedClass === lvl;
                return (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setSelectedClass(lvl)}
                    className={`whitespace-nowrap rounded-lg px-3.5 py-2 text-xs font-bold transition-colors ${
                      isActive ? t.tabActive : 'border border-[#DCE4DF] bg-white text-[#52635A] hover:text-[#111C16]'
                    }`}
                  >
                    Class {lvl}
                  </button>
                );
              })}
            </div>

            {/* Section A / B / C Tabs */}
            <div className="flex flex-wrap items-center gap-1.5">
              {sectionsForClass.map((sec) => {
                const isActive = selectedSectionId === sec.id;
                return (
                  <button
                    key={sec.id}
                    type="button"
                    onClick={() => setSelectedSectionId(sec.id)}
                    className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                      isActive
                        ? activeTheme.primaryBtn
                        : 'border border-[#DCE4DF] bg-white text-[#111C16] hover:bg-[#F8FAF9]'
                    }`}
                  >
                    Section {sec.sectionLetter}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Semester Tabs — ONLY for Classes 6th, 7th & 8th (Sections A, B, C) */}
          {isSemesterClass && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-black/5 pt-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className={`text-xs font-bold ${activeTheme.titleText}`}>
                  Semester ({selectedSectionId}):
                </span>
                <button
                  type="button"
                  onClick={() => setActiveSemester('sem1')}
                  className={`whitespace-nowrap rounded-lg px-3.5 py-1.5 text-xs font-bold transition-colors ${
                    activeSemester === 'sem1'
                      ? activeTheme.primaryBtn
                      : 'border border-[#DCE4DF] bg-white text-[#111C16] hover:bg-[#F8FAF9]'
                  }`}
                >
                  1st Semester Marks
                </button>
                <button
                  type="button"
                  onClick={() => setActiveSemester('sem2')}
                  className={`whitespace-nowrap rounded-lg px-3.5 py-1.5 text-xs font-bold transition-colors ${
                    activeSemester === 'sem2'
                      ? activeTheme.primaryBtn
                      : 'border border-[#DCE4DF] bg-white text-[#111C16] hover:bg-[#F8FAF9]'
                  }`}
                >
                  2nd Semester Marks
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveSemester('combined');
                    setEditingSubjects(false);
                  }}
                  className={`whitespace-nowrap rounded-lg px-3.5 py-1.5 text-xs font-bold transition-colors ${
                    activeSemester === 'combined'
                      ? activeTheme.primaryBtn
                      : 'border border-[#DCE4DF] bg-white text-[#111C16] hover:bg-[#F8FAF9]'
                  }`}
                >
                  Combined (1st + 2nd)
                </button>
              </div>
              <div className={`text-xs font-medium ${activeTheme.mutedText}`}>
                {activeSemester === 'sem1' && 'Editing 1st Semester marks & subjects'}
                {activeSemester === 'sem2' && 'Editing 2nd Semester marks & subjects'}
                {activeSemester === 'combined' && 'Overall summary across both semesters'}
              </div>
            </div>
          )}
        </div>
      </div>

      {notice && (
        <div className="flex items-center gap-2 rounded-lg border border-[#C8DBD0] bg-[#E6F2EC] px-4 py-2.5 text-sm font-medium text-[#0B4D30]">
          <Check className="h-4 w-4 shrink-0" />
          {notice}
        </div>
      )}
      {error && (
        <div className="rounded-lg border border-[#F1C9C9] bg-[#FDF2F2] px-4 py-2.5 text-sm text-[#991B1B]">
          {error}
        </div>
      )}

      {/* Editable Subject Names & Max Marks Drawer (10 default blank slots + Add Subject) */}
      {!isCombinedView && editingSubjects && (
        <div className={`rounded-xl border bg-white p-5 ${activeTheme.cardBorder}`}>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className={`font-display text-base font-bold ${activeTheme.titleText}`}>
                Edit Subjects & Total Marks — Class {selectedClass} ({selectedSectionId})
                {activeSemesterLabel ? ` · ${activeSemesterLabel}` : ''}
              </h2>
              <p className="text-xs text-[#52635A]">
                Leave unused slots blank or type subject names (e.g., English, Maths, Science, Urdu) and max marks per subject (default 100).
              </p>
            </div>
            <button
              type="button"
              onClick={handleAddSubject}
              className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold ${activeTheme.primaryBtn}`}
            >
              <Plus className="h-3.5 w-3.5" />
              Add More Subject
            </button>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {subjects.map((sub, idx) => (
              <div
                key={sub.id}
                className="rounded-lg border border-[#DCE4DF] bg-[#FAFCFB] p-2.5"
              >
                <div className="mb-1.5 flex items-center justify-between text-[11px] font-semibold text-[#52635A]">
                  <span>Subject {idx + 1}</span>
                  {subjects.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveSubject(sub.id)}
                      aria-label={`Remove Subject ${idx + 1}`}
                      className="rounded p-0.5 text-[#7A8C82] hover:bg-[#FDF2F2] hover:text-[#991B1B]"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  )}
                </div>
                <input
                  type="text"
                  value={sub.name}
                  onChange={(e) => handleSubjectChange(sub.id, 'name', e.target.value)}
                  placeholder={`Subject ${idx + 1} name`}
                  className={`h-8 w-full rounded-md border border-[#DCE4DF] bg-white px-2 text-xs font-medium text-[#111C16] placeholder:text-[#94A39B] focus:outline-none ${activeTheme.inputFocus}`}
                />
                <div className="mt-1.5 flex items-center gap-1.5 text-[11px] text-[#52635A]">
                  <span>Max:</span>
                  <input
                    type="number"
                    min={1}
                    max={1000}
                    value={sub.maxMarks}
                    onChange={(e) => handleSubjectChange(sub.id, 'maxMarks', e.target.value)}
                    className={`h-7 w-16 rounded border border-[#DCE4DF] bg-white px-1.5 font-mono text-xs tabular-nums focus:outline-none ${activeTheme.inputFocus}`}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Results Mark Sheet Table */}
      <div className={`overflow-hidden rounded-xl border bg-white ${activeTheme.cardBorder}`}>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EEF2EF] bg-[#FAFCFB] px-4 py-3 sm:px-5">
          <div className="relative min-w-[220px] max-w-md flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7A8C82]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search student by Name, Father Name, or Roll No..."
              className={`h-9 w-full rounded-lg border border-[#DCE4DF] bg-white pl-9 pr-3 text-sm text-[#111C16] placeholder:text-[#7A8C82] focus:outline-none ${activeTheme.inputFocus}`}
            />
          </div>
          <div className="text-xs text-[#52635A] tabular-nums">
            {selectedSectionId}
            {isSemesterClass
              ? isCombinedView
                ? ' · Combined (1st + 2nd Semester)'
                : ` · ${activeSemesterLabel}`
              : ''}
            {' · '}
            {filteredStudents.length} students
            {!isCombinedView ? ` · ${subjects.length} subject columns` : ''}
          </div>
        </div>

        {loading && !detail ? (
          <div className="p-10 text-center text-sm text-[#52635A]">
            Loading mark sheet for {selectedSectionId}...
          </div>
        ) : (
          <div className="portal-scroll overflow-x-auto">
            {isCombinedView ? (
              <table className="w-full min-w-[960px] border-collapse text-left text-xs">
                <thead>
                  <tr className={`border-b border-[#DCE4DF] font-semibold ${activeTheme.tableHeaderBg} ${activeTheme.tableHeaderText}`}>
                    <th className="sticky left-0 z-10 w-14 border-r border-[#DCE4DF] px-3 py-3" style={{ backgroundColor: 'inherit' }}>
                      Roll
                    </th>
                    <th className="w-60 border-r border-[#DCE4DF] px-3 py-3">
                      Student & Father Name
                    </th>
                    <th className="px-3 py-3 text-center">1st Semester Marks</th>
                    <th className="px-3 py-3 text-center">2nd Semester Marks</th>
                    <th className="border-l border-[#DCE4DF] px-3 py-3 text-center">
                      Combined Total
                    </th>
                    <th className="px-3 py-3 text-center">Overall % / Grade</th>
                    <th className="w-64 px-3 py-3 text-right">Edit / WhatsApp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEF2EF]">
                  {filteredStudents.map((st) => {
                    const s1 = computeTotals(sem1Subjects, sem1Marks[st.id] || {});
                    const s2 = computeTotals(sem2Subjects, sem2Marks[st.id] || {});
                    const grandObtained = Number((s1.totalObtained + s2.totalObtained).toFixed(2));
                    const grandMax = s1.totalMax + s2.totalMax;
                    const hasGrand = grandMax > 0;
                    const grandPct = hasGrand ? (grandObtained / grandMax) * 100 : 0;
                    const grandGrade = hasGrand ? computeGradeLabel(grandPct) : null;

                    const combinedLetter = formatCombinedSemesterResultLetter({
                      classLevel: detail?.section.classLevel || selectedClass,
                      sectionLetter: detail?.section.sectionLetter || 'A',
                      rollNo: st.rollNo,
                      studentName: st.name,
                      fatherName: st.fatherName,
                      teacherName: activeTeacherName,
                      date: todayDate,
                      sem1Obtained: Number(s1.totalObtained.toFixed(1)),
                      sem1Max: s1.totalMax,
                      sem1Pct: s1.percentage,
                      sem2Obtained: Number(s2.totalObtained.toFixed(1)),
                      sem2Max: s2.totalMax,
                      sem2Pct: s2.percentage,
                      grandObtained: Number(grandObtained.toFixed(1)),
                      grandMax,
                      grandPct,
                    });

                    return (
                      <tr key={st.id} className={activeTheme.rowHover}>
                        <td className={`sticky left-0 z-10 border-r border-[#EEF2EF] bg-white px-3 py-2.5 font-mono font-semibold tabular-nums ${activeTheme.iconColor}`}>
                          {String(st.rollNo).padStart(3, '0')}
                        </td>
                        <td className="border-r border-[#EEF2EF] px-3 py-2.5">
                          <div className="font-semibold text-[#111C16]">{st.name || '—'}</div>
                          <div className="text-[11px] text-[#52635A]">
                            S/O: {st.fatherName || 'Not set'}
                          </div>
                          <div className="font-mono text-[10px] text-[#7A8C82] tabular-nums">
                            {st.whatsapp ? formatPhoneDisplay(st.whatsapp) : 'No WhatsApp'}
                          </div>
                        </td>
                        <td className="px-3 py-2.5 text-center font-mono tabular-nums">
                          {s1.hasMarks ? (
                            <div>
                              <div className="font-semibold text-[#111C16]">
                                {Number(s1.totalObtained.toFixed(1))} / {s1.totalMax}
                              </div>
                              <div className="text-[11px] text-[#52635A]">
                                {s1.percentage.toFixed(1)}%
                              </div>
                            </div>
                          ) : (
                            <span className="text-[#A0B0A7]">Not entered</span>
                          )}
                        </td>
                        <td className="px-3 py-2.5 text-center font-mono tabular-nums">
                          {s2.hasMarks ? (
                            <div>
                              <div className="font-semibold text-[#111C16]">
                                {Number(s2.totalObtained.toFixed(1))} / {s2.totalMax}
                              </div>
                              <div className="text-[11px] text-[#52635A]">
                                {s2.percentage.toFixed(1)}%
                              </div>
                            </div>
                          ) : (
                            <span className="text-[#A0B0A7]">Not entered</span>
                          )}
                        </td>
                        <td className="border-l border-[#EEF2EF] px-3 py-2.5 text-center font-mono font-bold tabular-nums text-[#111C16]">
                          {hasGrand ? (
                            <span>
                              {Number(grandObtained.toFixed(1))} / {grandMax}
                            </span>
                          ) : (
                            <span className="font-normal text-[#A0B0A7]">—</span>
                          )}
                        </td>
                        <td className="px-3 py-2.5 text-center">
                          {hasGrand && grandGrade ? (
                            <div>
                              <div className={`font-mono font-bold tabular-nums ${grandGrade.colorClass}`}>
                                {grandPct.toFixed(1)}%
                              </div>
                              <div className={`text-[10px] font-bold ${grandGrade.colorClass}`}>
                                Grade {grandGrade.label}
                              </div>
                            </div>
                          ) : (
                            <span className="text-[#A0B0A7]">—</span>
                          )}
                        </td>
                        <td className="px-3 py-2.5 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setActiveSemester('sem1')}
                              title="Edit 1st Semester Marks"
                              className={`inline-flex items-center gap-1 whitespace-nowrap rounded-md border px-2 py-1.5 text-[11px] font-semibold ${activeTheme.secondaryBtn}`}
                            >
                              <Edit3 className={`h-3 w-3 ${activeTheme.iconColor}`} />
                              Edit Sem 1
                            </button>
                            <button
                              type="button"
                              onClick={() => setActiveSemester('sem2')}
                              title="Edit 2nd Semester Marks"
                              className={`inline-flex items-center gap-1 whitespace-nowrap rounded-md border px-2 py-1.5 text-[11px] font-semibold ${activeTheme.secondaryBtn}`}
                            >
                              <Edit3 className={`h-3 w-3 ${activeTheme.iconColor}`} />
                              Edit Sem 2
                            </button>
                            {st.whatsapp ? (
                              <a
                                href={buildWhatsAppHref(st.whatsapp, combinedLetter)}
                                target="_blank"
                                rel="noopener noreferrer"
                                title={`Send combined semester result to ${st.name || `Roll #${st.rollNo}`} on WhatsApp`}
                                className="inline-flex items-center gap-1 whitespace-nowrap rounded-md bg-[#16A34A] px-2.5 py-1.5 text-[11px] font-semibold text-white transition-colors hover:bg-[#15803D]"
                              >
                                <MessageSquare className="h-3 w-3" />
                                WhatsApp
                              </a>
                            ) : (
                              <span className="rounded-md border border-[#DCE4DF] bg-[#F4F7F5] px-2 py-1.5 text-[10px] text-[#8C9C93]">
                                No No.
                              </span>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                  {filteredStudents.length === 0 && (
                    <tr>
                      <td colSpan={7} className="px-4 py-10 text-center text-sm text-[#52635A]">
                        No students matched your search.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            ) : (
              <table className="w-full min-w-[1280px] border-collapse text-left text-xs">
                <thead>
                  <tr className={`border-b border-[#DCE4DF] font-semibold ${activeTheme.tableHeaderBg} ${activeTheme.tableHeaderText}`}>
                    <th className="sticky left-0 z-10 w-14 border-r border-[#DCE4DF] px-3 py-3" style={{ backgroundColor: 'inherit' }}>
                      Roll
                    </th>
                    <th className="w-56 border-r border-[#DCE4DF] px-3 py-3">
                      Student & Father Name
                    </th>
                    {subjects.map((sub, idx) => (
                      <th key={sub.id} className="w-24 px-2 py-2.5 text-center">
                        <div className="truncate font-bold" title={sub.name || `Subject ${idx + 1}`}>
                          {sub.name || `Sub ${idx + 1}`}
                        </div>
                        <div className="font-mono text-[10px] font-normal opacity-80">
                          / {sub.maxMarks}
                        </div>
                      </th>
                    ))}
                    <th className="w-28 border-l border-[#DCE4DF] px-3 py-3 text-center">
                      Total Obtained
                    </th>
                    <th className="w-24 px-3 py-3 text-center">Percentage</th>
                    <th className="w-40 px-3 py-3 text-right">Edit / WhatsApp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEF2EF]">
                  {filteredStudents.map((st) => {
                    const stMarks = sectionMarks[st.id] || {};
                    const isEditingThis = editingStudentId === st.id;

                    const { filledSubjects, totalObtained, totalMax, percentage, hasMarks } =
                      computeTotals(subjects, stMarks);
                    const grade = hasMarks ? computeGradeLabel(percentage) : null;

                    const resultLetter = formatStudentResultLetter({
                      classLevel: detail?.section.classLevel || selectedClass,
                      sectionLetter: detail?.section.sectionLetter || 'A',
                      rollNo: st.rollNo,
                      studentName: st.name,
                      fatherName: st.fatherName,
                      teacherName: activeTeacherName,
                      date: todayDate,
                      semesterLabel: activeSemesterLabel,
                      subjectLines: filledSubjects,
                      totalObtained: Number(totalObtained.toFixed(2)),
                      totalMax,
                      percentage,
                    });

                    return (
                      <tr key={st.id} className={activeTheme.rowHover}>
                        <td className={`sticky left-0 z-10 border-r border-[#EEF2EF] bg-white px-3 py-2 font-mono font-semibold tabular-nums ${activeTheme.iconColor}`}>
                          {String(st.rollNo).padStart(3, '0')}
                        </td>

                        {/* Student Name + Father Name (and WhatsApp number displayed underneath) */}
                        <td className="border-r border-[#EEF2EF] px-3 py-2">
                          {isEditingThis ? (
                            <div className="space-y-1">
                              <input
                                type="text"
                                value={studentDraft.name}
                                onChange={(e) =>
                                  setStudentDraft({ ...studentDraft, name: e.target.value })
                                }
                                placeholder="Student Name"
                                className={`h-7 w-full rounded border bg-white px-2 text-xs focus:outline-none ${activeTheme.cardBorder} ${activeTheme.inputFocus}`}
                              />
                              <input
                                type="text"
                                value={studentDraft.fatherName}
                                onChange={(e) =>
                                  setStudentDraft({ ...studentDraft, fatherName: e.target.value })
                                }
                                placeholder="Father Name"
                                className={`h-7 w-full rounded border bg-white px-2 text-xs focus:outline-none ${activeTheme.cardBorder} ${activeTheme.inputFocus}`}
                              />
                              <input
                                type="text"
                                value={studentDraft.whatsapp}
                                onChange={(e) =>
                                  setStudentDraft({ ...studentDraft, whatsapp: e.target.value })
                                }
                                placeholder="WhatsApp (03492827867)"
                                className={`h-7 w-full rounded border bg-white px-2 font-mono text-[11px] focus:outline-none ${activeTheme.cardBorder} ${activeTheme.inputFocus}`}
                              />
                            </div>
                          ) : (
                            <div className="min-w-[170px]">
                              <div className="font-semibold text-[#111C16]">
                                {st.name || '—'}
                              </div>
                              <div className="text-[11px] text-[#52635A]">
                                S/O: {st.fatherName || 'Not set'}
                              </div>
                              <div className="font-mono text-[10px] text-[#7A8C82] tabular-nums">
                                {st.whatsapp ? formatPhoneDisplay(st.whatsapp) : 'No WhatsApp'}
                              </div>
                            </div>
                          )}
                        </td>

                        {/* 10+ Editable Subject Marks Cells */}
                        {subjects.map((sub) => (
                          <td key={sub.id} className="px-1.5 py-2 text-center">
                            <input
                              type="text"
                              inputMode="decimal"
                              value={stMarks[sub.id] || ''}
                              onChange={(e) => handleMarkChange(st.id, sub.id, e.target.value)}
                              placeholder="—"
                              aria-label={`${sub.name || 'Subject'} marks for Roll ${st.rollNo}`}
                              className={`h-8 w-16 rounded-md border border-[#DCE4DF] bg-white text-center font-mono text-xs tabular-nums text-[#111C16] placeholder:text-[#B5C3BC] focus:outline-none ${activeTheme.inputFocus}`}
                            />
                          </td>
                        ))}

                        {/* Auto-Calculated Obtained / Max */}
                        <td className="border-l border-[#EEF2EF] px-3 py-2 text-center font-mono font-bold tabular-nums text-[#111C16]">
                          {hasMarks ? (
                            <span>
                              {Number(totalObtained.toFixed(1))} / {totalMax}
                            </span>
                          ) : (
                            <span className="font-normal text-[#A0B0A7]">—</span>
                          )}
                        </td>

                        {/* Auto-Calculated Percentage & Grade */}
                        <td className="px-3 py-2 text-center">
                          {hasMarks && grade ? (
                            <div>
                              <div className={`font-mono font-bold tabular-nums ${grade.colorClass}`}>
                                {percentage.toFixed(1)}%
                              </div>
                              <div className={`text-[10px] font-bold ${grade.colorClass}`}>
                                Grade {grade.label}
                              </div>
                            </div>
                          ) : (
                            <span className="text-[#A0B0A7]">—</span>
                          )}
                        </td>

                        {/* Row Actions: Edit/Save Name & Father Name + WhatsApp Result Button */}
                        <td className="px-3 py-2 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            {isEditingThis ? (
                              <>
                                <button
                                  type="button"
                                  disabled={savingStudent}
                                  onClick={() => handleSaveStudent(st)}
                                  className={`inline-flex items-center gap-1 rounded-md px-2 py-1.5 text-[11px] font-semibold ${activeTheme.primaryBtn}`}
                                >
                                  <Save className="h-3 w-3" />
                                  Save
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setEditingStudentId(null)}
                                  aria-label="Cancel edit"
                                  className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[#DCE4DF] bg-white text-[#52635A]"
                                >
                                  <X className="h-3.5 w-3.5" />
                                </button>
                              </>
                            ) : (
                              <>
                                <button
                                  type="button"
                                  onClick={() => startEditStudent(st)}
                                  title="Edit Name, Father Name & WhatsApp"
                                  className={`inline-flex items-center gap-1 rounded-md border px-2 py-1.5 text-[11px] font-semibold ${activeTheme.secondaryBtn}`}
                                >
                                  <Edit3 className={`h-3 w-3 ${activeTheme.iconColor}`} />
                                  Edit
                                </button>
                                {st.whatsapp ? (
                                  <a
                                    href={buildWhatsAppHref(st.whatsapp, resultLetter)}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    title={`Send result card to ${st.name || `Roll #${st.rollNo}`} on WhatsApp`}
                                    className="inline-flex items-center gap-1 whitespace-nowrap rounded-md bg-[#16A34A] px-2.5 py-1.5 text-[11px] font-semibold text-white transition-colors hover:bg-[#15803D]"
                                  >
                                    <MessageSquare className="h-3 w-3" />
                                    WhatsApp
                                  </a>
                                ) : (
                                  <span className="rounded-md border border-[#DCE4DF] bg-[#F4F7F5] px-2 py-1.5 text-[10px] text-[#8C9C93]">
                                    No No.
                                  </span>
                                )}
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                  {filteredStudents.length === 0 && (
                    <tr>
                      <td
                        colSpan={subjects.length + 5}
                        className="px-4 py-10 text-center text-sm text-[#52635A]"
                      >
                        No students matched your search.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            )}
          </div>
        )}
      </div>

      {/* Bottom Complete Class WhatsApp Bar — Send ALL Students' Results Together */}
      {(() => {
        const allStudentsList = detail?.section.students || [];
        const allComputedRows = allStudentsList.map((st) => {
          if (isCombinedView) {
            const s1 = computeTotals(sem1Subjects, sem1Marks[st.id] || {});
            const s2 = computeTotals(sem2Subjects, sem2Marks[st.id] || {});
            const grandObtained = Number((s1.totalObtained + s2.totalObtained).toFixed(2));
            const grandMax = s1.totalMax + s2.totalMax;
            const hasGrand = grandMax > 0;
            const grandPct = hasGrand ? (grandObtained / grandMax) * 100 : 0;
            return {
              rollNo: st.rollNo,
              studentName: st.name,
              fatherName: st.fatherName,
              totalObtained: grandObtained,
              totalMax: grandMax,
              percentage: grandPct,
              gradeLabel: hasGrand ? computeGradeLabel(grandPct).label : '—',
              hasMarks: hasGrand,
              sem1Summary: s1.hasMarks ? `${Number(s1.totalObtained.toFixed(1))}/${s1.totalMax}` : undefined,
              sem2Summary: s2.hasMarks ? `${Number(s2.totalObtained.toFixed(1))}/${s2.totalMax}` : undefined,
            };
          }
          const stMarks = sectionMarks[st.id] || {};
          const calc = computeTotals(subjects, stMarks);
          return {
            rollNo: st.rollNo,
            studentName: st.name,
            fatherName: st.fatherName,
            totalObtained: calc.totalObtained,
            totalMax: calc.totalMax,
            percentage: calc.percentage,
            gradeLabel: calc.hasMarks ? computeGradeLabel(calc.percentage).label : '—',
            hasMarks: calc.hasMarks,
          };
        });

        const withMarksCount = allComputedRows.filter((r) => r.hasMarks).length;
        const rowsToSend =
          onlyWithMarks && withMarksCount > 0
            ? allComputedRows.filter((r) => r.hasMarks)
            : allComputedRows;

        const termLabel = isSemesterClass
          ? isCombinedView
            ? 'Combined (1st + 2nd Semester)'
            : activeSemesterLabel
          : undefined;

        const completeReportText = formatAllStudentsResultReport({
          classLevel: detail?.section.classLevel || selectedClass,
          sectionLetter: detail?.section.sectionLetter || 'A',
          teacherName: activeTeacherName,
          date: todayDate,
          termLabel,
          rows: rowsToSend,
        });

        const fallbackPhone =
          allStudentsList.find((s) => normalizeDigits(s.whatsapp).length >= 10)?.whatsapp ||
          '03492827867';
        const effectivePhone = bulkWhatsappPhone.trim() || fallbackPhone;
        const validBulkPhone = normalizeDigits(effectivePhone).length >= 10;
        const bulkHref = validBulkPhone
          ? buildWhatsAppHref(effectivePhone, completeReportText)
          : '#';
        const isLongReport = completeReportText.length > 3500;

        const handleCopyReport = async () => {
          try {
            await navigator.clipboard.writeText(completeReportText);
            setCopiedBulk(true);
            showToast(`Copied complete result report (${rowsToSend.length} students).`);
            setTimeout(() => setCopiedBulk(false), 2500);
          } catch {
            setError('Could not copy automatically. Please select and copy manually.');
          }
        };

        return (
          <div className="rounded-xl border border-[#BBD8C5] bg-[#F1F8F3] p-5 shadow-xs">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <MessageSquare className="h-5 w-5 text-[#16A34A]" />
                  <h2 className="font-display text-base font-bold text-[#0D5C3A]">
                    Send All Students&apos; Results Together on WhatsApp
                  </h2>
                </div>
                <p className="text-xs text-[#3A614E]">
                  Class <strong>{selectedSectionId}</strong>
                  {termLabel ? ` · ${termLabel}` : ''} —{' '}
                  <strong>{rowsToSend.length}</strong> students included ({withMarksCount} with marks entered out of {allStudentsList.length}).
                </p>
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-[#111C16]">
                    <input
                      type="checkbox"
                      checked={onlyWithMarks}
                      onChange={(e) => setOnlyWithMarks(e.target.checked)}
                      className="h-4 w-4 rounded border-[#BBD8C5] text-[#16A34A] focus:ring-[#16A34A]"
                    />
                    Include only students with marks ({withMarksCount})
                  </label>
                  {isLongReport && (
                    <span className="text-[11px] font-medium text-[#8F3A06]">
                      Large list ({rowsToSend.length} rows) — use &ldquo;Copy Report&rdquo; if WhatsApp shortens long links.
                    </span>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <div className="flex flex-col">
                  <label
                    htmlFor="bulk-result-whatsapp"
                    className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-[#3A614E]"
                  >
                    Recipient WhatsApp
                  </label>
                  <input
                    id="bulk-result-whatsapp"
                    type="text"
                    value={bulkWhatsappPhone}
                    onChange={(e) => setBulkWhatsappPhone(e.target.value)}
                    placeholder="03492827867"
                    className="h-10 w-44 rounded-lg border border-[#BBD8C5] bg-white px-3 font-mono text-xs tabular-nums text-[#111C16] focus:border-[#16A34A] focus:outline-none"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-4">
                  <button
                    type="button"
                    onClick={handleCopyReport}
                    className="inline-flex h-10 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#BBD8C5] bg-white px-3.5 text-xs font-semibold text-[#0D5C3A] transition-colors hover:bg-[#E6F2EC]"
                  >
                    {copiedBulk ? <Check className="h-4 w-4 text-[#16A34A]" /> : <Copy className="h-4 w-4" />}
                    {copiedBulk ? 'Copied!' : 'Copy Report'}
                  </button>

                  {validBulkPhone ? (
                    <a
                      href={bulkHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-10 items-center gap-2 whitespace-nowrap rounded-lg bg-[#16A34A] px-5 text-sm font-bold text-white shadow-xs transition-colors hover:bg-[#15803D]"
                    >
                      <MessageSquare className="h-4 w-4" />
                      Send All on WhatsApp
                    </a>
                  ) : (
                    <span className="inline-flex h-10 items-center rounded-lg border border-[#DCE4DF] bg-white px-4 text-xs font-medium text-[#7A8C82]">
                      Enter valid WhatsApp number
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
