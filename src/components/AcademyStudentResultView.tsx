import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Award,
  CheckCircle2,
  ClipboardCheck,
  Download,
  FileText,
  Globe,
  Mail,
  MessageCircle,
  Printer,
  Search,
  Trophy,
  XCircle,
} from 'lucide-react';
import {
  ACADEMY_LOCATION,
  ACADEMY_NAME,
  ACADEMY_WEBSITE,
  computeAcademyRankMap,
  computeAcademyResult,
  getAllAcademyStudents,
  type AcademyClass,
  type AcademySection,
  type AcademyStudent,
} from '../utils/academyStore';
import {
  DATA_UPDATED_EVENT,
  SCHOOL_TITLE,
  computeStudentResult,
  computeToppersAndPositions,
  formatReadableDatePK,
  getClassExamLetter,
  getSectionAttendanceMap,
  getSectionResultData,
  getTodayDateKey,
  type AttendanceStatus,
  type ClassExamLetter,
  type ResultClassLevel,
  type ResultSection,
  type StudentCardRecord,
} from '../utils/finalResultsStore';
import {
  DmcCertificateCard,
  downloadDmcFile,
  printOnlyDmc,
  type DmcData,
} from './DmcPrintModal';
import { SchoolLogo } from './SchoolLogo';
import { SchoolToppersView } from './SchoolToppersView';

interface AcademyStudentResultViewProps {
  onBackHome: () => void;
}

type StudentClassChoice =
  | '6th'
  | '7th'
  | '8th'
  | '9th'
  | '10th'
  | '1st Year (F.Sc)'
  | '2nd Year (F.Sc)';

const STUDENT_CLASSES: StudentClassChoice[] = [
  '6th',
  '7th',
  '8th',
  '9th',
  '10th',
  '1st Year (F.Sc)',
  '2nd Year (F.Sc)',
];

const STUDENT_SECTIONS: ResultSection[] = ['A', 'B', 'C'];

const SUBJECT_CARD_STYLES = [
  'border-pink-200 bg-pink-50/75 text-pink-900',
  'border-purple-200 bg-purple-50/75 text-purple-900',
  'border-blue-200 bg-blue-50/75 text-blue-900',
  'border-orange-200 bg-orange-50/75 text-orange-900',
  'border-emerald-200 bg-emerald-50/75 text-emerald-900',
  'border-indigo-200 bg-indigo-50/75 text-indigo-900',
  'border-amber-200 bg-amber-50/75 text-amber-900',
  'border-rose-200 bg-rose-50/75 text-rose-900',
];

interface UnifiedResultRecord {
  uid: string;
  sourceLabel: string;
  institutionName: string;
  name: string;
  fatherName: string;
  rollNo: string;
  classLabel: string;
  sectionLabel: string;
  sectionPosition: string;
  sectionRank: number;
  secondaryPosition?: string;
  obtained: number;
  total: number;
  percentage: number;
  grade: string;
  passed: boolean;
  statusLabel: 'PASS' | 'FAIL';
  hasSemesters: boolean;
  sem1?: {
    subjects: Array<{ id: string; name: string; obtained: number; total: number }>;
    obtained: number;
    total: number;
    percentage: number;
    grade: string;
    passed: boolean;
  };
  sem2?: {
    subjects: Array<{ id: string; name: string; obtained: number; total: number }>;
    obtained: number;
    total: number;
    percentage: number;
    grade: string;
    passed: boolean;
  };
  subjects: Array<{ id: string; name: string; obtained: number; total: number }>;
  attendanceToday?: AttendanceStatus;
  parentWhatsapp?: string;
  examLetter?: ClassExamLetter | null;
}

function mapSchoolStudent(
  st: StudentCardRecord,
  posLabel: string,
  posRank: number,
  teacherName: string,
  attendanceToday?: AttendanceStatus,
  examLetter?: ClassExamLetter | null,
): UnifiedResultRecord {
  const res = computeStudentResult(st);
  return {
    uid: `school-${st.id}`,
    sourceLabel: `School Portal · Teacher: ${teacherName}`,
    institutionName: SCHOOL_TITLE,
    name: st.name,
    fatherName: st.fatherName,
    rollNo: String(st.rollNo),
    classLabel: `Class ${st.classLevel}`,
    sectionLabel: `Section ${st.section}`,
    sectionPosition: posLabel,
    sectionRank: posRank,
    obtained: res.combine.obtained,
    total: res.combine.total,
    percentage: res.combine.percentage,
    grade: res.combine.grade,
    passed: res.combine.passed,
    statusLabel: res.combine.statusLabel,
    hasSemesters: res.hasSemesters,
    sem1: res.hasSemesters
      ? {
          subjects: st.sem1,
          obtained: res.sem1.obtained,
          total: res.sem1.total,
          percentage: res.sem1.percentage,
          grade: res.sem1.grade,
          passed: res.sem1.passed,
        }
      : undefined,
    sem2: res.hasSemesters
      ? {
          subjects: st.sem2,
          obtained: res.sem2.obtained,
          total: res.sem2.total,
          percentage: res.sem2.percentage,
          grade: res.sem2.grade,
          passed: res.sem2.passed,
        }
      : undefined,
    subjects: st.sem1,
    attendanceToday,
    parentWhatsapp: st.parentWhatsapp,
    examLetter,
  };
}

