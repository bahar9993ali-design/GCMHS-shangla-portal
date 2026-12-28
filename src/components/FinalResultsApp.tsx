import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Award,
  BookOpen,
  Calendar,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Edit3,
  FileText,
  GraduationCap,
  Mail,
  Medal,
  MessageCircle,
  Printer,
  Save,
  Search,
  Settings2,
  Trash2,
  Trophy,
  UserCheck,
  UserPlus,
  UserX,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import {
  DATA_UPDATED_EVENT,
  MAX_STUDENTS_PER_SECTION,
  RESULT_CLASSES,
  RESULT_SECTIONS,
  SCHOOL_LETTER_PRESETS,
  SCHOOL_SUBTITLE,
  SCHOOL_TITLE,
  addStudentToSection,
  buildWhatsAppShareUrl,
  computeStudentResult,
  computeSummary,
  computeToppersAndPositions,
  deleteStudentRecord,
  formatAttendanceGroupWhatsApp,
  formatBulkResultsWhatsAppMessage,
  formatBulkSubjectsWhatsAppMessage,
  formatExamLetterWhatsApp,
  formatIndividualAbsentLetterWhatsApp,
  formatPrincipalSchoolLetter,
  formatStudentResultSummaryWhatsAppMessage,
  formatStudentSubjectsOnlyWhatsAppMessage,
  formatSubgroupWhatsAppMessage,
  getAllClassSectionKeys,
  getClassExamLetter,
  getPrincipalName,
  getSectionAttendanceMap,
  getSectionResultData,
  getTodayDateKey,
  isSemesterClass,
  markAllSectionAttendance,
  saveClassExamLetter,
  savePrincipalName,
  saveSectionClassMeta,
  saveStudentMarks,
  setStudentAttendanceStatus,
  updateStudentParentPhone,
  type ResultClassLevel,
  type ResultSection,
  type SchoolLetterPreset,
  type StudentCardRecord,
  type StudentSubgroup,
  type SubjectScore,
} from '../utils/finalResultsStore';
import {
  isValidMarks,
  isValidPhoneInput,
  isValidStudentName,
} from '../utils/backupStore';
import { normalizeDigits } from '../utils/whatsapp';
import { DmcPrintModal, type DmcData } from './DmcPrintModal';
import { EditStudentResultModal } from './EditStudentResultModal';
import { PaginationBar } from './PaginationBar';
import { SchoolLogo } from './SchoolLogo';
import { SchoolToppersView } from './SchoolToppersView';

type RoomTab = 'result' | 'subjects' | 'attendance' | 'letter';
type ClassLetterKind = 'exam' | 'absent' | 'custom';

const CLASS_BAND_STYLES: Record<
  ResultClassLevel,
  { heading: string; button: string; activeBg: string; countText: string }
> = {
  '6th': {
    heading: 'text-blue-700',
    button:
      'border-2 border-[#D4AF37]/70 bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 text-white hover:opacity-95 shadow-md',
    activeBg: 'bg-blue-700',
    countText: 'text-[#FFE082]',
  },
  '7th': {
    heading: 'text-teal-700',
    button:
      'border-2 border-[#D4AF37]/70 bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-600 text-white hover:opacity-95 shadow-md',
    activeBg: 'bg-teal-700',
    countText: 'text-[#FFE082]',
  },
  '8th': {
    heading: 'text-purple-700',
    button:
      'border-2 border-[#D4AF37] bg-gradient-to-r from-orange-500 via-pink-500 to-purple-600 text-white hover:opacity-95 shadow-md',
    activeBg: 'bg-purple-700',
    countText: 'text-[#FFE082]',
  },
  '9th': {
    heading: 'text-red-700',
    button:
      'border-2 border-[#D4AF37]/70 bg-gradient-to-r from-orange-500 via-red-500 to-rose-600 text-white hover:opacity-95 shadow-md',
    activeBg: 'bg-red-700',
    countText: 'text-[#FFE082]',
  },
  '10th': {
    heading: 'text-pink-700',
    button:
      'border-2 border-[#D4AF37]/70 bg-gradient-to-r from-pink-600 via-fuchsia-600 to-purple-700 text-white hover:opacity-95 shadow-md',
    activeBg: 'bg-pink-700',
    countText: 'text-[#FFE082]',
  },
};

