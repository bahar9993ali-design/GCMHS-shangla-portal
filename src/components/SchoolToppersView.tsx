import { useEffect, useMemo, useState } from 'react';
import {
  Award,
  Check,
  Crown,
  Edit3,
  Medal,
  MessageCircle,
  Save,
  Trophy,
  X,
} from 'lucide-react';
import {
  ACADEMY_CLASSES,
  ACADEMY_NAME,
  ACADEMY_SECTIONS,
  computeAcademyResult,
  getAllAcademyStudents,
  updateAcademyStudent,
  type AcademyClass,
  type AcademySection,
  type AcademyStudent,
} from '../utils/academyStore';
import {
  DATA_UPDATED_EVENT,
  RESULT_CLASSES,
  RESULT_SECTIONS,
  SCHOOL_TITLE,
  buildWhatsAppShareUrl,
  computeStudentResult,
  formatOrdinal,
  getSectionResultData,
  updateSchoolTopperRecord,
  type ResultClassLevel,
  type ResultSection,
} from '../utils/finalResultsStore';

type TopperFilter =
  | 'All School'
  | '6th'
  | '7th'
  | '8th'
  | '9th'
  | '10th'
  | '1st Year'
  | '2nd Year';

const TOPPER_FILTERS: TopperFilter[] = [
  'All School',
  '6th',
  '7th',
  '8th',
  '9th',
  '10th',
  '1st Year',
  '2nd Year',
];

const GRADE_OPTIONS = ['A+', 'A', 'B', 'C', 'D', 'E', 'F'] as const;

function gradeFromPercentage(pct: number): string {
  if (pct >= 80) return 'A+';
  if (pct >= 70) return 'A';
  if (pct >= 60) return 'B';
  if (pct >= 50) return 'C';
  if (pct >= 40) return 'D';
  if (pct >= 33) return 'E';
  return 'F';
}

function minPctForGrade(grade: string): number {
  switch (grade) {
    case 'A+':
      return 85;
    case 'A':
      return 75;
    case 'B':
      return 65;
    case 'C':
      return 55;
    case 'D':
      return 45;
    case 'E':
      return 36;
    default:
      return 25;
  }
}

interface TopperEntry {
  uid: string;
  source: 'school' | 'academy';
  rawId: string;
  name: string;
  fatherName: string;
  classFilter: TopperFilter;
  classLabel: string;
  sectionLabel: string;
  schoolClass?: ResultClassLevel;
  schoolSection?: ResultSection;
  academyClass?: AcademyClass;
  academySection?: AcademySection;
  rollNo: string;
  obtained: number;
  total: number;
  percentage: number;
  grade: string;
  sourceLabel: string;
}

interface SchoolToppersViewProps {
  onClose: () => void;
  initialFilter?: TopperFilter;
  /** Strictly true ONLY for logged-in Teachers. Never shown to Students. */
  canEdit?: boolean;
}

