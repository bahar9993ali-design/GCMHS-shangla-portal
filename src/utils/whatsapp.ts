export const SCHOOL_FULL_TITLE = 'Government Centennial Model High School Shangla (GCMHS)';
export const PAKISTAN_TIMEZONE = 'Asia/Karachi';

export function formatPakistanTime(input?: Date | string, includeSeconds = false): string {
  try {
    const date = input ? (typeof input === 'string' ? new Date(input) : input) : new Date();
    if (Number.isNaN(date.getTime())) return '';
    return date.toLocaleTimeString('en-US', {
      timeZone: PAKISTAN_TIMEZONE,
      hour: 'numeric',
      minute: '2-digit',
      ...(includeSeconds ? { second: '2-digit' } : {}),
      hour12: true,
    });
  } catch {
    return '';
  }
}

export function formatReadableDate(dateStr?: string): string {
  if (!dateStr) {
    return new Date().toLocaleDateString('en-PK', {
      timeZone: PAKISTAN_TIMEZONE,
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  }
  try {
    const [y, m, d] = dateStr.split('-').map(Number);
    if (!y || !m || !d) return dateStr;
    return new Date(Date.UTC(y, m - 1, d, 12, 0, 0)).toLocaleDateString('en-PK', {
      timeZone: PAKISTAN_TIMEZONE,
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return dateStr;
  }
}

export function normalizeDigits(raw?: string): string {
  if (!raw) return '';
  const digits = raw.replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('0092')) return digits.slice(2, 14);
  if (digits.startsWith('00')) return digits.slice(2, 17);
  if (digits.startsWith('92')) return digits.slice(0, 12);
  if (digits.startsWith('0')) return `92${digits.slice(1, 11)}`;
  if (digits.length === 10 && digits.startsWith('3')) return `92${digits}`;
  return digits.slice(0, 15);
}

export function formatPhoneDisplay(raw?: string): string {
  if (!raw) return '';
  const digits = raw.replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('92') && digits.length === 12) {
    return `+92 ${digits.slice(2, 5)} ${digits.slice(5)}`;
  }
  if (digits.startsWith('0') && digits.length === 11) {
    return `${digits.slice(0, 4)} ${digits.slice(4)}`;
  }
  return raw;
}

export function buildWhatsAppHref(phone: string, text: string): string {
  const intl = normalizeDigits(phone);
  return `https://wa.me/${intl}?text=${encodeURIComponent(text)}`;
}

export function formatClassLetter(params: {
  classLevel: string;
  sectionLetter: string;
  subject?: string;
  teacherName?: string;
  shortLine: string;
  date?: string;
}): string {
  const subjectLine = params.subject ? ` (${params.subject})` : '';
  const teacher = params.teacherName?.trim() || 'Class Teacher';
  return [
    `*${SCHOOL_FULL_TITLE}*`,
    `Shangla, Pakistan`,
    `────────────────────────`,
    `Date: ${formatReadableDate(params.date)}`,
    `Class: ${params.classLevel} — Section ${params.sectionLetter}${subjectLine}`,
    ``,
    `Respected Parents & Dear Students,`,
    ``,
    params.shortLine.trim(),
    ``,
    `Thank you for your kind cooperation and continued support.`,
    ``,
    `With best regards,`,
    `*${teacher}*`,
    SCHOOL_FULL_TITLE,
  ].join('\n');
}

export function formatAbsentParentLetter(params: {
  classLevel: string;
  sectionLetter: string;
  studentName?: string;
  fatherName?: string;
  teacherName?: string;
  date?: string;
}): string {
  const parent = params.fatherName?.trim()
    ? `Mr. ${params.fatherName.trim()}`
    : 'Parent / Guardian';
  const student = params.studentName?.trim() || 'your son';
  const teacher = params.teacherName?.trim() || 'Class Teacher';
  return [
    `*${SCHOOL_FULL_TITLE}*`,
    `Shangla, Pakistan`,
    `────────────────────────`,
    `Date: ${formatReadableDate(params.date)}`,
    `Class: ${params.classLevel} — Section ${params.sectionLetter}`,
    ``,
    `Respected ${parent},`,
    ``,
    `This is to respectfully inform you that your son, *${student}*, was absent from school today (${formatReadableDate(params.date)}). Kindly let us know the reason for his absence and ensure his regular attendance from tomorrow.`,
    ``,
    `With best regards,`,
    `*${teacher}*`,
    SCHOOL_FULL_TITLE,
  ].join('\n');
}

export function formatTeacherRoomLetter(params: {
  senderName: string;
  text: string;
  date?: string;
}): string {
  return [
    `*${SCHOOL_FULL_TITLE}*`,
    `Teacher Room — Official Staff Notice`,
    `────────────────────────`,
    `Date: ${formatReadableDate(params.date)}`,
    ``,
    `Respected Principal & Dear Colleagues,`,
    ``,
    params.text.trim(),
    ``,
    `Thank you for your attention and cooperation.`,
    ``,
    `With kind regards,`,
    `*${params.senderName || 'GCMHS Faculty Member'}*`,
    SCHOOL_FULL_TITLE,
  ].join('\n');
}

export function formatStudentResultLetter(params: {
  classLevel: string;
  sectionLetter: string;
  rollNo: number;
  studentName: string;
  fatherName: string;
  teacherName?: string;
  date?: string;
  semesterLabel?: string;
  subjectLines: Array<{ label: string; obtained: number; maxMarks: number }>;
  totalObtained: number;
  totalMax: number;
  percentage: number;
}): string {
  const teacher = params.teacherName?.trim() || 'Class Teacher';
  const student = params.studentName?.trim() || `Roll #${params.rollNo}`;
  const father = params.fatherName?.trim() || 'Not provided';
  const titleSuffix = params.semesterLabel
    ? `${params.semesterLabel} Result Card`
    : 'Official Result Card';

  const marksSection =
    params.subjectLines.length > 0
      ? params.subjectLines.map((s) => `• ${s.label}: ${s.obtained} / ${s.maxMarks}`)
      : ['• No subject marks entered yet.'];

  return [
    `*${SCHOOL_FULL_TITLE}*`,
    `Shangla, Pakistan — ${titleSuffix}`,
    `────────────────────────`,
    `Date: ${formatReadableDate(params.date)}`,
    `Class: ${params.classLevel} — Section ${params.sectionLetter}`,
    ...(params.semesterLabel ? [`Term: *${params.semesterLabel}*`] : []),
    `Roll No: ${String(params.rollNo).padStart(3, '0')}`,
    `Student Name: *${student}*`,
    `Father Name: *${father}*`,
    ``,
    `Respected Parent / Guardian,`,
    `Please find below the academic result details for your son:`,
    ``,
    ...marksSection,
    ``,
    `────────────────────────`,
    `*Total Marks:* ${params.totalObtained} / ${params.totalMax}`,
    `*Percentage:* ${params.percentage.toFixed(1)}%`,
    `────────────────────────`,
    ``,
    `We appreciate your continued support in your son's education.`,
    ``,
    `With best regards,`,
    `*${teacher}*`,
    SCHOOL_FULL_TITLE,
  ].join('\n');
}

export function formatCombinedSemesterResultLetter(params: {
  classLevel: string;
  sectionLetter: string;
  rollNo: number;
  studentName: string;
  fatherName: string;
  teacherName?: string;
  date?: string;
  sem1Obtained: number;
  sem1Max: number;
  sem1Pct: number;
  sem2Obtained: number;
  sem2Max: number;
  sem2Pct: number;
  grandObtained: number;
  grandMax: number;
  grandPct: number;
}): string {
  const teacher = params.teacherName?.trim() || 'Class Teacher';
  const student = params.studentName?.trim() || `Roll #${params.rollNo}`;
  const father = params.fatherName?.trim() || 'Not provided';

  return [
    `*${SCHOOL_FULL_TITLE}*`,
    `Shangla, Pakistan — Combined Semester Result Card`,
    `────────────────────────`,
    `Date: ${formatReadableDate(params.date)}`,
    `Class: ${params.classLevel} — Section ${params.sectionLetter}`,
    `Roll No: ${String(params.rollNo).padStart(3, '0')}`,
    `Student Name: *${student}*`,
    `Father Name: *${father}*`,
    ``,
    `Respected Parent / Guardian,`,
    `Please find below the combined semester result summary for your son:`,
    ``,
    `• 1st Semester: ${params.sem1Max > 0 ? `${params.sem1Obtained} / ${params.sem1Max} (${params.sem1Pct.toFixed(1)}%)` : 'Not entered'}`,
    `• 2nd Semester: ${params.sem2Max > 0 ? `${params.sem2Obtained} / ${params.sem2Max} (${params.sem2Pct.toFixed(1)}%)` : 'Not entered'}`,
    ``,
    `────────────────────────`,
    `*Combined Total:* ${params.grandObtained} / ${params.grandMax}`,
    `*Overall Percentage:* ${params.grandPct.toFixed(1)}%`,
    `────────────────────────`,
    ``,
    `We appreciate your continued support in your son's education.`,
    ``,
    `With best regards,`,
    `*${teacher}*`,
    SCHOOL_FULL_TITLE,
  ].join('\n');
}

export interface BulkResultReportRow {
  rollNo: number;
  studentName: string;
  fatherName: string;
  totalObtained: number;
  totalMax: number;
  percentage: number;
  gradeLabel: string;
  hasMarks: boolean;
  sem1Summary?: string;
  sem2Summary?: string;
}

export function formatAllStudentsResultReport(params: {
  classLevel: string;
  sectionLetter: string;
  teacherName?: string;
  date?: string;
  termLabel?: string;
  rows: BulkResultReportRow[];
}): string {
  const teacher = params.teacherName?.trim() || 'Class Teacher';
  const heading = params.termLabel
    ? `Complete Result Sheet — ${params.termLabel}`
    : 'Complete Class Result Sheet';

  const lines = params.rows.map((row) => {
    const roll = String(row.rollNo).padStart(3, '0');
    const name = row.studentName.trim() || `Student #${roll}`;
    const fatherPart = row.fatherName.trim() ? ` (S/O: ${row.fatherName.trim()})` : '';
    if (!row.hasMarks) {
      return `${roll}. ${name}${fatherPart} — Marks not entered`;
    }
    const totalPart = `${Number(row.totalObtained.toFixed(1))}/${row.totalMax} (${row.percentage.toFixed(1)}%, Grade ${row.gradeLabel})`;
    if (row.sem1Summary || row.sem2Summary) {
      return `${roll}. ${name}${fatherPart} — Sem 1: ${row.sem1Summary || '—'} | Sem 2: ${row.sem2Summary || '—'} | Total: ${totalPart}`;
    }
    return `${roll}. ${name}${fatherPart} — ${totalPart}`;
  });

  return [
    `*${SCHOOL_FULL_TITLE}*`,
    `Shangla, Pakistan — ${heading}`,
    `────────────────────────`,
    `Date: ${formatReadableDate(params.date)}`,
    `Class: ${params.classLevel} — Section ${params.sectionLetter}`,
    `Students Listed: ${params.rows.length}`,
    ``,
    `Respected Principal, Parents & Guardians,`,
    `Please find below the complete result summary:`,
    ``,
    ...(lines.length > 0 ? lines : ['No student rows available.']),
    ``,
    `────────────────────────`,
    `With best regards,`,
    `*${teacher}*`,
    SCHOOL_FULL_TITLE,
  ].join('\n');
}