function mapAcademyStudent(
  st: AcademyStudent,
  sectionPos: string,
  sectionRank: number,
  classPos: string,
): UnifiedResultRecord {
  const res = computeAcademyResult(st);
  return {
    uid: `academy-${st.id}`,
    sourceLabel: 'GCMHS Shangla (9th–F.Sc)',
    institutionName: ACADEMY_NAME,
    name: st.name,
    fatherName: st.fatherName,
    rollNo: st.rollNo,
    classLabel: st.classLevel,
    sectionLabel: st.section,
    sectionPosition: sectionPos,
    sectionRank,
    secondaryPosition: `${classPos} in ${st.classLevel}`,
    obtained: res.obtained,
    total: res.total,
    percentage: res.percentage,
    grade: res.grade,
    passed: res.passed,
    statusLabel: res.statusLabel,
    hasSemesters: false,
    subjects: st.subjects,
  };
}

/**
 * STRICTLY VIEW-ONLY Student Free Result Checker (6th to F.Sc).
 * Student picks Class -> Section -> Name/Roll No -> Views ONLY their own result card.
 * ZERO Edit, ZERO Delete, ZERO Save, ZERO School Portal controls.
 */
export function AcademyStudentResultView({
  onBackHome,
}: AcademyStudentResultViewProps) {
  const [selectedClass, setSelectedClass] = useState<StudentClassChoice>('6th');
  const [selectedSection, setSelectedSection] = useState<ResultSection>('A');
  const [query, setQuery] = useState('');
  const [hasSearched, setHasSearched] = useState(false);
  const [selectedRecordUid, setSelectedRecordUid] = useState<string | null>(null);
  const [dataVersion, setDataVersion] = useState(0);
  const [showToppersModal, setShowToppersModal] = useState(false);

  // Live Auto-Sync: immediately refresh student result when Teacher edits/adds/deletes anything
  useEffect(() => {
    const handleSync = () => setDataVersion((v) => v + 1);
    window.addEventListener(DATA_UPDATED_EVENT, handleSync);
    window.addEventListener('storage', handleSync);
    return () => {
      window.removeEventListener(DATA_UPDATED_EVENT, handleSync);
      window.removeEventListener('storage', handleSync);
    };
  }, []);

  const loadCandidatesForSelection = (
    cls: StudentClassChoice,
    sec: ResultSection,
  ): UnifiedResultRecord[] => {
    const records: UnifiedResultRecord[] = [];
    const todayKey = getTodayDateKey();

    // 1. School Portal records for 6th - 10th
    if (
      cls === '6th' ||
      cls === '7th' ||
      cls === '8th' ||
      cls === '9th' ||
      cls === '10th'
    ) {
      const schoolClass = cls as ResultClassLevel;
      const { meta, students } = getSectionResultData(schoolClass, sec);
      const { positionMap } = computeToppersAndPositions(students);
      const attMap = getSectionAttendanceMap(schoolClass, sec, todayKey);
      const examLetter = getClassExamLetter(schoolClass, sec);
      students.forEach((st) => {
        const pos = positionMap[st.id] || { rank: 1, label: '1st' };
        records.push(
          mapSchoolStudent(
            st,
            pos.label,
            pos.rank,
            meta.teacherName,
            attMap[st.id],
            examLetter,
          ),
        );
      });
    }

    // 2. Coaching Academy records for 9th, 10th, 1st Year (F.Sc), 2nd Year (F.Sc)
    const academyClassMap: Partial<Record<StudentClassChoice, AcademyClass>> = {
      '9th': 'Class 9',
      '10th': 'Class 10',
      '1st Year (F.Sc)': '1st Year',
      '2nd Year (F.Sc)': '2nd Year',
    };
    const mappedAcademyClass = academyClassMap[cls];
    if (mappedAcademyClass) {
      const academySection = `Section ${sec}` as AcademySection;
      const allAcad = getAllAcademyStudents();
      const rankMap = computeAcademyRankMap(allAcad);
      allAcad
        .filter(
          (st) =>
            st.classLevel === mappedAcademyClass &&
            st.section === academySection,
        )
        .forEach((st) => {
          const rInfo = rankMap[st.id];
          records.push(
            mapAcademyStudent(
              st,
              rInfo?.sectionPosition || '1st',
              rInfo?.sectionRank || 1,
              rInfo?.classPosition || '1st',
            ),
          );
        });
    }

    return records;
  };

  // Live recomputed matches & activeRecord so every Teacher edit syncs instantaneously
  const matches = useMemo(() => {
    void dataVersion;
    if (!hasSearched) return [];
    const q = query.trim().toLowerCase();
    if (!q) return [];
    const candidates = loadCandidatesForSelection(selectedClass, selectedSection);
    return candidates
      .filter((r) => {
        const normalizedRoll = r.rollNo.trim().toLowerCase();
        const paddedRoll = normalizedRoll.padStart(2, '0');
        return (
          normalizedRoll === q ||
          paddedRoll === q ||
          normalizedRoll.includes(q) ||
          r.name.toLowerCase().includes(q) ||
          r.fatherName.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        const aExact =
          a.rollNo.toLowerCase() === q || a.name.toLowerCase() === q ? 0 : 1;
        const bExact =
          b.rollNo.toLowerCase() === q || b.name.toLowerCase() === q ? 0 : 1;
        if (aExact !== bExact) return aExact - bExact;
        return a.name.localeCompare(b.name);
      });
  }, [hasSearched, query, selectedClass, selectedSection, dataVersion]);

  const activeRecord = useMemo(() => {
    if (!selectedRecordUid) return null;
    return matches.find((r) => r.uid === selectedRecordUid) || null;
  }, [matches, selectedRecordUid]);

  const latestSectionExamLetter = useMemo(() => {
    void dataVersion;
    if (
      selectedClass === '6th' ||
      selectedClass === '7th' ||
      selectedClass === '8th' ||
      selectedClass === '9th' ||
      selectedClass === '10th'
    ) {
      return getClassExamLetter(selectedClass as ResultClassLevel, selectedSection);
    }
    return null;
  }, [selectedClass, selectedSection, dataVersion]);

  const activeDmcData = useMemo<DmcData | null>(() => {
    if (!activeRecord) return null;
    return {
      schoolName: activeRecord.institutionName,
      subtitle: ACADEMY_LOCATION,
      studentName: activeRecord.name,
      fatherName: activeRecord.fatherName,
      rollNo: activeRecord.rollNo,
      classLabel: activeRecord.classLabel,
      sectionLabel: activeRecord.sectionLabel,
      teacherName: activeRecord.sourceLabel.includes('Teacher: ')
        ? activeRecord.sourceLabel.split('Teacher: ')[1]
        : 'Class Teacher',
      year: String(new Date().getFullYear()),
      subjectsHeading: 'Subject-Wise Marks',
      subjects: activeRecord.subjects.map((s) => ({
        name: s.name,
        total: s.total || 100,
        obtained: s.obtained,
      })),
      totalMarks: activeRecord.total,
      obtainedMarks: activeRecord.obtained,
      percentage: activeRecord.percentage,
      grade: activeRecord.grade,
      position: activeRecord.sectionPosition,
      statusLabel: activeRecord.statusLabel,
      sem1:
        activeRecord.hasSemesters && activeRecord.sem1
          ? {
              subjects: activeRecord.sem1.subjects.map((s) => ({
                name: s.name,
                total: s.total || 100,
                obtained: s.obtained,
              })),
              totalMarks: activeRecord.sem1.total,
              obtainedMarks: activeRecord.sem1.obtained,
              percentage: activeRecord.sem1.percentage,
            }
          : undefined,
      sem2:
        activeRecord.hasSemesters && activeRecord.sem2
          ? {
              subjects: activeRecord.sem2.subjects.map((s) => ({
                name: s.name,
                total: s.total || 100,
                obtained: s.obtained,
              })),
              totalMarks: activeRecord.sem2.total,
              obtainedMarks: activeRecord.sem2.obtained,
              percentage: activeRecord.sem2.percentage,
            }
          : undefined,
    };
  }, [activeRecord]);

  const handleDmcButtonClick = () => {
    if (activeDmcData) {
      const el = document.getElementById('student-auto-dmc');
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }
    }
    const input = document.getElementById('student-result-search');
    if (input) {
      input.scrollIntoView({ behavior: 'smooth', block: 'center' });
      input.focus();
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = query.trim().toLowerCase();
    setHasSearched(true);
    if (!q) {
      setSelectedRecordUid(null);
      return;
    }

    const candidates = loadCandidatesForSelection(selectedClass, selectedSection);
    const found = candidates
      .filter((r) => {
        const normalizedRoll = r.rollNo.trim().toLowerCase();
        const paddedRoll = normalizedRoll.padStart(2, '0');
        return (
          normalizedRoll === q ||
          paddedRoll === q ||
          normalizedRoll.includes(q) ||
          r.name.toLowerCase().includes(q) ||
          r.fatherName.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        const aExact =
          a.rollNo.toLowerCase() === q || a.name.toLowerCase() === q ? 0 : 1;
        const bExact =
          b.rollNo.toLowerCase() === q || b.name.toLowerCase() === q ? 0 : 1;
        if (aExact !== bExact) return aExact - bExact;
        return a.name.localeCompare(b.name);
      });

    setSelectedRecordUid(found.length === 1 ? found[0].uid : null);
  };

  const resetSearchState = () => {
    setHasSearched(false);
    setSelectedRecordUid(null);
  };

  const sampleHint = useMemo(() => {
    if (selectedClass === '1st Year (F.Sc)') return '1101 or Bilal Ahmad';
    if (selectedClass === '2nd Year (F.Sc)') return '1201 or Hamza Shah';
    if (selectedClass === '6th' && selectedSection === 'A')
      return '2 or Sohail Khan';
    return '1 or Roll No / Name';
  }, [selectedClass, selectedSection]);

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#F2F6F3] text-[#111C16]">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-[#DCE5DF] bg-white/95 backdrop-blur print:hidden">
        <div className="mx-auto flex min-h-14 max-w-5xl flex-wrap items-center justify-between gap-2 px-3 py-2 sm:h-16 sm:flex-nowrap sm:gap-4 sm:px-6 sm:py-0">
          <button
            type="button"
            onClick={onBackHome}
            className="btn-wave inline-flex items-center gap-1.5 rounded-xl border border-[#D4DFD8] bg-white px-2.5 py-1.5 text-xs font-bold text-[#183024] hover:border-purple-500 hover:text-purple-700 whitespace-nowrap shrink-0 sm:px-3.5 sm:py-2"
          >
            <ArrowLeft className="h-4 w-4" />
            Back
          </button>

          <span className="heading-gradient min-w-0 truncate text-sm sm:text-lg">
            Student Result — Free
          </span>

          <div className="flex items-center gap-1.5 shrink-0 sm:gap-2">
            <button
              type="button"
              onClick={() => setShowToppersModal(true)}
              className="btn-wave inline-flex items-center gap-1 rounded-xl border border-[#EAB308] bg-gradient-to-r from-[#FEF9C3] to-[#FDE68A] px-2.5 py-1.5 text-[11px] font-extrabold text-[#713F12] hover:from-[#FEF08A] hover:to-[#FCD34D] whitespace-nowrap sm:px-3 sm:py-2 sm:text-xs"
            >
              <Trophy className="h-3.5 w-3.5 text-[#B45309]" />
              <span>Toppers</span>
            </button>
            <button
              type="button"
              onClick={handleDmcButtonClick}
              className="btn-wave inline-flex items-center gap-1.5 rounded-xl border-2 border-[#D4AF37] bg-[#0C234B] px-3 py-1.5 text-[11px] font-extrabold text-[#F7DF8B] shadow-sm hover:bg-[#16366E] whitespace-nowrap sm:px-3.5 sm:py-2 sm:text-xs"
            >
              <FileText className="h-3.5 w-3.5 text-[#F7DF8B]" />
              <span>DMC</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              disabled={!activeRecord}
              className="btn-wave inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-pink-600 via-purple-600 to-blue-600 px-2.5 py-1.5 text-[11px] font-bold text-white disabled:opacity-45 whitespace-nowrap sm:px-3.5 sm:py-2 sm:text-xs"
            >
              <Printer className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Print Card</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl space-y-6 px-4 py-6 sm:px-6 sm:py-10">
        {/* Step-by-Step Selector Card */}
        <section className="overflow-hidden rounded-3xl border border-purple-200 bg-white shadow-lg print:hidden">
          <div className="h-2 w-full bg-gradient-to-r from-pink-500 via-purple-600 via-blue-600 to-orange-500" />
          <div className="space-y-6 p-6 sm:p-8">
            <div className="flex flex-col items-center gap-3 text-center">
              <div className="rounded-full bg-gradient-to-br from-pink-500 via-purple-500 to-orange-400 p-1 shadow-md">
                <div className="rounded-full bg-white p-0.5">
                  <SchoolLogo sizeClass="h-14 w-14 sm:h-16 sm:w-16" alt={ACADEMY_NAME} />
                </div>
              </div>
              <div className="space-y-1">
                <h1 className="heading-gradient text-2xl sm:text-4xl text-balance">
                  Student Result Check (Free)
                </h1>
                <p className="text-sm font-bold text-purple-700">
                  {ACADEMY_NAME}
                </p>
                <p className="text-xs font-medium text-[#52635A]">
                  No password required · Select Class, select Section, and enter your Name or Roll No (View Only)
                </p>
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => setShowToppersModal(true)}
                    className="btn-wave inline-flex items-center gap-1.5 rounded-xl border border-[#EAB308] bg-gradient-to-r from-[#FEF9C3] via-[#FDE68A] to-[#FEF3C7] px-4 py-2 text-xs font-black text-[#713F12] shadow-xs hover:from-[#FEF08A] hover:to-[#FCD34D]"
                  >
                    <Trophy className="h-4 w-4 text-[#B45309]" />
                    View Top 10 School Toppers
                  </button>
                </div>
              </div>
            </div>

            <form onSubmit={handleSearch} className="space-y-5">
              {/* Step 1: Class */}
              <div className="space-y-2">
                <label className="block text-xs font-extrabold text-[#183024]">
                  Step 1: Select Class (6th to F.Sc)
                </label>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {STUDENT_CLASSES.map((cls) => {
                    const active = selectedClass === cls;
                    return (
                      <button
                        key={cls}
                        type="button"
                        onClick={() => {
                          setSelectedClass(cls);
                          resetSearchState();
                        }}
                        className={`btn-wave rounded-xl border px-3 py-2.5 text-xs font-extrabold transition-all whitespace-nowrap ${
                          active
                            ? 'border-purple-600 bg-gradient-to-r from-pink-600 via-purple-600 to-blue-600 text-white shadow-sm'
                            : 'border-[#D4DFD8] bg-[#F8FAF9] text-[#183024] hover:border-purple-400 hover:bg-purple-50'
                        }`}
                      >
                        {cls}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Step 2: Section */}
              <div className="space-y-2">
                <label className="block text-xs font-extrabold text-[#183024]">
                  Step 2: Select Section
                </label>
                <div className="grid grid-cols-3 gap-2.5">
                  {STUDENT_SECTIONS.map((sec) => {
                    const active = selectedSection === sec;
                    return (
                      <button
                        key={sec}
                        type="button"
                        onClick={() => {
                          setSelectedSection(sec);
                          resetSearchState();
                        }}
                        className={`btn-wave rounded-xl border px-4 py-2.5 text-sm font-extrabold transition-all whitespace-nowrap ${
                          active
                            ? 'border-orange-500 bg-gradient-to-r from-orange-500 via-pink-500 to-purple-600 text-white shadow-sm'
                            : 'border-[#D4DFD8] bg-[#F8FAF9] text-[#183024] hover:border-orange-400 hover:bg-orange-50'
                        }`}
                      >
                        Section {sec}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Step 3: Name / Roll No */}
              <div className="space-y-2">
                <label
                  htmlFor="student-result-search"
                  className="block text-xs font-extrabold text-[#183024]"
                >
                  Step 3: Enter Your Name or Roll No ({selectedClass} · Section {selectedSection})
                </label>
                <div className="flex flex-col gap-3 sm:flex-row">
                  <div className="relative flex-1">
                    <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-purple-500" />
                    <input
                      id="student-result-search"
                      type="text"
                      value={query}
                      onChange={(e) => {
                        setQuery(e.target.value);
                        if (selectedRecordUid) setSelectedRecordUid(null);
                      }}
                      placeholder={`Enter Roll No or Name (e.g. ${sampleHint})`}
                      className="h-13 w-full rounded-2xl border-2 border-purple-200 bg-[#FAF7FF] pl-12 pr-4 text-sm font-bold text-[#111C16] placeholder:font-medium placeholder:text-[#64756B] focus:border-purple-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-pink-200"
                    />
                  </div>
                  <button
                    type="submit"
                    className="btn-wave inline-flex h-13 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-pink-600 via-purple-600 via-blue-600 to-orange-500 px-7 text-sm font-extrabold text-white shadow-md whitespace-nowrap"
                  >
                    <Search className="h-4 w-4" />
                    Check My Result
                  </button>
                </div>
              </div>
            </form>
          </div>
        </section>

        {/* Latest Exam Letter Notice (Auto-Synced from Teacher) */}
        {latestSectionExamLetter && (latestSectionExamLetter.examDate || latestSectionExamLetter.subject) && (
          <section className="rounded-2xl border border-[#BFDBFE] bg-[#EFF6FF] p-4 shadow-xs print:hidden">
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#1D4ED8] text-white">
                <Mail className="h-4 w-4" />
              </div>
              <div className="min-w-0 text-xs text-[#1E3A8A]">
                <div className="font-extrabold">
                  Latest Exam Notice — Class {selectedClass} · Section {selectedSection}
                </div>
                <div className="mt-0.5 font-semibold">
                  Subject: <strong>{latestSectionExamLetter.subject || 'All Subjects'}</strong>
                  {latestSectionExamLetter.examDate && (
                    <>
                      <span aria-hidden="true" className="mx-1.5">·</span>
                      Date: <strong>{formatReadableDatePK(latestSectionExamLetter.examDate)}</strong>
                    </>
                  )}
                </div>
              </div>
            </div>
          </section>
        )}

        {/* Multiple Matches Picker (when query matches >1 student in that class/section) */}
        {hasSearched && !activeRecord && matches.length > 1 && (
          <section className="space-y-3 rounded-3xl border border-[#DCE5DF] bg-white p-5 shadow-sm print:hidden">
            <h2 className="heading-gradient text-lg">
              {matches.length} Students Found — Select Your Result Card
            </h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {matches.slice(0, 12).map((rec) => (
                <button
                  key={rec.uid}
                  type="button"
                  onClick={() => setSelectedRecordUid(rec.uid)}
                  className="card-wave flex items-center justify-between rounded-2xl border border-purple-200 bg-gradient-to-r from-pink-50/60 via-purple-50/60 to-blue-50/60 p-4 text-left"
                >
                  <div className="min-w-0">
                    <div className="truncate font-display text-base font-extrabold italic text-purple-900">
                      {rec.name}
                    </div>
                    <div className="text-xs font-medium text-[#475569]">
                      Father: {rec.fatherName || '—'} · Roll #{rec.rollNo}
                    </div>
                    <div className="text-[11px] font-bold text-blue-700">
                      {rec.classLabel} · {rec.sectionLabel} · {rec.sourceLabel}
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    <div className="font-mono text-lg font-extrabold tabular-nums text-pink-700">
                      {rec.percentage.toFixed(1)}%
                    </div>
                    <div className="text-[11px] font-bold text-[#475569]">
                      View →
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* Not Found State */}
        {hasSearched && matches.length === 0 && (
          <section className="rounded-3xl border border-rose-200 bg-white p-8 text-center shadow-sm print:hidden">
            <XCircle className="mx-auto h-10 w-10 text-rose-500" />
            <h2 className="heading-gradient mt-3 text-xl">
              Result Not Found
            </h2>
            <p className="mt-1 text-sm text-[#52635A]">
              No record found for &ldquo;{query}&rdquo; in {selectedClass} · Section {selectedSection}. Please check the Class, Section, Roll No, or Name and search again.
            </p>
          </section>
        )}

        {/* Colorful STRICTLY VIEW-ONLY Result Card */}
        {activeRecord && (
          <article className="print-card overflow-hidden rounded-3xl border-2 border-purple-300 bg-white shadow-xl">
            <div className="bg-gradient-to-r from-[#581C87] via-[#1D4ED8] to-[#9D174D] p-6 text-white sm:p-8">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-4">
                  <div className="rounded-full bg-white p-1 shadow-md shrink-0">
                    <SchoolLogo
                      sizeClass="h-14 w-14 sm:h-16 sm:w-16"
                      alt={activeRecord.institutionName}
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-pink-200">
                      {ACADEMY_LOCATION}
                    </p>
                    <h2 className="heading-gradient-light text-xl leading-tight sm:text-2xl">
                      {activeRecord.institutionName}
                    </h2>
                    <p className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-blue-100">
                      <Globe className="h-3.5 w-3.5" />
                      {ACADEMY_WEBSITE}
                    </p>
                  </div>
                </div>
                <div className="shrink-0 text-left sm:text-right">
                  <div className="text-xs font-bold text-amber-200">
                    View-Only Result Card
                  </div>
                  <div className="font-mono text-2xl font-black tabular-nums text-white">
                    Roll #{activeRecord.rollNo}
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-6 p-5 sm:p-8">
              {/* Student Identity & Position */}
              <div className="grid gap-4 md:grid-cols-[1fr_auto] md:items-center">
                <div className="space-y-1.5">
                  <p className="text-xs font-bold text-purple-600">
                    {activeRecord.sourceLabel}
                  </p>
                  <h3 className="heading-gradient text-3xl sm:text-4xl">
                    {activeRecord.name}
                  </h3>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm font-semibold text-[#334155]">
                    <span>
                      Father:{' '}
                      <strong className="text-[#111C16]">
                        {activeRecord.fatherName || '—'}
                      </strong>
                    </span>
                    <span aria-hidden="true" className="text-[#CBD5E1]">
                      ·
                    </span>
                    <span className="text-purple-700">
                      {activeRecord.classLabel}
                    </span>
                    <span aria-hidden="true" className="text-[#CBD5E1]">
                      ·
                    </span>
                    <span className="text-blue-700">
                      {activeRecord.sectionLabel}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-3 rounded-2xl border-2 border-[#EAB308] bg-gradient-to-br from-[#FEF9C3] via-[#FEF3C7] to-[#FDE68A] px-5 py-4 text-[#422006] shadow-sm">
                  {activeRecord.sectionRank <= 3 ? (
                    <Trophy className="h-9 w-9 shrink-0 text-[#B45309]" />
                  ) : (
                    <Award className="h-9 w-9 shrink-0 text-[#B45309]" />
                  )}
                  <div>
                    <div className="text-[11px] font-extrabold text-[#92400E]">
                      Position
                    </div>
                    <div className="font-mono text-2xl font-black tabular-nums text-[#713F12]">
                      {activeRecord.sectionPosition}
                    </div>
                    <div className="text-xs font-bold text-[#854D0E]">
                      {activeRecord.secondaryPosition
                        ? `Section · ${activeRecord.secondaryPosition}`
                        : 'Section Position'}
                    </div>
                  </div>
                </div>
              </div>

              {/* Read-Only Auto-Synced Attendance & Parent WhatsApp Info */}
              {(activeRecord.attendanceToday || activeRecord.parentWhatsapp) && (
                <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-[#DCE5DF] bg-[#F8FAF9] px-4 py-3 text-xs font-bold text-[#334155]">
                  {activeRecord.attendanceToday && (
                    <span
                      className={`inline-flex items-center gap-1.5 ${
                        activeRecord.attendanceToday === 'present'
                          ? 'text-[#0D5C3A]'
                          : 'text-[#DC2626]'
                      }`}
                    >
                      <ClipboardCheck className="h-4 w-4" />
                      Today&apos;s Attendance:{' '}
                      {activeRecord.attendanceToday === 'present' ? 'PRESENT' : 'ABSENT'}
                    </span>
                  )}
                  {activeRecord.parentWhatsapp && (
                    <span className="inline-flex items-center gap-1.5 font-mono text-[#1E3A8A]">
                      <MessageCircle className="h-4 w-4 text-[#25D366]" />
                      Parent WhatsApp: {activeRecord.parentWhatsapp}
                    </span>
                  )}
                </div>
              )}

              {/* Semester Summary (for 6th - 8th) */}
              {activeRecord.hasSemesters && activeRecord.sem1 && activeRecord.sem2 && (
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="rounded-2xl border border-blue-200 bg-[#EFF6FF] p-4">
                    <div className="text-xs font-extrabold text-blue-800">
                      1st Semester Result
                    </div>
                    <div className="mt-1 font-mono text-xl font-black tabular-nums text-blue-950">
                      {activeRecord.sem1.obtained} / {activeRecord.sem1.total} ={' '}
                      {activeRecord.sem1.percentage.toFixed(1)}%
                    </div>
                    <div className="text-xs font-bold text-blue-700">
                      Grade {activeRecord.sem1.grade} ·{' '}
                      {activeRecord.sem1.passed ? 'PASS' : 'FAIL'}
                    </div>
                  </div>

                  <div className="rounded-2xl border border-emerald-200 bg-[#ECFDF5] p-4">
                    <div className="text-xs font-extrabold text-emerald-800">
                      2nd Semester Result
                    </div>
                    <div className="mt-1 font-mono text-xl font-black tabular-nums text-emerald-950">
                      {activeRecord.sem2.obtained} / {activeRecord.sem2.total} ={' '}
                      {activeRecord.sem2.percentage.toFixed(1)}%
                    </div>
                    <div className="text-xs font-bold text-emerald-700">
                      Grade {activeRecord.sem2.grade} ·{' '}
                      {activeRecord.sem2.passed ? 'PASS' : 'FAIL'}
                    </div>
                  </div>
                </div>
              )}

              {/* Subject-Wise Marks Grid */}
              <div className="space-y-3">
                <h4 className="heading-gradient text-xl">
                  {activeRecord.hasSemesters
                    ? '1st Semester Subject-Wise Marks'
                    : 'Subject-Wise Marks'}
                </h4>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  {activeRecord.subjects.map((sub, idx) => {
                    const style =
                      SUBJECT_CARD_STYLES[idx % SUBJECT_CARD_STYLES.length];
                    const subPct =
                      sub.total > 0
                        ? Math.round((sub.obtained / sub.total) * 100)
                        : 0;
                    const subPass =
                      sub.obtained >= Math.ceil(sub.total * 0.33);
                    return (
                      <div
                        key={sub.id}
                        className={`rounded-2xl border p-3.5 ${style}`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate text-sm font-extrabold">
                            {sub.name}
                          </span>
                          <span
                            className={`text-[10px] font-black ${
                              subPass ? 'text-emerald-700' : 'text-rose-700'
                            }`}
                          >
                            {subPass ? 'PASS' : 'FAIL'}
                          </span>
                        </div>
                        <div className="mt-2 flex items-baseline justify-between">
                          <span className="font-mono text-xl font-black tabular-nums">
                            {sub.obtained}
                            <span className="text-xs font-bold opacity-65">
                              /{sub.total}
                            </span>
                          </span>
                          <span className="font-mono text-xs font-extrabold tabular-nums">
                            {subPct}%
                          </span>
                        </div>
                        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/80">
                          <div
                            className={`h-full rounded-full ${
                              subPass
                                ? 'bg-gradient-to-r from-pink-500 via-purple-500 to-blue-500'
                                : 'bg-rose-500'
                            }`}
                            style={{ width: `${Math.min(100, subPct)}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* 2nd Semester Subject Marks (for 6th - 8th) */}
              {activeRecord.hasSemesters && activeRecord.sem2 && (
                <div className="space-y-3">
                  <h4 className="heading-gradient text-xl">
                    2nd Semester Subject-Wise Marks
                  </h4>
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    {activeRecord.sem2.subjects.map((sub, idx) => {
                      const style =
                        SUBJECT_CARD_STYLES[
                          (idx + 3) % SUBJECT_CARD_STYLES.length
                        ];
                      const subPct =
                        sub.total > 0
                          ? Math.round((sub.obtained / sub.total) * 100)
                          : 0;
                      const subPass =
                        sub.obtained >= Math.ceil(sub.total * 0.33);
                      return (
                        <div
                          key={sub.id}
                          className={`rounded-2xl border p-3.5 ${style}`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="truncate text-sm font-extrabold">
                              {sub.name}
                            </span>
                            <span
                              className={`text-[10px] font-black ${
                                subPass ? 'text-emerald-700' : 'text-rose-700'
                              }`}
                            >
                              {subPass ? 'PASS' : 'FAIL'}
                            </span>
                          </div>
                          <div className="mt-2 flex items-baseline justify-between">
                            <span className="font-mono text-xl font-black tabular-nums">
                              {sub.obtained}
                              <span className="text-xs font-bold opacity-65">
                                /{sub.total}
                              </span>
                            </span>
                            <span className="font-mono text-xs font-extrabold tabular-nums">
                              {subPct}%
                            </span>
                          </div>
                          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/80">
                            <div
                              className={`h-full rounded-full ${
                                subPass
                                  ? 'bg-gradient-to-r from-emerald-500 via-teal-500 to-blue-500'
                                  : 'bg-rose-500'
                              }`}
                              style={{ width: `${Math.min(100, subPct)}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Bold Golden Combine Summary Box */}
              <div
                className={`rounded-3xl border-2 p-5 shadow-sm sm:p-6 ${
                  activeRecord.passed
                    ? 'border-[#EAB308] bg-gradient-to-r from-[#FEF9C3] via-[#FDE68A] to-[#FEF3C7] text-[#422006]'
                    : 'border-rose-400 bg-gradient-to-r from-rose-50 via-red-50 to-orange-50 text-rose-950'
                }`}
              >
                <div className="grid gap-4 sm:grid-cols-4 sm:items-center">
                  <div>
                    <div className="text-xs font-bold opacity-80">
                      {activeRecord.hasSemesters
                        ? 'Combine Marks'
                        : 'Total Marks'}
                    </div>
                    <div className="font-mono text-2xl font-black tabular-nums sm:text-3xl">
                      {activeRecord.obtained} / {activeRecord.total}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs font-bold opacity-80">
                      Percentage
                    </div>
                    <div className="font-mono text-2xl font-black tabular-nums sm:text-3xl">
                      {activeRecord.percentage.toFixed(1)}%
                    </div>
                  </div>
                  <div>
                    <div className="text-xs font-bold opacity-80">Grade</div>
                    <div className="font-display text-2xl font-black italic sm:text-3xl">
                      Grade {activeRecord.grade}
                    </div>
                  </div>
                  <div className="sm:text-right">
                    <div className="text-xs font-bold opacity-80">Status</div>
                    <div
                      className={`inline-flex items-center gap-1.5 text-2xl font-black sm:text-3xl ${
                        activeRecord.passed
                          ? 'text-emerald-800'
                          : 'text-rose-700'
                      }`}
                    >
                      {activeRecord.passed ? (
                        <CheckCircle2 className="h-7 w-7" />
                      ) : (
                        <XCircle className="h-7 w-7" />
                      )}
                      {activeRecord.statusLabel}
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E2E8F0] pt-4 text-xs font-medium text-[#64756B]">
                <span>
                  View-Only Result Card · Students cannot edit or delete any record
                </span>
                <span className="font-semibold text-purple-700">
                  {ACADEMY_WEBSITE}
                </span>
              </div>
            </div>
          </article>
        )}
        {/* Automatic Full DMC Directly Below Result Card */}
        {activeRecord && activeDmcData && (
          <section
            id="student-auto-dmc"
            className="scroll-mt-20 space-y-4 rounded-3xl border-2 border-[#D4AF37] bg-[#E8EEF7] p-3.5 shadow-lg sm:p-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 px-1 print:hidden">
              <h2 className="font-display text-lg font-extrabold text-[#0C234B] sm:text-xl">
                Official Detailed Marks Certificate (DMC)
              </h2>
              <span className="text-xs font-bold text-[#1E3A5F]">
                Auto-loaded for {activeDmcData.studentName}
              </span>
            </div>

            <DmcCertificateCard dmc={activeDmcData} />

            {/* Download DMC & Print DMC Buttons Right Below DMC */}
            <div className="flex flex-wrap items-center justify-center gap-3 pt-1 print:hidden">
              <button
                type="button"
                onClick={() => downloadDmcFile(activeDmcData)}
                className="btn-wave inline-flex items-center gap-2 rounded-xl border-2 border-[#0C234B] bg-[#D4AF37] px-6 py-3 text-sm font-black text-[#0C234B] shadow-md hover:bg-[#F7DF8B] whitespace-nowrap"
              >
                <Download className="h-4 w-4" />
                Download DMC
              </button>
              <button
                type="button"
                onClick={printOnlyDmc}
                className="btn-wave inline-flex items-center gap-2 rounded-xl border-2 border-[#D4AF37] bg-[#0C234B] px-6 py-3 text-sm font-black text-[#F7DF8B] shadow-md hover:bg-[#16366E] whitespace-nowrap"
              >
                <Printer className="h-4 w-4" />
                Print DMC
              </button>
            </div>
          </section>
        )}
      </main>

      {showToppersModal && (
        <SchoolToppersView
          initialFilter={
            selectedClass === '1st Year (F.Sc)'
              ? '1st Year'
              : selectedClass === '2nd Year (F.Sc)'
                ? '2nd Year'
                : selectedClass
          }
          canEdit={false}
          onClose={() => setShowToppersModal(false)}
        />
      )}
    </div>
  );
}