export function SchoolToppersView({
  onClose,
  initialFilter = 'All School',
  canEdit = false,
}: SchoolToppersViewProps) {
  const [filter, setFilter] = useState<TopperFilter>(initialFilter);
  const [dataVersion, setDataVersion] = useState(0);
  const [toast, setToast] = useState('');

  // Teacher-only Edit Topper state
  const [editingEntry, setEditingEntry] = useState<TopperEntry | null>(null);
  const [draftName, setDraftName] = useState('');
  const [draftFather, setDraftFather] = useState('');
  const [draftRollNo, setDraftRollNo] = useState('');
  const [draftSchoolClass, setDraftSchoolClass] = useState<ResultClassLevel>('6th');
  const [draftSchoolSection, setDraftSchoolSection] = useState<ResultSection>('A');
  const [draftAcademyClass, setDraftAcademyClass] = useState<AcademyClass>('Class 9');
  const [draftAcademySection, setDraftAcademySection] = useState<AcademySection>('Section A');
  const [draftObtained, setDraftObtained] = useState(0);
  const [draftTotal, setDraftTotal] = useState(2000);
  const [draftPercentage, setDraftPercentage] = useState('0');
  const [draftGrade, setDraftGrade] = useState('A+');

  // Live Auto-Sync: refresh instantly when Teacher edits any marks in same tab or another tab
  useEffect(() => {
    const bump = () => setDataVersion((v) => v + 1);
    window.addEventListener(DATA_UPDATED_EVENT, bump);
    window.addEventListener('storage', bump);
    return () => {
      window.removeEventListener(DATA_UPDATED_EVENT, bump);
      window.removeEventListener('storage', bump);
    };
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(''), 2800);
    return () => clearTimeout(t);
  }, [toast]);

  const allEntries = useMemo(() => {
    void dataVersion;
    const list: TopperEntry[] = [];

    // School Portal students (6th–10th)
    RESULT_CLASSES.forEach((cls: ResultClassLevel) => {
      RESULT_SECTIONS.forEach((sec) => {
        const { students } = getSectionResultData(cls, sec);
        students.forEach((st) => {
          const res = computeStudentResult(st);
          list.push({
            uid: `school-${st.id}`,
            source: 'school',
            rawId: st.id,
            name: st.name,
            fatherName: st.fatherName,
            classFilter: cls,
            classLabel: `Class ${cls}`,
            sectionLabel: `Section ${sec}`,
            schoolClass: cls,
            schoolSection: sec,
            rollNo: String(st.rollNo),
            obtained: res.combine.obtained,
            total: res.combine.total,
            percentage: res.combine.percentage,
            grade: res.combine.grade,
            sourceLabel: 'School Portal',
          });
        });
      });
    });

    // Coaching Academy students (Class 9, Class 10, 1st Year, 2nd Year)
    const academyClassMap: Record<AcademyClass, TopperFilter> = {
      'Class 9': '9th',
      'Class 10': '10th',
      '1st Year': '1st Year',
      '2nd Year': '2nd Year',
    };
    getAllAcademyStudents().forEach((st) => {
      const res = computeAcademyResult(st);
      if (!ACADEMY_CLASSES.includes(st.classLevel)) return;
      list.push({
        uid: `academy-${st.id}`,
        source: 'academy',
        rawId: st.id,
        name: st.name,
        fatherName: st.fatherName,
        classFilter: academyClassMap[st.classLevel],
        classLabel: st.classLevel,
        sectionLabel: st.section,
        academyClass: st.classLevel,
        academySection: st.section,
        rollNo: st.rollNo,
        obtained: res.obtained,
        total: res.total,
        percentage: res.percentage,
        grade: res.grade,
        sourceLabel: 'Academy',
      });
    });

    return list;
  }, [dataVersion]);

  const top10 = useMemo(() => {
    const pool =
      filter === 'All School'
        ? allEntries
        : allEntries.filter((e) => e.classFilter === filter);

    return [...pool]
      .sort((a, b) => {
        if (b.percentage !== a.percentage) return b.percentage - a.percentage;
        if (b.obtained !== a.obtained) return b.obtained - a.obtained;
        return a.name.localeCompare(b.name);
      })
      .slice(0, 10);
  }, [allEntries, filter]);

  const top3 = top10.slice(0, 3);
  const rest = top10.slice(3, 10);

  const openEditTopper = (entry: TopperEntry) => {
    if (!canEdit) return;
    setEditingEntry(entry);
    setDraftName(entry.name);
    setDraftFather(entry.fatherName);
    setDraftRollNo(entry.rollNo);
    setDraftSchoolClass(entry.schoolClass || '6th');
    setDraftSchoolSection(entry.schoolSection || 'A');
    setDraftAcademyClass(entry.academyClass || 'Class 9');
    setDraftAcademySection(entry.academySection || 'Section A');
    setDraftObtained(entry.obtained);
    setDraftTotal(entry.total);
    setDraftPercentage(entry.percentage.toFixed(2));
    setDraftGrade(entry.grade);
  };

  const handleObtainedChange = (val: string) => {
    const num = Math.max(0, Math.min(draftTotal, Number(val) || 0));
    setDraftObtained(num);
    const pct = draftTotal > 0 ? (num / draftTotal) * 100 : 0;
    setDraftPercentage(pct.toFixed(2));
    setDraftGrade(gradeFromPercentage(pct));
  };

  const handleTotalChange = (val: string) => {
    const nextTotal = Math.max(100, Math.round(Number(val) || draftTotal));
    setDraftTotal(nextTotal);
    const nextObt = Math.min(nextTotal, draftObtained);
    setDraftObtained(nextObt);
    const pct = nextTotal > 0 ? (nextObt / nextTotal) * 100 : 0;
    setDraftPercentage(pct.toFixed(2));
    setDraftGrade(gradeFromPercentage(pct));
  };

  const handlePercentageChange = (val: string) => {
    setDraftPercentage(val);
    const parsed = Number(val);
    if (Number.isFinite(parsed)) {
      const clampedPct = Math.max(0, Math.min(100, parsed));
      const nextObt = Math.round((clampedPct / 100) * draftTotal);
      setDraftObtained(nextObt);
      setDraftGrade(gradeFromPercentage(clampedPct));
    }
  };

  const handleGradeChange = (nextGrade: string) => {
    setDraftGrade(nextGrade);
    const curPct = draftTotal > 0 ? (draftObtained / draftTotal) * 100 : 0;
    if (gradeFromPercentage(curPct) !== nextGrade) {
      const targetPct = minPctForGrade(nextGrade);
      setDraftPercentage(targetPct.toFixed(2));
      setDraftObtained(Math.round((targetPct / 100) * draftTotal));
    }
  };

  const handleSaveTopper = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingEntry || !canEdit) return;

    const cleanName = draftName.trim() || editingEntry.name;
    const cleanFather = draftFather.trim();

    if (editingEntry.source === 'school' && editingEntry.schoolClass && editingEntry.schoolSection) {
      const targetTotal =
        draftSchoolClass === '6th' || draftSchoolClass === '7th' || draftSchoolClass === '8th'
          ? 2000
          : 1000;
      const pctRatio = draftTotal > 0 ? draftObtained / draftTotal : 0;
      const targetObt = Math.round(pctRatio * targetTotal);

      updateSchoolTopperRecord({
        sourceClass: editingEntry.schoolClass,
        sourceSection: editingEntry.schoolSection,
        studentId: editingEntry.rawId,
        name: cleanName,
        fatherName: cleanFather,
        targetClass: draftSchoolClass,
        targetSection: draftSchoolSection,
        rollNo: Number(draftRollNo) || Number(editingEntry.rollNo) || 1,
        targetObtained: targetObt,
      });
    } else if (editingEntry.source === 'academy') {
      const all = getAllAcademyStudents();
      const target = all.find((s) => s.id === editingEntry.rawId);
      if (target) {
        const subCount = Math.max(1, target.subjects.length);
        const perSubTotal = Math.max(1, Math.round(draftTotal / subCount));
        const newTotalSum = perSubTotal * subCount;
        const clampedObt = Math.max(0, Math.min(newTotalSum, Math.round(draftObtained)));
        const currentObtSum = target.subjects.reduce((sum, s) => sum + (s.obtained || 0), 0);

        const rawVals =
          currentObtSum > 0
            ? target.subjects.map((s) =>
                Math.max(0, Math.min(perSubTotal, Math.floor((s.obtained / currentObtSum) * clampedObt))),
              )
            : target.subjects.map(() => Math.floor(clampedObt / subCount));

        let rem = clampedObt - rawVals.reduce((a, b) => a + b, 0);
        let guard = 0;
        while (rem !== 0 && guard < 5000) {
          const i = guard % subCount;
          if (rem > 0 && rawVals[i] < perSubTotal) {
            rawVals[i] += 1;
            rem -= 1;
          } else if (rem < 0 && rawVals[i] > 0) {
            rawVals[i] -= 1;
            rem += 1;
          }
          guard += 1;
        }

        const updated: AcademyStudent = {
          ...target,
          name: cleanName,
          fatherName: cleanFather,
          rollNo: draftRollNo.trim() || target.rollNo,
          classLevel: draftAcademyClass,
          section: draftAcademySection,
          subjects: target.subjects.map((sub, idx) => ({
            ...sub,
            total: perSubTotal,
            obtained: rawVals[idx],
          })),
          updatedAt: new Date().toISOString(),
        };
        updateAcademyStudent(updated);
      }
    }

    setEditingEntry(null);
    setDataVersion((v) => v + 1);
    setToast(`Saved ${cleanName} — updated on both Teacher & Student pages!`);
  };

  const shareUrl = useMemo(() => {
    const heading =
      filter === 'All School'
        ? `TOP 10 SCHOOL TOPPERS`
        : `TOP 10 TOPPERS — ${filter}`;
    const lines = [
      `🏆 *${ACADEMY_NAME}*`,
      `👑 *${heading}*`,
      `--------------------`,
      ...top10.map((entry, idx) => {
        const icon = idx === 0 ? '👑' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `${idx + 1}.`;
        return `${icon} *${formatOrdinal(idx + 1)} — ${entry.name}*\nFather: ${entry.fatherName || '-'} | ${entry.classLabel} (${entry.sectionLabel})\nMarks: ${entry.obtained} / ${entry.total} (${entry.percentage.toFixed(2)}%) · Grade ${entry.grade}`;
      }),
      `--------------------`,
      `Congratulations to all our bright stars!`,
    ];
    return buildWhatsAppShareUrl(lines.join('\n\n'));
  }, [top10, filter]);

  const podiumConfigs = [
    {
      badge: '1st POSITION',
      card: 'rounded-[20px] border-2 border-[#D4AF37] bg-gradient-to-br from-orange-500 via-pink-500 to-purple-600 text-white shadow-lg italic',
      iconBg: 'bg-white/25 border border-white/60 text-white',
      accentText: 'text-[#FFE082]',
      pctText: 'text-white',
      Icon: Crown,
    },
    {
      badge: '2nd POSITION',
      card: 'rounded-[20px] border-2 border-[#D4AF37] bg-gradient-to-br from-pink-500 via-purple-600 to-blue-600 text-white shadow-md italic',
      iconBg: 'bg-white/25 border border-white/60 text-white',
      accentText: 'text-[#FFE082]',
      pctText: 'text-white',
      Icon: Medal,
    },
    {
      badge: '3rd POSITION',
      card: 'rounded-[20px] border-2 border-[#D4AF37] bg-gradient-to-br from-blue-600 via-purple-600 to-pink-500 text-white shadow-md italic',
      iconBg: 'bg-white/25 border border-white/60 text-white',
      accentText: 'text-[#FFE082]',
      pctText: 'text-white',
      Icon: Award,
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#091811]/75 p-2.5 backdrop-blur-[2px] sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="Top 10 School Toppers"
    >
      {toast && (
        <div className="fixed bottom-5 right-5 z-[70] flex items-center gap-2 rounded-xl border border-purple-200 bg-gradient-to-r from-pink-600 via-purple-600 to-blue-600 px-4 py-3 text-xs font-bold text-white shadow-md">
          <Check className="h-4 w-4 text-[#6EE7B7]" />
          <span>{toast}</span>
        </div>
      )}

      <div className="flex max-h-[94dvh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl border-2 border-[#EAB308]/70 bg-[#F8FAF9] shadow-md">
        {/* Top Banner */}
        <div className="border-b-2 border-[#D4AF37] bg-[#0D5C3A] px-4 py-4 text-white sm:px-6 sm:py-5 shrink-0">
          <div className="flex items-start justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-orange-500 via-pink-500 to-purple-600 border border-[#D4AF37] text-white shadow-md sm:h-12 sm:w-12">
                <Trophy className="h-6 w-6 sm:h-7 sm:w-7" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-[11px] font-bold italic text-[#FFE082] sm:text-xs">
                  {SCHOOL_TITLE} · Live Merit List
                </p>
                <h2 className="heading-plain truncate text-xl font-black italic text-white sm:text-2xl">
                  Top 10 School Toppers
                </h2>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close toppers view"
              className="rounded-[20px] border border-white/60 bg-white/20 p-2 text-white hover:bg-white/30 shrink-0"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Filter Bar + Share */}
        <div className="flex flex-col gap-3 border-b border-purple-200 bg-white px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6 shrink-0">
          <div className="flex flex-wrap items-center gap-1.5">
            {TOPPER_FILTERS.map((item) => {
              const active = filter === item;
              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => setFilter(item)}
                  className={`rounded-[20px] px-3 py-1.5 text-xs font-extrabold italic whitespace-nowrap transition-colors ${
                    active
                      ? 'bg-gradient-to-r from-pink-500 via-purple-600 to-blue-600 text-white shadow-sm'
                      : 'border border-purple-300 bg-white text-purple-800 hover:bg-purple-50'
                  }`}
                >
                  {item}
                </button>
              );
            })}
          </div>

          <a
            href={shareUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-wave inline-flex items-center justify-center gap-1.5 rounded-[20px] bg-gradient-to-r from-emerald-500 via-green-600 to-teal-600 px-4 py-2 text-xs font-extrabold italic text-white shadow-sm hover:opacity-95 whitespace-nowrap shrink-0"
          >
            <MessageCircle className="h-4 w-4" />
            Share Toppers to WhatsApp
          </a>
        </div>

        {/* Scrollable Content */}
        <div className="portal-scroll flex-1 space-y-6 overflow-y-auto p-4 sm:p-6">
          {top10.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#CBD5E1] bg-white p-10 text-center text-sm font-semibold text-[#52635A]">
              No students found for {filter}.
            </div>
          ) : (
            <>
              {/* Top 3 Podium Showcase Cards */}
              <div className="grid gap-4 md:grid-cols-3">
                {top3.map((entry, idx) => {
                  const cfg = podiumConfigs[idx];
                  const Icon = cfg.Icon;
                  return (
                    <article
                      key={entry.uid}
                      className={`relative overflow-hidden rounded-3xl p-5 ${cfg.card}`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className={`text-xs font-black tracking-wide ${cfg.accentText}`}>
                          {idx === 0 ? '👑 ' : idx === 1 ? '🥈 ' : '🥉 '}
                          {cfg.badge}
                        </span>
                        <div
                          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl shadow-sm ${cfg.iconBg}`}
                        >
                          <Icon className="h-5 w-5" />
                        </div>
                      </div>

                      <div className="my-4 space-y-1">
                        <h3 className="heading-plain text-2xl font-black italic leading-tight text-white">
                          {entry.name}
                        </h3>
                        <p className="text-xs font-bold italic text-white/90">
                          Father: {entry.fatherName || '—'}
                        </p>
                        <p className={`text-xs font-extrabold italic ${cfg.accentText}`}>
                          {entry.classLabel} · {entry.sectionLabel} · Roll #{entry.rollNo}
                        </p>
                      </div>

                      <div className="space-y-2 border-t border-white/25 pt-3">
                        <div className="flex items-baseline justify-between gap-2">
                          <span className={`font-mono text-2xl font-black italic tabular-nums ${cfg.pctText}`}>
                            {entry.percentage.toFixed(2)}%
                          </span>
                          <span className="rounded-[20px] border border-white/60 bg-white/20 px-2.5 py-0.5 text-xs font-black italic text-white">
                            Grade {entry.grade}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-xs font-extrabold italic tabular-nums text-[#FFE082]">
                            Total Marks: {entry.obtained} / {entry.total}
                          </span>
                          {canEdit && (
                            <button
                              type="button"
                              onClick={() => openEditTopper(entry)}
                              className="btn-wave inline-flex items-center gap-1 rounded-[20px] border border-white bg-white/20 px-3 py-1 text-[11px] font-extrabold italic text-white shadow-xs hover:bg-white/30"
                            >
                              <Edit3 className="h-3 w-3" />
                              Edit
                            </button>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>

              {/* 4th to 10th Positions List */}
              {rest.length > 0 && (
                <section className="space-y-3">
                  <h3 className="heading-gradient text-lg sm:text-xl">
                    4th to 10th Position Holders
                  </h3>

                  {/* Desktop Table */}
                  <div className="hidden overflow-hidden rounded-2xl border border-purple-200 bg-white shadow-xs sm:block">
                    <div className="overflow-x-auto">
                      <table className="w-full border-collapse text-left text-sm">
                        <thead>
                          <tr className="border-b border-[#E2E8F0] bg-[#F1F5F9] text-xs font-extrabold text-[#334155]">
                            <th className="px-4 py-3">Position</th>
                            <th className="px-4 py-3">Name</th>
                            <th className="px-4 py-3">Father Name</th>
                            <th className="px-4 py-3">Class</th>
                            <th className="px-4 py-3 text-right">Marks</th>
                            <th className="px-4 py-3 text-right">Percentage</th>
                            <th className="px-4 py-3 text-center">Grade</th>
                            {canEdit && <th className="px-4 py-3 text-center">Action</th>}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#EEF2EF]">
                          {rest.map((entry, idx) => {
                            const rank = idx + 4;
                            return (
                              <tr key={entry.uid} className="hover:bg-[#F8FAF9]">
                                <td className="px-4 py-3 font-mono text-xs font-black text-purple-700">
                                  {formatOrdinal(rank)}
                                </td>
                                <td className="px-4 py-3 font-bold text-[#111C16]">
                                  {entry.name}
                                </td>
                                <td className="px-4 py-3 text-xs font-medium text-[#475569]">
                                  {entry.fatherName || '—'}
                                </td>
                                <td className="px-4 py-3 text-xs font-bold text-purple-700">
                                  {entry.classLabel} ({entry.sectionLabel})
                                </td>
                                <td className="px-4 py-3 text-right font-mono text-xs font-bold tabular-nums text-[#111C16]">
                                  {entry.obtained} / {entry.total}
                                </td>
                                <td className="px-4 py-3 text-right font-mono text-xs font-black tabular-nums text-purple-700">
                                  {entry.percentage.toFixed(2)}%
                                </td>
                                <td className="px-4 py-3 text-center">
                                  <span className="inline-block rounded-lg bg-[#F8FAF9] px-2.5 py-0.5 text-xs font-black text-purple-700">
                                    {entry.grade}
                                  </span>
                                </td>
                                {canEdit && (
                                  <td className="px-4 py-3 text-center">
                                    <button
                                      type="button"
                                      onClick={() => openEditTopper(entry)}
                                      className="btn-wave inline-flex items-center gap-1 rounded-lg border border-purple-200 bg-[#F8FAF9] px-2.5 py-1 text-xs font-extrabold text-purple-700 hover:bg-gradient-to-r from-pink-600 via-purple-600 to-blue-600 hover:text-white"
                                    >
                                      <Edit3 className="h-3 w-3" />
                                      Edit
                                    </button>
                                  </td>
                                )}
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Mobile Responsive Cards (Zero Overflow) */}
                  <div className="space-y-2.5 sm:hidden">
                    {rest.map((entry, idx) => {
                      const rank = idx + 4;
                      return (
                        <div
                          key={entry.uid}
                          className="rounded-2xl border border-purple-200 bg-white p-3.5 shadow-xs"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="text-[11px] font-black text-purple-700">
                                {formatOrdinal(rank)} Position
                              </div>
                              <div className="truncate text-sm font-extrabold text-[#111C16]">
                                {entry.name}
                              </div>
                              <div className="truncate text-xs font-medium text-[#52635A]">
                                Father: {entry.fatherName || '—'}
                              </div>
                              <div className="mt-0.5 text-[11px] font-bold text-purple-700">
                                {entry.classLabel} · {entry.sectionLabel} · Roll #{entry.rollNo}
                              </div>
                            </div>
                            <div className="shrink-0 text-right">
                              <div className="font-mono text-base font-black tabular-nums text-purple-700">
                                {entry.percentage.toFixed(2)}%
                              </div>
                              <div className="font-mono text-[11px] font-bold tabular-nums text-[#475569]">
                                {entry.obtained} / {entry.total}
                              </div>
                              <span className="mt-0.5 inline-block rounded-md bg-[#F8FAF9] px-2 py-0.5 text-[10px] font-black text-purple-700">
                                Grade {entry.grade}
                              </span>
                            </div>
                          </div>
                          {canEdit && (
                            <div className="mt-2.5 flex justify-end border-t border-[#EEF2EF] pt-2">
                              <button
                                type="button"
                                onClick={() => openEditTopper(entry)}
                                className="btn-wave inline-flex items-center gap-1 rounded-lg border border-purple-200 bg-[#F8FAF9] px-3 py-1 text-xs font-extrabold text-purple-700 hover:bg-gradient-to-r from-pink-600 via-purple-600 to-blue-600 hover:text-white"
                              >
                                <Edit3 className="h-3 w-3" />
                                Edit
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}
            </>
          )}
        </div>
      </div>

      {/* Teacher-Only Edit Topper Modal */}
      {canEdit && editingEntry && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 p-3 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-label="Edit Topper Details"
        >
          <div className="flex max-h-[90vh] w-full max-w-md flex-col overflow-hidden rounded-3xl border border-purple-200 bg-white shadow-md">
            <div className="h-2 w-full bg-gradient-to-r from-pink-500 via-purple-600 to-amber-500 shrink-0" />
            <div className="flex items-center justify-between border-b border-[#EEF2EF] px-5 py-3.5 shrink-0">
              <h3 className="heading-gradient text-lg">
                Edit Topper Record
              </h3>
              <button
                type="button"
                onClick={() => setEditingEntry(null)}
                aria-label="Close edit topper modal"
                className="rounded-lg p-1.5 text-[#52635A] hover:bg-[#F8FAF9]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form
              onSubmit={handleSaveTopper}
              className="portal-scroll flex-1 space-y-3.5 overflow-y-auto p-5"
            >
              <div>
                <label className="mb-1 block text-xs font-bold text-[#111C16]">
                  Student Name *
                </label>
                <input
                  type="text"
                  required
                  value={draftName}
                  onChange={(e) => setDraftName(e.target.value)}
                  className="h-10 w-full rounded-xl border border-[#CBD5E1] bg-[#F8FAF9] px-3 text-sm font-bold text-[#111C16] focus:border-purple-600 focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-[#111C16]">
                  Father Name
                </label>
                <input
                  type="text"
                  value={draftFather}
                  onChange={(e) => setDraftFather(e.target.value)}
                  className="h-10 w-full rounded-xl border border-[#CBD5E1] bg-[#F8FAF9] px-3 text-sm font-semibold text-[#111C16] focus:border-purple-600 focus:bg-white focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="mb-1 block text-xs font-bold text-[#111C16]">
                    Class
                  </label>
                  {editingEntry.source === 'school' ? (
                    <select
                      value={draftSchoolClass}
                      onChange={(e) => {
                        const nextCls = e.target.value as ResultClassLevel;
                        setDraftSchoolClass(nextCls);
                        const nextMax =
                          nextCls === '6th' || nextCls === '7th' || nextCls === '8th'
                            ? 2000
                            : 1000;
                        const pct = draftTotal > 0 ? draftObtained / draftTotal : 0;
                        setDraftTotal(nextMax);
                        setDraftObtained(Math.round(pct * nextMax));
                      }}
                      className="h-10 w-full rounded-xl border border-[#CBD5E1] bg-[#F8FAF9] px-2 text-xs font-bold focus:border-purple-600 focus:bg-white focus:outline-none"
                    >
                      {RESULT_CLASSES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <select
                      value={draftAcademyClass}
                      onChange={(e) =>
                        setDraftAcademyClass(e.target.value as AcademyClass)
                      }
                      className="h-10 w-full rounded-xl border border-[#CBD5E1] bg-[#F8FAF9] px-2 text-xs font-bold focus:border-purple-600 focus:bg-white focus:outline-none"
                    >
                      {ACADEMY_CLASSES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-[#111C16]">
                    Section
                  </label>
                  {editingEntry.source === 'school' ? (
                    <select
                      value={draftSchoolSection}
                      onChange={(e) =>
                        setDraftSchoolSection(e.target.value as ResultSection)
                      }
                      className="h-10 w-full rounded-xl border border-[#CBD5E1] bg-[#F8FAF9] px-2 text-xs font-bold focus:border-purple-600 focus:bg-white focus:outline-none"
                    >
                      {RESULT_SECTIONS.map((s) => (
                        <option key={s} value={s}>
                          Section {s}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <select
                      value={draftAcademySection}
                      onChange={(e) =>
                        setDraftAcademySection(e.target.value as AcademySection)
                      }
                      className="h-10 w-full rounded-xl border border-[#CBD5E1] bg-[#F8FAF9] px-2 text-xs font-bold focus:border-purple-600 focus:bg-white focus:outline-none"
                    >
                      {ACADEMY_SECTIONS.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-[#111C16]">
                    Roll No
                  </label>
                  <input
                    type="text"
                    value={draftRollNo}
                    onChange={(e) => setDraftRollNo(e.target.value)}
                    className="h-10 w-full rounded-xl border border-[#CBD5E1] bg-[#F8FAF9] px-2.5 font-mono text-xs font-bold focus:border-purple-600 focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="mb-1 block text-xs font-bold text-[#111C16]">
                    Obtained Marks
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={draftTotal}
                    value={draftObtained}
                    onChange={(e) => handleObtainedChange(e.target.value)}
                    className="h-10 w-full rounded-xl border border-[#CBD5E1] bg-[#F8FAF9] px-3 font-mono text-sm font-black text-purple-700 focus:border-purple-600 focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-[#111C16]">
                    Total Marks
                  </label>
                  <input
                    type="number"
                    min={100}
                    value={draftTotal}
                    onChange={(e) => handleTotalChange(e.target.value)}
                    disabled={editingEntry.source === 'school'}
                    className="h-10 w-full rounded-xl border border-[#CBD5E1] bg-[#F8FAF9] px-3 font-mono text-sm font-bold text-[#334155] disabled:opacity-65 focus:border-purple-600 focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="mb-1 block text-xs font-bold text-[#111C16]">
                    Percentage (%)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min={0}
                    max={100}
                    value={draftPercentage}
                    onChange={(e) => handlePercentageChange(e.target.value)}
                    className="h-10 w-full rounded-xl border border-[#CBD5E1] bg-[#F8FAF9] px-3 font-mono text-sm font-black text-purple-700 focus:border-purple-600 focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-[#111C16]">
                    Grade
                  </label>
                  <select
                    value={draftGrade}
                    onChange={(e) => handleGradeChange(e.target.value)}
                    className="h-10 w-full rounded-xl border border-[#CBD5E1] bg-[#F8FAF9] px-3 text-sm font-black text-purple-700 focus:border-purple-600 focus:bg-white focus:outline-none"
                  >
                    {GRADE_OPTIONS.map((g) => (
                      <option key={g} value={g}>
                        Grade {g}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <p className="rounded-xl border border-[#EAB308]/50 bg-gradient-to-br from-[#FEF9C3] via-[#FDE68A] to-[#FEF3C7]/70 px-3 py-2 text-[11px] font-semibold text-purple-700">
                Saving updates the real student record — changes show immediately on both Teacher and Student pages.
              </p>

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setEditingEntry(null)}
                  className="inline-flex h-10 flex-1 items-center justify-center rounded-xl border border-[#CBD5E1] bg-white text-xs font-bold text-[#334155] hover:bg-[#F2F6F3]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn-wave inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-pink-600 via-purple-600 to-blue-600 text-xs font-extrabold text-white shadow-sm"
                >
                  <Save className="h-4 w-4" />
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
