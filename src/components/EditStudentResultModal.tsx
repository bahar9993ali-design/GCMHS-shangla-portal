import { useMemo, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  GraduationCap,
  MessageCircle,
  Save,
  Trophy,
  X,
  XCircle,
} from 'lucide-react';
import {
  isValidMarks,
  isValidPhoneInput,
  isValidStudentName,
} from '../utils/backupStore';
import {
  buildWhatsAppShareUrl,
  computeSummary,
  formatStudentCardWhatsAppMessage,
  getDefaultSubjectNames,
  isSemesterClass,
  type StudentCardRecord,
  type SubjectScore,
} from '../utils/finalResultsStore';

interface EditStudentResultModalProps {
  student: StudentCardRecord;
  teacherName: string;
  teacherPhone?: string;
  onSave: (updated: StudentCardRecord) => void;
  onClose: () => void;
}

export function EditStudentResultModal({
  student,
  teacherName,
  teacherPhone,
  onSave,
  onClose,
}: EditStudentResultModalProps) {
  const hasSem = isSemesterClass(student.classLevel);
  const defaultNames = getDefaultSubjectNames(student.classLevel);

  const [name, setName] = useState(student.name);
  const [fatherName, setFatherName] = useState(student.fatherName);
  const [parentWhatsapp, setParentWhatsapp] = useState(student.parentWhatsapp || '');
  const [sem1, setSem1] = useState<SubjectScore[]>(() =>
    student.sem1.map((s) => ({ ...s })),
  );
  const [sem2, setSem2] = useState<SubjectScore[]>(() =>
    student.sem2.map((s) => ({ ...s })),
  );
  const [formError, setFormError] = useState('');

  const sem1Summary = useMemo(() => computeSummary(sem1), [sem1]);
  const sem2Summary = useMemo(() => computeSummary(sem2), [sem2]);
  const combineSummary = useMemo(
    () => (hasSem ? computeSummary([...sem1, ...sem2]) : sem1Summary),
    [hasSem, sem1, sem2, sem1Summary],
  );

  const updateRow = (
    semester: 'sem1' | 'sem2',
    index: number,
    patch: Partial<SubjectScore>,
  ) => {
    setFormError('');
    const updater = (prev: SubjectScore[]) =>
      prev.map((item, i) => (i === index ? { ...item, ...patch, total: 100 } : item));
    if (semester === 'sem1') setSem1(updater);
    else setSem2(updater);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValidStudentName(name)) {
      setFormError('Please sahi likhein — enter a valid Student Name (2–80 characters).');
      return;
    }
    if (!isValidPhoneInput(parentWhatsapp)) {
      setFormError('Please sahi likhein — enter a valid Parent WhatsApp number (10–15 digits).');
      return;
    }
    const invalidSem1 = sem1.some((s) => !isValidMarks(s.obtained, 100));
    const invalidSem2 = hasSem && sem2.some((s) => !isValidMarks(s.obtained, 100));
    if (invalidSem1 || invalidSem2) {
      setFormError('Please sahi likhein — marks must be a valid number between 0 and 100.');
      return;
    }
    setFormError('');
    onSave({
      ...student,
      name: name.trim(),
      fatherName: fatherName.trim(),
      parentWhatsapp: parentWhatsapp.trim(),
      sem1: sem1.map((s) => ({ ...s, obtained: Math.round(Number(s.obtained) || 0), total: 100 })),
      sem2: sem2.map((s) => ({ ...s, obtained: Math.round(Number(s.obtained) || 0), total: 100 })),
    });
  };

  const previewWhatsappUrl = buildWhatsAppShareUrl(
    formatStudentCardWhatsAppMessage({
      student: {
        ...student,
        name: name.trim() || student.name,
        fatherName: fatherName.trim(),
        parentWhatsapp,
        sem1,
        sem2,
      },
      teacherName,
      teacherPhone,
    }),
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#091811]/65 p-3 sm:p-5 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-student-modal-title"
    >
      <form
        onSubmit={handleSubmit}
        className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[#C9D7CF] bg-white shadow-2xl"
      >
        {/* Top Banner */}
        <div className="flex items-center justify-between border-b border-[#E3EAE6] bg-[#0D5C3A] px-5 py-4 text-white">
          <div className="min-w-0">
            <h2
              id="edit-student-modal-title"
              className="heading-gradient-light text-lg tracking-tight truncate"
            >
              Edit Student &amp; 10 Subjects — Roll #{String(student.rollNo).padStart(2, '0')}
            </h2>
            <p className="text-xs text-[#CDE7DA]">
              Class {student.classLevel} {student.section} · Total = 100 each · Percentage auto-calculates
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close editor"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-white/90 hover:bg-white/15"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="portal-scroll flex-1 space-y-5 overflow-y-auto p-5">
          {formError && (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-extrabold text-rose-700"
            >
              {formError}
            </div>
          )}
          {/* Student Details */}
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#183024]">
                Student Name
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="h-10 w-full rounded-lg border border-[#CED9D2] bg-white px-3 text-sm font-semibold text-[#111C16] focus:border-[#0D5C3A] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#183024]">
                Father Name
              </label>
              <input
                type="text"
                value={fatherName}
                onChange={(e) => setFatherName(e.target.value)}
                className="h-10 w-full rounded-lg border border-[#CED9D2] bg-white px-3 text-sm text-[#111C16] focus:border-[#0D5C3A] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#183024]">
                Parent WhatsApp
              </label>
              <input
                type="text"
                value={parentWhatsapp}
                onChange={(e) => setParentWhatsapp(e.target.value)}
                placeholder="03XX-XXXXXXX"
                className="h-10 w-full rounded-lg border border-[#CED9D2] bg-white px-3 font-mono text-sm text-[#111C16] focus:border-[#0D5C3A] focus:outline-none"
              />
            </div>
          </div>

          {/* 1st Semester (or Annual for 9th/10th) — Halka Neela */}
          <section className="space-y-3 rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-bold text-[#1E3A8A]">
                <BookOpen className="h-4 w-4 text-[#2563EB]" />
                <span>
                  {hasSem ? '1st Semester (10 Subjects)' : '10 Subjects Marks'}
                </span>
              </div>
              <span className="font-mono text-xs font-bold tabular-nums text-[#1E40AF]">
                Total: {sem1Summary.obtained}/{sem1Summary.total} = {sem1Summary.percentage.toFixed(1)}%
              </span>
            </div>

            <div className="grid gap-2 sm:grid-cols-2">
              {sem1.map((sub, idx) => (
                <div
                  key={sub.id}
                  className="flex items-center gap-2 rounded-lg border border-[#BFDBFE] bg-white p-1.5"
                >
                  <span className="w-5 shrink-0 text-right font-mono text-xs font-semibold text-[#3B82F6]">
                    {idx + 1}.
                  </span>
                  <input
                    type="text"
                    value={sub.name}
                    onChange={(e) => updateRow('sem1', idx, { name: e.target.value })}
                    placeholder={defaultNames[idx]}
                    aria-label={`Subject ${idx + 1} Name`}
                    className="h-8 min-w-0 flex-1 rounded px-1.5 text-sm font-medium text-[#111C16] focus:bg-[#EFF6FF] focus:outline-none"
                  />
                  <div className="flex shrink-0 items-center gap-1">
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={sub.obtained}
                      onFocus={(e) => e.target.select()}
                      onChange={(e) => {
                        const val = e.target.value === '' ? 0 : Number(e.target.value);
                        const clamped = Number.isFinite(val)
                          ? Math.max(0, Math.min(100, val))
                          : 0;
                        updateRow('sem1', idx, { obtained: clamped });
                      }}
                      aria-label={`${sub.name} Marks`}
                      className="h-8 w-14 rounded-md border border-[#93C5FD] bg-[#F8FAFC] text-center font-mono text-sm font-bold tabular-nums text-[#1E3A8A] focus:border-[#2563EB] focus:bg-white focus:outline-none"
                    />
                    <span className="font-mono text-xs text-[#64748B]">/100</span>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* 2nd Semester — Halka Sabz (6th, 7th, 8th) */}
          {hasSem && (
            <section className="space-y-3 rounded-xl border border-[#A7F3D0] bg-[#ECFDF5] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-bold text-[#064E3B]">
                  <GraduationCap className="h-4 w-4 text-[#059669]" />
                  <span>2nd Semester (10 Subjects)</span>
                </div>
                <span className="font-mono text-xs font-bold tabular-nums text-[#047857]">
                  Total: {sem2Summary.obtained}/{sem2Summary.total} = {sem2Summary.percentage.toFixed(1)}%
                </span>
              </div>

              <div className="grid gap-2 sm:grid-cols-2">
                {sem2.map((sub, idx) => (
                  <div
                    key={sub.id}
                    className="flex items-center gap-2 rounded-lg border border-[#A7F3D0] bg-white p-1.5"
                  >
                    <span className="w-5 shrink-0 text-right font-mono text-xs font-semibold text-[#10B981]">
                      {idx + 1}.
                    </span>
                    <input
                      type="text"
                      value={sub.name}
                      onChange={(e) => updateRow('sem2', idx, { name: e.target.value })}
                      placeholder={defaultNames[idx]}
                      aria-label={`2nd Semester Subject ${idx + 1} Name`}
                      className="h-8 min-w-0 flex-1 rounded px-1.5 text-sm font-medium text-[#111C16] focus:bg-[#ECFDF5] focus:outline-none"
                    />
                    <div className="flex shrink-0 items-center gap-1">
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={sub.obtained}
                        onFocus={(e) => e.target.select()}
                        onChange={(e) => {
                          const val = e.target.value === '' ? 0 : Number(e.target.value);
                          const clamped = Number.isFinite(val)
                            ? Math.max(0, Math.min(100, val))
                            : 0;
                          updateRow('sem2', idx, { obtained: clamped });
                        }}
                        aria-label={`2nd Semester ${sub.name} Marks`}
                        className="h-8 w-14 rounded-md border border-[#6EE7B7] bg-[#F8FAFC] text-center font-mono text-sm font-bold tabular-nums text-[#064E3B] focus:border-[#059669] focus:bg-white focus:outline-none"
                      />
                      <span className="font-mono text-xs text-[#64748B]">/100</span>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Combine Result Summary — Golden / Peela BOLD */}
          <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#EAB308] bg-gradient-to-r from-[#FEF9C3] via-[#FEF08A] to-[#FDE68A] px-5 py-4 text-[#713F12]">
            <div className="flex items-center gap-2.5">
              <Trophy className="h-5 w-5 text-[#A16207]" />
              <div>
                <div className="text-xs font-bold tracking-wide text-[#854D0E]">
                  {hasSem ? 'Combine Result' : 'Total Result'}
                </div>
                <div className="font-mono text-lg font-extrabold tabular-nums text-[#422006]">
                  {combineSummary.obtained}/{combineSummary.total} = {combineSummary.percentage.toFixed(1)}%
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3 text-sm font-extrabold">
              <span className="text-[#713F12]">Grade {combineSummary.grade}</span>
              <span aria-hidden="true" className="text-[#CA8A04]">·</span>
              <span
                className={`inline-flex items-center gap-1 ${
                  combineSummary.passed ? 'text-[#14532D]' : 'text-[#991B1B]'
                }`}
              >
                {combineSummary.passed ? (
                  <CheckCircle2 className="h-4 w-4" />
                ) : (
                  <XCircle className="h-4 w-4" />
                )}
                {combineSummary.statusLabel}
              </span>
            </div>
          </section>
        </div>

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E3EAE6] bg-[#F8FAF9] px-5 py-3.5">
          <a
            href={previewWhatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-wave inline-flex items-center gap-2 rounded-lg bg-[#25D366] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#1EB858] whitespace-nowrap"
          >
            <MessageCircle className="h-4 w-4" />
            Share on WhatsApp
          </a>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="btn-wave rounded-lg border border-[#CED9D2] bg-white px-4 py-2.5 text-xs font-semibold text-[#183024] hover:bg-[#EEF2EF] whitespace-nowrap"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn-wave inline-flex items-center gap-1.5 rounded-lg bg-[#0D5C3A] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#09432A] whitespace-nowrap"
            >
              <Save className="h-4 w-4" />
              Save Changes
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
