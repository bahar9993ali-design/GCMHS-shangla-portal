import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Check,
  Edit3,
  FileText,
  Globe,
  KeyRound,
  LogOut,
  MessageCircle,
  Plus,
  Save,
  Search,
  Trash2,
  Trophy,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {
  ACADEMY_CLASSES,
  ACADEMY_LOCATION,
  ACADEMY_NAME,
  ACADEMY_SECTIONS,
  ACADEMY_WEBSITE,
  MAX_ACADEMY_STUDENTS_PER_SECTION,
  addAcademyStudent,
  computeAcademyRankMap,
  computeAcademyResult,
  deleteAcademyStudent,
  getAcademyWhatsAppShareUrl,
  getAllAcademyStudents,
  getDefaultAcademySubjects,
  updateAcademyStudent,
  type AcademyClass,
  type AcademySection,
  type AcademyStudent,
  type AcademySubject,
} from '../utils/academyStore';
import {
  isValidMarks,
  isValidStudentName,
} from '../utils/backupStore';
import { DATA_UPDATED_EVENT } from '../utils/finalResultsStore';
import { DmcPrintModal, type DmcData } from './DmcPrintModal';
import { PaginationBar } from './PaginationBar';
import { SchoolLogo } from './SchoolLogo';
import { SchoolToppersView } from './SchoolToppersView';
import { TeacherChangePasswordModal } from './TeacherChangePasswordModal';

interface AcademyTeacherDashboardProps {
  onBackHome: () => void;
  onLogout: () => void;
  onOpenLegacySchoolPortal: () => void;
}

const CLASS_ACCENT: Record<
  AcademyClass,
  { card: string; activeTab: string; badge: string }
> = {
  'Class 9': {
    card: 'border-amber-300 bg-[#F2F6F3] hover:border-amber-300',
    activeTab: 'bg-gradient-to-r from-purple-600 to-blue-600 text-white shadow-sm',
    badge: 'text-[#B45309]',
  },
  'Class 10': {
    card: 'border-purple-200 bg-[#F2F6F3] hover:border-purple-400',
    activeTab:
      'bg-gradient-to-r from-purple-600 to-blue-600 text-white shadow-sm',
    badge: 'text-purple-700',
  },
  '1st Year': {
    card: 'border-purple-200 bg-[#F2F6F3] hover:border-purple-400',
    activeTab: 'bg-gradient-to-r from-purple-600 to-blue-600 text-white shadow-sm',
    badge: 'text-purple-700',
  },
  '2nd Year': {
    card: 'border-amber-300 bg-amber-50 hover:border-amber-300',
    activeTab:
      'bg-gradient-to-r from-orange-500 to-amber-500 text-white shadow-sm',
    badge: 'text-[#B45309]',
  },
};

