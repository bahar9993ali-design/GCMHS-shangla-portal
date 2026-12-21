import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  ExternalLink,
  MessageCircle,
  Search,
  Send,
  X,
} from 'lucide-react';
import type { ClassLevel, SectionLetter } from '../../shared/types';
import {
  buildWhatsAppSendUrl,
  computeStudentBreakdown,
  formatReadableDatePK,
  formatSectionAllResultsWhatsApp,
  formatSectionCompactResultsWhatsApp,
  formatSingleStudentResultWhatsApp,
  getSectionCollection,
  isSemesterClass,
  parseBulkWhatsAppNumbers,
  saveSectionCollection,
  subscribeSchoolPortal,
  updateStudentRowInfo,
  type PortalStudentRecord,
  type ResultBroadcastTerm,
} from '../utils/schoolPortalStore';
import { formatPhoneDisplay } from '../utils/whatsapp';
import { WhatsAppCollectionBar } from './WhatsAppCollectionBar';

interface SectionResultsWhatsAppModalProps {
  classLevel: ClassLevel;
  section: SectionLetter;
  teacherName?: string;
  dateKey: string;
  students: PortalStudentRecord[];
  onClose: () => void;
}

export function SectionResultsWhatsAppModal({
  classLevel,
  section,
  teacherName,
  dateKey,
  students,
  onClose,
}: SectionResultsWhatsAppModalProps) {
  const hasSem = isSemesterClass(classLevel);
  const [term, setTerm] = useState<ResultBroadcastTerm>(hasSem ? 'sem1' : 'combined');
  const [copiedFull, setCopiedFull] = useState(false);
  const [copiedCompact, setCopiedCompact] = useState(false);
  const [showSingleOptional, setShowSingleOptional] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [extraNumbers, setExtraNumbers] = useState<string[]>(() =>
    getSectionCollection(classLevel, section),
  );

  useEffect(() => {
    return subscribeSchoolPortal(() => {
      setExtraNumbers(getSectionCollection(classLevel, section));
    });
  }, [classLevel, section]);

  const compactAllSheet = useMemo(
    () =>
      formatSectionCompactResultsWhatsApp({
        classLevel,
        section,
        students,
        teacherName,
        dateKey,
        term,
      }),
    [classLevel, section, students, teacherName, dateKey, term],
  );

  const detailedFullSheet = useMemo(
    () =>
      formatSectionAllResultsWhatsApp({
        classLevel,
        section,
        students,
        teacherName,
        dateKey,
        term,
      }),
    [classLevel, section, students, teacherName, dateKey, term],
  );

  const sem1Url = useMemo(
    () =>
      `https://wa.me/?text=${encodeURIComponent(
        formatSectionCompactResultsWhatsApp({
          classLevel,
          section,
          students,
          teacherName,
          dateKey,
          term: 'sem1',
        }),
      )}`,
    [classLevel, section, students, teacherName, dateKey],
  );

  const sem2Url = useMemo(
    () =>
      `https://wa.me/?text=${encodeURIComponent(
        formatSectionCompactResultsWhatsApp({
          classLevel,
          section,
          students,
          teacherName,
          dateKey,
          term: 'sem2',
        }),
      )}`,
    [classLevel, section, students, teacherName, dateKey],
  );

  const halfPoint = Math.ceil(students.length / 2);
  const part1Sheet = useMemo(
    () =>
      formatSectionCompactResultsWhatsApp({
        classLevel,
        section,
        students,
        teacherName,
        dateKey,
        term,
        startIndex: 0,
        endIndex: halfPoint,
        partLabel: `Part 1: #1-${halfPoint}`,
      }),
    [classLevel, section, students, teacherName, dateKey, term, halfPoint],
  );
  const part2Sheet = useMemo(
    () =>
      formatSectionCompactResultsWhatsApp({
        classLevel,
        section,
        students,
        teacherName,
        dateKey,
        term,
        startIndex: halfPoint,
        endIndex: students.length,
        partLabel: `Part 2: #${halfPoint + 1}-${students.length}`,
      }),
    [classLevel, section, students, teacherName, dateKey, term, halfPoint],
  );

  const oneClickAllUrl = `https://wa.me/?text=${encodeURIComponent(compactAllSheet)}`;
  const part1Url = `https://wa.me/?text=${encodeURIComponent(part1Sheet)}`;
  const part2Url = `https://wa.me/?text=${encodeURIComponent(part2Sheet)}`;

  const passCount = useMemo(
    () =>
      students.filter((s) => {
        const br = computeStudentBreakdown(s);
        if (hasSem && term === 'sem1' && br.sem1) return br.sem1.passed;
        if (hasSem && term === 'sem2' && br.sem2) return br.sem2.passed;
        return br.combined.passed;
      }).length,
    [students, hasSem, term],
  );

  const collectionContacts = useMemo(() => {
    const list: Array<{ name: string; phone: string }> = students.map((st) => ({
      name: `GCMHS ${classLevel}${section} - #${String(st.rollNo).padStart(3, '0')} ${st.name}`,
      phone: st.parentWhatsapp,
    }));
    extraNumbers.forEach((phone, idx) => {
      list.push({ name: `GCMHS ${classLevel}${section} - Contact ${idx + 1}`, phone });
    });
    return list;
  }, [students, extraNumbers, classLevel, section]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return students.slice(0, 30);
    return students
      .filter(
        (s) =>
          s.name.toLowerCase().includes(q) ||
          s.fatherName.toLowerCase().includes(q) ||
          String(s.rollNo).includes(q),
      )
      .slice(0, 30);
  }, [students, searchQuery]);

  const handleCopyFull = async () => {
    try {
      await navigator.clipboard.writeText(detailedFullSheet);
      setCopiedFull(true);
      setTimeout(() => setCopiedFull(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleCopyCompact = async () => {
    try {
      await navigator.clipboard.writeText(compactAllSheet);
      setCopiedCompact(true);
      setTimeout(() => setCopiedCompact(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleBulkAddSectionNumbers = (rawText: string) => {
    const added = parseBulkWhatsAppNumbers(rawText);
    const merged = Array.from(new Set([...extraNumbers, ...added]));
    saveSectionCollection(classLevel, section, merged);
    setExtraNumbers(merged);
  };

  const handleRemoveSectionPhone = (phone: string) => {
    const digits = phone.replace(/\D/g, '');
    const next = extraNumbers.filter((p) => p.replace(/\D/g, '') !== digits);
    saveSectionCollection(classLevel, section, next);
    setExtraNumbers(next);
  };

  const handleSavePhone = (student: PortalStudentRecord, rawPhone: string) => {
    updateStudentRowInfo({
      student,
      name: student.name,
      fatherName: student.fatherName,
      parentWhatsapp: rawPhone,
    });
  };

  const termDisplayLabel =
    hasSem && term === 'sem1'
      ? '1st Semester'
      : hasSem && term === 'sem2'
        ? '2nd Semester'
        : hasSem
          ? 'Combined (1st & 2nd)'
          : 'All Subjects';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1710]/65 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="sec-res-wa-title"
    >
      <div className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[#C0DFCE] bg-white shadow-2xl">
        <div className="h-2 w-full bg-gradient-to-r from-[#16A34A] via-[#0D5C3A] to-[#C9A23F]" />

        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#EEF2EF] bg-[#ECFDF3] px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#16A34A] text-white">
              <MessageCircle className="h-5 w-5" />
            </div>
            <div>
              <h3 id="sec-res-wa-title" className="font-display text-base font-bold text-[#14532D]">
                One-Click ALL Results — Class {classLevel} (Section {section})
              </h3>
              <p className="text-xs text-[#166534]">
                Date: {formatReadableDatePK(dateKey)} · {students.length} Students ({passCount} Pass /{' '}
                {students.length - passCount} Fail) · {termDisplayLabel}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-[#166534] hover:bg-white/80"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Semester Tabs (6th-8th) + Primary One-Click Actions */}
        <div className="space-y-3 border-b border-[#EEF2EF] bg-[#F0FDF4] px-6 py-4">
          {hasSem && (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex rounded-lg border border-[#C0DFCE] bg-white p-1">
                {(
                  [
                    { id: 'sem1', label: '1st Semester' },
                    { id: 'sem2', label: '2nd Semester' },
                    { id: 'combined', label: 'Combined (1st + 2nd)' },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTerm(t.id)}
                    className={`btn-wave rounded-md px-3 py-1.5 text-xs font-bold ${
                      term === t.id
                        ? 'bg-[#0D5C3A] text-white'
                        : 'text-[#52635A] hover:bg-[#ECF7F1]'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1.5">
                <a
                  href={sem1Url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-wave inline-flex items-center gap-1 rounded-lg bg-[#0B4F8C] px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-[#083A68]"
                >
                  <Send className="h-3 w-3" />
                  1st Sem ALL
                </a>
                <a
                  href={sem2Url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-wave inline-flex items-center gap-1 rounded-lg bg-[#5C2233] px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-[#441825]"
                >
                  <Send className="h-3 w-3" />
                  2nd Sem ALL
                </a>
              </div>
            </div>
          )}

          <a
            href={oneClickAllUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => {
              void handleCopyCompact();
            }}
            className="btn-wave flex w-full items-center justify-center gap-2.5 rounded-xl bg-[#16A34A] px-5 py-3.5 text-sm font-bold text-white shadow-md hover:bg-[#15803D] sm:text-base"
          >
            <Send className="h-5 w-5" />
            <span>
              Send ALL {students.length} Students {termDisplayLabel} Results (One Click)
            </span>
            <ExternalLink className="h-4 w-4" />
          </a>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleCopyFull}
                className="btn-wave inline-flex items-center gap-1.5 rounded-lg border border-[#86EFAC] bg-white px-3 py-1.5 font-semibold text-[#166534] hover:bg-[#DCFCE7]"
              >
                {copiedFull ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copiedFull ? 'Full Sheet Copied!' : 'Copy Full Detailed Sheet'}
              </button>
              <button
                type="button"
                onClick={handleCopyCompact}
                className="btn-wave inline-flex items-center gap-1.5 rounded-lg border border-[#86EFAC] bg-white px-3 py-1.5 font-semibold text-[#166534] hover:bg-[#DCFCE7]"
              >
                {copiedCompact ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copiedCompact ? 'Copied!' : 'Copy One-Click Text'}
              </button>
            </div>

            {students.length > 55 && (
              <div className="flex flex-wrap items-center gap-1.5">
                <a
                  href={part1Url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-wave inline-flex items-center gap-1 rounded-lg bg-[#0D5C3A] px-2.5 py-1.5 font-semibold text-white hover:bg-[#09432A]"
                >
                  Part 1 (1–{halfPoint})
                  <ExternalLink className="h-3 w-3" />
                </a>
                <a
                  href={part2Url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-wave inline-flex items-center gap-1 rounded-lg bg-[#0D5C3A] px-2.5 py-1.5 font-semibold text-white hover:bg-[#09432A]"
                >
                  Part 2 ({halfPoint + 1}–{students.length})
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            )}
          </div>
        </div>

        {/* Body: Number Collection + Live Preview */}
        <div className="portal-scroll flex-1 space-y-4 overflow-y-auto px-6 py-4">
          <WhatsAppCollectionBar
            title={`Class ${classLevel}-${section} WhatsApp Number Collection`}
            vcfFilename={`GCMHS-${classLevel}-${section}-Parents.vcf`}
            contacts={collectionContacts}
            onBulkAdd={handleBulkAddSectionNumbers}
            onRemovePhone={extraNumbers.length > 0 ? handleRemoveSectionPhone : undefined}
          />

          <div>
            <div className="mb-1.5 flex items-center justify-between text-xs font-bold text-[#14532D]">
              <span>Message Preview ({termDisplayLabel} — All {students.length} Students)</span>
              <span className="font-mono text-[11px] font-medium text-[#52635A]">
                {compactAllSheet.length} chars
              </span>
            </div>
            <pre className="portal-scroll max-h-56 overflow-y-auto whitespace-pre-wrap rounded-xl border border-[#DCE4DF] bg-[#F8FAF9] p-4 font-mono text-[11px] leading-relaxed text-[#111C16]">
              {compactAllSheet}
            </pre>
          </div>

          {/* Optional Collapsed Individual Lookup */}
          <div className="overflow-hidden rounded-xl border border-[#DCE4DF] bg-white">
            <button
              type="button"
              onClick={() => setShowSingleOptional((v) => !v)}
              className="flex w-full items-center justify-between bg-[#FAFCFB] px-4 py-2.5 text-left text-xs font-semibold text-[#52635A] hover:bg-[#F4F7F5]"
            >
              <span>Optional: Send to a single student instead</span>
              {showSingleOptional ? (
                <ChevronUp className="h-4 w-4" />
              ) : (
                <ChevronDown className="h-4 w-4" />
              )}
            </button>

            {showSingleOptional && (
              <div className="border-t border-[#EEF2EF]">
                <div className="border-b border-[#EEF2EF] px-4 py-2.5">
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#7A8C82]" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search student name or roll no..."
                      className="h-8 w-full rounded-lg border border-[#DCE4DF] bg-[#F8FAF9] pl-8 pr-3 text-xs focus:border-[#0D5C3A] focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>
                <div className="portal-scroll max-h-48 divide-y divide-[#EEF2EF] overflow-y-auto px-4">
                  {filtered.map((st) => {
                    const br = computeStudentBreakdown(st);
                    const singleMsg = formatSingleStudentResultWhatsApp({
                      student: st,
                      teacherName,
                      dateKey,
                    });
                    return (
                      <div
                        key={st.id}
                        className="flex flex-wrap items-center justify-between gap-2 py-2.5"
                      >
                        <div className="min-w-0">
                          <div className="truncate text-xs font-bold text-[#111C16]">
                            #{String(st.rollNo).padStart(3, '0')} {st.name}
                          </div>
                          <div className="text-[11px] text-[#52635A]">
                            {br.combined.percentage.toFixed(1)}% ({br.combined.grade} ·{' '}
                            {br.combined.statusLabel})
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <input
                            type="text"
                            defaultValue={formatPhoneDisplay(st.parentWhatsapp) || st.parentWhatsapp}
                            onBlur={(e) => handleSavePhone(st, e.target.value)}
                            className="h-7 w-32 rounded border border-[#DCE4DF] px-2 font-mono text-[11px] focus:border-[#0D5C3A] focus:outline-none"
                          />
                          <a
                            href={buildWhatsAppSendUrl(st.parentWhatsapp, singleMsg)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn-wave inline-flex items-center gap-1 rounded bg-[#16A34A] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-[#15803D]"
                          >
                            <MessageCircle className="h-3 w-3" />
                            WhatsApp
                          </a>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center justify-end border-t border-[#EEF2EF] bg-[#FAFCFB] px-6 py-3">
          <button
            type="button"
            onClick={onClose}
            className="btn-wave rounded-lg border border-[#DCE4DF] bg-white px-4 py-2 text-xs font-semibold text-[#111C16] hover:bg-[#F4F7F5]"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