export function FinalResultsApp() {
  // Navigation: null => Dashboard, non-null => That Class's Teacher Room
  const [activeClass, setActiveClass] = useState<ResultClassLevel | null>(null);
  const [activeSection, setActiveSection] = useState<ResultSection | null>(null);
  const [roomTab, setRoomTab] = useState<RoomTab>('result');
  const [subgroup, setSubgroup] = useState<StudentSubgroup>('all');
  const [dateKey, setDateKey] = useState<string>(getTodayDateKey);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [dataVersion, setDataVersion] = useState(0);
  const [toast, setToast] = useState('');

  // All School Letter (Dashboard Principal Message Box)
  const [principalName, setPrincipalName] = useState<string>(getPrincipalName);
  const [letterPreset, setLetterPreset] = useState<SchoolLetterPreset>('exam');
  const [schoolLetterText, setSchoolLetterText] = useState<string>(
    SCHOOL_LETTER_PRESETS.exam.body,
  );
  const [targetAllSchool, setTargetAllSchool] = useState(true);
  const [selectedSchoolKeys, setSelectedSchoolKeys] = useState<string[]>([]);

  // Class Letter Tab State
  const [classLetterKind, setClassLetterKind] = useState<ClassLetterKind>('exam');
  const [examLetterDate, setExamLetterDate] = useState<string>(getTodayDateKey);
  const [examLetterSubject, setExamLetterSubject] = useState<string>('Mathematics');
  const [customClassLetter, setCustomClassLetter] = useState(
    'Dear Parents, please pay special attention to your child’s daily attendance and studies. Thank you!',
  );
  const [absentPhoneDrafts, setAbsentPhoneDrafts] = useState<Record<string, string>>({});

  // Modals
  const [editingStudent, setEditingStudent] = useState<StudentCardRecord | null>(null);
  const [dmcData, setDmcData] = useState<DmcData | null>(null);
  const [showToppersModal, setShowToppersModal] = useState(false);
  const [selectedBatchIndex, setSelectedBatchIndex] = useState<number | null>(null);
  const [showEditClassModal, setShowEditClassModal] = useState(false);
  const [draftTeacherName, setDraftTeacherName] = useState('');
  const [draftSubject, setDraftSubject] = useState('');
  const [draftTeacherPhone, setDraftTeacherPhone] = useState('');
  const [newStudentName, setNewStudentName] = useState('');
  const [newStudentFather, setNewStudentFather] = useState('');
  const [newStudentPhone, setNewStudentPhone] = useState('');

  // Option 2 (SUBJECTS MARKS) inline edit state
  const [subjectsSemTab, setSubjectsSemTab] = useState<'sem1' | 'sem2'>('sem1');
  const [inlineEditingId, setInlineEditingId] = useState<string | null>(null);
  const [inlineSubjectsDraft, setInlineSubjectsDraft] = useState<SubjectScore[]>([]);

  // Pagination (20 students per page for smooth mobile performance with 110 students)
  const PAGE_SIZE = 20;
  const [currentPage, setCurrentPage] = useState(1);

  const showToast = (msg: string) => setToast(msg);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(''), 3000);
    return () => clearTimeout(t);
  }, [toast]);

  // Live Auto-Sync: refresh instantly when any view updates localStorage
  useEffect(() => {
    const handleSync = () => setDataVersion((v) => v + 1);
    window.addEventListener(DATA_UPDATED_EVENT, handleSync);
    window.addEventListener('storage', handleSync);
    return () => {
      window.removeEventListener(DATA_UPDATED_EVENT, handleSync);
      window.removeEventListener('storage', handleSync);
    };
  }, []);

  const allClassButtons = useMemo(() => {
    void dataVersion;
    return getAllClassSectionKeys().map((entry) => {
      const { meta, students } = getSectionResultData(entry.classLevel, entry.section);
      return {
        ...entry,
        teacherName: meta.teacherName,
        subject: meta.subject,
        studentCount: students.length,
      };
    });
  }, [dataVersion]);

  const roomData = useMemo(() => {
    void dataVersion;
    if (!activeClass || !activeSection) return null;
    return getSectionResultData(activeClass, activeSection);
  }, [activeClass, activeSection, dataVersion]);

  const attendanceMap = useMemo(() => {
    void dataVersion;
    if (!activeClass || !activeSection) return {};
    return getSectionAttendanceMap(activeClass, activeSection, dateKey);
  }, [activeClass, activeSection, dateKey, dataVersion]);

  const { toppers, positionMap } = useMemo(() => {
    if (!roomData) return { toppers: [], positionMap: {} };
    return computeToppersAndPositions(roomData.students);
  }, [roomData]);

  const subgroupBuckets = useMemo(() => {
    const students = roomData?.students || [];
    const topperIds = new Set(toppers.map((t) => t.student.id));
    const topperList = students.filter(
      (st) => topperIds.has(st.id) || computeStudentResult(st).combine.percentage >= 80,
    );
    const failList = students.filter((st) => !computeStudentResult(st).combine.passed);
    const absentList = students.filter((st) => attendanceMap[st.id] === 'absent');
    return {
      all: students,
      toppers: topperList,
      fail: failList,
      absent: absentList,
    };
  }, [roomData, toppers, attendanceMap]);

  const studentBatches = useMemo(() => {
    const list = roomData?.students || [];
    const chunks: Array<{
      index: number;
      start: number;
      end: number;
      count: number;
      label: string;
      students: StudentCardRecord[];
    }> = [];
    for (let start = 0, idx = 0; start < list.length; start += 9, idx++) {
      const end = Math.min(start + 9, list.length);
      const slice = list.slice(start, end);
      chunks.push({
        index: idx,
        start,
        end,
        count: slice.length,
        label: `${start + 1} to ${end} (${slice.length})`,
        students: slice,
      });
    }
    return chunks;
  }, [roomData]);

  const visibleStudents = useMemo(() => {
    const base =
      selectedBatchIndex !== null && studentBatches[selectedBatchIndex]
        ? studentBatches[selectedBatchIndex].students
        : subgroupBuckets[subgroup] || [];
    const q = searchQuery.trim().toLowerCase();
    if (!q) return base;
    return base.filter(
      (st) =>
        st.name.toLowerCase().includes(q) ||
        st.fatherName.toLowerCase().includes(q) ||
        String(st.rollNo).includes(q),
    );
  }, [selectedBatchIndex, studentBatches, subgroupBuckets, subgroup, searchQuery]);

  useEffect(() => {
    setCurrentPage(1);
  }, [activeClass, activeSection, roomTab, subgroup, selectedBatchIndex, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(visibleStudents.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const pagedStudents = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return visibleStudents.slice(start, start + PAGE_SIZE);
  }, [visibleStudents, safePage]);

  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);
  const selectedStudents = useMemo(
    () => (roomData?.students || []).filter((st) => selectedSet.has(st.id)),
    [roomData, selectedSet],
  );
  const allVisibleSelected =
    visibleStudents.length > 0 && visibleStudents.every((st) => selectedSet.has(st.id));

  const openClassRoom = (cls: ResultClassLevel, sec: ResultSection) => {
    setActiveClass(cls);
    setActiveSection(sec);
    setRoomTab('result');
    setSubjectsSemTab('sem1');
    setInlineEditingId(null);
    setInlineSubjectsDraft([]);
    setSubgroup('all');
    setSelectedBatchIndex(null);
    setSearchQuery('');
    setSelectedIds([]);
    const savedLetter = getClassExamLetter(cls, sec);
    setExamLetterDate(savedLetter?.examDate || getTodayDateKey());
    setExamLetterSubject(savedLetter?.subject || 'Mathematics');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const goDashboard = () => {
    setActiveClass(null);
    setActiveSection(null);
    setInlineEditingId(null);
    setInlineSubjectsDraft([]);
    setSearchQuery('');
    setSelectedIds([]);
    setSelectedBatchIndex(null);
    setSubgroup('all');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const startInlineSubjectsEdit = (st: StudentCardRecord) => {
    const activeList =
      isSemesterClass(st.classLevel) && subjectsSemTab === 'sem2' ? st.sem2 : st.sem1;
    setInlineEditingId(st.id);
    setInlineSubjectsDraft(activeList.map((s) => ({ ...s })));
  };

  const cancelInlineSubjectsEdit = () => {
    setInlineEditingId(null);
    setInlineSubjectsDraft([]);
  };

  const saveInlineSubjectsEdit = (st: StudentCardRecord) => {
    const badSubject = inlineSubjectsDraft.find((s) => !s.name.trim());
    if (badSubject) {
      showToast('Please sahi likhein — subject name cannot be empty.');
      return;
    }
    const badMark = inlineSubjectsDraft.find((s) => !isValidMarks(s.obtained, 100));
    if (badMark) {
      showToast(`Please sahi likhein — marks for ${badMark.name} must be 0 to 100.`);
      return;
    }
    const useSem2 = isSemesterClass(st.classLevel) && subjectsSemTab === 'sem2';
    const updated: StudentCardRecord = {
      ...st,
      sem1: useSem2
        ? st.sem1
        : inlineSubjectsDraft.map((s) => ({
            ...s,
            name: s.name.trim(),
            obtained: Math.round(Number(s.obtained)),
            total: 100,
          })),
      sem2: useSem2
        ? inlineSubjectsDraft.map((s) => ({
            ...s,
            name: s.name.trim(),
            obtained: Math.round(Number(s.obtained)),
            total: 100,
          }))
        : st.sem2,
    };
    saveStudentMarks(updated);
    setInlineEditingId(null);
    setInlineSubjectsDraft([]);
    setDataVersion((v) => v + 1);
    showToast(`Saved ${st.name} subjects marks — Total & % updated!`);
  };

  const handleToggleSelectAll = () => {
    if (allVisibleSelected) {
      const visibleIds = new Set(visibleStudents.map((s) => s.id));
      setSelectedIds((prev) => prev.filter((id) => !visibleIds.has(id)));
    } else {
      setSelectedIds((prev) =>
        Array.from(new Set([...prev, ...visibleStudents.map((s) => s.id)])),
      );
    }
  };

  const handleToggleStudent = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const openEditClassInfo = () => {
    if (!roomData) return;
    setDraftTeacherName(roomData.meta.teacherName);
    setDraftSubject(roomData.meta.subject);
    setDraftTeacherPhone(roomData.meta.teacherPhone || '');
    setNewStudentName('');
    setNewStudentFather('');
    setNewStudentPhone('');
    setShowEditClassModal(true);
  };

  const handleSaveClassInfo = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeClass || !activeSection) return;
    if (!isValidStudentName(draftTeacherName)) {
      showToast('Please sahi likhein — enter a valid teacher name (at least 2 letters).');
      return;
    }
    if (!isValidPhoneInput(draftTeacherPhone)) {
      showToast('Please sahi likhein — enter a valid WhatsApp number (10–15 digits).');
      return;
    }
    saveSectionClassMeta(activeClass, activeSection, {
      teacherName: draftTeacherName.trim(),
      subject: draftSubject.trim(),
      teacherPhone: draftTeacherPhone.trim(),
    });
    setDataVersion((v) => v + 1);
    setShowEditClassModal(false);
    showToast(`Saved Class ${activeClass} ${activeSection} info.`);
  };

  const openStudentDmc = (st: StudentCardRecord) => {
    if (!roomData) return;
    const res = computeStudentResult(st);
    const pos = positionMap[st.id]?.label;
    setDmcData({
      schoolName: SCHOOL_TITLE,
      subtitle: SCHOOL_SUBTITLE,
      studentName: st.name,
      fatherName: st.fatherName,
      rollNo: String(st.rollNo),
      classLabel: `Class ${st.classLevel}`,
      sectionLabel: `Section ${st.section}`,
      teacherName: roomData.meta.teacherName,
      year: String(new Date().getFullYear()),
      subjectsHeading: 'Subject-Wise Marks',
      subjects: st.sem1.map((s) => ({
        name: s.name,
        total: s.total || 100,
        obtained: s.obtained,
      })),
      totalMarks: res.combine.total,
      obtainedMarks: res.combine.obtained,
      percentage: res.combine.percentage,
      grade: res.combine.grade,
      position: pos,
      statusLabel: res.combine.statusLabel,
      sem1: res.hasSemesters
        ? {
            subjects: st.sem1.map((s) => ({
              name: s.name,
              total: s.total || 100,
              obtained: s.obtained,
            })),
            totalMarks: res.sem1.total,
            obtainedMarks: res.sem1.obtained,
            percentage: res.sem1.percentage,
          }
        : undefined,
      sem2: res.hasSemesters
        ? {
            subjects: st.sem2.map((s) => ({
              name: s.name,
              total: s.total || 100,
              obtained: s.obtained,
            })),
            totalMarks: res.sem2.total,
            obtainedMarks: res.sem2.obtained,
            percentage: res.sem2.percentage,
          }
        : undefined,
    });
  };

  const handleAddStudent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeClass || !activeSection) return;
    if (!isValidStudentName(newStudentName)) {
      showToast('Please sahi likhein — enter a valid student name (at least 2 letters).');
      return;
    }
    if (!isValidPhoneInput(newStudentPhone)) {
      showToast('Please sahi likhein — enter a valid WhatsApp number (10–15 digits).');
      return;
    }
    const added = addStudentToSection({
      classLevel: activeClass,
      section: activeSection,
      name: newStudentName.trim(),
      fatherName: newStudentFather.trim(),
      parentWhatsapp: newStudentPhone.trim(),
    });
    if (!added) {
      showToast(
        `Class ${activeClass} ${activeSection} has reached the limit of ${MAX_STUDENTS_PER_SECTION} students.`,
      );
      return;
    }
    setNewStudentName('');
    setNewStudentFather('');
    setNewStudentPhone('');
    setDataVersion((v) => v + 1);
    showToast(`Added ${added.name} (Roll #${added.rollNo}) to Class ${activeClass} ${activeSection}.`);
  };

  const handleSaveStudent = (updated: StudentCardRecord) => {
    saveStudentMarks(updated);
    setEditingStudent(null);
    setDataVersion((v) => v + 1);
    showToast(`Saved ${updated.name} — Totals & Toppers updated.`);
  };

  const handlePickPreset = (preset: SchoolLetterPreset) => {
    setLetterPreset(preset);
    setSchoolLetterText(SCHOOL_LETTER_PRESETS[preset].body);
  };

  const toggleSchoolTargetClass = (key: string) => {
    setTargetAllSchool(false);
    setSelectedSchoolKeys((prev) =>
      prev.includes(key) ? prev.filter((item) => item !== key) : [...prev, key],
    );
  };

  const principalLetterTargetLabel = targetAllSchool
    ? 'All School (Classes 6th to 10th)'
    : selectedSchoolKeys.length > 0
      ? selectedSchoolKeys.map((k) => k.replace('-', ' ')).join(', ')
      : 'All School (Classes 6th to 10th)';

  const principalLetterUrl = buildWhatsAppShareUrl(
    formatPrincipalSchoolLetter({
      presetTitle: SCHOOL_LETTER_PRESETS[letterPreset].title,
      targetLabel: principalLetterTargetLabel,
      message: schoolLetterText,
      principalName,
      dateKey,
    }),
  );

  // Build a SINGLE combined WhatsApp message for ALL selected students (e.g. 9 students = 1 message)
  const buildCombinedShareUrl = (targetList: StudentCardRecord[]): string => {
    if (!activeClass || !activeSection || !roomData || targetList.length === 0) {
      return 'https://wa.me/';
    }
    const hasSem = isSemesterClass(activeClass);
    const activeSemKey: 'sem1' | 'sem2' = hasSem ? subjectsSemTab : 'sem1';

    if (roomTab === 'subjects') {
      return buildWhatsAppShareUrl(
        formatBulkSubjectsWhatsAppMessage({
          classLevel: activeClass,
          section: activeSection,
          teacherName: roomData.meta.teacherName,
          teacherPhone: roomData.meta.teacherPhone,
          semester: activeSemKey,
          students: targetList,
          dateKey,
        }),
      );
    }

    if (roomTab === 'attendance') {
      return buildWhatsAppShareUrl(
        formatAttendanceGroupWhatsApp({
          classLevel: activeClass,
          section: activeSection,
          teacherName: roomData.meta.teacherName,
          teacherPhone: roomData.meta.teacherPhone,
          dateKey,
          students: targetList,
          attendanceMap,
        }),
      );
    }

    if (roomTab === 'letter') {
      if (classLetterKind === 'absent') {
        return buildWhatsAppShareUrl(
          formatSubgroupWhatsAppMessage({
            subgroup: 'absent',
            classLevel: activeClass,
            section: activeSection,
            teacherName: roomData.meta.teacherName,
            teacherPhone: roomData.meta.teacherPhone,
            dateKey,
            students: targetList,
            positions: positionMap,
          }),
        );
      }

      if (classLetterKind === 'exam') {
        return buildWhatsAppShareUrl(
          formatExamLetterWhatsApp({
            classLevel: activeClass,
            section: activeSection,
            examDate: examLetterDate,
            subject: examLetterSubject,
            teacherName: roomData.meta.teacherName,
            teacherPhone: roomData.meta.teacherPhone,
          }),
        );
      }

      return buildWhatsAppShareUrl(
        [
          `GCMHS - Centennial Model High School Shangla`,
          `*CLASS LETTER*`,
          ``,
          `Class: *${activeClass} - Section ${activeSection}*`,
          ``,
          `Dear Students / Dear Parents,`,
          ``,
          customClassLetter.trim(),
          ``,
          `Thank you.`,
          `Principal - GCMHS Shangla`,
        ].join('\n'),
      );
    }

    // Default: RESULT tab — combined message containing all selected students (e.g. 9 in 1)
    return buildWhatsAppShareUrl(
      formatBulkResultsWhatsAppMessage({
        classLevel: activeClass,
        section: activeSection,
        teacherName: roomData.meta.teacherName,
        teacherPhone: roomData.meta.teacherPhone,
        students: targetList,
        positions: positionMap,
        dateKey,
      }),
    );
  };

  const activeShareTarget =
    selectedStudents.length > 0 ? selectedStudents : visibleStudents;
  const combinedShareUrl = buildCombinedShareUrl(activeShareTarget);

  const scrollToStudent = (id: string) => {
    const el = document.getElementById(`student-card-${id}`);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const podiumStyles = [
    {
      container:
        'bg-[#FEF9C3] border-[#FDE68A] text-[#0D5C3A]',
      label: '1st Position',
      emoji: '🥇',
      muted: 'text-[#854D0E]',
      pct: 'text-[#0D5C3A]',
      Icon: Trophy,
    },
    {
      container:
        'bg-[#F8FAF9] border-[#94A3B8] text-[#0F172A]',
      label: '2nd Position',
      emoji: '🥈',
      muted: 'text-[#475569]',
      pct: 'text-[#1E293B]',
      Icon: Medal,
    },
    {
      container:
        'bg-[#FEF9C3] border-[#FB923C] text-[#431407]',
      label: '3rd Position',
      emoji: '🥉',
      muted: 'text-[#9A3412]',
      pct: 'text-[#7C2D12]',
      Icon: Award,
    },
  ];

  // Computed Attendance counts for active room
  const attCounts = useMemo(() => {
    const list = roomData?.students || [];
    let present = 0;
    let absent = 0;
    list.forEach((st) => {
      if (attendanceMap[st.id] === 'present') present++;
      else if (attendanceMap[st.id] === 'absent') absent++;
    });
    return { present, absent, unmarked: Math.max(0, list.length - present - absent) };
  }, [roomData, attendanceMap]);

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#F8FAF9] text-[#111C16]">
      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl border border-[#DCE5DF] bg-[#0D5C3A] px-4 py-3 text-xs font-semibold text-white shadow-lg print:hidden">
          <Check className="h-4 w-4 text-[#6EE7B7]" />
          <span>{toast}</span>
        </div>
      )}

      {/* Dark Green Top Navigation Bar — Bold Italic Text */}
      <header className="sticky top-0 z-30 border-b-2 border-[#D4AF37] bg-[#073320] text-white shadow-md print:hidden">
        <div className="mx-auto flex min-h-14 max-w-6xl flex-wrap items-center justify-between gap-2 px-3 py-2 sm:h-16 sm:flex-nowrap sm:gap-4 sm:px-6 sm:py-0">
          <button
            type="button"
            onClick={goDashboard}
            className="flex min-w-0 items-center gap-2 text-left shrink-0"
          >
            <SchoolLogo sizeClass="h-8 w-8 sm:h-9 sm:w-9" alt="GCMHS Shangla Logo" />
            <span className="font-display text-sm font-black italic tracking-tight text-white whitespace-nowrap sm:text-base">
              GCMHS Shangla
            </span>
          </button>

          <div className="flex items-center gap-1.5 shrink-0 sm:order-3 sm:gap-2">
            <button
              type="button"
              onClick={() => setShowToppersModal(true)}
              className="btn-wave inline-flex items-center gap-1 rounded-[20px] bg-gradient-to-r from-orange-500 via-amber-500 to-pink-500 px-3 py-1.5 text-[11px] font-extrabold italic text-white shadow-sm hover:opacity-95 whitespace-nowrap sm:px-3.5 sm:py-2 sm:text-xs"
            >
              <Trophy className="h-3.5 w-3.5 text-[#FFE082]" />
              <span>Toppers</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="btn-wave inline-flex items-center gap-1 rounded-[20px] bg-gradient-to-r from-pink-600 via-purple-600 to-blue-600 px-3 py-1.5 text-[11px] font-extrabold italic text-white shadow-sm hover:opacity-95 whitespace-nowrap sm:px-3.5 sm:py-2 sm:text-xs"
            >
              <Printer className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Print</span>
            </button>
          </div>

          <nav className="flex w-full min-w-0 items-center gap-1.5 border-t border-white/15 pt-1.5 text-xs font-bold italic sm:order-2 sm:w-auto sm:border-t-0 sm:pt-0 sm:gap-3 sm:text-sm">
            <button
              type="button"
              onClick={goDashboard}
              className={`whitespace-nowrap shrink-0 transition-colors ${
                !activeClass
                  ? 'text-[#FFE082]'
                  : 'text-white/85 hover:text-white'
              }`}
            >
              Dashboard
            </button>
            {activeClass && activeSection && (
              <>
                <span aria-hidden="true" className="text-white/40 shrink-0">/</span>
                <span className="min-w-0 truncate font-extrabold italic text-white">
                  Class {activeClass} {activeSection}
                </span>
              </>
            )}
          </nav>
        </div>
      </header>

      {/* ═══════════════════ VIEW 1: CLEAN DASHBOARD ═══════════════════ */}
      {!activeClass || !activeSection ? (
        <main className="mx-auto max-w-6xl space-y-8 px-4 py-6 sm:px-6 sm:py-8">
          {/* School Welcome Banner — Beautiful Gradient + Gold Border + 20px */}
          <section className="overflow-hidden rounded-[20px] border-2 border-[#D4AF37] bg-gradient-to-r from-orange-500 via-pink-500 to-purple-600 p-6 text-white shadow-lg sm:p-8">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-4">
                <div className="rounded-full bg-white/95 p-1 shadow-lg shrink-0">
                  <SchoolLogo sizeClass="h-14 w-14 sm:h-16 sm:w-16" alt={SCHOOL_TITLE} />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold italic text-white">{SCHOOL_SUBTITLE}</p>
                  <h1 className="heading-plain text-2xl font-black italic leading-tight tracking-tight text-white sm:text-3xl text-balance">
                    {SCHOOL_TITLE}
                  </h1>
                  <p className="mt-1 text-sm font-bold italic text-[#FFE082]">
                    Teacher Portal Dashboard · Select any Class to open its Teacher Room
                  </p>
                </div>
              </div>
              <div className="flex shrink-0 flex-col items-start gap-2 sm:items-end">
                <div className="text-left sm:text-right">
                  <div className="font-mono text-2xl font-extrabold italic tabular-nums text-white">
                    15 Classes
                  </div>
                  <div className="text-xs font-bold italic text-[#FFE082]">
                    6th to 10th · Sections A, B, C
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowToppersModal(true)}
                  className="btn-wave inline-flex items-center gap-1.5 rounded-[20px] border border-white bg-white/20 px-4 py-2 text-xs font-extrabold italic text-white backdrop-blur-xs hover:bg-white/30 whitespace-nowrap"
                >
                  <Trophy className="h-4 w-4 text-[#FFE082]" />
                  Top 10 School Toppers
                </button>
              </div>
            </div>
          </section>

          {/* ALL SCHOOL LETTER — Principal Message Box */}
          <section className="rounded-2xl border border-[#FDE68A]/60 bg-white p-5 shadow-sm sm:p-6">
            <div className="flex flex-col gap-2 border-b border-[#EEF2EF] pb-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FEF3C7] text-[#92400E]">
                  <Mail className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="font-display text-lg font-extrabold text-[#111C16]">
                    ALL SCHOOL LETTER — Principal Message
                  </h2>
                  <p className="text-xs text-[#52635A]">
                    Choose a ready letter, select target classes or All School, and share on WhatsApp.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <label className="text-xs font-semibold text-[#52635A] whitespace-nowrap">
                  Principal:
                </label>
                <input
                  type="text"
                  value={principalName}
                  onChange={(e) => {
                    setPrincipalName(e.target.value);
                    savePrincipalName(e.target.value);
                  }}
                  placeholder="Principal Name"
                  className="h-9 w-44 rounded-lg border border-[#DCE5DF] bg-[#F8FAF9] px-2.5 text-xs font-bold text-[#111C16] focus:border-[#0D5C3A] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div className="mt-4 space-y-4">
              {/* 3 Ready Letter Buttons */}
              <div className="flex flex-wrap items-center gap-2">
                {(
                  [
                    { key: 'exam' as SchoolLetterPreset, emoji: '📝', label: 'Exam Letter' },
                    { key: 'program' as SchoolLetterPreset, emoji: '🎉', label: 'Program Letter' },
                    { key: 'event' as SchoolLetterPreset, emoji: '🎤', label: 'Event Letter' },
                  ] as const
                ).map((item) => {
                  const active = letterPreset === item.key;
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => handlePickPreset(item.key)}
                      className={`btn-wave rounded-xl border px-4 py-2 text-xs font-bold whitespace-nowrap ${
                        active
                          ? 'border-[#0D5C3A] bg-[#0D5C3A] text-white'
                          : 'border-[#DCE5DF] bg-[#F8FAF9] text-[#111C16] hover:border-[#0D5C3A] hover:bg-[#F8FAF9]'
                      }`}
                    >
                      {item.emoji} {item.label}
                    </button>
                  );
                })}
              </div>

              {/* Target Classes Picker */}
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-bold text-[#111C16]">Send To:</span>
                  <button
                    type="button"
                    onClick={() => {
                      setTargetAllSchool(true);
                      setSelectedSchoolKeys([]);
                    }}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-bold whitespace-nowrap ${
                      targetAllSchool
                        ? 'border-[#0D5C3A] bg-[#0D5C3A] text-white'
                        : 'border-[#DCE5DF] bg-white text-[#52635A] hover:bg-[#F8FAF9]'
                    }`}
                  >
                    All School (6th–10th)
                  </button>
                  <span className="text-[11px] text-[#52635A]">or pick specific classes:</span>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {allClassButtons.map((btn) => {
                    const checked = !targetAllSchool && selectedSchoolKeys.includes(btn.key);
                    return (
                      <button
                        key={btn.key}
                        type="button"
                        onClick={() => toggleSchoolTargetClass(btn.key)}
                        className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
                          checked
                            ? 'border-[#D97706] bg-[#FEF3C7] text-[#78350F]'
                            : 'border-[#E2E8F0] bg-[#F8FAF9] text-[#475569] hover:border-[#0D5C3A]'
                        }`}
                      >
                        {checked ? '✓ ' : ''}{btn.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Message Text Area */}
              <textarea
                value={schoolLetterText}
                onChange={(e) => setSchoolLetterText(e.target.value)}
                rows={4}
                placeholder="Write your message here..."
                className="w-full rounded-xl border border-[#DCE5DF] bg-[#F8FAF9] p-3.5 text-sm leading-relaxed text-[#111C16] focus:border-[#0D5C3A] focus:bg-white focus:outline-none"
              />

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="text-xs text-[#52635A]">
                  To: <strong className="text-[#111C16]">{principalLetterTargetLabel}</strong>
                  <span aria-hidden="true" className="mx-1.5">·</span>
                  Signed: <strong className="text-[#0D5C3A]">{principalName || 'Principal'}</strong>
                </div>

                <a
                  href={principalLetterUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => showToast('Opening WhatsApp to share Principal Letter...')}
                  className="btn-wave inline-flex items-center gap-2 rounded-xl bg-[#25D366] px-5 py-2.5 text-sm font-bold text-white shadow-xs hover:bg-[#1EB858] whitespace-nowrap"
                >
                  <MessageCircle className="h-4 w-4" />
                  Share to WhatsApp
                </a>
              </div>
            </div>
          </section>

          {/* All 15 Classes Grid (6th A/B/C .. 10th A/B/C) */}
          <section className="space-y-5">
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="font-display text-xl font-extrabold tracking-tight text-[#111C16]">
                All Classes &amp; Sections
              </h2>
              <span className="text-xs font-medium text-[#52635A]">
                Click any class to open its Teacher Room
              </span>
            </div>

            <div className="space-y-4">
              {RESULT_CLASSES.map((cls) => {
                const style = CLASS_BAND_STYLES[cls];
                const items = allClassButtons.filter((b) => b.classLevel === cls);
                return (
                  <div
                    key={cls}
                    className="rounded-2xl border border-[#DCE5DF] bg-white p-4 sm:p-5"
                  >
                    <div className="mb-3 flex items-baseline justify-between">
                      <h3 className={`font-display text-base font-extrabold ${style.heading}`}>
                        Class {cls}
                      </h3>
                      <span className="text-xs font-medium text-[#52635A]">
                        {cls === '6th' || cls === '7th' || cls === '8th'
                          ? '1st & 2nd Semester'
                          : 'Board Class (10 Subjects)'}
                      </span>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-3">
                      {items.map((btn) => (
                        <button
                          key={btn.key}
                          type="button"
                          onClick={() => openClassRoom(btn.classLevel, btn.section)}
                          className={`card-wave flex items-center justify-between rounded-[20px] p-4 text-left transition-all ${style.button}`}
                        >
                          <div className="min-w-0 space-y-0.5">
                            <div className="font-display text-xl font-black italic text-white">
                              {btn.label}
                            </div>
                            <div className="truncate text-xs font-bold italic text-[#FFE082]">
                              👨‍🏫 {btn.teacherName}
                            </div>
                            <div className="text-[11px] font-bold italic text-white/90">
                              {btn.subject}
                            </div>
                          </div>
                          <div className="shrink-0 text-right">
                            <div className={`font-mono text-lg font-black italic tabular-nums ${style.countText}`}>
                              {btn.studentCount}
                            </div>
                            <div className="text-[11px] font-bold italic text-white/90">
                              Students
                            </div>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </main>
      ) : (
        /* ═══════════════════ VIEW 2: SELECTED CLASS TEACHER ROOM ═══════════════════ */
        roomData && (
          <main className="mx-auto max-w-6xl space-y-5 px-4 py-6 sm:px-6 sm:py-8">
            {/* Back to Dashboard */}
            <div className="print:hidden">
              <button
                type="button"
                onClick={goDashboard}
                className="btn-wave inline-flex items-center gap-1.5 rounded-lg border border-[#DCE5DF] bg-white px-3 py-1.5 text-xs font-bold text-[#111C16] hover:border-[#0D5C3A] hover:text-[#0D5C3A]"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back to Dashboard
              </button>
            </div>

            {/* Teacher Room Class Card — Orange to Pink to Purple Gradient, Gold Border, 20px Radius */}
            <section className="overflow-hidden rounded-[20px] border-2 border-[#D4AF37] bg-gradient-to-r from-orange-500 via-pink-500 to-purple-600 p-5 text-white shadow-lg sm:p-7 print-card">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-1">
                  <p className="text-xs font-bold italic text-white">{SCHOOL_TITLE}</p>
                  <h1 className="heading-plain text-3xl font-black italic tracking-tight text-white sm:text-4xl">
                    Class: {activeClass} {activeSection}
                  </h1>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm font-bold italic text-[#FFE082]">
                    <span>Teacher: {roomData.meta.teacherName}</span>
                    <span aria-hidden="true" className="text-white/60">|</span>
                    <span>Total Students: {roomData.students.length} / {MAX_STUDENTS_PER_SECTION}</span>
                    <span aria-hidden="true" className="text-white/60">|</span>
                    <span>Subject: {roomData.meta.subject}</span>
                    {roomData.meta.teacherPhone && (
                      <>
                        <span aria-hidden="true" className="text-white/60">|</span>
                        <span className="font-mono text-xs text-white">
                          📞 {roomData.meta.teacherPhone}
                        </span>
                      </>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={openEditClassInfo}
                  className="btn-wave inline-flex items-center justify-center gap-1.5 self-start rounded-[20px] border border-white bg-white/20 px-4 py-2.5 text-xs font-extrabold italic text-white backdrop-blur-xs hover:bg-white/30 whitespace-nowrap shrink-0 sm:self-auto print:hidden"
                >
                  <Settings2 className="h-4 w-4" />
                  Edit Class Info
                </button>
              </div>
            </section>

            {/* Primary 4 Buttons Strip — Clean 2x2 Grid on Mobile, Zero Clipping */}
            <section className="rounded-2xl border border-[#DCE5DF] bg-white p-3 shadow-xs sm:p-3.5 print:hidden">
              <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center sm:gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setRoomTab('result');
                    cancelInlineSubjectsEdit();
                  }}
                  className={`btn-wave inline-flex min-w-0 items-center justify-center gap-1.5 rounded-xl px-2.5 py-2.5 text-xs font-extrabold sm:px-5 sm:py-3 sm:text-sm sm:whitespace-nowrap ${
                    roomTab === 'result'
                      ? 'bg-gradient-to-r from-[#D97706] to-[#EAB308] text-[#422006] shadow-sm ring-2 ring-[#FDE68A]'
                      : 'border border-[#FDE68A] bg-[#FFFBEB] text-[#92400E] hover:bg-[#FEF3C7]'
                  }`}
                >
                  <Trophy className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
                  <span className="truncate">RESULT</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setRoomTab('subjects');
                    cancelInlineSubjectsEdit();
                  }}
                  className={`btn-wave inline-flex min-w-0 items-center justify-center gap-1.5 rounded-xl px-2.5 py-2.5 text-xs font-extrabold sm:px-5 sm:py-3 sm:text-sm sm:whitespace-nowrap ${
                    roomTab === 'subjects'
                      ? 'bg-gradient-to-r from-[#1D4ED8] to-[#2563EB] text-white shadow-sm ring-2 ring-[#BFDBFE]'
                      : 'border border-[#DCE5DF] bg-[#F8FAF9] text-[#0D5C3A] hover:bg-[#DBEAFE]'
                  }`}
                >
                  <BookOpen className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
                  <span className="truncate">SUBJECTS MARKS</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setRoomTab('attendance');
                    cancelInlineSubjectsEdit();
                  }}
                  className={`btn-wave inline-flex min-w-0 items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-bold sm:px-3.5 sm:py-2.5 sm:whitespace-nowrap ${
                    roomTab === 'attendance'
                      ? 'bg-[#0D5C3A] text-white'
                      : 'border border-[#DCE5DF] bg-[#F8FAF9] text-[#334155] hover:border-[#0D5C3A] hover:text-[#0D5C3A]'
                  }`}
                >
                  <ClipboardCheck className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">Attendance</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setRoomTab('letter');
                    setSubgroup('all');
                    setSelectedBatchIndex(null);
                    setSelectedIds(roomData.students.map((st) => st.id));
                    cancelInlineSubjectsEdit();
                  }}
                  className={`btn-wave inline-flex min-w-0 items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-bold sm:px-3.5 sm:py-2.5 sm:whitespace-nowrap ${
                    roomTab === 'letter'
                      ? 'bg-[#0D5C3A] text-white'
                      : 'border border-[#DCE5DF] bg-[#F8FAF9] text-[#334155] hover:border-[#0D5C3A] hover:text-[#0D5C3A]'
                  }`}
                >
                  <Mail className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">Letter</span>
                </button>

                <button
                  type="button"
                  onClick={openEditClassInfo}
                  className="btn-wave col-span-2 inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#DCE5DF] bg-[#F8FAF9] px-3.5 py-2 text-xs font-bold text-[#334155] hover:border-[#0D5C3A] hover:text-[#0D5C3A] sm:col-span-1 sm:ml-auto sm:whitespace-nowrap"
                >
                  <Edit3 className="h-3.5 w-3.5 shrink-0" />
                  Edit Class Info
                </button>
              </div>
            </section>

            {/* Select All & Direct Combined WhatsApp Share Action Strip */}
            <section className="space-y-2 rounded-2xl border border-[#C0DFCE] bg-[#F0FDF4] px-3.5 py-2.5 sm:px-4 print:hidden">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      if (roomTab === 'letter') {
                        const allIds = roomData.students.map((st) => st.id);
                        const hasAll =
                          allIds.length > 0 &&
                          allIds.every((id) => selectedSet.has(id));
                        setSubgroup('all');
                        setSelectedBatchIndex(null);
                        setSelectedIds(hasAll ? [] : allIds);
                      } else {
                        handleToggleSelectAll();
                      }
                    }}
                    className={`btn-wave inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold whitespace-nowrap sm:px-3.5 ${
                      (roomTab === 'letter'
                        ? roomData.students.length > 0 &&
                          roomData.students.every((st) => selectedSet.has(st.id))
                        : allVisibleSelected)
                        ? 'border-[#0D5C3A] bg-[#0D5C3A] text-white'
                        : 'border-[#DCE5DF] bg-white text-[#14532D] hover:border-[#0D5C3A]'
                    }`}
                  >
                    <Check className="h-3.5 w-3.5" />
                    {roomTab === 'letter'
                      ? `Select All (${roomData.students.length})`
                      : allVisibleSelected
                        ? 'Unselect All'
                        : 'Select All'}
                  </button>
                  <span className="text-xs font-bold text-[#166534] tabular-nums">
                    Selected:{' '}
                    {roomTab === 'letter'
                      ? `${selectedStudents.length} / ${roomData.students.length}`
                      : `${selectedStudents.length} / ${visibleStudents.length}`}
                  </span>
                </div>

                {(() => {
                  const letterList =
                    classLetterKind === 'absent'
                      ? subgroupBuckets.absent
                      : selectedStudents.length > 0
                        ? selectedStudents
                        : roomData.students;
                  const targetCount =
                    roomTab === 'letter'
                      ? letterList.length
                      : activeShareTarget.length;
                  const targetHref =
                    roomTab === 'letter'
                      ? buildCombinedShareUrl(letterList)
                      : combinedShareUrl;

                  return (
                    <a
                      href={targetHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => {
                        if (targetCount === 0) {
                          e.preventDefault();
                          showToast('No students selected to share.');
                        } else {
                          showToast(
                            `Opening WhatsApp with 1 combined message for ${targetCount} students!`,
                          );
                        }
                      }}
                      className="btn-wave inline-flex items-center gap-1.5 rounded-xl bg-[#25D366] px-4 py-2 text-xs font-extrabold text-white shadow-xs hover:bg-[#1EB858]"
                    >
                      <MessageCircle className="h-4 w-4 shrink-0" />
                      <span>Send {targetCount} to WhatsApp</span>
                    </a>
                  );
                })()}
              </div>

              {roomTab !== 'letter' && activeShareTarget.length > 9 && (
                <div className="flex flex-wrap items-center gap-1.5 border-t border-[#BBF7D0] pt-2">
                  <span className="text-[11px] font-bold text-[#166534]">
                    9 Combine Quick Send:
                  </span>
                  {studentBatches.map((batch) => (
                    <a
                      key={`quick-9-${batch.index}`}
                      href={buildCombinedShareUrl(batch.students)}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() =>
                        showToast(
                          `Opening WhatsApp — 1 combined message for students ${batch.label}!`,
                        )
                      }
                      className="rounded-lg border border-[#16A34A] bg-white px-2.5 py-1 text-[11px] font-extrabold text-[#15803D] hover:bg-[#25D366] hover:text-white tabular-nums whitespace-nowrap transition-colors"
                    >
                      Send {batch.start + 1}–{batch.end} ({batch.count})
                    </a>
                  ))}
                </div>
              )}
            </section>

            {/* Subgroup Filter + 9-by-9 Batch Selection Strip (Available in ALL 4 Tabs) */}
            <section className="space-y-3 rounded-2xl border border-[#DCE5DF] bg-white p-3.5 print:hidden">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="mr-1 inline-flex items-center gap-1 text-xs font-bold text-[#52635A]">
                    <Users className="h-3.5 w-3.5" />
                    Subgroups:
                  </span>
                  {(
                    [
                      {
                        id: 'all' as StudentSubgroup,
                        label: `All (${subgroupBuckets.all.length})`,
                        activeCls: 'bg-[#183024] text-white',
                      },
                      {
                        id: 'toppers' as StudentSubgroup,
                        label: `🥇 Topper Group (${subgroupBuckets.toppers.length})`,
                        activeCls: 'bg-[#D97706] text-white',
                      },
                      {
                        id: 'fail' as StudentSubgroup,
                        label: `⚠️ Fail Group (${subgroupBuckets.fail.length})`,
                        activeCls: 'bg-[#DC2626] text-white',
                      },
                      {
                        id: 'absent' as StudentSubgroup,
                        label: `❌ Absent Group (${subgroupBuckets.absent.length})`,
                        activeCls: 'bg-[#9F1239] text-white',
                      },
                    ] as const
                  ).map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => {
                        setSelectedBatchIndex(null);
                        setSubgroup(g.id);
                        setSelectedIds(subgroupBuckets[g.id].map((st) => st.id));
                      }}
                      className={`rounded-lg px-2.5 py-1.5 text-xs font-bold whitespace-nowrap transition-colors sm:px-3 ${
                        selectedBatchIndex === null && subgroup === g.id
                          ? g.activeCls
                          : 'bg-[#F8FAF9] text-[#334155] hover:bg-[#E2ECE6]'
                      }`}
                    >
                      {g.label}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {selectedBatchIndex === null &&
                    subgroup !== 'all' &&
                    subgroupBuckets[subgroup].length > 0 && (
                      <a
                        href={buildWhatsAppShareUrl(
                          formatSubgroupWhatsAppMessage({
                            subgroup,
                            classLevel: activeClass,
                            section: activeSection,
                            teacherName: roomData.meta.teacherName,
                            teacherPhone: roomData.meta.teacherPhone,
                            dateKey,
                            students: subgroupBuckets[subgroup],
                            positions: positionMap,
                          }),
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-wave inline-flex items-center gap-1.5 rounded-lg bg-[#25D366] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#1EB858] whitespace-nowrap"
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                        Send{' '}
                        {subgroup === 'toppers'
                          ? 'Toppers'
                          : subgroup === 'fail'
                            ? 'Fail Group'
                            : 'Absent Group'}{' '}
                        ({subgroupBuckets[subgroup].length})
                      </a>
                    )}

                  <div className="relative w-full sm:w-auto">
                    <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#52635A]" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search student..."
                      className="h-8 w-full rounded-lg border border-[#DCE5DF] bg-[#F8FAF9] pl-8 pr-2.5 text-xs text-[#111C16] focus:border-[#0D5C3A] focus:bg-white focus:outline-none sm:w-44"
                    />
                  </div>
                </div>
              </div>

              {/* 9-by-9 Batch Selector Row (Hidden in Letter tab — Letter uses All Selection only) */}
              {roomTab !== 'letter' && studentBatches.length > 0 && (
                <div className="border-t border-[#EEF2EF] pt-2.5">
                  <div className="mb-1.5 text-[11px] font-bold text-[#52635A]">
                    Select 9-by-9 Groups (Result, Subjects Marks &amp; Attendance):
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {studentBatches.map((batch) => {
                      const active = selectedBatchIndex === batch.index;
                      return (
                        <button
                          key={batch.index}
                          type="button"
                          onClick={() => {
                            setSubgroup('all');
                            setSelectedBatchIndex(batch.index);
                            setSelectedIds(batch.students.map((st) => st.id));
                          }}
                          className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold tabular-nums whitespace-nowrap transition-colors ${
                            active
                              ? 'border-[#0D5C3A] bg-[#0D5C3A] text-white shadow-xs'
                              : 'border-[#DCE5DF] bg-[#F8FAF9] text-[#111C16] hover:border-[#0D5C3A] hover:bg-[#F8FAF9]'
                          }`}
                        >
                          {batch.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </section>

            {/* ── OPTION 1: RESULT (Summary Only — NO Subjects List) ── */}
            {roomTab === 'result' && (
              <div className="space-y-6">
                {/* 3 Toppers Podium */}
                {toppers.length > 0 && subgroup === 'all' && !searchQuery && (
                  <section className="space-y-3">
                    <h2 className="font-display text-lg font-extrabold text-[#111C16]">
                      Top 3 Position Holders — Class {activeClass} {activeSection}
                    </h2>
                    <div className="grid gap-4 md:grid-cols-3">
                      {toppers.map((item, idx) => {
                        const style = podiumStyles[idx];
                        const Icon = style.Icon;
                        return (
                          <button
                            key={item.student.id}
                            type="button"
                            onClick={() => scrollToStudent(item.student.id)}
                            className={`card-wave flex flex-col justify-between rounded-2xl border p-5 text-left shadow-sm ${style.container}`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className={`text-sm font-extrabold ${style.muted}`}>
                                {style.emoji} {item.rank}. {style.label}
                              </span>
                              <Icon className={`h-5 w-5 ${style.muted} opacity-80`} />
                            </div>
                            <div className="my-3 space-y-0.5">
                              <div className="font-display text-xl font-extrabold">
                                {item.student.name}
                              </div>
                              <div className="text-xs font-medium opacity-80">
                                Father: {item.student.fatherName || '—'}
                              </div>
                            </div>
                            <div className="flex items-baseline justify-between border-t border-black/10 pt-2.5">
                              <span className={`font-mono text-2xl font-extrabold tabular-nums ${style.pct}`}>
                                {item.result.combine.percentage.toFixed(1)}%
                              </span>
                              <span className="font-mono text-xs font-bold tabular-nums opacity-85">
                                {item.result.combine.obtained}/{item.result.combine.total} · {item.result.combine.grade}
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </section>
                )}

                {/* Summary-Only Student Result Cards */}
                {visibleStudents.length === 0 ? (
                  <div className="rounded-2xl border border-[#DCE5DF] bg-white p-10 text-center">
                    <p className="text-sm font-semibold text-[#52635A]">
                      No students in this group yet.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setSubgroup('all');
                        setSearchQuery('');
                      }}
                      className="btn-wave mt-3 rounded-lg bg-[#0D5C3A] px-4 py-2 text-xs font-bold text-white"
                    >
                      Show All Students
                    </button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {pagedStudents.map((st) => {
                      const res = computeStudentResult(st);
                      const pos = positionMap[st.id];
                      const isChecked = selectedSet.has(st.id);
                      const waUrl = buildWhatsAppShareUrl(
                        formatStudentResultSummaryWhatsAppMessage({
                          student: st,
                          teacherName: roomData.meta.teacherName,
                          teacherPhone: roomData.meta.teacherPhone,
                          positionLabel: pos?.label,
                        }),
                      );

                      return (
                        <article
                          key={st.id}
                          id={`student-card-${st.id}`}
                          className={`print-card overflow-hidden rounded-2xl border bg-white shadow-sm transition-colors ${
                            isChecked ? 'border-[#16A34A] ring-2 ring-[#BBF7D0]' : 'border-[#DCE5DF]'
                          }`}
                        >
                          {/* Card Header: Checkbox, Bold Name | Father, School, Class | Teacher */}
                          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E7EEEA] px-5 py-4 sm:px-6">
                            <div className="flex items-start gap-3">
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={() => handleToggleStudent(st.id)}
                                aria-label={`Select ${st.name}`}
                                className="mt-1.5 h-5 w-5 shrink-0 cursor-pointer accent-[#16A34A] print:hidden"
                              />
                              <div className="space-y-1">
                                <h3 className="font-display text-xl font-extrabold uppercase tracking-tight text-[#111C16] sm:text-2xl">
                                  👦 {st.name}{' '}
                                  <span className="font-sans text-sm font-semibold normal-case text-[#475569]">
                                    | 👨 {st.fatherName || '—'}
                                  </span>
                                </h3>
                                <p className="text-xs font-medium text-[#334155]">
                                  🏫 School Name: <strong className="text-[#0D5C3A]">{SCHOOL_TITLE}</strong>
                                </p>
                                <p className="text-xs font-semibold text-[#475569] tabular-nums">
                                  📚 Class: <strong className="text-[#111C16]">{st.classLevel} {st.section}</strong>
                                  <span aria-hidden="true" className="mx-1.5">|</span>
                                  👨‍🏫 Teacher: <strong className="text-[#111C16]">{roomData.meta.teacherName}</strong>
                                  <span aria-hidden="true" className="mx-1.5">|</span>
                                  <span className="text-[#0D5C3A]">Roll #{String(st.rollNo).padStart(2, '0')} · Pos {pos?.label || '—'}</span>
                                  {attendanceMap[st.id] === 'absent' && (
                                    <span className="ml-2 font-bold text-[#DC2626]">· Absent Today</span>
                                  )}
                                </p>
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-2 print:hidden">
                              <button
                                type="button"
                                onClick={() => setEditingStudent(st)}
                                className="btn-wave inline-flex items-center gap-1.5 rounded-lg border border-[#C9D7CF] bg-[#F8FAF9] px-3 py-2 text-xs font-bold text-[#111C16] hover:border-[#0D5C3A] hover:bg-[#F8FAF9] hover:text-[#0D5C3A] whitespace-nowrap"
                              >
                                <Edit3 className="h-3.5 w-3.5" />
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={() => openStudentDmc(st)}
                                className="btn-wave inline-flex items-center gap-1.5 rounded-lg border border-[#FDE68A] bg-[#FEF9C3] px-3 py-2 text-xs font-bold text-[#0D5C3A] hover:border-[#CA8A04] hover:bg-[#FEF08A] whitespace-nowrap"
                              >
                                <FileText className="h-3.5 w-3.5" />
                                DMC
                              </button>
                              <a
                                href={waUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={() =>
                                  showToast(`Opening WhatsApp with ${st.name}'s full detail result.`)
                                }
                                className="btn-wave inline-flex items-center gap-1.5 rounded-lg bg-[#25D366] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#1EB858] whitespace-nowrap"
                              >
                                <MessageCircle className="h-3.5 w-3.5" />
                                Share
                              </a>
                            </div>
                          </div>

                          {/* Card Body: Summary Lines ONLY (No Subjects List!) */}
                          <div className="space-y-3 p-5 sm:p-6">
                            {res.hasSemesters ? (
                              <>
                                {/* 1st Semester Summary — Halka Neela */}
                                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#DCE5DF] bg-[#F8FAF9] px-4 py-3 text-sm font-bold text-[#0D5C3A]">
                                  <span className="inline-flex items-center gap-2">
                                    <BookOpen className="h-4 w-4 text-[#0D5C3A]" />
                                    1st Semester Result:
                                  </span>
                                  <span className="font-mono text-base font-extrabold tabular-nums text-[#172554]">
                                    Obtained {res.sem1.obtained} / Total {res.sem1.total} = {res.sem1.percentage.toFixed(1)}%
                                  </span>
                                </div>

                                {/* 2nd Semester Summary — Halka Sabz */}
                                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#DCE5DF] bg-[#F8FAF9] px-4 py-3 text-sm font-bold text-[#0D5C3A]">
                                  <span className="inline-flex items-center gap-2">
                                    <GraduationCap className="h-4 w-4 text-[#059669]" />
                                    2nd Semester Result:
                                  </span>
                                  <span className="font-mono text-base font-extrabold tabular-nums text-[#022C22]">
                                    Obtained {res.sem2.obtained} / Total {res.sem2.total} = {res.sem2.percentage.toFixed(1)}%
                                  </span>
                                </div>
                              </>
                            ) : (
                              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#DCE5DF] bg-[#F8FAF9] px-4 py-3 text-sm font-bold text-[#0D5C3A]">
                                <span className="inline-flex items-center gap-2">
                                  <BookOpen className="h-4 w-4 text-[#0D5C3A]" />
                                  10 Subjects Summary:
                                </span>
                                <span className="font-mono text-base font-extrabold tabular-nums text-[#172554]">
                                  Obtained {res.combine.obtained} / Total {res.combine.total} = {res.combine.percentage.toFixed(1)}%
                                </span>
                              </div>
                            )}

                            {/* COMBINE RESULT — Golden / Peela, BIG & BOLD */}
                            <div className="flex flex-col gap-2.5 rounded-xl border-2 border-[#FDE68A] bg-[#FEF9C3] px-5 py-4 text-[#0D5C3A] shadow-xs sm:flex-row sm:items-center sm:justify-between">
                              <div className="flex items-center gap-3">
                                <Trophy className="h-6 w-6 shrink-0 text-[#A16207]" />
                                <div>
                                  <div className="text-xs font-extrabold tracking-wide text-[#854D0E]">
                                    {res.hasSemesters ? 'COMBINE RESULT' : 'FINAL RESULT'}
                                  </div>
                                  <div className="font-mono text-xl font-extrabold tabular-nums text-[#0D5C3A] sm:text-2xl">
                                    Obtained {res.combine.obtained} / Total {res.combine.total} = {res.combine.percentage.toFixed(1)}%
                                  </div>
                                </div>
                              </div>
                              <div className="flex items-center gap-3 text-base font-extrabold">
                                <span className="text-[#0D5C3A]">GRADE {res.combine.grade}</span>
                                <span aria-hidden="true" className="text-[#CA8A04]">-</span>
                                <span
                                  className={`inline-flex items-center gap-1.5 ${
                                    res.combine.passed ? 'text-[#14532D]' : 'text-[#991B1B]'
                                  }`}
                                >
                                  {res.combine.passed ? (
                                    <CheckCircle2 className="h-5 w-5" />
                                  ) : (
                                    <XCircle className="h-5 w-5" />
                                  )}
                                  {res.combine.statusLabel}
                                </span>
                              </div>
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
                {visibleStudents.length > 0 && (
                  <PaginationBar
                    currentPage={safePage}
                    totalItems={visibleStudents.length}
                    pageSize={PAGE_SIZE}
                    onPageChange={setCurrentPage}
                  />
                )}
              </div>
            )}

            {/* ── OPTION 2: SUBJECTS MARKS (10 Subjects Only, 3 per row, Inline Edit + Save + Share) ── */}
            {roomTab === 'subjects' && (() => {
              const hasSem = isSemesterClass(activeClass);
              const activeSemKey: 'sem1' | 'sem2' = hasSem ? subjectsSemTab : 'sem1';
              const isSem2 = hasSem && activeSemKey === 'sem2';

              return (
                <div className="space-y-5">
                  {/* Semester Switcher (for 6th, 7th, 8th) */}
                  {hasSem && (
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#DCE5DF] bg-white p-3.5">
                      <span className="text-xs font-extrabold text-[#111C16]">
                        Select Semester Subjects:
                      </span>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setSubjectsSemTab('sem1');
                            cancelInlineSubjectsEdit();
                          }}
                          className={`btn-wave inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-extrabold whitespace-nowrap ${
                            !isSem2
                              ? 'bg-[#1D4ED8] text-white shadow-xs'
                              : 'border border-[#DCE5DF] bg-[#F8FAF9] text-[#0D5C3A] hover:bg-[#DBEAFE]'
                          }`}
                        >
                          <BookOpen className="h-3.5 w-3.5" />
                          1st Semester Subjects (Blue)
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setSubjectsSemTab('sem2');
                            cancelInlineSubjectsEdit();
                          }}
                          className={`btn-wave inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-extrabold whitespace-nowrap ${
                            isSem2
                              ? 'bg-[#059669] text-white shadow-xs'
                              : 'border border-[#DCE5DF] bg-[#F8FAF9] text-[#0D5C3A] hover:bg-[#D1FAE5]'
                          }`}
                        >
                          <GraduationCap className="h-3.5 w-3.5" />
                          2nd Semester Subjects (Green)
                        </button>
                      </div>
                    </div>
                  )}

                  {visibleStudents.length === 0 ? (
                    <div className="rounded-2xl border border-[#DCE5DF] bg-white p-10 text-center">
                      <p className="text-sm font-semibold text-[#52635A]">
                        No students in this group yet.
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setSubgroup('all');
                          setSearchQuery('');
                        }}
                        className="btn-wave mt-3 rounded-lg bg-[#0D5C3A] px-4 py-2 text-xs font-bold text-white"
                      >
                        Show All Students
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-5">
                      {pagedStudents.map((st) => {
                        const isInlineEditing = inlineEditingId === st.id;
                        const activeList = isInlineEditing
                          ? inlineSubjectsDraft
                          : isSem2
                            ? st.sem2
                            : st.sem1;
                        const liveSummary = computeSummary(activeList);
                        const isChecked = selectedSet.has(st.id);

                        const waUrl = buildWhatsAppShareUrl(
                          formatStudentSubjectsOnlyWhatsAppMessage({
                            student: st,
                            teacherName: roomData.meta.teacherName,
                            teacherPhone: roomData.meta.teacherPhone,
                            semester: activeSemKey,
                            subjects: activeList,
                          }),
                        );

                        return (
                          <article
                            key={`${st.id}-${activeSemKey}`}
                            id={`student-card-${st.id}`}
                            className={`print-card overflow-hidden rounded-2xl border bg-white shadow-sm transition-colors ${
                              isInlineEditing
                                ? isSem2
                                  ? 'border-[#059669] ring-2 ring-[#A7F3D0]'
                                  : 'border-[#2563EB] ring-2 ring-[#BFDBFE]'
                                : isChecked
                                  ? 'border-[#16A34A] ring-2 ring-[#BBF7D0]'
                                  : 'border-[#DCE5DF]'
                            }`}
                          >
                            {/* Card Header */}
                            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E7EEEA] px-5 py-4 sm:px-6">
                              <div className="flex items-start gap-3">
                                <input
                                  type="checkbox"
                                  checked={isChecked}
                                  onChange={() => handleToggleStudent(st.id)}
                                  aria-label={`Select ${st.name}`}
                                  className="mt-1.5 h-5 w-5 shrink-0 cursor-pointer accent-[#16A34A] print:hidden"
                                />
                                <div className="space-y-1">
                                  <h3 className="font-display text-xl font-extrabold uppercase tracking-tight text-[#111C16] sm:text-2xl">
                                    👦 {st.name}{' '}
                                    <span className="font-sans text-sm font-semibold normal-case text-[#475569]">
                                      | 👨 {st.fatherName || '—'}
                                    </span>
                                  </h3>
                                  <p className="text-xs font-semibold text-[#475569] tabular-nums">
                                    🏫 {SCHOOL_TITLE}
                                    <span aria-hidden="true" className="mx-1.5">|</span>
                                    📚 Class: <strong className="text-[#111C16]">{st.classLevel} {st.section}</strong>
                                    <span aria-hidden="true" className="mx-1.5">|</span>
                                    👨‍🏫 Teacher: <strong className="text-[#111C16]">{roomData.meta.teacherName}</strong>
                                    <span aria-hidden="true" className="mx-1.5">|</span>
                                    <span className="text-[#0D5C3A]">Roll #{String(st.rollNo).padStart(2, '0')}</span>
                                  </p>
                                </div>
                              </div>

                              {hasSem && (
                                <span
                                  className={`text-xs font-extrabold ${
                                    isSem2 ? 'text-[#0D5C3A]' : 'text-[#0D5C3A]'
                                  }`}
                                >
                                  {isSem2 ? '2nd Semester' : '1st Semester'}
                                </span>
                              )}
                            </div>

                            {/* 10 Subjects Grid (3-3 per row) */}
                            <div className="space-y-4 p-5 sm:p-6">
                              <div
                                className={`rounded-xl border p-4 ${
                                  isSem2
                                    ? 'border-[#DCE5DF] bg-[#F8FAF9]'
                                    : 'border-[#DCE5DF] bg-[#F8FAF9]'
                                }`}
                              >
                                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                                  {activeList.map((sub, idx) =>
                                    isInlineEditing ? (
                                      <div
                                        key={sub.id}
                                        className={`flex items-center gap-1.5 rounded-lg border bg-white p-1.5 ${
                                          isSem2 ? 'border-[#FDE68A]' : 'border-[#CBD5E1]'
                                        }`}
                                      >
                                        <span className="w-4 shrink-0 text-right font-mono text-[11px] font-bold text-[#64748B]">
                                          {idx + 1}.
                                        </span>
                                        <input
                                          type="text"
                                          value={sub.name}
                                          onChange={(e) =>
                                            setInlineSubjectsDraft((prev) =>
                                              prev.map((row, i) =>
                                                i === idx ? { ...row, name: e.target.value } : row,
                                              ),
                                            )
                                          }
                                          aria-label={`Subject ${idx + 1} Name`}
                                          className="h-8 min-w-0 flex-1 rounded px-1.5 text-xs font-semibold text-[#111C16] focus:bg-[#F8FAF9] focus:outline-none"
                                        />
                                        <input
                                          type="number"
                                          min={0}
                                          max={100}
                                          value={sub.obtained}
                                          onFocus={(e) => e.target.select()}
                                          onChange={(e) => {
                                            const raw =
                                              e.target.value === '' ? 0 : Number(e.target.value);
                                            const clamped = Number.isFinite(raw)
                                              ? Math.max(0, Math.min(100, raw))
                                              : 0;
                                            setInlineSubjectsDraft((prev) =>
                                              prev.map((row, i) =>
                                                i === idx
                                                  ? { ...row, obtained: clamped, total: 100 }
                                                  : row,
                                              ),
                                            );
                                          }}
                                          aria-label={`${sub.name} Marks`}
                                          className={`h-8 w-12 shrink-0 rounded-md border bg-[#F8FAFC] text-center font-mono text-xs font-extrabold tabular-nums focus:bg-white focus:outline-none ${
                                            isSem2
                                              ? 'border-[#FDE68A] text-[#0D5C3A] focus:border-[#059669]'
                                              : 'border-[#CBD5E1] text-[#0D5C3A] focus:border-[#2563EB]'
                                          }`}
                                        />
                                        <span className="font-mono text-[11px] text-[#64748B]">/100</span>
                                      </div>
                                    ) : (
                                      <div
                                        key={sub.id}
                                        className={`flex items-center justify-between border-b pb-1.5 text-sm ${
                                          isSem2 ? 'border-[#DCE5DF]' : 'border-[#DCE5DF]'
                                        }`}
                                      >
                                        <span
                                          className={`truncate pr-2 font-semibold ${
                                            isSem2 ? 'text-[#0D5C3A]' : 'text-[#0D5C3A]'
                                          }`}
                                        >
                                          {sub.name}
                                        </span>
                                        <span
                                          className={`font-mono font-extrabold tabular-nums ${
                                            isSem2 ? 'text-[#022C22]' : 'text-[#172554]'
                                          }`}
                                        >
                                          {sub.obtained}/100
                                        </span>
                                      </div>
                                    ),
                                  )}
                                </div>

                                {/* Live Total Strip */}
                                <div
                                  className={`mt-3 flex flex-wrap items-center justify-between gap-2 border-t pt-2.5 text-sm font-extrabold ${
                                    isSem2
                                      ? 'border-[#FDE68A] text-[#0D5C3A]'
                                      : 'border-[#CBD5E1] text-[#0D5C3A]'
                                  }`}
                                >
                                  <span className="font-mono tabular-nums">
                                    Total Marks: {liveSummary.total}
                                    <span aria-hidden="true" className="mx-2 opacity-50">|</span>
                                    Obtained Marks: {liveSummary.obtained}
                                  </span>
                                  <span className="font-mono tabular-nums">
                                    Percentage: {liveSummary.percentage.toFixed(1)}% - GRADE {liveSummary.grade}
                                  </span>
                                </div>
                              </div>

                              {/* Bottom 3 Buttons: [ ✏️ Edit ] [ 💾 Save ] [ 📲 Share on WhatsApp ] */}
                              <div className="flex flex-wrap items-center justify-end gap-2 print:hidden">
                                <button
                                  type="button"
                                  onClick={() =>
                                    isInlineEditing
                                      ? cancelInlineSubjectsEdit()
                                      : startInlineSubjectsEdit(st)
                                  }
                                  className={`btn-wave inline-flex items-center gap-1.5 rounded-lg border px-4 py-2 text-xs font-bold whitespace-nowrap ${
                                    isInlineEditing
                                      ? 'border-[#CBD5E1] bg-[#F8FAF9] text-[#475569] hover:bg-[#E2E8F0]'
                                      : 'border-[#C9D7CF] bg-white text-[#111C16] hover:border-[#0D5C3A] hover:bg-[#F8FAF9] hover:text-[#0D5C3A]'
                                  }`}
                                >
                                  {isInlineEditing ? (
                                    <>
                                      <X className="h-3.5 w-3.5" />
                                      Cancel
                                    </>
                                  ) : (
                                    <>
                                      <Edit3 className="h-3.5 w-3.5" />
                                      Edit
                                    </>
                                  )}
                                </button>

                                <button
                                  type="button"
                                  onClick={() => {
                                    if (isInlineEditing) {
                                      saveInlineSubjectsEdit(st);
                                    } else {
                                      saveStudentMarks(st);
                                      showToast(`Marks saved for ${st.name}! (Click Edit to change numbers)`);
                                    }
                                  }}
                                  className={`btn-wave inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-bold text-white whitespace-nowrap ${
                                    isInlineEditing
                                      ? 'bg-[#0D5C3A] hover:bg-[#09432A] shadow-xs'
                                      : 'bg-[#0D5C3A]/85 hover:bg-[#0D5C3A]'
                                  }`}
                                >
                                  <Save className="h-3.5 w-3.5" />
                                  Save
                                </button>

                                <button
                                  type="button"
                                  onClick={() => openStudentDmc(st)}
                                  className="btn-wave inline-flex items-center gap-1.5 rounded-lg border border-[#FDE68A] bg-[#FEF9C3] px-3.5 py-2 text-xs font-bold text-[#0D5C3A] hover:bg-[#FEF08A] whitespace-nowrap"
                                >
                                  <FileText className="h-3.5 w-3.5" />
                                  DMC
                                </button>

                                <a
                                  href={waUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  onClick={() =>
                                    showToast(`Opening WhatsApp with ${st.name}'s subjects marks.`)
                                  }
                                  className="btn-wave inline-flex items-center gap-1.5 rounded-lg bg-[#25D366] px-4 py-2 text-xs font-bold text-white hover:bg-[#1EB858] whitespace-nowrap"
                                >
                                  <MessageCircle className="h-3.5 w-3.5" />
                                  Share on WhatsApp
                                </a>
                              </div>
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  )}
                  {visibleStudents.length > 0 && (
                    <PaginationBar
                      currentPage={safePage}
                      totalItems={visibleStudents.length}
                      pageSize={PAGE_SIZE}
                      onPageChange={setCurrentPage}
                    />
                  )}
                </div>
              );
            })()}

            {/* ── TAB 2: ATTENDANCE (Present / Absent + Absent Letter) ── */}
            {roomTab === 'attendance' && (
              <section className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#DCE5DF] bg-white p-4">
                  <div className="flex flex-wrap items-center gap-3">
                    <label className="inline-flex items-center gap-2 text-xs font-bold text-[#111C16]">
                      <Calendar className="h-4 w-4 text-[#0D5C3A]" />
                      <input
                        type="date"
                        value={dateKey}
                        onChange={(e) => setDateKey(e.target.value)}
                        className="h-9 rounded-lg border border-[#DCE5DF] bg-[#F8FAF9] px-2.5 text-xs font-semibold text-[#111C16] focus:border-[#0D5C3A] focus:outline-none"
                      />
                    </label>
                    <div className="flex items-center gap-2 text-xs font-bold tabular-nums">
                      <span className="text-[#0D5C3A]">Present: {attCounts.present}</span>
                      <span aria-hidden="true" className="text-[#CBD5E1]">·</span>
                      <span className="text-[#DC2626]">Absent: {attCounts.absent}</span>
                      <span aria-hidden="true" className="text-[#CBD5E1]">·</span>
                      <span className="text-[#52635A]">Unmarked: {attCounts.unmarked}</span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        markAllSectionAttendance(activeClass, activeSection, dateKey, 'present');
                        setDataVersion((v) => v + 1);
                        showToast('All students marked Present.');
                      }}
                      className="btn-wave rounded-lg bg-[#0D5C3A] px-3 py-2 text-xs font-bold text-white hover:bg-[#09432A]"
                    >
                      Mark All Present
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        markAllSectionAttendance(activeClass, activeSection, dateKey, 'absent');
                        setDataVersion((v) => v + 1);
                        showToast('All students marked Absent.');
                      }}
                      className="btn-wave rounded-lg bg-[#DC2626] px-3 py-2 text-xs font-bold text-white hover:bg-[#B91C1C]"
                    >
                      Mark All Absent
                    </button>
                  </div>
                </div>

                <div className="overflow-hidden rounded-2xl border border-[#DCE5DF] bg-white">
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[760px] border-collapse text-left text-sm">
                      <thead>
                        <tr className="border-b border-[#E2E8F0] bg-[#F8FAF9] text-xs font-bold text-[#334155]">
                          <th className="w-10 px-3 py-3 text-center">✓</th>
                          <th className="px-3 py-3">Roll</th>
                          <th className="px-4 py-3">Student &amp; Father Name</th>
                          <th className="px-4 py-3">Parent WhatsApp</th>
                          <th className="px-4 py-3 text-center">Status &amp; Absent Letter</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#EEF2EF]">
                        {pagedStudents.map((st) => {
                          const mark = attendanceMap[st.id];
                          const isPresent = mark === 'present';
                          const isAbsent = mark === 'absent';
                          const isChecked = selectedSet.has(st.id);
                          const parentDigits = normalizeDigits(st.parentWhatsapp);
                          const absentUrl = buildWhatsAppShareUrl(
                            formatIndividualAbsentLetterWhatsApp({
                              student: st,
                              teacherName: roomData.meta.teacherName,
                              teacherPhone: roomData.meta.teacherPhone,
                              dateKey,
                            }),
                          );
                          const directAbsentHref = parentDigits
                            ? `https://wa.me/${parentDigits}?text=${encodeURIComponent(
                                formatIndividualAbsentLetterWhatsApp({
                                  student: st,
                                  teacherName: roomData.meta.teacherName,
                                  teacherPhone: roomData.meta.teacherPhone,
                                  dateKey,
                                }),
                              )}`
                            : absentUrl;

                          return (
                            <tr
                              key={st.id}
                              className={
                                isAbsent
                                  ? 'bg-[#FEF2F2]/70'
                                  : isPresent
                                    ? 'bg-[#F0FDF4]/60'
                                    : 'bg-white'
                              }
                            >
                              <td className="px-3 py-3 text-center">
                                <input
                                  type="checkbox"
                                  checked={isChecked}
                                  onChange={() => handleToggleStudent(st.id)}
                                  className="h-4 w-4 cursor-pointer accent-[#16A34A]"
                                />
                              </td>
                              <td className="px-3 py-3 font-mono text-xs font-bold tabular-nums text-[#52635A]">
                                #{String(st.rollNo).padStart(2, '0')}
                              </td>
                              <td className="px-4 py-3">
                                <div className="font-bold text-[#111C16]">{st.name}</div>
                                <div className="text-xs text-[#52635A]">
                                  Father: {st.fatherName || '—'}
                                </div>
                              </td>
                              <td className="px-4 py-3">
                                <input
                                  key={`${st.id}-wa-${st.parentWhatsapp}`}
                                  type="text"
                                  defaultValue={normalizeDigits(st.parentWhatsapp)}
                                  placeholder="923XXXXXXXXX"
                                  onBlur={(e) => {
                                    updateStudentParentPhone(
                                      activeClass,
                                      activeSection,
                                      st,
                                      e.target.value,
                                    );
                                    setDataVersion((v) => v + 1);
                                  }}
                                  className="h-9 w-36 rounded-lg border border-[#DCE5DF] bg-white px-2.5 font-mono text-xs font-semibold text-[#111C16] focus:border-[#0D5C3A] focus:outline-none"
                                />
                              </td>
                              <td className="px-4 py-3">
                                <div className="flex flex-wrap items-center justify-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setStudentAttendanceStatus(
                                        activeClass,
                                        activeSection,
                                        dateKey,
                                        st.id,
                                        'present',
                                      );
                                      setDataVersion((v) => v + 1);
                                    }}
                                    className={`btn-wave inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-bold ${
                                      isPresent
                                        ? 'bg-[#0D5C3A] text-white'
                                        : 'border border-[#DCE5DF] bg-white text-[#52635A] hover:border-[#0D5C3A]'
                                    }`}
                                  >
                                    <UserCheck className="h-3.5 w-3.5" />
                                    Present
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setStudentAttendanceStatus(
                                        activeClass,
                                        activeSection,
                                        dateKey,
                                        st.id,
                                        'absent',
                                      );
                                      setDataVersion((v) => v + 1);
                                    }}
                                    className={`btn-wave inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-bold ${
                                      isAbsent
                                        ? 'bg-[#DC2626] text-white'
                                        : 'border border-[#DCE5DF] bg-white text-[#52635A] hover:border-[#DC2626]'
                                    }`}
                                  >
                                    <UserX className="h-3.5 w-3.5" />
                                    Absent
                                  </button>

                                  {isAbsent && (
                                    <a
                                      href={directAbsentHref}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      onClick={(e) => {
                                        if (!parentDigits) {
                                          e.preventDefault();
                                          showToast(
                                            `Please enter the parent WhatsApp number for ${st.name} first.`,
                                          );
                                        }
                                      }}
                                      className="btn-wave inline-flex items-center gap-1 rounded-lg bg-[#25D366] px-2.5 py-1.5 text-xs font-bold text-white hover:bg-[#1EB858] whitespace-nowrap"
                                    >
                                      <MessageCircle className="h-3.5 w-3.5" />
                                      Send Absent Letter
                                    </a>
                                  )}

                                  <button
                                    type="button"
                                    onClick={() => setEditingStudent(st)}
                                    className="btn-wave inline-flex items-center gap-1 rounded-lg border border-[#C9D7CF] bg-[#F8FAF9] px-2.5 py-1.5 text-xs font-bold text-[#111C16] hover:border-[#0D5C3A]"
                                  >
                                    <Edit3 className="h-3 w-3" />
                                    Edit
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => openStudentDmc(st)}
                                    className="btn-wave inline-flex items-center gap-1 rounded-lg border border-[#FDE68A] bg-[#FEF9C3] px-2.5 py-1.5 text-xs font-bold text-[#0D5C3A] hover:bg-[#FEF08A]"
                                  >
                                    <FileText className="h-3 w-3" />
                                    DMC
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
                {visibleStudents.length > 0 && (
                  <PaginationBar
                    currentPage={safePage}
                    totalItems={visibleStudents.length}
                    pageSize={PAGE_SIZE}
                    onPageChange={setCurrentPage}
                  />
                )}
              </section>
            )}

            {/* ── TAB 3: CLASS LETTER (Exam Letter, Absent Letter, Custom) ── */}
            {roomTab === 'letter' && (() => {
              const targetStudents =
                classLetterKind === 'absent'
                  ? subgroupBuckets.absent
                  : selectedStudents.length > 0
                    ? selectedStudents
                    : roomData.students;

              const letterPreview =
                classLetterKind === 'absent'
                  ? formatSubgroupWhatsAppMessage({
                      subgroup: 'absent',
                      classLevel: activeClass,
                      section: activeSection,
                      teacherName: roomData.meta.teacherName,
                      teacherPhone: roomData.meta.teacherPhone,
                      dateKey,
                      students: targetStudents,
                      positions: positionMap,
                    })
                  : classLetterKind === 'exam'
                    ? formatExamLetterWhatsApp({
                        classLevel: activeClass,
                        section: activeSection,
                        examDate: examLetterDate,
                        subject: examLetterSubject,
                        teacherName: roomData.meta.teacherName,
                        teacherPhone: roomData.meta.teacherPhone,
                      })
                    : [
                        `GCMHS - Centennial Model High School Shangla`,
                        `*CLASS LETTER*`,
                        ``,
                        `Class: *${activeClass} - Section ${activeSection}*`,
                        ``,
                        `Dear Students / Dear Parents,`,
                        ``,
                        customClassLetter.trim(),
                        ``,
                        `Thank you.`,
                        `Principal - GCMHS Shangla`,
                      ].join('\n');

              return (
                <section className="space-y-4 rounded-2xl border border-[#DCE5DF] bg-white p-5 sm:p-6">
                  <div className="flex flex-wrap items-center gap-2">
                    {(
                      [
                        { id: 'exam' as ClassLetterKind, label: 'Exam Letter' },
                        { id: 'absent' as ClassLetterKind, label: `Absent Letter (${subgroupBuckets.absent.length})` },
                        { id: 'custom' as ClassLetterKind, label: 'Custom Class Letter' },
                      ] as const
                    ).map((k) => (
                      <button
                        key={k.id}
                        type="button"
                        onClick={() => setClassLetterKind(k.id)}
                        className={`btn-wave rounded-xl px-4 py-2 text-xs font-bold whitespace-nowrap ${
                          classLetterKind === k.id
                            ? 'bg-[#0D5C3A] text-white'
                            : 'border border-[#DCE5DF] bg-[#F8FAF9] text-[#334155] hover:border-[#0D5C3A]'
                        }`}
                      >
                        {k.label}
                      </button>
                    ))}
                  </div>

                  {classLetterKind === 'exam' && (
                    <div className="grid gap-3 rounded-xl border border-[#DCE5DF] bg-[#F8FAF9] p-4 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="exam-letter-date"
                          className="mb-1 block text-xs font-bold text-[#111C16]"
                        >
                          Exam Date
                        </label>
                        <input
                          id="exam-letter-date"
                          type="date"
                          value={examLetterDate}
                          onChange={(e) => {
                            const nextDate = e.target.value;
                            setExamLetterDate(nextDate);
                            saveClassExamLetter(activeClass, activeSection, {
                              examDate: nextDate,
                              subject: examLetterSubject,
                            });
                          }}
                          className="h-10 w-full rounded-lg border border-[#DCE5DF] bg-white px-3 text-sm font-semibold text-[#111C16] focus:border-[#0D5C3A] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="exam-letter-subject"
                          className="mb-1 block text-xs font-bold text-[#111C16]"
                        >
                          Subject
                        </label>
                        <input
                          id="exam-letter-subject"
                          type="text"
                          value={examLetterSubject}
                          onChange={(e) => {
                            const nextSub = e.target.value;
                            setExamLetterSubject(nextSub);
                            saveClassExamLetter(activeClass, activeSection, {
                              examDate: examLetterDate,
                              subject: nextSub,
                            });
                          }}
                          placeholder="Enter subject (e.g. Mathematics)"
                          className="h-10 w-full rounded-lg border border-[#DCE5DF] bg-white px-3 text-sm font-semibold text-[#111C16] focus:border-[#0D5C3A] focus:outline-none"
                        />
                      </div>
                    </div>
                  )}

                  {classLetterKind === 'custom' && (
                    <textarea
                      value={customClassLetter}
                      onChange={(e) => setCustomClassLetter(e.target.value)}
                      rows={4}
                      placeholder="Write your class message here..."
                      className="w-full rounded-xl border border-[#DCE5DF] bg-[#F8FAF9] p-3.5 text-sm text-[#111C16] focus:border-[#0D5C3A] focus:bg-white focus:outline-none"
                    />
                  )}

                  {classLetterKind === 'absent' && (
                    <div className="space-y-4">
                      {/* Top Header: Date + Count + Send All Absent to WhatsApp */}
                      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-4">
                        <div className="flex flex-wrap items-center gap-3">
                          <label className="inline-flex items-center gap-2 text-xs font-bold text-[#7F1D1D]">
                            <Calendar className="h-4 w-4 text-[#DC2626]" />
                            <input
                              type="date"
                              value={dateKey}
                              onChange={(e) => setDateKey(e.target.value)}
                              className="h-9 rounded-lg border border-[#FCA5A5] bg-white px-2.5 text-xs font-bold text-[#111C16] focus:border-[#DC2626] focus:outline-none"
                            />
                          </label>
                          <span className="text-xs font-extrabold text-[#991B1B]">
                            Absent Students: {subgroupBuckets.absent.length}
                          </span>
                        </div>

                        <a
                          href={buildCombinedShareUrl(subgroupBuckets.absent)}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => {
                            if (subgroupBuckets.absent.length === 0) {
                              e.preventDefault();
                              showToast('No students are marked Absent for this date.');
                            } else {
                              showToast(
                                `Opening WhatsApp with Absent Notice for all ${subgroupBuckets.absent.length} students!`,
                              );
                            }
                          }}
                          className="btn-wave inline-flex items-center gap-2 rounded-xl bg-[#25D366] px-4 py-2.5 text-xs font-extrabold text-white shadow-sm hover:bg-[#1EB858] whitespace-nowrap sm:text-sm"
                        >
                          <MessageCircle className="h-4 w-4" />
                          Send All Absent to WhatsApp ({subgroupBuckets.absent.length})
                        </a>
                      </div>

                      {/* Absent Students List */}
                      {subgroupBuckets.absent.length === 0 ? (
                        <div className="rounded-xl border border-dashed border-[#FCA5A5] bg-[#FFFBFB] px-5 py-8 text-center">
                          <UserX className="mx-auto h-9 w-9 text-[#DC2626]" />
                          <p className="mt-2 text-sm font-extrabold text-[#7F1D1D]">
                            No Absent Students on {dateKey}
                          </p>
                          <p className="mt-1 text-xs font-medium text-[#52635A]">
                            Mark any student Absent in the Attendance tab and they will appear here automatically with their parent WhatsApp number.
                          </p>
                          <button
                            type="button"
                            onClick={() => setRoomTab('attendance')}
                            className="btn-wave mt-3 inline-flex items-center gap-1.5 rounded-lg bg-[#0D5C3A] px-4 py-2 text-xs font-bold text-white hover:bg-[#09432A]"
                          >
                            <ClipboardCheck className="h-3.5 w-3.5" />
                            Open Attendance
                          </button>
                        </div>
                      ) : (
                        <div className="space-y-2.5">
                          {subgroupBuckets.absent.map((st, idx) => {
                            const rawPhone =
                              absentPhoneDrafts[st.id] !== undefined
                                ? absentPhoneDrafts[st.id]
                                : st.parentWhatsapp || '';
                            const cleanDigits = normalizeDigits(rawPhone);
                            const msgText = formatIndividualAbsentLetterWhatsApp({
                              student: st,
                              teacherName: roomData.meta.teacherName,
                              teacherPhone: roomData.meta.teacherPhone,
                              dateKey,
                            });
                            const directHref = cleanDigits
                              ? `https://wa.me/${cleanDigits}?text=${encodeURIComponent(msgText)}`
                              : buildWhatsAppShareUrl(msgText);

                            return (
                              <div
                                key={`absent-row-${st.id}`}
                                className="flex flex-col gap-3 rounded-xl border border-[#FECACA] bg-white p-4 shadow-2xs sm:flex-row sm:items-center sm:justify-between"
                              >
                                <div className="min-w-0 space-y-0.5">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="font-mono text-xs font-extrabold text-[#DC2626]">
                                      {idx + 1}. Roll #{String(st.rollNo).padStart(2, '0')}
                                    </span>
                                    <span className="font-display text-base font-extrabold text-[#111C16]">
                                      {st.name}
                                    </span>
                                  </div>
                                  <div className="text-xs font-semibold text-[#52635A]">
                                    Father: <strong className="text-[#111C16]">{st.fatherName || '—'}</strong>
                                  </div>
                                </div>

                                <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                                  <div className="flex items-center gap-1.5">
                                    <input
                                      id={`absent-phone-${st.id}`}
                                      type="tel"
                                      value={rawPhone}
                                      onChange={(e) =>
                                        setAbsentPhoneDrafts((prev) => ({
                                          ...prev,
                                          [st.id]: e.target.value,
                                        }))
                                      }
                                      onBlur={() => {
                                        updateStudentParentPhone(
                                          activeClass,
                                          activeSection,
                                          st,
                                          rawPhone,
                                        );
                                        setDataVersion((v) => v + 1);
                                      }}
                                      placeholder="Add Number (923XX...)"
                                      aria-label={`Parent WhatsApp number for ${st.name}`}
                                      className={`h-9 w-full rounded-lg border px-2.5 font-mono text-xs font-bold focus:outline-none sm:w-44 ${
                                        cleanDigits
                                          ? 'border-[#86EFAC] bg-[#F0FDF4] text-[#14532D] focus:border-[#16A34A]'
                                          : 'border-[#F59E0B] bg-[#FFFBEB] text-[#78350F] placeholder:font-sans placeholder:font-bold placeholder:text-[#B45309] focus:border-[#D97706]'
                                      }`}
                                    />
                                    <button
                                      type="button"
                                      onClick={() => {
                                        if (!rawPhone.trim() || !isValidPhoneInput(rawPhone)) {
                                          showToast(
                                            `Please sahi likhein — enter a valid WhatsApp number (10–15 digits) for ${st.name}.`,
                                          );
                                          return;
                                        }
                                        updateStudentParentPhone(
                                          activeClass,
                                          activeSection,
                                          st,
                                          rawPhone.trim(),
                                        );
                                        setDataVersion((v) => v + 1);
                                        showToast(`Saved WhatsApp number for ${st.name}.`);
                                      }}
                                      className="btn-wave h-9 shrink-0 rounded-lg border border-[#DCE5DF] bg-[#F8FAF9] px-2.5 text-xs font-bold text-[#111C16] hover:border-[#0D5C3A] whitespace-nowrap"
                                    >
                                      Save
                                    </button>
                                  </div>

                                  {cleanDigits ? (
                                    <a
                                      href={directHref}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      onClick={() => {
                                        updateStudentParentPhone(
                                          activeClass,
                                          activeSection,
                                          st,
                                          rawPhone,
                                        );
                                        setDataVersion((v) => v + 1);
                                        showToast(`Opening WhatsApp for ${st.name}'s parent!`);
                                      }}
                                      className="btn-wave inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-[#25D366] px-3.5 text-xs font-extrabold text-white hover:bg-[#1EB858] whitespace-nowrap"
                                    >
                                      <MessageCircle className="h-3.5 w-3.5" />
                                      Send WhatsApp
                                    </a>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const el = document.getElementById(`absent-phone-${st.id}`);
                                        if (el) el.focus();
                                        showToast(`Add WhatsApp number for ${st.name} to send notice.`);
                                      }}
                                      className="btn-wave inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-[#D97706] px-3.5 text-xs font-extrabold text-white hover:bg-[#B45309] whitespace-nowrap"
                                    >
                                      <MessageCircle className="h-3.5 w-3.5" />
                                      Add Number
                                    </button>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}

                  <div>
                    <div className="mb-1.5 text-xs font-bold text-[#52635A]">
                      {classLetterKind === 'absent'
                        ? 'Absent Notice Message Preview (Sample)'
                        : 'WhatsApp Message Preview'}
                    </div>
                    <textarea
                      readOnly
                      value={
                        classLetterKind === 'absent' && subgroupBuckets.absent.length > 0
                          ? formatIndividualAbsentLetterWhatsApp({
                              student: subgroupBuckets.absent[0],
                              teacherName: roomData.meta.teacherName,
                              teacherPhone: roomData.meta.teacherPhone,
                              dateKey,
                            })
                          : letterPreview
                      }
                      rows={classLetterKind === 'absent' ? 7 : 11}
                      className="w-full rounded-xl border border-[#DCE5DF] bg-[#F8FAF9] p-3.5 font-mono text-xs leading-relaxed text-[#111C16] focus:outline-none"
                    />
                  </div>

                  {classLetterKind !== 'absent' && (
                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#EEF2EF] pt-3">
                      <span className="text-xs font-bold text-[#52635A]">
                        All Selection:{' '}
                        <strong className="text-[#0D5C3A]">
                          {targetStudents.length} / {roomData.students.length} Students
                        </strong>{' '}
                        (1 click sends all together in 1 WhatsApp message)
                      </span>
                      <a
                        href={buildCombinedShareUrl(targetStudents)}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => {
                          if (targetStudents.length === 0) {
                            e.preventDefault();
                            showToast('No students available to share.');
                          } else {
                            showToast(
                              `Opening WhatsApp with 1 message for all ${targetStudents.length} students!`,
                            );
                          }
                        }}
                        className="btn-wave inline-flex items-center gap-2 rounded-xl bg-[#25D366] px-6 py-3 text-sm font-extrabold text-white shadow-sm hover:bg-[#1EB858]"
                      >
                        <MessageCircle className="h-4 w-4" />
                        Send {targetStudents.length} to WhatsApp
                      </a>
                    </div>
                  )}
                </section>
              );
            })()}
          </main>
        )
      )}

      <footer className="mt-10 border-t border-[#DCE5DF] bg-white py-5 text-center text-xs text-[#52635A] print:hidden">
        {SCHOOL_TITLE} · {SCHOOL_SUBTITLE}
      </footer>

      {/* Edit Student Subjects & Marks Modal */}
      {editingStudent && roomData && (
        <EditStudentResultModal
          student={editingStudent}
          teacherName={roomData.meta.teacherName}
          teacherPhone={roomData.meta.teacherPhone}
          onSave={handleSaveStudent}
          onClose={() => setEditingStudent(null)}
        />
      )}

      {/* Edit Class Info & Add Student Modal */}
      {showEditClassModal && activeClass && activeSection && roomData && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#091811]/65 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
        >
          <div className="flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-[#C9D7CF] bg-white shadow-lg">
            <div className="flex items-center justify-between bg-[#0D5C3A] px-5 py-4 text-white">
              <h2 className="heading-gradient-light text-lg">
                Edit Class Info — {activeClass} {activeSection}
              </h2>
              <button
                type="button"
                onClick={() => setShowEditClassModal(false)}
                className="rounded-lg p-1.5 text-white/90 hover:bg-white/15"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="portal-scroll flex-1 space-y-6 overflow-y-auto p-5">
              <form onSubmit={handleSaveClassInfo} className="space-y-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#111C16]">
                    Teacher Name
                  </label>
                  <input
                    type="text"
                    required
                    value={draftTeacherName}
                    onChange={(e) => setDraftTeacherName(e.target.value)}
                    className="h-10 w-full rounded-lg border border-[#DCE5DF] px-3 text-sm font-semibold focus:border-[#0D5C3A] focus:outline-none"
                  />
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#111C16]">
                      Subject
                    </label>
                    <input
                      type="text"
                      value={draftSubject}
                      onChange={(e) => setDraftSubject(e.target.value)}
                      className="h-10 w-full rounded-lg border border-[#DCE5DF] px-3 text-sm focus:border-[#0D5C3A] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#111C16]">
                      Teacher WhatsApp
                    </label>
                    <input
                      type="text"
                      value={draftTeacherPhone}
                      onChange={(e) => setDraftTeacherPhone(e.target.value)}
                      placeholder="03XX-XXXXXXX"
                      className="h-10 w-full rounded-lg border border-[#DCE5DF] px-3 font-mono text-sm focus:border-[#0D5C3A] focus:outline-none"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  className="btn-wave inline-flex items-center gap-1.5 rounded-lg bg-[#0D5C3A] px-4 py-2 text-xs font-bold text-white hover:bg-[#09432A]"
                >
                  <Save className="h-3.5 w-3.5" />
                  Save Class Info
                </button>
              </form>

              <div className="border-t border-[#E2E8F0] pt-5">
                <h3 className="mb-3 flex items-center gap-1.5 text-sm font-bold text-[#111C16]">
                  <UserPlus className="h-4 w-4 text-[#0D5C3A]" />
                  Add New Student
                </h3>
                <form onSubmit={handleAddStudent} className="space-y-3">
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    <input
                      type="text"
                      required
                      value={newStudentName}
                      onChange={(e) => setNewStudentName(e.target.value)}
                      placeholder="Student Name"
                      className="h-9 rounded-lg border border-[#DCE5DF] px-3 text-xs focus:border-[#0D5C3A] focus:outline-none"
                    />
                    <input
                      type="text"
                      value={newStudentFather}
                      onChange={(e) => setNewStudentFather(e.target.value)}
                      placeholder="Father Name"
                      className="h-9 rounded-lg border border-[#DCE5DF] px-3 text-xs focus:border-[#0D5C3A] focus:outline-none"
                    />
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newStudentPhone}
                      onChange={(e) => setNewStudentPhone(e.target.value)}
                      placeholder="Parent WhatsApp (optional)"
                      className="h-9 flex-1 rounded-lg border border-[#DCE5DF] px-3 font-mono text-xs focus:border-[#0D5C3A] focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="btn-wave rounded-lg bg-[#0B4F8C] px-4 py-2 text-xs font-bold text-white hover:bg-[#083B6B]"
                    >
                      Add Student
                    </button>
                  </div>
                </form>
              </div>

              {roomData.students.length > 0 && (
                <div className="border-t border-[#E2E8F0] pt-4">
                  <div className="mb-2 text-xs font-bold text-[#52635A]">
                    Manage Students ({roomData.students.length} / {MAX_STUDENTS_PER_SECTION})
                  </div>
                  <div className="max-h-40 space-y-1 overflow-y-auto pr-1">
                    {roomData.students.map((st) => (
                      <div
                        key={st.id}
                        className="flex items-center justify-between rounded-lg bg-[#F8FAF9] px-3 py-1.5 text-xs"
                      >
                        <span className="truncate font-semibold text-[#111C16]">
                          #{st.rollNo} {st.name}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            deleteStudentRecord(activeClass, activeSection, st.id);
                            setDataVersion((v) => v + 1);
                            showToast(`Removed ${st.name}.`);
                          }}
                          className="rounded p-1 text-[#DC2626] hover:bg-[#FEE2E2]"
                          title={`Delete ${st.name}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {dmcData && (
        <DmcPrintModal dmc={dmcData} onClose={() => setDmcData(null)} />
      )}

      {showToppersModal && (
        <SchoolToppersView
          initialFilter={activeClass || 'All School'}
          canEdit={true}
          onClose={() => setShowToppersModal(false)}
        />
      )}
    </div>
  );
}
