import { useState } from 'react';
import { CheckCircle2, Printer, X, XCircle } from 'lucide-react';
import { CLASS_THEMES } from '../utils/classThemes';
import {
  SCHOOL_FULL_NAME,
  SCHOOL_LOCATION,
  computeResultSummary,
  computeStudentBreakdown,
  formatPakistanDateTime,
  type PortalStudentRecord,
  type SubjectMark,
} from '../utils/schoolPortalStore';
import { SchoolLogo } from './SchoolLogo';

interface ResultCardModalProps {
  student: PortalStudentRecord;
  onClose: () => void;
}

type CardTab = 'combined' | 'sem1' | 'sem2';

function MarksTable({
  rows,
  title,
  theme,
}: {
  rows: SubjectMark[];
  title?: string;
  theme: (typeof CLASS_THEMES)['6th'];
}) {
  const sum = computeResultSummary(rows);
  return (
    <div className="overflow-hidden rounded-xl border border-[#DCE4DF]">
      {title && (
        <div
          className={`flex items-center justify-between border-b border-[#DCE4DF] px-4 py-2 text-xs font-bold ${theme.tableHeaderBg} ${theme.tableHeaderText}`}
        >
          <span>{title}</span>
          <span className="font-mono tabular-nums">
            {sum.totalObtained}/{sum.totalMarks} ({sum.percentage.toFixed(1)}% · Grade {sum.grade})
          </span>
        </div>
      )}
      <table className="w-full border-collapse text-left text-sm">
        <thead>
          <tr
            className={`border-b border-[#DCE4DF] text-xs font-semibold ${theme.tableHeaderBg} ${theme.tableHeaderText}`}
          >
            <th className="px-4 py-2.5">#</th>
            <th className="px-4 py-2.5">Subject</th>
            <th className="px-4 py-2.5 text-right">Obtained</th>
            <th className="px-4 py-2.5 text-right">Total</th>
            <th className="px-4 py-2.5 text-right">Status</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#EEF2EF]">
          {rows.map((sub, idx) => {
            const pct = sub.total > 0 ? (sub.obtained / sub.total) * 100 : 0;
            const subPass = pct >= 33;
            return (
              <tr key={sub.id} className={idx % 2 === 1 ? 'bg-[#FCFEFD]' : 'bg-white'}>
                <td className="px-4 py-2 font-mono text-xs tabular-nums text-[#7A8C82]">
                  {idx + 1}
                </td>
                <td className="px-4 py-2 font-medium text-[#111C16]">{sub.name}</td>
                <td className="px-4 py-2 text-right font-mono font-semibold tabular-nums text-[#111C16]">
                  {sub.obtained}
                </td>
                <td className="px-4 py-2 text-right font-mono tabular-nums text-[#52635A]">
                  {sub.total}
                </td>
                <td className="px-4 py-2 text-right">
                  <span
                    className={`text-xs font-semibold ${
                      subPass ? 'text-[#0D5C3A]' : 'text-[#991B1B]'
                    }`}
                  >
                    {subPass ? 'Pass' : 'Fail'}
                  </span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export function ResultCardModal({ student, onClose }: ResultCardModalProps) {
  const theme = CLASS_THEMES[student.classLevel];
  const breakdown = computeStudentBreakdown(student);
  const [activeTab, setActiveTab] = useState<CardTab>('combined');

  const activeSummary =
    breakdown.hasSemesters && activeTab === 'sem1' && breakdown.sem1
      ? breakdown.sem1
      : breakdown.hasSemesters && activeTab === 'sem2' && breakdown.sem2
        ? breakdown.sem2
        : breakdown.combined;

  const sem1Rows = student.semester1 && student.semester1.length > 0 ? student.semester1 : student.subjects;
  const sem2Rows = student.semester2 && student.semester2.length > 0 ? student.semester2 : student.subjects;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1710]/65 p-4 backdrop-blur-[2px] print:static print:bg-white print:p-0"
      role="dialog"
      aria-modal="true"
      aria-labelledby="result-card-heading"
    >
      <div className="print-card max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#DCE4DF] bg-white shadow-2xl print:max-h-none print:overflow-visible print:rounded-none print:border-0 print:shadow-none">
        <div className={`h-2 w-full ${theme.topBarClass}`} />

        {/* Action Strip (hidden on print) */}
        <div className="flex items-center justify-between gap-3 border-b border-[#EEF2EF] bg-[#FAFCFB] px-5 py-3 print:hidden">
          <div className="text-xs font-semibold text-[#52635A]">
            Official Result View Card · Read Only
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="btn-wave inline-flex items-center gap-1.5 rounded-lg border border-[#DCE4DF] bg-white px-3 py-1.5 text-xs font-semibold text-[#111C16] hover:bg-[#F4F7F5]"
            >
              <Printer className="h-3.5 w-3.5 text-[#0D5C3A]" />
              Print Card
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close result card"
              className="btn-wave rounded-lg p-1.5 text-[#52635A] hover:bg-[#EEF2EF]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="space-y-5 p-5 sm:p-7">
          {/* School Certificate Header */}
          <div className="flex flex-col items-center gap-3 border-b-2 border-[#0D5C3A]/15 pb-5 text-center sm:flex-row sm:text-left">
            <SchoolLogo
              sizeClass="h-16 w-16 shadow-xs ring-2 ring-[#C9A23F]/40"
              alt="GCMHS Shangla Emblem"
            />
            <div className="min-w-0 flex-1">
              <div className="font-display text-lg font-bold text-[#0D5C3A] sm:text-xl">
                {SCHOOL_FULL_NAME}
              </div>
              <div className="mt-0.5 text-xs text-[#52635A]">{SCHOOL_LOCATION}</div>
              <div
                id="result-card-heading"
                className={`mt-2 inline-block rounded-md px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider ${theme.badgeClass}`}
              >
                {breakdown.hasSemesters
                  ? 'Official Semester Result Card (1st & 2nd Semester)'
                  : 'Official Result Card'}
              </div>
            </div>
            <div className="shrink-0 text-center sm:text-right">
              <div className="text-[11px] font-semibold uppercase tracking-wide text-[#52635A]">
                Status
              </div>
              <div
                className={`mt-1 inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold ${
                  activeSummary.passed
                    ? 'bg-[#E6F2EC] text-[#0D5C3A]'
                    : 'bg-[#FDF2F2] text-[#991B1B]'
                }`}
              >
                {activeSummary.passed ? (
                  <CheckCircle2 className="h-3.5 w-3.5" />
                ) : (
                  <XCircle className="h-3.5 w-3.5" />
                )}
                {activeSummary.statusLabel}
              </div>
            </div>
          </div>

          {/* Student Info Grid */}
          <div className="grid grid-cols-2 gap-3 rounded-xl border border-[#DCE4DF] bg-[#F8FAF9] p-4 sm:grid-cols-4">
            <div className="col-span-2 sm:col-span-1">
              <div className="text-[11px] font-medium text-[#52635A]">Student Name</div>
              <div className="mt-0.5 text-sm font-bold text-[#111C16]">{student.name}</div>
            </div>
            <div className="col-span-2 sm:col-span-1">
              <div className="text-[11px] font-medium text-[#52635A]">Father Name</div>
              <div className="mt-0.5 text-sm font-semibold text-[#111C16]">
                {student.fatherName || '—'}
              </div>
            </div>
            <div>
              <div className="text-[11px] font-medium text-[#52635A]">Class & Section</div>
              <div className={`mt-0.5 text-sm font-bold ${theme.titleText}`}>
                {student.classLevel} — {student.section}
              </div>
            </div>
            <div>
              <div className="text-[11px] font-medium text-[#52635A]">Roll Number</div>
              <div className="mt-0.5 font-mono text-sm font-bold tabular-nums text-[#111C16]">
                {String(student.rollNo).padStart(3, '0')}
              </div>
            </div>
          </div>

          {/* Semester Tabs ONLY for Classes 6th, 7th, 8th */}
          {breakdown.hasSemesters && (
            <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[#DCE4DF] bg-[#F8FAF9] p-1.5 print:hidden">
              {(
                [
                  { id: 'combined', label: 'Combined (1st + 2nd)' },
                  { id: 'sem1', label: `1st Semester (${breakdown.sem1?.percentage.toFixed(1)}%)` },
                  { id: 'sem2', label: `2nd Semester (${breakdown.sem2?.percentage.toFixed(1)}%)` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`btn-wave flex-1 rounded-lg px-3 py-2 text-xs font-bold ${
                    activeTab === tab.id ? theme.tabActive : 'text-[#52635A] hover:bg-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          )}

          {/* Subject Marks Tables */}
          {breakdown.hasSemesters ? (
            activeTab === 'sem1' ? (
              <MarksTable rows={sem1Rows} title="1st Semester Marks" theme={theme} />
            ) : activeTab === 'sem2' ? (
              <MarksTable rows={sem2Rows} title="2nd Semester Marks" theme={theme} />
            ) : (
              <div className="space-y-4">
                <MarksTable rows={sem1Rows} title="1st Semester Marks" theme={theme} />
                <MarksTable rows={sem2Rows} title="2nd Semester Marks" theme={theme} />
              </div>
            )
          ) : (
            <MarksTable rows={student.subjects} theme={theme} />
          )}

          {/* Summary KPI Strip */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-xl border border-[#DCE4DF] bg-[#F8FAF9] p-3 text-center">
              <div className="text-[11px] font-medium text-[#52635A]">
                {breakdown.hasSemesters && activeTab === 'combined' ? 'Grand Total' : 'Total Obtained'}
              </div>
              <div className="mt-1 font-mono text-lg font-bold tabular-nums text-[#111C16]">
                {activeSummary.totalObtained}
                <span className="text-xs font-medium text-[#7A8C82]">
                  /{activeSummary.totalMarks}
                </span>
              </div>
            </div>
            <div className="rounded-xl border border-[#DCE4DF] bg-[#F8FAF9] p-3 text-center">
              <div className="text-[11px] font-medium text-[#52635A]">Percentage</div>
              <div className="mt-1 font-mono text-lg font-bold tabular-nums text-[#0D5C3A]">
                {activeSummary.percentage.toFixed(1)}%
              </div>
            </div>
            <div className="rounded-xl border border-[#DCE4DF] bg-[#F8FAF9] p-3 text-center">
              <div className="text-[11px] font-medium text-[#52635A]">Grade</div>
              <div className={`mt-1 font-display text-lg font-bold ${activeSummary.gradeColor}`}>
                {activeSummary.grade}
              </div>
            </div>
            <div
              className={`rounded-xl border p-3 text-center ${
                activeSummary.passed
                  ? 'border-[#C0DFCE] bg-[#ECF7F1]'
                  : 'border-[#F1C9C9] bg-[#FDF2F2]'
              }`}
            >
              <div className="text-[11px] font-medium text-[#52635A]">Result</div>
              <div
                className={`mt-1 font-display text-lg font-bold ${
                  activeSummary.passed ? 'text-[#0D5C3A]' : 'text-[#991B1B]'
                }`}
              >
                {activeSummary.statusLabel}
              </div>
            </div>
          </div>

          {/* Remarks & Timestamp */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#EEF2EF] pt-4 text-xs text-[#52635A]">
            <div>
              <strong className="font-semibold text-[#111C16]">Teacher Remarks:</strong>{' '}
              {student.remarks || 'Good academic effort.'}
            </div>
            <div className="font-mono text-[11px] text-[#7A8C82]">
              Updated: {formatPakistanDateTime(student.updatedAt)} PKT
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
