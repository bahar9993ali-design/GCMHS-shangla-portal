import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ClipboardList,
  Eye,
  LayoutGrid,
  List,
  LogOut,
  Search,
  UserCircle2,
  XCircle,
} from 'lucide-react';
import type { ClassLevel, SectionLetter } from '../../shared/types';
import { CLASS_THEMES } from '../utils/classThemes';
import {
  CLASS_LEVELS,
  SCHOOL_LOCATION,
  SCHOOL_SHORT_NAME,
  SECTION_LETTERS,
  computeStudentBreakdown,
  getSectionMeta,
  getSectionStudentCount,
  getSectionStudents,
  getSectionsForClass,
  getTotalSchoolStudents,
  searchStudentsAcrossSchool,
  subscribeSchoolPortal,
  type PortalStudentRecord,
} from '../utils/schoolPortalStore';
import {
  CLASS_6_7_BANNER_URL,
  CLASS_8_SCIENCE_BANNER_URL,
  CLASS_9_10_SUCCESS_BANNER_URL,
} from './ClassesView';
import { ResultCardModal } from './ResultCardModal';
import { SchoolLogo } from './SchoolLogo';

interface StudentPortalViewProps {
  onLogout: () => void;
}

function getBannerForClass(level: ClassLevel): { url: string; alt: string; bgClass?: string } {
  if (level === '6th' || level === '7th') {
    return {
      url: CLASS_6_7_BANNER_URL,
      alt: 'Class 6th & 7th — LEARN • GROW • ACHIEVE',
    };
  }
  if (level === '8th') {
    return {
      url: CLASS_8_SCIENCE_BANNER_URL,
      alt: 'Class 8th SCIENCE — LEARN • EXPLORE • DISCOVER',
    };
  }
  return {
    url: CLASS_9_10_SUCCESS_BANNER_URL,
    alt: 'CLASS 9th & 10th SUCCESS',
    bgClass: 'bg-[#0A1E3D]',
  };
}

