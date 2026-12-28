import { useMemo, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  GraduationCap,
  Loader2,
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
  const [saving, setSaving] = useState(false);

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
    if (saving) return;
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
    setSaving(true);
    setTimeout(() => {
      onSave({
        ...student,
        name: name.trim(),
        fatherName: fatherName.trim(),
        parentWhatsapp: parentWhatsapp.trim(),
        sem1: sem1.map((s) => ({ ...s, obtained: Math.round(Number(s.obtained) || 0), total: 100 })),
        sem2: sem2.map((s) => ({ ...s, obtained: Math.round(Number(s.obtained) || 0), total: 100 })),
      });
      setSaving(false);
    }, 150);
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
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 p-2 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-student-modal-title"
    >
      <form
        onSubmit={handleSubmit}
        className="gcmhs-fade-in flex max-h-[92dvh] w-full max-w-3xl flex-col overflow-hidden rounded-[12px] border border-[#E5E7EB] bg-white shadow-2xl"
      >
        {/* Header — Deep Green #0F5132 + Gold bottom rule */}
        <div className="flex shrink-0 items-center justify-between gap-4 border-b-2 border-[#B9975B] bg-[#0F5132] px-6 py-4 text-white">
          <div className="min-w-0 text-left">
            <h2
              id="edit-student-modal-title"
              className="truncate text-lg font-bold text-white"
            >
              Edit Marks — Roll #{String(student.rollNo).padStart(2, '0')}
            </h2>
            <p className="text-xs text-[#E5E7EB]">
              Class {student.classLevel} {student.section} · Max 100 per subject
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close editor"
            className="btn-wave flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-white hover:bg-white/15"
          >
            <X className="h-6 w-6" strokeWidth={1.75} />
          </button>
        </div>

        {/* Scrollable Content — flattened without nested bordered cards */}
        <div className="portal-scroll flex-1 space-y-6 overflow-y-auto px-6 py-6 text-left">
          {formError && (
            <div
              role="alert"
              className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-semibold text-[#991B1B]"
            >
              {formError}
            </div>
          )}

          {/* Student Details */}
          <div className="grid gap-4 border-b border-[#E5E7EB] pb-6 sm:grid-cols-3">
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-[#111827]">
                Student Name
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="h-10 w-full rounded-lg border border-[#D1D5DB] bg-[#F3F4F6] px-3 text-sm font-semibold text-[#111827] focus:border-[#0F5132] focus:bg-white focus:outline-none"
              />
            </div>
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-[#111827]">
                Father Name
              </label>
              <input
                type="text"
                value={fatherName}
                onChange={(e) => setFatherName(e.target.value)}
                className="h-10 w-full rounded-lg border border-[#D1D5DB] bg-[#F3F4F6] px-3 text-sm text-[#111827] focus:border-[#0F5132] focus:bg-white focus:outline-none"
              />
            </div>
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-[#111827]">
                Parent WhatsApp
              </label>
              <input
                type="text"
                value={parentWhatsapp}
                onChange={(e) => setParentWhatsapp(e.target.value)}
                placeholder="03XX-XXXXXXX"
                className="h-10 w-full rounded-lg border border-[#D1D5DB] bg-[#F3F4F6] px-3 font-mono text-sm text-[#111827] focus:border-[#0F5132] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          {/* 1st Semester — space + hairline divider instead of nested card boxes */}
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5E7EB] pb-2">
              <div className="flex items-center gap-2 text-sm font-bold text-[#0F5132]">
                <BookOpen className="h-6 w-6 text-[#0F5132]" strokeWidth={1.75} />
                <span>{hasSem ? '1st Semester' : 'Subject Marks'}</span>
              </div>
              <span className="font-mono text-xs font-semibold tabular-nums text-[#6B7280]">
                {sem1Summary.obtained}/{sem1Summary.total} · {sem1Summary.percentage.toFixed(1)}%
              </span>
            </div>

            <div className="grid gap-x-6 gap-y-2 sm:grid-cols-2">
              {sem1.map((sub, idx) => (
                <div
                  key={sub.id}
                  className="flex items-center gap-2 border-b border-[#E5E7EB] py-2"
                >
                  <span className="w-5 shrink-0 font-mono text-xs text-[#6B7280]">
                    {idx + 1}.
                  </span>
                  <input
                    type="text"
                    value={sub.name}
                    onChange={(e) => updateRow('sem1', idx, { name: e.target.value })}
                    placeholder={defaultNames[idx]}
                    aria-label={`Subject ${idx + 1} Name`}
                    className="h-9 min-w-0 flex-1 rounded bg-transparent px-2 text-sm font-medium text-[#111827] focus:bg-[#F3F4F6] focus:outline-none"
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
                      className="h-9 w-14 rounded-lg border border-[#D1D5DB] bg-[#F3F4F6] text-center font-mono text-sm font-bold tabular-nums text-[#0F5132] focus:border-[#0F5132] focus:bg-white focus:outline-none"
                    />
                    <span className="font-mono text-xs text-[#6B7280]">/100</span>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* 2nd Semester */}
          {hasSem && (
            <section className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5E7EB] pb-2">
                <div className="flex items-center gap-2 text-sm font-bold text-[#0F5132]">
                  <GraduationCap className="h-6 w-6 text-[#B9975B]" strokeWidth={1.75} />
                  <span>2nd Semester</span>
                </div>
                <span className="font-mono text-xs font-semibold tabular-nums text-[#6B7280]">
                  {sem2Summary.obtained}/{sem2Summary.total} · {sem2Summary.percentage.toFixed(1)}%
                </span>
              </div>

              <div className="grid gap-x-6 gap-y-2 sm:grid-cols-2">
                {sem2.map((sub, idx) => (
                  <div
                    key={sub.id}
                    className="flex items-center gap-2 border-b border-[#E5E7EB] py-2"
                  >
                    <span className="w-5 shrink-0 font-mono text-xs text-[#6B7280]">
                      {idx + 1}.
                    </span>
                    <input
                      type="text"
                      value={sub.name}
                      onChange={(e) => updateRow('sem2', idx, { name: e.target.value })}
                      placeholder={defaultNames[idx]}
                      aria-label={`2nd Semester Subject ${idx + 1} Name`}
                      className="h-9 min-w-0 flex-1 rounded bg-transparent px-2 text-sm font-medium text-[#111827] focus:bg-[#F3F4F6] focus:outline-none"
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
                        className="h-9 w-14 rounded-lg border border-[#D1D5DB] bg-[#F3F4F6] text-center font-mono text-sm font-bold tabular-nums text-[#0F5132] focus:border-[#0F5132] focus:bg-white focus:outline-none"
                      />
                      <span className="font-mono text-xs text-[#6B7280]">/100</span>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Combined Summary Strip — Deep Green + Gold accent */}
          <section className="flex flex-wrap items-center justify-between gap-4 rounded-[12px] border border-[#B9975B] bg-[#F7F2E7] px-4 py-4">
            <div className="flex items-center gap-4">
              <Trophy className="h-6 w-6 text-[#B9975B]" strokeWidth={1.75} />
              <div>
                <div className="text-xs font-semibold text-[#6B7280]">
                  {hasSem ? 'Combined Result' : 'Total Result'}
                </div>
                <div className="font-mono text-lg font-bold tabular-nums text-[#0F5132]">
                  {combineSummary.obtained}/{combineSummary.total} · {combineSummary.percentage.toFixed(1)}%
                </div>
              </div>
            </div>

            <div className="flex items-center gap-4 text-sm font-bold">
              <span className="text-[#111827]">Grade {combineSummary.grade}</span>
              <span
                className={`inline-flex items-center gap-1.5 ${
                  combineSummary.passed ? 'text-[#0F5132]' : 'text-[#991B1B]'
                }`}
              >
                {combineSummary.passed ? (
                  <CheckCircle2 className="h-6 w-6" strokeWidth={1.75} />
                ) : (
                  <XCircle className="h-6 w-6" strokeWidth={1.75} />
                )}
                {combineSummary.statusLabel}
              </span>
            </div>
          </section>
        </div>

        {/* Keyboard-aware sticky footer */}
        <div className="sticky-keyboard-bar flex flex-wrap items-center justify-between gap-2 px-6 py-4">
          <a
            href={previewWhatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-wave inline-flex h-10 items-center gap-2 rounded-lg border border-[#0F5132] bg-white px-4 text-xs font-semibold text-[#0F5132] hover:bg-[#F3F4F6] whitespace-nowrap"
          >
            <MessageCircle className="h-5 w-5" strokeWidth={1.75} />
            Share WhatsApp
          </a>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="btn-wave h-10 rounded-lg border border-[#E5E7EB] bg-white px-4 text-xs font-semibold text-[#111827] hover:bg-[#F3F4F6] whitespace-nowrap"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="btn-wave inline-flex h-10 items-center gap-2 rounded-lg bg-[#0F5132] px-5 text-xs font-semibold text-white hover:bg-[#0A3622] whitespace-nowrap"
            >
              {saving ? (
                <Loader2 className="h-5 w-5 animate-spin" strokeWidth={1.75} />
              ) : (
                <Save className="h-5 w-5" strokeWidth={1.75} />
              )}
              {saving ? 'Saving…' : 'Save Changes'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