export function AcademyTeacherDashboard({
  onBackHome,
  onLogout,
  onOpenLegacySchoolPortal,
}: AcademyTeacherDashboardProps) {
  const [dataVersion, setDataVersion] = useState(0);
  const [activeClass, setActiveClass] = useState<AcademyClass | 'All'>('Class 9');
  const [activeSection, setActiveSection] = useState<AcademySection | 'All'>(
    'Section A',
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [toast, setToast] = useState('');
  const [showChangePassword, setShowChangePassword] = useState(false);
  const [showToppersModal, setShowToppersModal] = useState(false);
  const [dmcData, setDmcData] = useState<DmcData | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const PAGE_SIZE = 20;

  // Add / Edit Student Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftName, setDraftName] = useState('');
  const [draftFather, setDraftFather] = useState('');
  const [draftRollNo, setDraftRollNo] = useState('');
  const [draftClass, setDraftClass] = useState<AcademyClass>('Class 9');
  const [draftSection, setDraftSection] = useState<AcademySection>('Section A');
  const [draftSubjects, setDraftSubjects] = useState<AcademySubject[]>([]);
  const [formError, setFormError] = useState('');

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((cur) => (cur === msg ? '' : cur)), 3200);
  };

  // Live Auto-Sync across views and tabs
  useEffect(() => {
    const handleSync = () => setDataVersion((v) => v + 1);
    window.addEventListener(DATA_UPDATED_EVENT, handleSync);
    window.addEventListener('storage', handleSync);
    return () => {
      window.removeEventListener(DATA_UPDATED_EVENT, handleSync);
      window.removeEventListener('storage', handleSync);
    };
  }, []);

  const allStudents = useMemo(() => {
    void dataVersion;
    return getAllAcademyStudents();
  }, [dataVersion]);

  const rankMap = useMemo(
    () => computeAcademyRankMap(allStudents),
    [allStudents],
  );

  const stats = useMemo(() => {
    const passed = allStudents.filter(
      (s) => computeAcademyResult(s).passed,
    ).length;
    const passRate =
      allStudents.length > 0 ? (passed / allStudents.length) * 100 : 0;
    const topPct = allStudents.reduce(
      (max, s) => Math.max(max, computeAcademyResult(s).percentage),
      0,
    );
    return {
      totalStrength: allStudents.length,
      passed,
      passRate,
      topPct,
    };
  }, [allStudents]);

  const sectionCounts = useMemo(() => {
    const map: Record<string, number> = {};
    ACADEMY_CLASSES.forEach((cls) => {
      map[cls] = allStudents.filter((s) => s.classLevel === cls).length;
      ACADEMY_SECTIONS.forEach((sec) => {
        map[`${cls}__${sec}`] = allStudents.filter(
          (s) => s.classLevel === cls && s.section === sec,
        ).length;
      });
    });
    return map;
  }, [allStudents]);

  const filteredStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allStudents
      .filter((st) => {
        if (activeClass !== 'All' && st.classLevel !== activeClass) return false;
        if (activeSection !== 'All' && st.section !== activeSection) return false;
        if (!q) return true;
        return (
          st.name.toLowerCase().includes(q) ||
          st.fatherName.toLowerCase().includes(q) ||
          st.rollNo.toLowerCase().includes(q)
        );
      })
      .sort((a, b) =>
        a.rollNo.localeCompare(b.rollNo, undefined, { numeric: true }),
      );
  }, [allStudents, activeClass, activeSection, searchQuery]);

  useEffect(() => {
    setCurrentPage(1);
  }, [activeClass, activeSection, searchQuery]);

  const pagedStudents = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return filteredStudents.slice(start, start + PAGE_SIZE);
  }, [filteredStudents, currentPage]);

  const openAddModal = (
    targetClass?: AcademyClass,
    targetSection?: AcademySection,
  ) => {
    const cls =
      targetClass || (activeClass === 'All' ? 'Class 9' : activeClass);
    const sec =
      targetSection || (activeSection === 'All' ? 'Section A' : activeSection);
    const existingClassCount = allStudents.filter(
      (s) => s.classLevel === cls,
    ).length;
    const prefix =
      cls === 'Class 9'
        ? 900
        : cls === 'Class 10'
          ? 1000
          : cls === '1st Year'
            ? 1100
            : 1200;

    setEditingId(null);
    setDraftName('');
    setDraftFather('');
    setDraftRollNo(String(prefix + existingClassCount + 1));
    setDraftClass(cls);
    setDraftSection(sec);
    setDraftSubjects(
      getDefaultAcademySubjects(cls).map((subName, idx) => ({
        id: `sub-${idx + 1}`,
        name: subName,
        obtained: 0,
        total: 100,
      })),
    );
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = (student: AcademyStudent) => {
    setEditingId(student.id);
    setDraftName(student.name);
    setDraftFather(student.fatherName);
    setDraftRollNo(student.rollNo);
    setDraftClass(student.classLevel);
    setDraftSection(student.section);
    setDraftSubjects(student.subjects.map((s) => ({ ...s })));
    setFormError('');
    setModalOpen(true);
  };

  const handleDraftClassChange = (nextClass: AcademyClass) => {
    setDraftClass(nextClass);
    if (!editingId) {
      setDraftSubjects(
        getDefaultAcademySubjects(nextClass).map((subName, idx) => ({
          id: `sub-${idx + 1}`,
          name: subName,
          obtained: draftSubjects[idx]?.obtained ?? 0,
          total: 100,
        })),
      );
    }
  };

  const handleSaveStudent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValidStudentName(draftName)) {
      setFormError('Please sahi likhein — enter a valid Student Name (2–80 characters).');
      return;
    }
    if (!draftRollNo.trim()) {
      setFormError('Please sahi likhein — Roll Number is required.');
      return;
    }
    const invalidSub = draftSubjects.some(
      (sub) => !isValidMarks(sub.obtained, sub.total || 100),
    );
    if (invalidSub) {
      setFormError('Please sahi likhein — subject marks must be between 0 and total marks.');
      return;
    }

    if (editingId) {
      updateAcademyStudent({
        id: editingId,
        rollNo: draftRollNo,
        name: draftName,
        fatherName: draftFather,
        classLevel: draftClass,
        section: draftSection,
        subjects: draftSubjects,
        updatedAt: new Date().toISOString(),
      });
      showToast(
        `Saved ${draftName} — Student result updated immediately!`,
      );
    } else {
      const added = addAcademyStudent({
        rollNo: draftRollNo,
        name: draftName,
        fatherName: draftFather,
        classLevel: draftClass,
        section: draftSection,
        subjects: draftSubjects,
      });
      if (!added) {
        setFormError(
          `${draftClass} (${draftSection}) has reached the limit of ${MAX_ACADEMY_STUDENTS_PER_SECTION} students.`,
        );
        return;
      }
      setActiveClass(draftClass);
      setActiveSection(draftSection);
      showToast(
        `Added ${draftName} to ${draftClass} (${draftSection})!`,
      );
    }

    setDataVersion((v) => v + 1);
    setModalOpen(false);
  };

  const openAcademyStudentDmc = (st: AcademyStudent) => {
    const res = computeAcademyResult(st);
    const rInfo = rankMap[st.id];
    setDmcData({
      schoolName: ACADEMY_NAME,
      subtitle: ACADEMY_LOCATION,
      studentName: st.name,
      fatherName: st.fatherName,
      rollNo: st.rollNo,
      classLabel: st.classLevel,
      sectionLabel: st.section,
      teacherName: 'Class Teacher',
      year: String(new Date().getFullYear()),
      subjectsHeading: 'Subject-Wise Marks',
      subjects: st.subjects.map((s) => ({
        name: s.name,
        total: s.total || 100,
        obtained: s.obtained,
      })),
      totalMarks: res.total,
      obtainedMarks: res.obtained,
      percentage: res.percentage,
      grade: res.grade,
      position: rInfo?.sectionPosition,
      statusLabel: res.statusLabel,
    });
  };

  const handleDeleteStudent = (student: AcademyStudent) => {
    deleteAcademyStudent(student.id);
    setConfirmDeleteId(null);
    setDataVersion((v) => v + 1);
    showToast(`Deleted ${student.name} (Roll #${student.rollNo}).`);
  };

  const draftPreview = useMemo(() => {
    const total = draftSubjects.reduce((sum, s) => sum + (s.total || 100), 0);
    const obtained = draftSubjects.reduce(
      (sum, s) => sum + Math.max(0, Math.min(s.total || 100, s.obtained || 0)),
      0,
    );
    const pct = total > 0 ? (obtained / total) * 100 : 0;
    const failedAny = draftSubjects.some(
      (s) => s.obtained < Math.ceil((s.total || 100) * 0.33),
    );
    const passed = total > 0 && pct >= 33 && !failedAny;
    let grade = 'F';
    if (passed) {
      if (pct >= 80) grade = 'A+';
      else if (pct >= 70) grade = 'A';
      else if (pct >= 60) grade = 'B';
      else if (pct >= 50) grade = 'C';
      else if (pct >= 40) grade = 'D';
      else grade = 'E';
    }
    return { total, obtained, pct, passed, grade };
  }, [draftSubjects]);

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#F2F6F3] text-[#111C16]">
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-2xl bg-gradient-to-r from-purple-700 to-blue-700 px-4 py-3 text-xs font-bold text-white shadow-md">
          <Check className="h-4 w-4 text-amber-300" />
          <span>{toast}</span>
        </div>
      )}

      {/* Top Navigation Bar — Dark Green with Bold Italic text */}
      <header className="sticky top-0 z-30 border-b-2 border-[#D4AF37] bg-[#0D5C3A] text-white shadow-md">
        <div className="mx-auto flex min-h-16 max-w-6xl flex-wrap items-center justify-between gap-2 px-3 py-2 sm:flex-nowrap sm:gap-3 sm:px-6 sm:py-0">
          <div className="flex min-w-0 items-center gap-2">
            <button
              type="button"
              onClick={onBackHome}
              className="btn-wave inline-flex items-center gap-1.5 rounded-[20px] bg-gradient-to-r from-pink-500 via-purple-600 to-indigo-600 px-3 py-1.5 text-xs font-extrabold italic text-white shadow-sm hover:opacity-95 whitespace-nowrap shrink-0 sm:px-3.5 sm:py-2"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Home
            </button>
            <span className="hidden truncate font-display text-lg font-black italic text-white sm:inline">
              Teacher Dashboard
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 shrink-0 sm:gap-2">
            <button
              type="button"
              onClick={() => setShowToppersModal(true)}
              className="btn-wave inline-flex items-center gap-1 rounded-[20px] bg-gradient-to-r from-orange-500 via-amber-500 to-pink-500 px-3 py-1.5 text-xs font-extrabold italic text-white shadow-sm hover:opacity-95 whitespace-nowrap sm:px-3.5 sm:py-2"
            >
              <Trophy className="h-3.5 w-3.5 text-[#FFE082]" />
              <span>Toppers</span>
            </button>
            <button
              type="button"
              onClick={() => setShowChangePassword(true)}
              className="btn-wave inline-flex items-center gap-1.5 rounded-[20px] bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 px-3 py-1.5 text-xs font-extrabold italic text-white shadow-sm hover:opacity-95 whitespace-nowrap sm:px-3.5 sm:py-2"
            >
              <KeyRound className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Change Password</span>
            </button>
            <button
              type="button"
              onClick={onOpenLegacySchoolPortal}
              className="btn-wave inline-flex items-center gap-1.5 rounded-[20px] bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-600 px-3 py-1.5 text-xs font-extrabold italic text-white shadow-sm hover:opacity-95 whitespace-nowrap sm:px-3.5 sm:py-2"
            >
              <BookOpen className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">School Portal (6th–10th)</span>
              <span className="sm:hidden">6th–10th</span>
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="btn-wave inline-flex items-center gap-1 rounded-[20px] bg-gradient-to-r from-orange-500 via-red-500 to-rose-600 px-3 py-1.5 text-xs font-extrabold italic text-white shadow-sm hover:opacity-95 whitespace-nowrap sm:px-3.5 sm:py-2"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
        {/* Dashboard Hero Banner — Orange to Pink to Purple Gradient + Gold Border + 20px */}
        <section className="overflow-hidden rounded-[20px] border-2 border-[#D4AF37] bg-gradient-to-r from-orange-500 via-pink-500 to-purple-600 p-6 text-white shadow-lg sm:p-8">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <div className="rounded-full bg-white p-1 shadow-md shrink-0">
                <SchoolLogo sizeClass="h-14 w-14 sm:h-16 sm:w-16" alt={ACADEMY_NAME} />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold italic text-[#FFE082]">
                  {ACADEMY_LOCATION} · Logged in as Teacher
                </p>
                <h1 className="heading-plain text-2xl font-black italic leading-tight text-white sm:text-3xl text-balance">
                  {ACADEMY_NAME}
                </h1>
                <p className="mt-1 inline-flex items-center gap-1.5 text-xs font-bold italic text-white/95">
                  <Globe className="h-3.5 w-3.5" />
                  {ACADEMY_WEBSITE}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => openAddModal()}
              className="btn-wave inline-flex items-center justify-center gap-2 self-start rounded-[20px] border border-white bg-white/20 px-5 py-3 text-sm font-black italic text-white backdrop-blur-xs hover:bg-white/30 whitespace-nowrap shrink-0 sm:self-auto"
            >
              <UserPlus className="h-4 w-4" />
              + Add New Student
            </button>
          </div>
        </section>

        {/* Total Class Strength & Key Metrics */}
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border-2 border-amber-300 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between text-xs font-bold text-[#B45309]">
              <span>Total Class Strength</span>
              <Users className="h-4 w-4" />
            </div>
            <div className="mt-2 font-mono text-3xl font-black tabular-nums text-gradient-colorful">
              {stats.totalStrength} Students
            </div>
            <p className="mt-1 text-xs font-medium text-[#52635A]">
              Saved automatically in LocalStorage
            </p>
          </div>

          <div className="rounded-2xl border border-purple-200 bg-white p-5 shadow-sm">
            <div className="text-xs font-bold text-purple-700">
              Classes &amp; Sections
            </div>
            <div className="mt-2 font-mono text-3xl font-black tabular-nums text-purple-700">
              4 × 3 = 12
            </div>
            <p className="mt-1 text-xs font-medium text-[#52635A]">
              9th, 10th, 1st Year, 2nd Year (A, B, C)
            </p>
          </div>

          <div className="rounded-2xl border border-purple-200 bg-white p-5 shadow-sm">
            <div className="text-xs font-bold text-purple-700">Pass Rate</div>
            <div className="mt-2 font-mono text-3xl font-black tabular-nums text-purple-700">
              {stats.passRate.toFixed(1)}%
            </div>
            <p className="mt-1 text-xs font-medium text-[#52635A]">
              {stats.passed} of {stats.totalStrength} Passed
            </p>
          </div>

          <div className="rounded-2xl border border-amber-300 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between text-xs font-bold text-[#B45309]">
              <span>Highest Score</span>
              <Trophy className="h-4 w-4" />
            </div>
            <div className="mt-2 font-mono text-3xl font-black tabular-nums text-[#B45309]">
              {stats.topPct.toFixed(1)}%
            </div>
            <p className="mt-1 text-xs font-medium text-[#52635A]">
              Updates live on Edit / Save
            </p>
          </div>
        </section>

        {/* Sections Overview Grid (Class 9, 10, 1st Year, 2nd Year × A, B, C) */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="heading-gradient text-2xl">
              All Classes &amp; Sections
            </h2>
            <span className="text-xs font-semibold text-[#52635A]">
              Separate student count &amp; direct Add Student button for each section
            </span>
          </div>

          <div className="space-y-4">
            {ACADEMY_CLASSES.map((cls) => {
              const accent = CLASS_ACCENT[cls];
              return (
                <div
                  key={cls}
                  className="rounded-2xl border border-purple-200 bg-white p-4 shadow-xs sm:p-5"
                >
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <h3 className="heading-gradient text-xl">
                      {cls}{' '}
                      <span className="heading-plain font-mono text-sm font-bold text-[#52635A]">
                        ({sectionCounts[cls] || 0} Students)
                      </span>
                    </h3>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-3">
                    {ACADEMY_SECTIONS.map((sec) => {
                      const count = sectionCounts[`${cls}__${sec}`] || 0;
                      const isSelected =
                        activeClass === cls && activeSection === sec;
                      return (
                        <div
                          key={`${cls}-${sec}`}
                          className={`card-wave flex items-center justify-between gap-2 rounded-2xl border p-4 transition-all ${accent.card} ${
                            isSelected ? 'ring-2 ring-purple-500' : ''
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => {
                              setActiveClass(cls);
                              setActiveSection(sec);
                              const el = document.getElementById(
                                'academy-students-list',
                              );
                              if (el)
                                el.scrollIntoView({ behavior: 'smooth' });
                            }}
                            className="min-w-0 flex-1 text-left"
                          >
                            <div
                              className={`font-display text-lg font-extrabold ${accent.badge}`}
                            >
                              {sec}
                            </div>
                            <div className="font-mono text-xs font-bold tabular-nums text-[#334155]">
                              {count} / {MAX_ACADEMY_STUDENTS_PER_SECTION} Students
                            </div>
                          </button>
                          <button
                            type="button"
                            onClick={() => openAddModal(cls, sec)}
                            className="btn-wave inline-flex h-9 items-center gap-1 rounded-xl bg-white px-3 text-xs font-extrabold text-purple-700 shadow-xs ring-1 ring-purple-200 hover:bg-gradient-to-r from-purple-600 to-blue-600 hover:text-white whitespace-nowrap shrink-0"
                          >
                            <Plus className="h-3.5 w-3.5" />
                            Add
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Active Section Student List */}
        <section id="academy-students-list" className="space-y-4">
          <div className="rounded-3xl border border-purple-200 bg-white p-4 shadow-sm sm:p-6">
            <div className="flex flex-col gap-4 border-b border-[#EEF2EF] pb-4 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <h2 className="heading-gradient text-2xl">
                  {activeClass === 'All' ? 'All Classes' : activeClass} ·{' '}
                  {activeSection === 'All' ? 'All Sections' : activeSection}
                </h2>
                <p className="text-xs font-semibold text-[#52635A]">
                  Showing{' '}
                  <strong className="text-purple-700 tabular-nums">
                    {filteredStudents.length}
                  </strong>{' '}
                  students — changes update Student Free Result immediately after Edit / Save
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="relative flex-1 sm:flex-none">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-purple-700" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search roll or name..."
                    className="h-10 w-full rounded-xl border border-purple-200 bg-[#F2F6F3] pl-9 pr-3 text-xs font-semibold text-[#111C16] focus:border-purple-600 focus:bg-white focus:outline-none sm:w-52"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => openAddModal()}
                  className="btn-wave inline-flex h-10 items-center gap-1.5 rounded-xl bg-gradient-to-r from-purple-600 to-blue-600 px-4 text-xs font-extrabold text-white whitespace-nowrap"
                >
                  <UserPlus className="h-4 w-4" />
                  Add Student
                </button>
              </div>
            </div>

            {/* Class & Section Filter Bars */}
            <div className="mt-4 flex flex-col gap-2.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="mr-1 text-xs font-bold text-[#52635A]">
                  Class:
                </span>
                <button
                  type="button"
                  onClick={() => setActiveClass('All')}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors whitespace-nowrap ${
                    activeClass === 'All'
                      ? 'bg-[#183024] text-white'
                      : 'bg-[#F2F6F3] text-[#334155] hover:bg-[#E2ECE6]'
                  }`}
                >
                  All ({allStudents.length})
                </button>
                {ACADEMY_CLASSES.map((cls) => (
                  <button
                    key={cls}
                    type="button"
                    onClick={() => setActiveClass(cls)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors whitespace-nowrap ${
                      activeClass === cls
                        ? CLASS_ACCENT[cls].activeTab
                        : 'bg-[#F2F6F3] text-[#334155] hover:bg-[#E2ECE6]'
                    }`}
                  >
                    {cls} ({sectionCounts[cls] || 0})
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <span className="mr-1 text-xs font-bold text-[#52635A]">
                  Section:
                </span>
                <button
                  type="button"
                  onClick={() => setActiveSection('All')}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors whitespace-nowrap ${
                    activeSection === 'All'
                      ? 'bg-gradient-to-r from-purple-600 to-blue-600 text-white'
                      : 'bg-[#F2F6F3] text-[#334155] hover:bg-[#E2ECE6]'
                  }`}
                >
                  All Sections
                </button>
                {ACADEMY_SECTIONS.map((sec) => {
                  const secCount =
                    activeClass === 'All'
                      ? allStudents.filter((s) => s.section === sec).length
                      : sectionCounts[`${activeClass}__${sec}`] || 0;
                  return (
                    <button
                      key={sec}
                      type="button"
                      onClick={() => setActiveSection(sec)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors whitespace-nowrap ${
                        activeSection === sec
                          ? 'bg-gradient-to-r from-purple-600 to-blue-600 text-white'
                          : 'bg-[#F2F6F3] text-[#334155] hover:bg-[#E2ECE6]'
                      }`}
                    >
                      {sec} ({secCount})
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Student Cards */}
            {filteredStudents.length === 0 ? (
              <div className="mt-6 rounded-2xl border border-dashed border-purple-200 p-10 text-center">
                <p className="text-sm font-semibold text-[#52635A]">
                  No students matched in this section.
                </p>
                <button
                  type="button"
                  onClick={() => openAddModal()}
                  className="btn-wave mt-3 inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-purple-600 to-blue-600 px-4 py-2 text-xs font-bold text-white"
                >
                  <Plus className="h-4 w-4" />
                  Add First Student
                </button>
              </div>
            ) : (
              <div className="mt-5 grid gap-4 md:grid-cols-2">
                {pagedStudents.map((st) => {
                  const res = computeAcademyResult(st);
                  const rInfo = rankMap[st.id];
                  const waUrl = getAcademyWhatsAppShareUrl(st, rInfo);

                  return (
                    <article
                      key={st.id}
                      className="card-wave flex flex-col justify-between rounded-2xl border border-purple-200 bg-[#FCFEFD] p-4 shadow-xs"
                    >
                      <div className="space-y-3">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <h3 className="heading-gradient truncate text-xl">
                              {st.name}
                            </h3>
                            <p className="text-xs font-semibold text-[#475569]">
                              Father: {st.fatherName || '—'}
                            </p>
                            <p className="mt-0.5 text-xs font-bold text-purple-700">
                              Roll #{st.rollNo} · {st.classLevel} · {st.section}
                            </p>
                          </div>

                          <div className="shrink-0 text-right">
                            <div className="font-mono text-xl font-black tabular-nums text-purple-700">
                              {res.percentage.toFixed(1)}%
                            </div>
                            <div
                              className={`text-xs font-black ${
                                res.passed ? 'text-purple-700' : 'text-rose-700'
                              }`}
                            >
                              Grade {res.grade} · {res.statusLabel}
                            </div>
                            {rInfo && (
                              <div className="text-[11px] font-bold text-amber-700">
                                Pos: {rInfo.sectionPosition} (Sec)
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Subject Marks Mini Grid */}
                        <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                          {st.subjects.map((sub) => (
                            <div
                              key={sub.id}
                              className="rounded-lg border border-[#E2E8F0] bg-white px-2 py-1 text-[11px]"
                            >
                              <div className="truncate font-semibold text-[#475569]">
                                {sub.name}
                              </div>
                              <div className="font-mono font-extrabold tabular-nums text-[#111C16]">
                                {sub.obtained}/{sub.total}
                              </div>
                            </div>
                          ))}
                        </div>

                        <div className="flex items-center justify-between rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-extrabold text-purple-700">
                          <span>
                            Total: {res.obtained} / {res.total}
                          </span>
                          <span>
                            {res.percentage.toFixed(1)}% · Grade {res.grade}
                          </span>
                        </div>
                      </div>

                      {/* Teacher Actions: Edit / Share / Delete */}
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#EEF2EF] pt-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openEditModal(st)}
                            className="btn-wave inline-flex items-center gap-1 rounded-xl bg-gradient-to-r from-purple-600 to-blue-600 px-3 py-1.5 text-xs font-bold text-white"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                            Edit
                          </button>

                          <button
                            type="button"
                            onClick={() => openAcademyStudentDmc(st)}
                            className="btn-wave inline-flex items-center gap-1 rounded-xl border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-bold text-purple-700 hover:bg-[#EFE6D2]"
                          >
                            <FileText className="h-3.5 w-3.5" />
                            DMC
                          </button>

                          <a
                            href={waUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn-wave inline-flex items-center gap-1 rounded-xl bg-[#25D366] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#1EB858]"
                          >
                            <MessageCircle className="h-3.5 w-3.5" />
                            Share
                          </a>
                        </div>

                        {confirmDeleteId === st.id ? (
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleDeleteStudent(st)}
                              className="rounded-lg bg-rose-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-rose-700"
                            >
                              Confirm Delete
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="rounded-lg border border-[#CBD5E1] px-2 py-1 text-[11px] font-bold text-[#475569]"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(st.id)}
                            className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-100"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Delete
                          </button>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}

            <PaginationBar
              currentPage={currentPage}
              totalItems={filteredStudents.length}
              pageSize={PAGE_SIZE}
              onPageChange={(page) => {
                setCurrentPage(page);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            />
          </div>
        </section>
      </main>

      {/* Add / Edit Student Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-3 backdrop-blur-xs sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-purple-200 bg-white shadow-md">
            <div className="h-2 w-full bg-gradient-to-r from-purple-600 to-blue-600 shrink-0" />

            <div className="flex items-center justify-between border-b border-[#EEF2EF] px-5 py-4 shrink-0">
              <h2 className="heading-gradient text-2xl">
                {editingId ? 'Edit Student & Marks' : 'Add New Student'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close modal"
                className="rounded-xl p-2 text-[#52635A] hover:bg-[#F2F6F3]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form
              onSubmit={handleSaveStudent}
              className="portal-scroll flex-1 space-y-5 overflow-y-auto p-5"
            >
              {/* Identity Fields */}
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <label className="block text-xs font-bold text-[#111C16]">
                    Student Name *
                  </label>
                  <input
                    type="text"
                    value={draftName}
                    onChange={(e) => setDraftName(e.target.value)}
                    placeholder="e.g. Sohail Khan"
                    className="h-10 w-full rounded-xl border border-[#CBD5E1] bg-[#F2F6F3] px-3 text-sm font-semibold focus:border-purple-600 focus:bg-white focus:outline-none"
                    required
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-bold text-[#111C16]">
                    Father Name
                  </label>
                  <input
                    type="text"
                    value={draftFather}
                    onChange={(e) => setDraftFather(e.target.value)}
                    placeholder="e.g. Muhammad Khan"
                    className="h-10 w-full rounded-xl border border-[#CBD5E1] bg-[#F2F6F3] px-3 text-sm font-semibold focus:border-purple-600 focus:bg-white focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-bold text-[#111C16]">
                    Roll No *
                  </label>
                  <input
                    type="text"
                    value={draftRollNo}
                    onChange={(e) => setDraftRollNo(e.target.value)}
                    placeholder="e.g. 930"
                    className="h-10 w-full rounded-xl border border-[#CBD5E1] bg-[#F2F6F3] px-3 font-mono text-sm font-bold focus:border-purple-600 focus:bg-white focus:outline-none"
                    required
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <label className="block text-xs font-bold text-[#111C16]">
                      Class
                    </label>
                    <select
                      value={draftClass}
                      onChange={(e) =>
                        handleDraftClassChange(e.target.value as AcademyClass)
                      }
                      className="h-10 w-full rounded-xl border border-[#CBD5E1] bg-[#F2F6F3] px-2 text-xs font-bold focus:border-purple-600 focus:bg-white focus:outline-none"
                    >
                      {ACADEMY_CLASSES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="block text-xs font-bold text-[#111C16]">
                      Section
                    </label>
                    <select
                      value={draftSection}
                      onChange={(e) =>
                        setDraftSection(e.target.value as AcademySection)
                      }
                      className="h-10 w-full rounded-xl border border-[#CBD5E1] bg-[#F2F6F3] px-2 text-xs font-bold focus:border-purple-600 focus:bg-white focus:outline-none"
                    >
                      {ACADEMY_SECTIONS.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* Subjects Marks Editor */}
              <div className="space-y-2.5">
                <h3 className="heading-gradient text-lg">
                  Subjects Marks (Out of 100)
                </h3>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {draftSubjects.map((sub, idx) => (
                    <div
                      key={sub.id}
                      className="flex items-center gap-2 rounded-xl border border-purple-200 bg-[#F2F6F3] p-2.5"
                    >
                      <input
                        type="text"
                        value={sub.name}
                        onChange={(e) => {
                          const next = [...draftSubjects];
                          next[idx] = { ...sub, name: e.target.value };
                          setDraftSubjects(next);
                        }}
                        className="h-9 min-w-0 flex-1 rounded-lg border border-[#CBD5E1] bg-white px-2 text-xs font-bold text-[#111C16] focus:border-purple-600 focus:outline-none"
                        placeholder="Subject"
                      />
                      <input
                        type="number"
                        min={0}
                        max={sub.total || 100}
                        value={sub.obtained}
                        onChange={(e) => {
                          const val = Math.max(
                            0,
                            Math.min(sub.total || 100, Number(e.target.value) || 0),
                          );
                          const next = [...draftSubjects];
                          next[idx] = { ...sub, obtained: val };
                          setDraftSubjects(next);
                        }}
                        className="h-9 w-16 rounded-lg border border-[#CBD5E1] bg-white px-2 text-center font-mono text-xs font-black text-purple-700 focus:border-purple-600 focus:outline-none"
                      />
                      <span className="font-mono text-[11px] font-bold text-[#52635A]">
                        /{sub.total || 100}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Live Result Preview */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border-2 border-[#EAB308] bg-gradient-to-r from-[#FEF9C3] via-[#FEF3C7] to-[#FDE68A] px-4 py-3 text-purple-700">
                <span className="font-mono text-sm font-black tabular-nums">
                  Obtained: {draftPreview.obtained} / {draftPreview.total}
                </span>
                <span className="font-mono text-sm font-black tabular-nums">
                  {draftPreview.pct.toFixed(1)}% · Grade {draftPreview.grade} ·{' '}
                  {draftPreview.passed ? 'PASS' : 'FAIL'}
                </span>
              </div>

              {formError && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700">
                  {formError}
                </div>
              )}

              <div className="flex flex-col-reverse gap-2.5 border-t border-[#EEF2EF] pt-4 sm:flex-row">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="inline-flex h-11 flex-1 items-center justify-center rounded-xl border border-[#CBD5E1] bg-white text-sm font-bold text-[#334155] hover:bg-[#F2F6F3]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn-wave inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-pink-600 via-purple-600 via-blue-600 to-orange-500 text-sm font-extrabold text-white shadow-md"
                >
                  <Save className="h-4 w-4" />
                  SAVE STUDENT
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {dmcData && (
        <DmcPrintModal dmc={dmcData} onClose={() => setDmcData(null)} />
      )}

      {showChangePassword && (
        <TeacherChangePasswordModal
          onClose={() => setShowChangePassword(false)}
        />
      )}

      {showToppersModal && (
        <SchoolToppersView
          canEdit={true}
          onClose={() => setShowToppersModal(false)}
        />
      )}
    </div>
  );
}