export function StudentPortalView({ onLogout }: StudentPortalViewProps) {
  const [selectedClass, setSelectedClass] = useState<ClassLevel | null>(null);
  const [selectedSection, setSelectedSection] = useState<SectionLetter | null>(null);
  const [filterLevel, setFilterLevel] = useState<'all' | ClassLevel>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [globalClassSelect, setGlobalClassSelect] = useState<'all' | ClassLevel>('all');
  const [globalSectionSelect, setGlobalSectionSelect] = useState<'all' | SectionLetter>('all');
  const [globalSearchText, setGlobalSearchText] = useState('');
  const [appliedGlobalQuery, setAppliedGlobalQuery] = useState<string | null>(null);

  const [displayMode, setDisplayMode] = useState<'list' | 'cards'>('cards');
  const [viewingStudent, setViewingStudent] = useState<PortalStudentRecord | null>(null);
  const [dataVersion, setDataVersion] = useState(0);
  const [bannerFailed, setBannerFailed] = useState(false);

  // Automatic live sync whenever Teacher Room updates results or teacher headers
  useEffect(() => {
    return subscribeSchoolPortal(() => {
      setDataVersion((v) => v + 1);
    });
  }, []);

  useEffect(() => {
    setBannerFailed(false);
  }, [selectedClass, filterLevel]);

  const totalSchoolStudents = useMemo(() => {
    void dataVersion;
    return getTotalSchoolStudents();
  }, [dataVersion]);

  const sectionStudents = useMemo(() => {
    void dataVersion;
    if (!selectedClass || !selectedSection) return [];
    return getSectionStudents(selectedClass, selectedSection);
  }, [selectedClass, selectedSection, dataVersion]);

  const sectionMeta = useMemo(() => {
    void dataVersion;
    if (!selectedClass || !selectedSection) return null;
    return getSectionMeta(selectedClass, selectedSection);
  }, [selectedClass, selectedSection, dataVersion]);

  const globalResults = useMemo(() => {
    void dataVersion;
    if (appliedGlobalQuery === null) return [];
    return searchStudentsAcrossSchool(
      appliedGlobalQuery,
      globalClassSelect,
      globalSectionSelect,
    );
  }, [appliedGlobalQuery, globalClassSelect, globalSectionSelect, dataVersion]);

  // Keep open Result Card modal automatically refreshed if Teacher edits it
  const liveViewingStudent = useMemo(() => {
    if (!viewingStudent) return null;
    const pool = selectedClass && selectedSection ? sectionStudents : globalResults;
    return pool.find((s) => s.id === viewingStudent.id) || viewingStudent;
  }, [viewingStudent, sectionStudents, globalResults, selectedClass, selectedSection]);

  const filteredStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return sectionStudents;
    return sectionStudents.filter(
      (st) =>
        st.name.toLowerCase().includes(q) ||
        st.fatherName.toLowerCase().includes(q) ||
        String(st.rollNo).includes(q),
    );
  }, [sectionStudents, searchQuery]);

  const openSection = (cls: ClassLevel, sec: SectionLetter) => {
    setSelectedClass(cls);
    setSelectedSection(sec);
    setSearchQuery('');
    setAppliedGlobalQuery(null);
  };

  const goBackToDashboard = () => {
    setSelectedClass(null);
    setSelectedSection(null);
    setSearchQuery('');
    setAppliedGlobalQuery(null);
    setViewingStudent(null);
  };

  const handleGlobalSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (
      globalClassSelect !== 'all' &&
      globalSectionSelect !== 'all' &&
      !globalSearchText.trim()
    ) {
      openSection(globalClassSelect, globalSectionSelect);
      return;
    }
    setAppliedGlobalQuery(globalSearchText);
  };

  const levelsToShow = filterLevel === 'all' ? CLASS_LEVELS : [filterLevel];

  return (
    <div className="min-h-screen bg-[#F4F7F5] text-[#111C16]">
      {/* Top School Header — Classic Emerald + Gold Design */}
      <header className="sticky top-0 z-30 border-b border-[#DCE4DF] bg-white shadow-2xs print:hidden">
        <div className="h-1.5 w-full bg-gradient-to-r from-[#0D5C3A] via-[#C9A23F] to-[#0D5C3A]" />
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <button
            type="button"
            onClick={goBackToDashboard}
            className="btn-wave flex items-center gap-3 rounded-lg pr-2 text-left"
          >
            <SchoolLogo
              sizeClass="h-10 w-10 shadow-xs ring-1 ring-[#C9A23F]/40"
              alt="GCMHS Shangla Emblem"
            />
            <div>
              <div className="font-display text-base font-bold leading-tight text-[#0D5C3A]">
                {SCHOOL_SHORT_NAME} Portal
              </div>
              <div className="text-[11px] font-medium text-[#52635A]">
                Student Result Dashboard · View Only
              </div>
            </div>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={goBackToDashboard}
              className={`btn-wave inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold ${
                !selectedClass
                  ? 'bg-[#0D5C3A] text-white'
                  : 'border border-[#DCE4DF] bg-white text-[#111C16] hover:bg-[#ECF7F1]'
              }`}
            >
              <ClipboardList className="h-3.5 w-3.5" />
              Result
            </button>

            <button
              type="button"
              onClick={onLogout}
              className="btn-wave inline-flex items-center gap-1.5 rounded-lg border border-[#DCE4DF] bg-[#F8FAF9] px-3.5 py-2 text-xs font-semibold text-[#991B1B] hover:border-[#F1C9C9] hover:bg-[#FDF2F2]"
            >
              <LogOut className="h-3.5 w-3.5" />
              Logout
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 print:hidden">
        {!selectedClass || !selectedSection ? (
          /* ── STUDENT DASHBOARD: Search + Class/Section Selector + Directory ── */
          <>
            <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#DCE4DF] pb-5">
              <div>
                <h1 className="font-display text-2xl font-bold text-[#111C16] sm:text-3xl">
                  Student Result Dashboard
                </h1>
                <p className="mt-1 text-sm text-[#52635A]">
                  {SCHOOL_LOCATION} · Select Class & Section or search your name to view your Official Result Card.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 rounded-lg border border-[#DCE4DF] bg-white p-1">
                <button
                  type="button"
                  onClick={() => {
                    setFilterLevel('all');
                    setAppliedGlobalQuery(null);
                  }}
                  className={`btn-wave rounded-md px-3 py-1.5 text-xs font-semibold ${
                    filterLevel === 'all'
                      ? 'bg-[#111C16] text-white'
                      : 'text-[#52635A] hover:bg-[#F4F7F5]'
                  }`}
                >
                  All Classes
                </button>
                {CLASS_LEVELS.map((lvl) => {
                  const t = CLASS_THEMES[lvl];
                  return (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => {
                        setFilterLevel(lvl);
                        setAppliedGlobalQuery(null);
                      }}
                      className={`btn-wave rounded-md px-3 py-1.5 text-xs font-semibold ${
                        filterLevel === lvl ? t.tabActive : t.tabInactive
                      }`}
                    >
                      {lvl}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Quick Class + Section Selector & Name Search Bar */}
            <form
              onSubmit={handleGlobalSearchSubmit}
              className="grid gap-3 rounded-2xl border border-[#C0DFCE] bg-white p-4 shadow-xs sm:grid-cols-12"
            >
              <div className="sm:col-span-3">
                <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-[#52635A]">
                  Select Class
                </label>
                <select
                  value={globalClassSelect}
                  onChange={(e) => setGlobalClassSelect(e.target.value as 'all' | ClassLevel)}
                  className="h-10 w-full rounded-lg border border-[#DCE4DF] bg-[#F8FAF9] px-3 text-sm font-semibold text-[#111C16] focus:border-[#0D5C3A] focus:bg-white focus:outline-none"
                >
                  <option value="all">All Classes (6th–10th)</option>
                  {CLASS_LEVELS.map((cls) => (
                    <option key={cls} value={cls}>
                      Class {cls}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-[#52635A]">
                  Select Section
                </label>
                <select
                  value={globalSectionSelect}
                  onChange={(e) => setGlobalSectionSelect(e.target.value as 'all' | SectionLetter)}
                  className="h-10 w-full rounded-lg border border-[#DCE4DF] bg-[#F8FAF9] px-3 text-sm font-semibold text-[#111C16] focus:border-[#0D5C3A] focus:bg-white focus:outline-none"
                >
                  <option value="all">All (A, B, C)</option>
                  {SECTION_LETTERS.map((sec) => (
                    <option key={sec} value={sec}>
                      Section {sec}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-5">
                <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-[#52635A]">
                  Student Name or Roll No
                </label>
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7A8C82]" />
                  <input
                    type="text"
                    value={globalSearchText}
                    onChange={(e) => setGlobalSearchText(e.target.value)}
                    placeholder="Type student name or roll number..."
                    className="h-10 w-full rounded-lg border border-[#DCE4DF] bg-[#F8FAF9] pl-9 pr-3 text-sm text-[#111C16] focus:border-[#0D5C3A] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex items-end sm:col-span-2">
                <button
                  type="submit"
                  className="btn-wave flex h-10 w-full items-center justify-center gap-1.5 rounded-lg bg-[#0D5C3A] px-4 text-sm font-bold text-white hover:bg-[#09432A]"
                >
                  <Search className="h-4 w-4" />
                  Search
                </button>
              </div>
            </form>

            {/* Global Search Results View */}
            {appliedGlobalQuery !== null && (
              <div className="space-y-4 rounded-2xl border border-[#DCE4DF] bg-white p-5">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EEF2EF] pb-3">
                  <div>
                    <h2 className="font-display text-lg font-bold text-[#0D5C3A]">
                      Search Results ({globalResults.length})
                    </h2>
                    <p className="text-xs text-[#52635A]">
                      Class: {globalClassSelect === 'all' ? 'All' : globalClassSelect} · Section:{' '}
                      {globalSectionSelect === 'all' ? 'All' : globalSectionSelect}
                      {appliedGlobalQuery ? ` · Name: "${appliedGlobalQuery}"` : ''}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setAppliedGlobalQuery(null);
                      setGlobalSearchText('');
                    }}
                    className="btn-wave rounded-lg border border-[#DCE4DF] bg-[#F8FAF9] px-3 py-1.5 text-xs font-semibold text-[#111C16] hover:bg-[#ECF7F1]"
                  >
                    Clear Search
                  </button>
                </div>

                {globalResults.length === 0 ? (
                  <div className="py-8 text-center text-sm text-[#52635A]">
                    No student found. Try another name, class, or section.
                  </div>
                ) : (
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {globalResults.map((st) => {
                      const t = CLASS_THEMES[st.classLevel];
                      const br = computeStudentBreakdown(st);
                      return (
                        <div
                          key={st.id}
                          className={`card-wave flex flex-col justify-between overflow-hidden rounded-xl border bg-white ${t.cardBorder}`}
                        >
                          <div className={`h-1 w-full ${t.topBarClass}`} />
                          <div className="p-4">
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <span
                                  className={`inline-block rounded-md px-2 py-0.5 font-mono text-[11px] font-bold ${t.badgeClass}`}
                                >
                                  {st.classLevel}-{st.section} · Roll #{String(st.rollNo).padStart(3, '0')}
                                </span>
                                <h3 className="mt-1.5 truncate font-display text-base font-bold text-[#111C16]">
                                  {st.name}
                                </h3>
                                <p className="truncate text-xs font-medium text-[#52635A]">
                                  Father: {st.fatherName || '—'}
                                </p>
                              </div>
                              <span
                                className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                                  br.combined.passed
                                    ? 'bg-[#E6F2EC] text-[#0D5C3A]'
                                    : 'bg-[#FDF2F2] text-[#991B1B]'
                                }`}
                              >
                                {br.combined.statusLabel}
                              </span>
                            </div>

                            {br.hasSemesters ? (
                              <div className="mt-3 grid grid-cols-3 gap-1.5 rounded-lg bg-[#F8FAF9] p-2 text-center text-[11px]">
                                <div>
                                  <div className="text-[#52635A]">1st Sem</div>
                                  <div className="font-mono font-bold text-[#0B4F8C]">
                                    {br.sem1?.percentage.toFixed(1)}%
                                  </div>
                                </div>
                                <div>
                                  <div className="text-[#52635A]">2nd Sem</div>
                                  <div className="font-mono font-bold text-[#0F5E59]">
                                    {br.sem2?.percentage.toFixed(1)}%
                                  </div>
                                </div>
                                <div>
                                  <div className="text-[#52635A]">Total</div>
                                  <div className="font-mono font-bold text-[#0D5C3A]">
                                    {br.combined.percentage.toFixed(1)}%
                                  </div>
                                </div>
                              </div>
                            ) : (
                              <div className="mt-3 grid grid-cols-3 gap-1.5 rounded-lg bg-[#F8FAF9] p-2 text-center text-[11px]">
                                <div>
                                  <div className="text-[#52635A]">Marks</div>
                                  <div className="font-mono font-bold">
                                    {br.combined.totalObtained}/{br.combined.totalMarks}
                                  </div>
                                </div>
                                <div>
                                  <div className="text-[#52635A]">%</div>
                                  <div className="font-mono font-bold text-[#0D5C3A]">
                                    {br.combined.percentage.toFixed(1)}%
                                  </div>
                                </div>
                                <div>
                                  <div className="text-[#52635A]">Grade</div>
                                  <div className={`font-display font-bold ${br.combined.gradeColor}`}>
                                    {br.combined.grade}
                                  </div>
                                </div>
                              </div>
                            )}
                          </div>
                          <div className="border-t border-[#EEF2EF] bg-[#FAFCFB] px-4 py-2.5">
                            <button
                              type="button"
                              onClick={() => setViewingStudent(st)}
                              className={`btn-wave flex w-full items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold ${t.primaryBtn}`}
                            >
                              <Eye className="h-3.5 w-3.5" />
                              View Result Card
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* Summary KPIs */}
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="card-wave rounded-xl border border-[#DCE4DF] bg-white p-5">
                <div className="text-xs font-medium text-[#52635A]">Total Students</div>
                <div className="mt-1.5 font-mono text-3xl font-bold tabular-nums text-[#0D5C3A]">
                  {totalSchoolStudents.toLocaleString()}
                </div>
                <div className="mt-1 text-xs text-[#52635A]">110 students per section</div>
              </div>
              <div className="card-wave rounded-xl border border-[#DCE4DF] bg-white p-5">
                <div className="text-xs font-medium text-[#52635A]">Semester System</div>
                <div className="mt-1.5 font-display text-2xl font-bold text-[#0B4F8C]">
                  6th, 7th & 8th
                </div>
                <div className="mt-1 text-xs text-[#52635A]">1st & 2nd Semester Result Cards</div>
              </div>
              <div className="card-wave rounded-xl border border-[#C0DFCE] bg-[#ECF7F1] p-5">
                <div className="text-xs font-medium text-[#09432A]">Access Mode</div>
                <div className="mt-1.5 font-display text-2xl font-bold text-[#0D5C3A]">
                  View Result Only
                </div>
                <div className="mt-1 text-xs text-[#3A614E]">Live synced with Teacher Room</div>
              </div>
            </div>

            {/* Classes Grid with Original Themes & Teacher Header Info */}
            <div className="space-y-7">
              {levelsToShow.map((level) => {
                const theme = CLASS_THEMES[level];
                const banner = getBannerForClass(level);
                const showBanner =
                  filterLevel !== 'all' || level === '6th' || level === '8th' || level === '9th';
                const isSem = level === '6th' || level === '7th' || level === '8th';

                return (
                  <section key={level} className="space-y-3.5">
                    {showBanner && !bannerFailed && (
                      <div
                        className={`overflow-hidden rounded-2xl border shadow-2xs ${theme.bannerBorder} ${
                          banner.bgClass || 'bg-white'
                        }`}
                      >
                        <img
                          src={banner.url}
                          alt={banner.alt}
                          onError={() => setBannerFailed(true)}
                          className="mx-auto block max-h-44 w-full object-contain"
                        />
                      </div>
                    )}

                    <div className={`overflow-hidden rounded-xl border bg-white ${theme.cardBorder}`}>
                      <div className={`h-1.5 w-full ${theme.topBarClass}`} />
                      <div
                        className={`flex flex-wrap items-center justify-between gap-2 px-5 py-3 ${theme.cardHeaderBg}`}
                      >
                        <div className="flex flex-wrap items-center gap-2.5">
                          <BookOpen className={`h-4 w-4 ${theme.iconColor}`} />
                          <h2 className={`font-display text-lg font-bold ${theme.titleText}`}>
                            Class {level}
                          </h2>
                          <span className={`rounded-md px-2 py-0.5 text-[11px] font-semibold ${theme.badgeClass}`}>
                            {isSem ? '1st & 2nd Semester' : 'Annual / Board'}
                          </span>
                        </div>
                        <span className={`font-mono text-xs font-semibold tabular-nums ${theme.titleText}`}>
                          {getSectionsForClass(level).length} Sections ·{' '}
                          {getSectionsForClass(level).reduce(
                            (sum, s) => sum + getSectionStudentCount(level, s),
                            0,
                          )}{' '}
                          Students
                        </span>
                      </div>
                    </div>

                    <div className="grid gap-4 md:grid-cols-3">
                      {getSectionsForClass(level).map((sec) => {
                        const count = getSectionStudentCount(level, sec);
                        const meta = getSectionMeta(level, sec);
                        return (
                          <button
                            key={sec}
                            type="button"
                            onClick={() => openSection(level, sec)}
                            className={`card-wave btn-wave group flex flex-col justify-between overflow-hidden rounded-xl border bg-white text-left ${theme.cardBorder} ${theme.cardHoverBorder}`}
                          >
                            <div className={`h-1.5 w-full ${theme.topBarClass}`} />
                            <div className="p-5">
                              <div className="flex items-start justify-between gap-3">
                                <div className="min-w-0">
                                  <div className={`font-display text-xl font-bold ${theme.titleText}`}>
                                    {level} — Section {sec}
                                  </div>
                                  <div className={`mt-1 truncate text-xs font-semibold ${theme.mutedText}`}>
                                    Teacher: {meta.teacherName}
                                  </div>
                                  <div className="truncate text-[11px] text-[#52635A]">
                                    Subject: {meta.subject}
                                  </div>
                                  {meta.teacherPhone && (
                                    <div className="truncate font-mono text-[11px] font-semibold text-[#0B4F8C]">
                                      Number: {meta.teacherPhone}
                                    </div>
                                  )}
                                </div>
                                {meta.photoDataUrl ? (
                                  <img
                                    src={meta.photoDataUrl}
                                    alt={meta.teacherName}
                                    className="h-12 w-12 shrink-0 rounded-full object-cover ring-2 ring-[#C9A23F]/40"
                                  />
                                ) : (
                                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#F4F7F5] text-[#52635A] ring-1 ring-[#DCE4DF]">
                                    <UserCircle2 className="h-7 w-7" />
                                  </div>
                                )}
                              </div>
                            </div>
                            <div className="flex items-center justify-between border-t border-[#EEF2EF] bg-[#FAFCFB] px-5 py-3">
                              <span
                                className={`rounded-md px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums ${theme.badgeClass}`}
                              >
                                {count} Students
                              </span>
                              <span className={`inline-flex items-center gap-1.5 text-xs font-bold ${theme.titleText}`}>
                                View Results
                                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </section>
                );
              })}
            </div>
          </>
        ) : (
          /* ── SECTION VIEW: Read-Only Teacher Header + All 110 Students ── */
          (() => {
            const theme = CLASS_THEMES[selectedClass];
            const banner = getBannerForClass(selectedClass);
            const isSem =
              selectedClass === '6th' || selectedClass === '7th' || selectedClass === '8th';

            return (
              <div className="space-y-5">
                {/* Section Header WITH Teacher Photo, Name & Subject (READ ONLY) */}
                <div className={`overflow-hidden rounded-2xl border bg-white shadow-2xs ${theme.cardBorder}`}>
                  <div className={`h-1.5 w-full ${theme.topBarClass}`} />
                  <div className={`flex flex-wrap items-center justify-between gap-4 px-5 py-4 ${theme.cardHeaderBg}`}>
                    <div className="flex flex-wrap items-center gap-4">
                      <button
                        type="button"
                        onClick={goBackToDashboard}
                        className="btn-wave inline-flex items-center gap-1.5 rounded-lg border border-[#DCE4DF] bg-white px-3 py-2 text-xs font-semibold text-[#111C16] hover:bg-[#F4F7F5]"
                      >
                        <ArrowLeft className="h-3.5 w-3.5" />
                        Classes
                      </button>

                      {/* Teacher Photo & Info */}
                      <div className="flex items-center gap-3 rounded-xl border border-white/80 bg-white/90 px-3.5 py-2 shadow-2xs">
                        {sectionMeta?.photoDataUrl ? (
                          <img
                            src={sectionMeta.photoDataUrl}
                            alt={sectionMeta.teacherName}
                            className="h-12 w-12 rounded-full object-cover ring-2 ring-[#C9A23F]/50"
                          />
                        ) : (
                          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#ECF7F1] text-[#0D5C3A] ring-1 ring-[#C0DFCE]">
                            <UserCircle2 className="h-8 w-8" />
                          </div>
                        )}
                        <div>
                          <div className={`font-display text-lg font-bold leading-tight ${theme.titleText}`}>
                            Class {selectedClass} — Section {selectedSection}
                          </div>
                          <div className="mt-0.5 text-xs font-semibold text-[#111C16]">
                            Teacher: {sectionMeta?.teacherName || 'Class Teacher'}{' '}
                            <span className="font-normal text-[#52635A]">
                              · Subject: {sectionMeta?.subject || 'General'}
                            </span>
                          </div>
                          {sectionMeta?.teacherPhone && (
                            <div className="mt-0.5 font-mono text-[11px] font-semibold text-[#0B4F8C]">
                              WhatsApp / Mobile: {sectionMeta.teacherPhone}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Quick Section Switcher */}
                    <div className="flex flex-wrap items-center gap-1 rounded-lg border border-[#DCE4DF] bg-white p-1">
                      {getSectionsForClass(selectedClass).map((sec) => (
                        <button
                          key={sec}
                          type="button"
                          onClick={() => openSection(selectedClass, sec)}
                          className={`btn-wave rounded-md px-3 py-1.5 text-xs font-semibold ${
                            selectedSection === sec ? theme.tabActive : theme.tabInactive
                          }`}
                        >
                          Sec {sec}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {!bannerFailed && (
                  <div
                    className={`overflow-hidden rounded-2xl border shadow-2xs ${theme.bannerBorder} ${
                      banner.bgClass || 'bg-white'
                    }`}
                  >
                    <img
                      src={banner.url}
                      alt={banner.alt}
                      onError={() => setBannerFailed(true)}
                      className="mx-auto block max-h-40 w-full object-contain"
                    />
                  </div>
                )}

                {/* Search + View Toggle */}
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#DCE4DF] bg-white p-4">
                  <div className="relative min-w-[240px] flex-1">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7A8C82]" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search by student name, father name, or roll number..."
                      className={`h-10 w-full rounded-lg border border-[#DCE4DF] bg-[#F8FAF9] pl-9 pr-3 text-sm text-[#111C16] placeholder:text-[#7A8C82] focus:bg-white focus:outline-none ${theme.inputFocus}`}
                    />
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="font-mono text-xs font-semibold tabular-nums text-[#52635A]">
                      {filteredStudents.length} / {sectionStudents.length} students
                    </span>
                    <div className="flex items-center gap-1 rounded-lg border border-[#DCE4DF] bg-[#F8FAF9] p-1">
                      <button
                        type="button"
                        onClick={() => setDisplayMode('cards')}
                        className={`btn-wave inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-semibold ${
                          displayMode === 'cards' ? theme.tabActive : 'text-[#52635A] hover:bg-white'
                        }`}
                      >
                        <LayoutGrid className="h-3.5 w-3.5" />
                        Cards
                      </button>
                      <button
                        type="button"
                        onClick={() => setDisplayMode('list')}
                        className={`btn-wave inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-semibold ${
                          displayMode === 'list' ? theme.tabActive : 'text-[#52635A] hover:bg-white'
                        }`}
                      >
                        <List className="h-3.5 w-3.5" />
                        List
                      </button>
                    </div>
                  </div>
                </div>

                {/* Student Results Display (Strictly Read-Only) */}
                {filteredStudents.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-[#C5D4CB] bg-white px-6 py-12 text-center text-sm text-[#52635A]">
                    No student found matching &ldquo;{searchQuery}&rdquo;.
                  </div>
                ) : displayMode === 'cards' ? (
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {filteredStudents.map((st) => {
                      const br = computeStudentBreakdown(st);
                      return (
                        <div
                          key={st.id}
                          className={`card-wave flex flex-col justify-between overflow-hidden rounded-xl border bg-white ${theme.cardBorder}`}
                        >
                          <div className={`h-1 w-full ${theme.topBarClass}`} />
                          <div className="p-4">
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <span
                                  className={`inline-block rounded-md px-2 py-0.5 font-mono text-[11px] font-bold tabular-nums ${theme.badgeClass}`}
                                >
                                  Roll #{String(st.rollNo).padStart(3, '0')}
                                </span>
                                <h3 className="mt-1.5 truncate font-display text-base font-bold text-[#111C16]">
                                  {st.name}
                                </h3>
                                <p className="truncate text-xs font-medium text-[#52635A]">
                                  Father: {st.fatherName || '—'}
                                </p>
                              </div>
                              <span
                                className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                                  br.combined.passed
                                    ? 'bg-[#E6F2EC] text-[#0D5C3A]'
                                    : 'bg-[#FDF2F2] text-[#991B1B]'
                                }`}
                              >
                                {br.combined.passed ? (
                                  <CheckCircle2 className="h-3 w-3" />
                                ) : (
                                  <XCircle className="h-3 w-3" />
                                )}
                                {br.combined.statusLabel}
                              </span>
                            </div>

                            {isSem ? (
                              <div className="mt-4 grid grid-cols-3 gap-2 rounded-lg border border-[#EEF2EF] bg-[#F8FAF9] p-2.5 text-center">
                                <div>
                                  <div className="text-[10px] font-medium text-[#52635A]">1st Sem</div>
                                  <div className="font-mono text-xs font-bold tabular-nums text-[#0B4F8C]">
                                    {br.sem1?.percentage.toFixed(1)}%
                                  </div>
                                </div>
                                <div>
                                  <div className="text-[10px] font-medium text-[#52635A]">2nd Sem</div>
                                  <div className="font-mono text-xs font-bold tabular-nums text-[#0F5E59]">
                                    {br.sem2?.percentage.toFixed(1)}%
                                  </div>
                                </div>
                                <div>
                                  <div className="text-[10px] font-medium text-[#52635A]">Combined</div>
                                  <div className="font-mono text-xs font-bold tabular-nums text-[#0D5C3A]">
                                    {br.combined.percentage.toFixed(1)}%
                                  </div>
                                </div>
                              </div>
                            ) : (
                              <div className="mt-4 grid grid-cols-3 gap-2 rounded-lg border border-[#EEF2EF] bg-[#F8FAF9] p-2.5 text-center">
                                <div>
                                  <div className="text-[10px] font-medium text-[#52635A]">Marks</div>
                                  <div className="font-mono text-xs font-bold tabular-nums text-[#111C16]">
                                    {br.combined.totalObtained}/{br.combined.totalMarks}
                                  </div>
                                </div>
                                <div>
                                  <div className="text-[10px] font-medium text-[#52635A]">%</div>
                                  <div className="font-mono text-xs font-bold tabular-nums text-[#0D5C3A]">
                                    {br.combined.percentage.toFixed(1)}%
                                  </div>
                                </div>
                                <div>
                                  <div className="text-[10px] font-medium text-[#52635A]">Grade</div>
                                  <div className={`font-display text-xs font-bold ${br.combined.gradeColor}`}>
                                    {br.combined.grade}
                                  </div>
                                </div>
                              </div>
                            )}
                          </div>

                          <div className="border-t border-[#EEF2EF] bg-[#FAFCFB] px-4 py-2.5">
                            <button
                              type="button"
                              onClick={() => setViewingStudent(st)}
                              className={`btn-wave flex w-full items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold ${theme.primaryBtn}`}
                            >
                              <Eye className="h-3.5 w-3.5" />
                              View Result Card
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="overflow-hidden rounded-xl border border-[#DCE4DF] bg-white">
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[700px] border-collapse text-left text-sm">
                        <thead>
                          <tr
                            className={`border-b border-[#DCE4DF] text-xs font-semibold ${theme.tableHeaderBg} ${theme.tableHeaderText}`}
                          >
                            <th className="px-4 py-3">Roll</th>
                            <th className="px-4 py-3">Student Name</th>
                            <th className="px-4 py-3">Father Name</th>
                            {isSem ? (
                              <>
                                <th className="px-4 py-3 text-right">1st Sem</th>
                                <th className="px-4 py-3 text-right">2nd Sem</th>
                                <th className="px-4 py-3 text-right">Combined %</th>
                              </>
                            ) : (
                              <>
                                <th className="px-4 py-3 text-right">Marks</th>
                                <th className="px-4 py-3 text-right">%</th>
                                <th className="px-4 py-3 text-center">Grade</th>
                              </>
                            )}
                            <th className="px-4 py-3 text-center">Status</th>
                            <th className="px-4 py-3 text-right">Result Card</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#EEF2EF]">
                          {filteredStudents.map((st) => {
                            const br = computeStudentBreakdown(st);
                            return (
                              <tr key={st.id} className={theme.rowHover}>
                                <td className="px-4 py-2.5 font-mono text-xs font-bold tabular-nums text-[#52635A]">
                                  {String(st.rollNo).padStart(3, '0')}
                                </td>
                                <td className="px-4 py-2.5 font-semibold text-[#111C16]">
                                  {st.name}
                                </td>
                                <td className="px-4 py-2.5 text-xs text-[#52635A]">
                                  {st.fatherName || '—'}
                                </td>
                                {isSem ? (
                                  <>
                                    <td className="px-4 py-2.5 text-right font-mono text-xs font-bold text-[#0B4F8C]">
                                      {br.sem1?.percentage.toFixed(1)}%
                                    </td>
                                    <td className="px-4 py-2.5 text-right font-mono text-xs font-bold text-[#0F5E59]">
                                      {br.sem2?.percentage.toFixed(1)}%
                                    </td>
                                    <td className="px-4 py-2.5 text-right font-mono text-xs font-bold text-[#0D5C3A]">
                                      {br.combined.percentage.toFixed(1)}%
                                    </td>
                                  </>
                                ) : (
                                  <>
                                    <td className="px-4 py-2.5 text-right font-mono text-xs font-semibold">
                                      {br.combined.totalObtained}/{br.combined.totalMarks}
                                    </td>
                                    <td className="px-4 py-2.5 text-right font-mono text-xs font-bold text-[#0D5C3A]">
                                      {br.combined.percentage.toFixed(1)}%
                                    </td>
                                    <td className={`px-4 py-2.5 text-center font-display text-xs font-bold ${br.combined.gradeColor}`}>
                                      {br.combined.grade}
                                    </td>
                                  </>
                                )}
                                <td className="px-4 py-2.5 text-center">
                                  <span
                                    className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                                      br.combined.passed
                                        ? 'bg-[#E6F2EC] text-[#0D5C3A]'
                                        : 'bg-[#FDF2F2] text-[#991B1B]'
                                    }`}
                                  >
                                    {br.combined.statusLabel}
                                  </span>
                                </td>
                                <td className="px-4 py-2.5 text-right">
                                  <button
                                    type="button"
                                    onClick={() => setViewingStudent(st)}
                                    className={`btn-wave inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold ${theme.primaryBtn}`}
                                  >
                                    <Eye className="h-3.5 w-3.5" />
                                    View Card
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
          })()
        )}
      </main>

      {/* Read-Only Official Result Card Modal */}
      {liveViewingStudent && (
        <ResultCardModal
          student={liveViewingStudent}
          onClose={() => setViewingStudent(null)}
        />
      )}
    </div>
  );
}
