import { useMemo, useState } from 'react';
import { Award, CheckCircle2, Lock, Printer, Search, XCircle } from 'lucide-react';
import type { ClassLevel } from '../../shared/types';
import { CLASS_THEMES } from '../utils/classThemes';
import {
  CLASS_LEVELS,
  SCHOOL_FULL_NAME,
  SCHOOL_LOCATION,
  SCHOOL_SHORT_NAME,
  computeResultSummary,
  formatPakistanDateTime,
  type StudentResultRecord,
} from '../utils/resultPortalStore';
import {
  CLASS_6_7_BANNER_URL,
  CLASS_8_SCIENCE_BANNER_URL,
  CLASS_9_10_SUCCESS_BANNER_URL,
} from './ClassesView';
import { SchoolLogo } from './SchoolLogo';

interface PublicResultViewProps {
  students: StudentResultRecord[];
  isTeacherLoggedIn: boolean;
  onOpenTeacherLogin: () => void;
  onOpenTeacherRoom: () => void;
}

export function PublicResultView({
  students,
  isTeacherLoggedIn,
  onOpenTeacherLogin,
  onOpenTeacherRoom,
}: PublicResultViewProps) {
  const [selectedClass, setSelectedClass] = useState<ClassLevel>('10th');
  const [rollInput, setRollInput] = useState('1');
  const [submittedQuery, setSubmittedQuery] = useState<{
    classLevel: ClassLevel;
    rollNo: number;
  } | null>({ classLevel: '10th', rollNo: 1 });
  const [inputError, setInputError] = useState('');

  // Always read from live connected `students` state so Teacher Room edits appear AUTOMATICALLY
  const matchedStudent = useMemo(() => {
    if (!submittedQuery) return null;
    return (
      students.find(
        (st) =>
          st.classLevel === submittedQuery.classLevel &&
          st.rollNo === submittedQuery.rollNo,
      ) || null
    );
  }, [students, submittedQuery]);

  const sampleRolls = useMemo(() => {
    return students
      .filter((st) => st.classLevel === selectedClass)
      .sort((a, b) => a.rollNo - b.rollNo)
      .slice(0, 5)
      .map((st) => st.rollNo);
  }, [students, selectedClass]);

  const activeTheme = CLASS_THEMES[submittedQuery?.classLevel || selectedClass];

  const activeBanner =
    selectedClass === '6th' || selectedClass === '7th'
      ? {
          url: CLASS_6_7_BANNER_URL,
          alt: 'Class 6th & 7th — LEARN • GROW • ACHIEVE',
          bg: 'bg-white',
        }
      : selectedClass === '8th'
        ? {
            url: CLASS_8_SCIENCE_BANNER_URL,
            alt: 'Class 8th SCIENCE — LEARN • EXPLORE • DISCOVER',
            bg: 'bg-white',
          }
        : {
            url: CLASS_9_10_SUCCESS_BANNER_URL,
            alt: 'CLASS 9th & 10th SUCCESS',
            bg: 'bg-[#0A1E3D]',
          };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setInputError('');
    const num = Number(rollInput.trim());
    if (!rollInput.trim() || !Number.isInteger(num) || num <= 0) {
      setInputError('Please enter a valid numeric Roll Number (e.g. 1, 2, or 3).');
      return;
    }
    setSubmittedQuery({ classLevel: selectedClass, rollNo: num });
  };

  const summary = matchedStudent ? computeResultSummary(matchedStudent.subjects) : null;

  return (
    <div className="min-h-screen bg-[#F4F7F5] text-[#111C16]">
      {/* Minimal Clean Header — ONLY School Identity & Teacher Login Button */}
      <header className="print:hidden sticky top-0 z-30 border-b border-[#DCE4DF] bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <SchoolLogo sizeClass="h-10 w-10 sm:h-11 sm:w-11" alt="GCMHS Shangla Emblem" />
            <div className="min-w-0">
              <div className="truncate font-display text-sm font-bold tracking-tight text-[#0D5C3A] sm:text-base">
                {SCHOOL_SHORT_NAME}
              </div>
              <div className="hidden truncate text-[11px] text-[#52635A] sm:block">
                Official Result Portal — View Only
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={isTeacherLoggedIn ? onOpenTeacherRoom : onOpenTeacherLogin}
            className="inline-flex h-10 shrink-0 items-center gap-2 whitespace-nowrap rounded-lg bg-[#0D5C3A] px-4 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#0B4D30] sm:text-sm"
          >
            <Lock className="h-3.5 w-3.5" />
            {isTeacherLoggedIn ? 'Open Teacher Room' : 'Teacher Login'}
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-5 px-4 py-5 sm:px-6 sm:py-6">
        {/* Dynamic Class Banner */}
        <div className={`print:hidden overflow-hidden rounded-2xl border shadow-xs ${activeTheme.bannerBorder} ${activeBanner.bg}`}>
          <img
            src={activeBanner.url}
            alt={activeBanner.alt}
            referrerPolicy="no-referrer"
            className="mx-auto block max-h-52 w-full object-contain"
          />
        </div>

        {/* Simple Student Search Bar — Class + Roll No Only (No Edit/Add/Delete) */}
        <section className="print:hidden rounded-2xl border border-[#DCE4DF] bg-white p-5 shadow-xs sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-4">
            <div>
              <h1 className="font-display text-xl font-bold text-[#111C16] sm:text-2xl">
                Check Your Result Card
              </h1>
              <p className="mt-1 text-sm text-[#52635A]">
                Select your Class and enter your Roll Number to view your official marks sheet.
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#C8DBD0] bg-[#F1F7F4] px-3 py-1.5 text-xs font-semibold text-[#0D5C3A]">
              <Award className="h-3.5 w-3.5" />
              Official View
            </span>
          </div>

          <form onSubmit={handleSearch} className="grid gap-3 sm:grid-cols-12 sm:items-end">
            <div className="sm:col-span-4">
              <label
                htmlFor="public-class-select"
                className="mb-1.5 block text-xs font-semibold text-[#111C16]"
              >
                Select Class
              </label>
              <select
                id="public-class-select"
                value={selectedClass}
                onChange={(e) => {
                  const lvl = e.target.value as ClassLevel;
                  setSelectedClass(lvl);
                  setInputError('');
                  const first = students
                    .filter((st) => st.classLevel === lvl)
                    .sort((a, b) => a.rollNo - b.rollNo)[0];
                  if (first) {
                    setRollInput(String(first.rollNo));
                    setSubmittedQuery({ classLevel: lvl, rollNo: first.rollNo });
                  }
                }}
                className="h-11 w-full rounded-lg border border-[#DCE4DF] bg-white px-3 text-sm font-semibold text-[#111C16] focus:border-[#0D5C3A] focus:outline-none"
              >
                {CLASS_LEVELS.map((lvl) => (
                  <option key={lvl} value={lvl}>
                    Class {lvl}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-5">
              <label
                htmlFor="public-roll-input"
                className="mb-1.5 block text-xs font-semibold text-[#111C16]"
              >
                Roll Number
              </label>
              <input
                id="public-roll-input"
                type="number"
                min={1}
                value={rollInput}
                onChange={(e) => {
                  setRollInput(e.target.value);
                  setInputError('');
                }}
                placeholder="Enter Roll No (e.g. 1)"
                className="h-11 w-full rounded-lg border border-[#DCE4DF] bg-white px-3.5 font-mono text-sm font-semibold tabular-nums text-[#111C16] placeholder:font-sans placeholder:font-normal placeholder:text-[#8A9A91] focus:border-[#0D5C3A] focus:outline-none"
              />
            </div>

            <div className="sm:col-span-3">
              <button
                type="submit"
                className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#0D5C3A] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#0B4D30]"
              >
                <Search className="h-4 w-4" />
                View Result
              </button>
            </div>
          </form>

          {inputError && (
            <p className="mt-2.5 text-xs font-medium text-[#991B1B]" role="alert">
              {inputError}
            </p>
          )}

          {sampleRolls.length > 0 && (
            <div className="mt-3.5 flex flex-wrap items-center gap-2 text-xs text-[#52635A]">
              <span>Available Roll Numbers in Class {selectedClass}:</span>
              {sampleRolls.map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => {
                    setRollInput(String(r));
                    setSubmittedQuery({ classLevel: selectedClass, rollNo: r });
                    setInputError('');
                  }}
                  className={`rounded-md border px-2 py-0.5 font-mono font-semibold tabular-nums transition-colors ${
                    submittedQuery?.classLevel === selectedClass && submittedQuery?.rollNo === r
                      ? 'border-[#0D5C3A] bg-[#E6F2EC] text-[#0D5C3A]'
                      : 'border-[#DCE4DF] bg-[#F8FAF9] text-[#111C16] hover:bg-[#E6F2EC]'
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
          )}
        </section>

        {/* Official Read-Only Result Card */}
        {matchedStudent && summary ? (
          <article className="print-card overflow-hidden rounded-2xl border-2 border-[#0D5C3A]/20 bg-white shadow-sm">
            {/* Certificate Header */}
            <div className="bg-gradient-to-r from-[#09432A] via-[#0D5C3A] to-[#0F5E59] px-6 py-6 text-white sm:px-8">
              <div className="h-1 w-full rounded-full bg-gradient-to-r from-[#C9A23F] via-[#F5D67B] to-[#C9A23F] mb-5" />
              <div className="flex flex-col items-center justify-between gap-4 text-center sm:flex-row sm:text-left">
                <div className="flex flex-col items-center gap-3.5 sm:flex-row">
                  <SchoolLogo
                    sizeClass="h-16 w-16 ring-2 ring-[#F5D67B]/70 shadow-md"
                    alt="GCMHS Shangla Official Emblem"
                  />
                  <div>
                    <div className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#F5D67B]">
                      Official Student Result Card
                    </div>
                    <h2 className="mt-0.5 font-display text-lg font-bold leading-snug text-white sm:text-2xl">
                      {SCHOOL_FULL_NAME}
                    </h2>
                    <div className="mt-0.5 text-xs text-white/80">{SCHOOL_LOCATION}</div>
                  </div>
                </div>

                <div
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-4 py-2 text-sm font-bold tracking-wide ${
                    summary.passed
                      ? 'border-[#86EFAC]/50 bg-[#14532D]/70 text-[#DCFCE7]'
                      : 'border-[#FCA5A5]/50 bg-[#7F1D1D]/70 text-[#FEE2E2]'
                  }`}
                >
                  {summary.passed ? (
                    <CheckCircle2 className="h-4 w-4" />
                  ) : (
                    <XCircle className="h-4 w-4" />
                  )}
                  {summary.statusLabel}
                </div>
              </div>
            </div>

            {/* Student Details Band */}
            <div className="grid gap-4 border-b border-[#DCE4DF] bg-[#F8FAF9] px-6 py-5 sm:grid-cols-2 lg:grid-cols-4 sm:px-8">
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-wide text-[#52635A]">
                  Student Name
                </div>
                <div className="mt-0.5 font-display text-base font-bold text-[#111C16]">
                  {matchedStudent.name}
                </div>
              </div>
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-wide text-[#52635A]">
                  Father Name
                </div>
                <div className="mt-0.5 text-base font-semibold text-[#111C16]">
                  {matchedStudent.fatherName || '—'}
                </div>
              </div>
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-wide text-[#52635A]">
                  Class & Section
                </div>
                <div className="mt-0.5 text-base font-bold text-[#0D5C3A]">
                  Class {matchedStudent.classLevel} — Section {matchedStudent.section}
                </div>
              </div>
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-wide text-[#52635A]">
                  Roll Number
                </div>
                <div className="mt-0.5 font-mono text-base font-bold tabular-nums text-[#111C16]">
                  #{String(matchedStudent.rollNo).padStart(3, '0')}
                </div>
              </div>
            </div>

            {/* Subject Marks Table (Strictly View-Only) */}
            <div className="overflow-x-auto px-6 py-6 sm:px-8">
              <table className="w-full min-w-[520px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b-2 border-[#0D5C3A]/20 bg-[#ECF7F1] text-xs font-bold uppercase tracking-wide text-[#09432A]">
                    <th className="px-4 py-3">#</th>
                    <th className="px-4 py-3">Subject</th>
                    <th className="px-4 py-3 text-center">Total Marks</th>
                    <th className="px-4 py-3 text-center">Obtained Marks</th>
                    <th className="px-4 py-3 text-center">Percentage</th>
                    <th className="px-4 py-3 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEF2EF]">
                  {matchedStudent.subjects.map((sub, idx) => {
                    const max = sub.total > 0 ? sub.total : 100;
                    const pct = (sub.obtained / max) * 100;
                    const passSub = pct >= 33;
                    return (
                      <tr key={sub.id} className={idx % 2 === 1 ? 'bg-[#FAFCFB]' : 'bg-white'}>
                        <td className="px-4 py-3 font-mono text-xs text-[#7A8C82] tabular-nums">
                          {idx + 1}
                        </td>
                        <td className="px-4 py-3 font-semibold text-[#111C16]">{sub.name}</td>
                        <td className="px-4 py-3 text-center font-mono text-[#52635A] tabular-nums">
                          {max}
                        </td>
                        <td className="px-4 py-3 text-center font-mono font-bold text-[#111C16] tabular-nums">
                          {sub.obtained}
                        </td>
                        <td className="px-4 py-3 text-center font-mono text-xs text-[#52635A] tabular-nums">
                          {pct.toFixed(1)}%
                        </td>
                        <td className="px-4 py-3 text-right text-xs font-bold">
                          <span className={passSub ? 'text-[#0D5C3A]' : 'text-[#991B1B]'}>
                            {passSub ? 'Pass' : 'Fail'}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>

              {/* Final Score Summary Cards */}
              <div className="mt-6 grid gap-3 sm:grid-cols-4">
                <div className="rounded-xl border border-[#DCE4DF] bg-[#F8FAF9] p-4 text-center">
                  <div className="text-[11px] font-semibold uppercase tracking-wide text-[#52635A]">
                    Total Marks
                  </div>
                  <div className="mt-1 font-mono text-xl font-bold tabular-nums text-[#111C16]">
                    {summary.totalMarks}
                  </div>
                </div>
                <div className="rounded-xl border border-[#C0DFCE] bg-[#ECF7F1] p-4 text-center">
                  <div className="text-[11px] font-semibold uppercase tracking-wide text-[#09432A]">
                    Obtained Marks
                  </div>
                  <div className="mt-1 font-mono text-xl font-bold tabular-nums text-[#0D5C3A]">
                    {summary.totalObtained}
                  </div>
                </div>
                <div className="rounded-xl border border-[#DCE4DF] bg-[#F8FAF9] p-4 text-center">
                  <div className="text-[11px] font-semibold uppercase tracking-wide text-[#52635A]">
                    Percentage
                  </div>
                  <div className={`mt-1 font-mono text-xl font-bold tabular-nums ${summary.gradeColor}`}>
                    {summary.percentage.toFixed(1)}%
                  </div>
                </div>
                <div className="rounded-xl border border-[#E5D7B8] bg-[#FDF9F0] p-4 text-center">
                  <div className="text-[11px] font-semibold uppercase tracking-wide text-[#7A5912]">
                    Final Grade
                  </div>
                  <div className={`mt-1 font-display text-2xl font-extrabold ${summary.gradeColor}`}>
                    {summary.grade}
                  </div>
                </div>
              </div>

              {/* Teacher Remarks & Footer Actions */}
              <div className="mt-6 flex flex-col justify-between gap-4 border-t border-[#EEF2EF] pt-5 sm:flex-row sm:items-center">
                <div className="space-y-1">
                  <div className="text-xs font-semibold text-[#52635A]">
                    Remarks:{' '}
                    <span className="font-normal text-[#111C16]">
                      {matchedStudent.remarks || 'Official result verified by school administration.'}
                    </span>
                  </div>
                  <div className="text-[11px] text-[#7A8C82]">
                    Last updated: {formatPakistanDateTime(matchedStudent.updatedAt)} PKT
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => window.print()}
                  className="print:hidden inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-lg border border-[#C0DFCE] bg-[#F4FAF7] px-4 text-xs font-semibold text-[#0D5C3A] transition-colors hover:bg-[#E6F2EC]"
                >
                  <Printer className="h-4 w-4" />
                  Print Result Card
                </button>
              </div>
            </div>
          </article>
        ) : submittedQuery ? (
          <div className="rounded-2xl border border-[#DCE4DF] bg-white px-6 py-12 text-center shadow-xs">
            <XCircle className="mx-auto h-10 w-10 text-[#991B1B]/70" />
            <h2 className="mt-3 font-display text-lg font-bold text-[#111C16]">
              Result Not Found
            </h2>
            <p className="mx-auto mt-1 max-w-md text-sm text-[#52635A]">
              No result record was found for <strong>Class {submittedQuery.classLevel}</strong> and{' '}
              <strong>Roll No {submittedQuery.rollNo}</strong>. Please double-check your Class and Roll Number and try again.
            </p>
          </div>
        ) : null}
      </main>

      <footer className="print:hidden mt-10 border-t border-[#DCE4DF] bg-white">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2 px-4 py-5 text-xs text-[#52635A] sm:px-6">
          <div>{SCHOOL_FULL_NAME} — {SCHOOL_LOCATION}</div>
          <div>Official Student Result Portal</div>
        </div>
      </footer>
    </div>
  );
}
