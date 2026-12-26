import type { ClassLevel, SectionLetter } from '../../shared/types';
import { PAKISTAN_TIMEZONE, normalizeDigits } from './whatsapp';

export const SCHOOL_FULL_NAME = 'Government Centennial Model High School Shangla, Alpuri';
export const SCHOOL_SHORT_NAME = 'GCMHS Shangla';
export const SCHOOL_LOCATION = 'Alpuri, Shangla, Khyber Pakhtunkhwa, Pakistan';
export const DEFAULT_PARENT_WHATSAPP = '923492827867';

export const STUDENT_LOGIN_PASSWORD = '2351040';
export const DEFAULT_TEACHER_PASSWORD = '123456789';

export const CLASS_LEVELS: ClassLevel[] = ['6th', '7th', '8th', '9th', '10th'];
export const SECTION_LETTERS: SectionLetter[] = ['A', 'B', 'C'];
export const STUDENTS_PER_SECTION = 110;

const STORAGE_KEY = 'gcmhs_unified_portal_v1';
const UPDATE_EVENT = 'gcmhs:unified-updated';

export type AttendanceMark = 'present' | 'absent';

export interface SubjectMark {
  id: string;
  name: string;
  obtained: number;
  total: number;
}

export interface PortalStudentRecord {
  id: string;
  classLevel: ClassLevel;
  section: SectionLetter;
  rollNo: number;
  name: string;
  fatherName: string;
  parentWhatsapp: string;
  /** Standard subjects list (used directly for 9th & 10th) */
  subjects: SubjectMark[];
  /** Semester marks (used ONLY for Classes 6th, 7th, 8th) */
  semester1?: SubjectMark[];
  semester2?: SubjectMark[];
  remarks: string;
  updatedAt: string;
  isCustom?: boolean;
}

export interface SectionTeacherMeta {
  teacherName: string;
  subject: string;
  teacherPhone?: string;
  photoDataUrl?: string;
  updatedAt: string;
}

export interface FacultyContact {
  id: string;
  name: string;
  designation: string;
  subject: string;
  whatsapp: string;
}

export interface ComputedResultSummary {
  totalObtained: number;
  totalMarks: number;
  percentage: number;
  grade: string;
  gradeColor: string;
  passed: boolean;
  statusLabel: 'PASS' | 'FAIL';
}

export interface StudentSemesterBreakdown {
  hasSemesters: boolean;
  sem1: ComputedResultSummary | null;
  sem2: ComputedResultSummary | null;
  combined: ComputedResultSummary;
}

interface StoredStudentOverride {
  name: string;
  fatherName: string;
  parentWhatsapp: string;
  subjects: SubjectMark[];
  semester1?: SubjectMark[];
  semester2?: SubjectMark[];
  remarks: string;
  updatedAt: string;
}

interface PersistedPortalData {
  teacherPassword: string;
  passwordUpdatedAt: string;
  studentOverrides: Record<string, StoredStudentOverride>;
  customStudents: PortalStudentRecord[];
  deletedStudentIds: string[];
  /** attendance[dateKey][sectionKey][studentId] = 'present' | 'absent' */
  attendance: Record<string, Record<string, Record<string, AttendanceMark>>>;
  /** sectionMeta[sectionKey] = { teacherName, subject, photoDataUrl, updatedAt } */
  sectionMeta: Record<string, SectionTeacherMeta>;
  /** faculty list for Principal -> All Teachers WhatsApp letter */
  facultyContacts: FacultyContact[];
  /** teacherAttendance[dateKey][facultyId] = 'present' | 'absent' | 'leave' */
  teacherAttendance: Record<string, Record<string, TeacherAttendanceMark>>;
  /** saved WhatsApp group/broadcast numbers for All Students Letter */
  studentGroupPhone: string;
  /** Collected WhatsApp numbers for All Students Broadcast/Group */
  allStudentsCollection: string[];
  /** Collected WhatsApp numbers per class-section (key: "6th-A") */
  sectionCollections: Record<string, string[]>;
  /** Clerk WhatsApp number to receive Teachers Attendance report */
  clerkWhatsapp: string;
  principalSenderName: string;
  /** Teacher's own "Mera Number" (Sender) shown & attached to Letter/Attendance/Result messages */
  teacherSenderPhone: string;
  /** Extra teacher-created sections per class (key: "6th" -> ["D", "E"]) */
  customSections: Record<string, string[]>;
  /** One-time migration flag so old hardcoded default phone doesn't trap everyone */
  numbersClearedDefaultV2?: boolean;
}

export type TeacherAttendanceMark = 'present' | 'absent' | 'leave';

const FIRST_NAMES = [
  'Muhammad', 'Ahmad', 'Ali', 'Hamza', 'Bilal', 'Usman', 'Hassan', 'Hussain', 'Zain', 'Saad',
  'Umar', 'Abdullah', 'Talha', 'Faisal', 'Imran', 'Kamran', 'Salman', 'Waqas', 'Danish', 'Adnan',
  'Sohail', 'Tariq', 'Zubair', 'Noman', 'Arslan', 'Fahad', 'Asad', 'Rehan', 'Junaid', 'Shahzaib',
  'Samiullah', 'Irfan', 'Farhan', 'Haris', 'Yasir', 'Taimoor', 'Nadeem', 'Waseem', 'Kashif', 'Shoaib',
  'Rizwan', 'Ahsan', 'Taha', 'Moiz', 'Huzaifa', 'Hammad', 'Ubaid', 'Waqar', 'Ibrahim', 'Ismail',
  'Yousaf', 'Dawood', 'Sulaiman', 'Muneeb', 'Awais', 'Qasim', 'Zeeshan', 'Atif', 'Naveed', 'Sajjad',
];

const FATHER_FIRST_NAMES = [
  'Tariq', 'Saeed', 'Aslam', 'Farooq', 'Iqbal', 'Amjad', 'Nadeem', 'Kamran', 'Faisal', 'Imran',
  'Waqas', 'Arslan', 'Sohail', 'Anwar', 'Javed', 'Rashid', 'Mahmood', 'Aziz', 'Kareem', 'Akram',
  'Noor', 'Bashir', 'Khalid', 'Zahid', 'Hamid', 'Majid', 'Sabir', 'Shakir', 'Tahir', 'Nasir',
  'Qaiser', 'Rafiq', 'Shafiq', 'Saleem', 'Kaleem', 'Naeem', 'Latif', 'Hanif', 'Shareef', 'Yaseen',
];

const LAST_NAMES = [
  'Khan', 'Ahmad', 'Ali', 'Zeb', 'Shah', 'Ullah', 'Rahman', 'Iqbal', 'Malik', 'Bacha',
  'Raza', 'Akram', 'Aslam', 'Yousafzai', 'Swati', 'Afridi', 'Shinwari', 'Qureshi', 'Farooq', 'Hussain',
  'Javed', 'Anwar', 'Saeed', 'Nawaz', 'Sadiq', 'Mahmood', 'Aziz', 'Rashid', 'Kareem', 'Babar',
  'Niazi', 'Abbasi', 'Khattak', 'Bangash', 'Wazir', 'Mehsud', 'Alam', 'Jamal', 'Jan', 'Gul',
];

export const SUBJECTS_JUNIOR = [
  'English',
  'Urdu',
  'Mathematics',
  'General Science',
  'Islamic Studies',
  'Social Studies',
  'Computer Science',
];

export const SUBJECTS_SENIOR = [
  'English',
  'Urdu',
  'Mathematics',
  'Physics',
  'Chemistry',
  'Biology',
  'Islamic Studies',
  'Pakistan Studies',
];

export const DEFAULT_TEN_SUBJECTS = [
  'Urdu',
  'English',
  'Maths',
  'Science',
  'Islamiat',
  'Pak Study',
  'Computer',
  'Drawing',
  'Arabic',
  'Qirat',
];

const DEFAULT_SECTION_TEACHERS: Record<string, { teacherName: string; subject: string }> = {
  '6th-A': { teacherName: 'Sir Amjad Ali', subject: 'English' },
  '6th-B': { teacherName: 'Sir Bilal Ahmad', subject: 'Urdu' },
  '6th-C': { teacherName: 'Sir Waqar Khan', subject: 'Mathematics' },
  '7th-A': { teacherName: 'Sir Saeed Ullah', subject: 'General Science' },
  '7th-B': { teacherName: 'Sir Tariq Mahmood', subject: 'Islamic Studies' },
  '7th-C': { teacherName: 'Sir Irfan Shah', subject: 'Social Studies' },
  '8th-A': { teacherName: 'Sir Kamran Yousafzai', subject: 'General Science' },
  '8th-B': { teacherName: 'Sir Nadeem Swati', subject: 'Mathematics' },
  '8th-C': { teacherName: 'Sir Faisal Rahman', subject: 'Computer Science' },
  '9th-A': { teacherName: 'Sir Rashid Iqbal', subject: 'Physics' },
  '9th-B': { teacherName: 'Sir Zahid Khan', subject: 'Chemistry' },
  '9th-C': { teacherName: 'Sir Khalid Afridi', subject: 'Biology' },
  '10th-A': { teacherName: 'Sir Sohail Khattak', subject: 'Mathematics' },
  '10th-B': { teacherName: 'Sir Arslan Malik', subject: 'English' },
  '10th-C': { teacherName: 'Sir Naveed Akhtar', subject: 'Pakistan Studies' },
};

function buildDefaultFacultyContacts(): FacultyContact[] {
  return [
    { id: 'fac-01', name: 'Sir Amjad Ali', designation: 'SST', subject: 'English', whatsapp: '' },
    { id: 'fac-02', name: 'Sir Bilal Ahmad', designation: 'CT', subject: 'Urdu', whatsapp: '' },
    { id: 'fac-03', name: 'Sir Waqar Khan', designation: 'SST', subject: 'Mathematics', whatsapp: '' },
    { id: 'fac-04', name: 'Sir Saeed Ullah', designation: 'SST', subject: 'General Science', whatsapp: '' },
    { id: 'fac-05', name: 'Sir Tariq Mahmood', designation: 'TT', subject: 'Islamic Studies', whatsapp: '' },
    { id: 'fac-06', name: 'Sir Irfan Shah', designation: 'CT', subject: 'Social Studies', whatsapp: '' },
    { id: 'fac-07', name: 'Sir Kamran Yousafzai', designation: 'SST', subject: 'General Science', whatsapp: '' },
    { id: 'fac-08', name: 'Sir Nadeem Swati', designation: 'SST', subject: 'Mathematics', whatsapp: '' },
    { id: 'fac-09', name: 'Sir Faisal Rahman', designation: 'IT Teacher', subject: 'Computer Science', whatsapp: '' },
    { id: 'fac-10', name: 'Sir Rashid Iqbal', designation: 'SST', subject: 'Physics', whatsapp: '' },
    { id: 'fac-11', name: 'Sir Zahid Khan', designation: 'SST', subject: 'Chemistry', whatsapp: '' },
    { id: 'fac-12', name: 'Sir Khalid Afridi', designation: 'SST', subject: 'Biology', whatsapp: '' },
    { id: 'fac-13', name: 'Sir Sohail Khattak', designation: 'Vice Principal', subject: 'Mathematics', whatsapp: '' },
  ];
}

export function isSemesterClass(classLevel: ClassLevel): boolean {
  return classLevel === '6th' || classLevel === '7th' || classLevel === '8th';
}

export function makeSectionKey(classLevel: ClassLevel, section: SectionLetter): string {
  return `${classLevel}-${section}`;
}

export function getSubjectNamesForClass(classLevel: ClassLevel): string[] {
  return classLevel === '9th' || classLevel === '10th' ? SUBJECTS_SENIOR : SUBJECTS_JUNIOR;
}

export function getTodayDateKey(): string {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: PAKISTAN_TIMEZONE,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date());
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}

export function formatReadableDatePK(dateStr?: string): string {
  const key = dateStr || getTodayDateKey();
  try {
    const [y, m, d] = key.split('-').map(Number);
    if (!y || !m || !d) return key;
    return new Date(Date.UTC(y, m - 1, d, 12, 0, 0)).toLocaleDateString('en-PK', {
      timeZone: PAKISTAN_TIMEZONE,
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return key;
  }
}

export function formatPakistanDateTime(iso: string): string {
  try {
    const dt = new Date(iso);
    if (Number.isNaN(dt.getTime())) return '';
    return dt.toLocaleString('en-PK', {
      timeZone: PAKISTAN_TIMEZONE,
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });
  } catch {
    return '';
  }
}

export function createId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

function getSectionIndex(classLevel: ClassLevel, section: SectionLetter): number {
  const cIdx = Math.max(0, CLASS_LEVELS.indexOf(classLevel));
  const sIdx = Math.max(0, SECTION_LETTERS.indexOf(section));
  return cIdx * 3 + sIdx;
}

function buildDeterministicSubjectList(
  subjectNames: string[],
  sectionIdx: number,
  rollNo: number,
  seedOffset: number,
  prefix: string,
): SubjectMark[] {
  const baseScore = 46 + ((sectionIdx * 17 + rollNo * 23 + seedOffset * 11) % 44);
  return subjectNames.map((subName, idx) => {
    const variance = ((rollNo * 11 + idx * 17 + sectionIdx * 7 + seedOffset * 13) % 19) - 9;
    let obtained = Math.max(36, Math.min(98, baseScore + variance));
    if (rollNo % 23 === 0 && idx === 2 && seedOffset !== 2) {
      obtained = 26 + (rollNo % 6);
    }
    return {
      id: `${prefix}-${idx + 1}`,
      name: subName,
      obtained,
      total: 100,
    };
  });
}

function buildDeterministicStudent(
  classLevel: ClassLevel,
  section: SectionLetter,
  rollNo: number,
): PortalStudentRecord {
  const sectionIdx = getSectionIndex(classLevel, section);
  const seedA = (sectionIdx * 37 + rollNo * 13 + 7) % FIRST_NAMES.length;
  const seedB = (sectionIdx * 53 + rollNo * 29 + 11) % LAST_NAMES.length;
  const first = FIRST_NAMES[seedA];
  const last = LAST_NAMES[seedB];
  const name =
    first === 'Muhammad'
      ? `Muhammad ${FIRST_NAMES[(seedA + seedB + rollNo) % FIRST_NAMES.length] === 'Muhammad' ? last : FIRST_NAMES[(seedA + seedB + rollNo) % FIRST_NAMES.length]}`
      : `${first} ${last}`;

  const fatherFirst =
    FATHER_FIRST_NAMES[(sectionIdx * 19 + rollNo * 7 + 3) % FATHER_FIRST_NAMES.length];
  const fatherName = `${fatherFirst} ${last}`;

  const subjectNames = getSubjectNamesForClass(classLevel);
  const hasSem = isSemesterClass(classLevel);

  const semester1 = hasSem
    ? buildDeterministicSubjectList(subjectNames, sectionIdx, rollNo, 1, 's1')
    : undefined;
  const semester2 = hasSem
    ? buildDeterministicSubjectList(subjectNames, sectionIdx, rollNo, 2, 's2')
    : undefined;
  const subjects = hasSem
    ? semester1!
    : buildDeterministicSubjectList(subjectNames, sectionIdx, rollNo, 0, 'sub');

  const sampleList = hasSem ? [...semester1!, ...semester2!] : subjects;
  const avg = sampleList.reduce((sum, s) => sum + s.obtained, 0) / sampleList.length;
  let remarks = 'Satisfactory performance. Keep working hard.';
  if (avg >= 85) remarks = 'Outstanding performance. Keep it up!';
  else if (avg >= 75) remarks = 'Very good academic effort this term.';
  else if (avg >= 60) remarks = 'Good progress. Consistent revision advised.';
  else if (avg < 50) remarks = 'Needs extra focus on core subjects.';

  const id = `${classLevel}-${section}-R${String(rollNo).padStart(3, '0')}`;
  return {
    id,
    classLevel,
    section,
    rollNo,
    name,
    fatherName,
    parentWhatsapp: '',
    subjects,
    semester1,
    semester2,
    remarks,
    updatedAt: '2026-12-20T09:00:00.000Z',
  };
}

export function computeResultSummary(subjects: SubjectMark[]): ComputedResultSummary {
  const totalObtained = Number(
    subjects
      .reduce((sum, s) => sum + (Number.isFinite(s.obtained) ? Math.max(0, s.obtained) : 0), 0)
      .toFixed(1),
  );
  const totalMarks = Number(
    subjects
      .reduce((sum, s) => sum + (Number.isFinite(s.total) && s.total > 0 ? s.total : 100), 0)
      .toFixed(1),
  );
  const percentage = totalMarks > 0 ? (totalObtained / totalMarks) * 100 : 0;

  const hasFailedSubject = subjects.some((s) => {
    const max = s.total > 0 ? s.total : 100;
    return (s.obtained / max) * 100 < 33;
  });
  const passed = totalMarks > 0 && percentage >= 33 && !hasFailedSubject;

  let grade = 'F';
  let gradeColor = 'text-[#991B1B]';
  if (!passed) {
    grade = 'F';
    gradeColor = 'text-[#991B1B]';
  } else if (percentage >= 80) {
    grade = 'A+';
    gradeColor = 'text-[#0D5C3A]';
  } else if (percentage >= 70) {
    grade = 'A';
    gradeColor = 'text-[#0B4F8C]';
  } else if (percentage >= 60) {
    grade = 'B';
    gradeColor = 'text-[#0F5E59]';
  } else if (percentage >= 50) {
    grade = 'C';
    gradeColor = 'text-[#8F3A06]';
  } else if (percentage >= 40) {
    grade = 'D';
    gradeColor = 'text-[#9A6200]';
  } else {
    grade = 'E';
    gradeColor = 'text-[#7A4B2A]';
  }

  return {
    totalObtained,
    totalMarks,
    percentage,
    grade,
    gradeColor,
    passed,
    statusLabel: passed ? 'PASS' : 'FAIL',
  };
}

export function computeStudentBreakdown(student: PortalStudentRecord): StudentSemesterBreakdown {
  if (isSemesterClass(student.classLevel)) {
    const s1 = student.semester1 && student.semester1.length > 0 ? student.semester1 : student.subjects;
    const s2 = student.semester2 && student.semester2.length > 0 ? student.semester2 : student.subjects;
    const sem1 = computeResultSummary(s1);
    const sem2 = computeResultSummary(s2);
    const combined = computeResultSummary([...s1, ...s2]);
    return {
      hasSemesters: true,
      sem1,
      sem2,
      combined,
    };
  }
  return {
    hasSemesters: false,
    sem1: null,
    sem2: null,
    combined: computeResultSummary(student.subjects),
  };
}

let cachedData: PersistedPortalData | null = null;

function createInitialData(): PersistedPortalData {
  return {
    teacherPassword: DEFAULT_TEACHER_PASSWORD,
    passwordUpdatedAt: new Date().toISOString(),
    studentOverrides: {},
    customStudents: [],
    deletedStudentIds: [],
    attendance: {},
    sectionMeta: {},
    facultyContacts: buildDefaultFacultyContacts(),
    teacherAttendance: {},
    studentGroupPhone: '',
    allStudentsCollection: [],
    sectionCollections: {},
    clerkWhatsapp: DEFAULT_PARENT_WHATSAPP,
    principalSenderName: 'Principal Shahid',
    teacherSenderPhone: '',
    customSections: {},
    numbersClearedDefaultV2: true,
  };
}

function loadData(): PersistedPortalData {
  if (cachedData) return cachedData;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedPortalData>;
      const rawFaculty =
        Array.isArray(parsed.facultyContacts) && parsed.facultyContacts.length > 0
          ? parsed.facultyContacts
          : buildDefaultFacultyContacts();
      const needsDefaultCleanup = parsed.numbersClearedDefaultV2 !== true;
      const cleanedFaculty = needsDefaultCleanup && rawFaculty.every((f) => normalizeDigits(f.whatsapp) === DEFAULT_PARENT_WHATSAPP)
        ? rawFaculty.map((f) => ({ ...f, whatsapp: '' }))
        : rawFaculty;
      const rawAllCol = Array.isArray(parsed.allStudentsCollection)
        ? parsed.allStudentsCollection.filter((n) => typeof n === 'string' && n.trim())
        : [];
      const cleanedAllCol = needsDefaultCleanup && rawAllCol.length === 1 && normalizeDigits(rawAllCol[0]) === DEFAULT_PARENT_WHATSAPP
        ? []
        : rawAllCol;
      cachedData = {
        teacherPassword:
          typeof parsed.teacherPassword === 'string' && parsed.teacherPassword.length >= 4
            ? parsed.teacherPassword
            : DEFAULT_TEACHER_PASSWORD,
        passwordUpdatedAt: parsed.passwordUpdatedAt || new Date().toISOString(),
        studentOverrides:
          parsed.studentOverrides && typeof parsed.studentOverrides === 'object'
            ? parsed.studentOverrides
            : {},
        customStudents: Array.isArray(parsed.customStudents) ? parsed.customStudents : [],
        deletedStudentIds: Array.isArray(parsed.deletedStudentIds) ? parsed.deletedStudentIds : [],
        attendance:
          parsed.attendance && typeof parsed.attendance === 'object' ? parsed.attendance : {},
        sectionMeta:
          parsed.sectionMeta && typeof parsed.sectionMeta === 'object' ? parsed.sectionMeta : {},
        facultyContacts: cleanedFaculty,
        teacherAttendance:
          parsed.teacherAttendance && typeof parsed.teacherAttendance === 'object'
            ? parsed.teacherAttendance
            : {},
        studentGroupPhone:
          typeof parsed.studentGroupPhone === 'string' ? parsed.studentGroupPhone : '',
        allStudentsCollection: cleanedAllCol,
        sectionCollections:
          parsed.sectionCollections && typeof parsed.sectionCollections === 'object'
            ? parsed.sectionCollections
            : {},
        clerkWhatsapp:
          typeof parsed.clerkWhatsapp === 'string' && parsed.clerkWhatsapp.trim()
            ? parsed.clerkWhatsapp
            : DEFAULT_PARENT_WHATSAPP,
        principalSenderName:
          typeof parsed.principalSenderName === 'string' && parsed.principalSenderName.trim()
            ? parsed.principalSenderName
            : 'Principal Shahid',
        teacherSenderPhone:
          typeof parsed.teacherSenderPhone === 'string'
            ? normalizeDigits(parsed.teacherSenderPhone)
            : '',
        customSections:
          parsed.customSections && typeof parsed.customSections === 'object'
            ? parsed.customSections
            : {},
        numbersClearedDefaultV2: true,
      };
      if (needsDefaultCleanup) {
        saveData(cachedData, false);
      }
      return cachedData;
    }
  } catch {
    // ignore corrupted storage
  }
  const fresh = createInitialData();
  saveData(fresh, false);
  return fresh;
}

function saveData(next: PersistedPortalData, notify = true): void {
  cachedData = next;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota errors
  }
  if (notify && typeof window !== 'undefined') {
    window.dispatchEvent(new Event(UPDATE_EVENT));
  }
}

export function subscribeSchoolPortal(callback: () => void): () => void {
  const onLocal = () => callback();
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) {
      cachedData = null;
      callback();
    }
  };
  window.addEventListener(UPDATE_EVENT, onLocal);
  window.addEventListener('storage', onStorage);
  return () => {
    window.removeEventListener(UPDATE_EVENT, onLocal);
    window.removeEventListener('storage', onStorage);
  };
}

// ── Authentication ──────────────────────────────────────────────────────────

export function verifyStudentPassword(password: string): boolean {
  return password.trim() === STUDENT_LOGIN_PASSWORD;
}

export function verifyTeacherPassword(password: string): boolean {
  const data = loadData();
  return password.trim() === data.teacherPassword;
}

export function changeTeacherPassword(
  oldPassword: string,
  newPassword: string,
): { ok: boolean; error?: string } {
  const data = loadData();
  const cleanOld = oldPassword.trim();
  const cleanNew = newPassword.trim();

  if (!cleanOld) return { ok: false, error: 'Please enter your current password.' };
  if (cleanOld !== data.teacherPassword) {
    return { ok: false, error: 'Old password is incorrect.' };
  }
  if (cleanNew.length < 4 || cleanNew.length > 32) {
    return { ok: false, error: 'New password must be between 4 and 32 characters.' };
  }

  saveData({
    ...data,
    teacherPassword: cleanNew,
    passwordUpdatedAt: new Date().toISOString(),
  });
  return { ok: true };
}

export function getTeacherPasswordUpdatedAt(): string {
  return loadData().passwordUpdatedAt;
}

// ── Section Teacher Header Meta (Name, Subject, Photo) ──────────────────────

export function getSectionMeta(
  classLevel: ClassLevel,
  section: SectionLetter,
): SectionTeacherMeta {
  const data = loadData();
  const key = makeSectionKey(classLevel, section);
  const saved = data.sectionMeta[key];
  if (saved) return saved;
  const def = DEFAULT_SECTION_TEACHERS[key] || {
    teacherName: 'Class Teacher',
    subject: 'General Subjects',
  };
  return {
    teacherName: def.teacherName,
    subject: def.subject,
    updatedAt: '2026-12-20T09:00:00.000Z',
  };
}

export function saveSectionMeta(
  classLevel: ClassLevel,
  section: SectionLetter,
  meta: { teacherName: string; subject: string; teacherPhone?: string; photoDataUrl?: string },
): void {
  const data = loadData();
  const key = makeSectionKey(classLevel, section);
  const existing = data.sectionMeta[key];
  const nextPhone =
    meta.teacherPhone !== undefined
      ? normalizeDigits(meta.teacherPhone)
      : existing?.teacherPhone || '';
  saveData({
    ...data,
    sectionMeta: {
      ...data.sectionMeta,
      [key]: {
        teacherName: meta.teacherName.trim() || 'Class Teacher',
        subject: meta.subject.trim() || 'General Subjects',
        teacherPhone: nextPhone,
        photoDataUrl: meta.photoDataUrl !== undefined ? meta.photoDataUrl || undefined : existing?.photoDataUrl,
        updatedAt: new Date().toISOString(),
      },
    },
  });
}

// ── Dynamic Sections Per Class ──────────────────────────────────────────────

export function getSectionsForClass(classLevel: ClassLevel): SectionLetter[] {
  const data = loadData();
  const extras = Array.isArray(data.customSections?.[classLevel])
    ? data.customSections[classLevel]
    : [];
  return Array.from(new Set([...SECTION_LETTERS, ...extras]));
}

export function addSectionToClass(params: {
  classLevel: ClassLevel;
  sectionName: string;
  teacherName?: string;
  subject?: string;
  teacherPhone?: string;
}): { ok: boolean; section?: SectionLetter; error?: string } {
  const clean = params.sectionName.trim().toUpperCase().replace(/[^A-Z0-9-]/g, '');
  if (!clean) {
    return { ok: false, error: 'Please enter a valid section name (e.g. D, E, Science).' };
  }
  const existing = getSectionsForClass(params.classLevel);
  if (existing.includes(clean)) {
    return { ok: false, error: `Section "${clean}" already exists in Class ${params.classLevel}.` };
  }
  const data = loadData();
  const currentExtras = Array.isArray(data.customSections?.[params.classLevel])
    ? data.customSections[params.classLevel]
    : [];
  const key = makeSectionKey(params.classLevel, clean);
  saveData({
    ...data,
    customSections: {
      ...data.customSections,
      [params.classLevel]: [...currentExtras, clean],
    },
    sectionMeta: {
      ...data.sectionMeta,
      [key]: {
        teacherName: params.teacherName?.trim() || 'Class Teacher',
        subject: params.subject?.trim() || 'General Subjects',
        teacherPhone: normalizeDigits(params.teacherPhone || ''),
        updatedAt: new Date().toISOString(),
      },
    },
  });
  return { ok: true, section: clean };
}

// ── Faculty Contacts & Principal Letter Settings ────────────────────────────

export function getFacultyContacts(): FacultyContact[] {
  return loadData().facultyContacts;
}

export function saveFacultyContact(contact: Omit<FacultyContact, 'id'> & { id?: string }): void {
  const data = loadData();
  const phone = normalizeDigits(contact.whatsapp || '');
  const cleanName = contact.name.trim();
  if (!cleanName) return;

  if (contact.id && data.facultyContacts.some((f) => f.id === contact.id)) {
    saveData({
      ...data,
      facultyContacts: data.facultyContacts.map((f) =>
        f.id === contact.id
          ? {
              ...f,
              name: cleanName,
              designation: contact.designation.trim() || 'Teacher',
              subject: contact.subject.trim() || 'General',
              whatsapp: phone,
            }
          : f,
      ),
    });
  } else {
    saveData({
      ...data,
      facultyContacts: [
        ...data.facultyContacts,
        {
          id: createId('fac'),
          name: cleanName,
          designation: contact.designation.trim() || 'Teacher',
          subject: contact.subject.trim() || 'General',
          whatsapp: phone,
        },
      ],
    });
  }
}

export function deleteFacultyContact(id: string): void {
  const data = loadData();
  saveData({
    ...data,
    facultyContacts: data.facultyContacts.filter((f) => f.id !== id),
  });
}

export function getPrincipalSettings(): {
  senderName: string;
  studentGroupPhone: string;
  clerkWhatsapp: string;
} {
  const data = loadData();
  return {
    senderName: data.principalSenderName,
    studentGroupPhone: data.studentGroupPhone,
    clerkWhatsapp: data.clerkWhatsapp,
  };
}

export function savePrincipalSettings(settings: {
  senderName?: string;
  studentGroupPhone?: string;
  clerkWhatsapp?: string;
}): void {
  const data = loadData();
  saveData({
    ...data,
    principalSenderName:
      settings.senderName !== undefined
        ? settings.senderName.trim() || 'Principal Shahid'
        : data.principalSenderName,
    studentGroupPhone:
      settings.studentGroupPhone !== undefined
        ? normalizeDigits(settings.studentGroupPhone) || DEFAULT_PARENT_WHATSAPP
        : data.studentGroupPhone,
    clerkWhatsapp:
      settings.clerkWhatsapp !== undefined
        ? normalizeDigits(settings.clerkWhatsapp) || DEFAULT_PARENT_WHATSAPP
        : data.clerkWhatsapp,
  });
}

export function getTeacherSenderPhone(): string {
  return loadData().teacherSenderPhone || '';
}

export function saveTeacherSenderPhone(rawPhone: string): string {
  const clean = normalizeDigits(rawPhone || '');
  const data = loadData();
  saveData({
    ...data,
    teacherSenderPhone: clean,
  });
  return clean;
}

// ── Students & Results ──────────────────────────────────────────────────────

function applyOverride(base: PortalStudentRecord, override?: StoredStudentOverride): PortalStudentRecord {
  if (!override) return base;
  const hasSem = isSemesterClass(base.classLevel);
  return {
    ...base,
    name: override.name,
    fatherName: override.fatherName,
    parentWhatsapp: typeof override.parentWhatsapp === 'string' ? override.parentWhatsapp : base.parentWhatsapp,
    subjects: override.subjects,
    semester1: hasSem ? override.semester1 || base.semester1 : undefined,
    semester2: hasSem ? override.semester2 || base.semester2 : undefined,
    remarks: override.remarks,
    updatedAt: override.updatedAt,
  };
}

export function getSectionStudents(
  classLevel: ClassLevel,
  section: SectionLetter,
): PortalStudentRecord[] {
  const data = loadData();
  const deletedSet = new Set(data.deletedStudentIds);
  const list: PortalStudentRecord[] = [];

  // Only default A/B/C sections contain the pre-seeded 110 students; added sections start empty.
  if (SECTION_LETTERS.includes(section)) {
    for (let roll = 1; roll <= STUDENTS_PER_SECTION; roll++) {
      const base = buildDeterministicStudent(classLevel, section, roll);
      if (deletedSet.has(base.id)) continue;
      list.push(applyOverride(base, data.studentOverrides[base.id]));
    }
  }

  for (const custom of data.customStudents) {
    if (
      custom.classLevel === classLevel &&
      custom.section === section &&
      !deletedSet.has(custom.id)
    ) {
      list.push(applyOverride(custom, data.studentOverrides[custom.id]));
    }
  }

  return list.sort((a, b) => a.rollNo - b.rollNo);
}

export function searchStudentsAcrossSchool(
  query: string,
  classFilter: 'all' | ClassLevel = 'all',
  sectionFilter: 'all' | SectionLetter = 'all',
): PortalStudentRecord[] {
  const q = query.trim().toLowerCase();
  const classes = classFilter === 'all' ? CLASS_LEVELS : [classFilter];
  const results: PortalStudentRecord[] = [];

  for (const cls of classes) {
    const sections = sectionFilter === 'all' ? getSectionsForClass(cls) : [sectionFilter];
    for (const sec of sections) {
      const students = getSectionStudents(cls, sec);
      for (const st of students) {
        if (
          !q ||
          st.name.toLowerCase().includes(q) ||
          st.fatherName.toLowerCase().includes(q) ||
          String(st.rollNo).includes(q)
        ) {
          results.push(st);
          if (results.length >= 150) return results;
        }
      }
    }
  }
  return results;
}

export function getSectionStudentCount(classLevel: ClassLevel, section: SectionLetter): number {
  return getSectionStudents(classLevel, section).length;
}

export function getTotalSchoolStudents(): number {
  let total = 0;
  for (const cls of CLASS_LEVELS) {
    for (const sec of getSectionsForClass(cls)) {
      total += getSectionStudentCount(cls, sec);
    }
  }
  return total;
}

function cleanSubjectRows(rows: SubjectMark[], fallbackPrefix: string): SubjectMark[] {
  return rows
    .filter((s) => s.name.trim())
    .map((s) => {
      const total = Number.isFinite(s.total) && s.total > 0 ? Math.round(s.total) : 100;
      const obtained = Number.isFinite(s.obtained)
        ? Math.max(0, Math.min(total, Number(s.obtained)))
        : 0;
      return {
        id: s.id || createId(fallbackPrefix),
        name: s.name.trim(),
        obtained,
        total,
      };
    });
}

export function updateStudentRowInfo(params: {
  student: PortalStudentRecord;
  name: string;
  fatherName: string;
  parentWhatsapp: string;
}): { ok: boolean; error?: string } {
  const cleanName = params.name.trim();
  if (!cleanName) {
    return { ok: false, error: 'Student name cannot be empty.' };
  }
  const data = loadData();
  const normalizedPhone = normalizeDigits(params.parentWhatsapp || '');
  const hasSem = isSemesterClass(params.student.classLevel);
  const existing = data.studentOverrides[params.student.id];

  saveData({
    ...data,
    studentOverrides: {
      ...data.studentOverrides,
      [params.student.id]: {
        name: cleanName,
        fatherName: params.fatherName.trim(),
        parentWhatsapp: normalizedPhone,
        subjects: existing?.subjects || params.student.subjects,
        semester1: hasSem ? existing?.semester1 || params.student.semester1 : undefined,
        semester2: hasSem ? existing?.semester2 || params.student.semester2 : undefined,
        remarks: existing?.remarks ?? params.student.remarks,
        updatedAt: new Date().toISOString(),
      },
    },
  });

  return { ok: true };
}

export function saveStudentResult(params: {
  studentId: string;
  classLevel: ClassLevel;
  name: string;
  fatherName: string;
  parentWhatsapp: string;
  subjects: SubjectMark[];
  semester1?: SubjectMark[];
  semester2?: SubjectMark[];
  remarks: string;
}): { ok: boolean; error?: string } {
  const data = loadData();
  const cleanName = params.name.trim();
  if (!cleanName) return { ok: false, error: 'Student name is required.' };

  const hasSem = isSemesterClass(params.classLevel);
  const cleanedS1 = hasSem && params.semester1 ? cleanSubjectRows(params.semester1, 's1') : undefined;
  const cleanedS2 = hasSem && params.semester2 ? cleanSubjectRows(params.semester2, 's2') : undefined;
  const cleanedMain = hasSem
    ? cleanedS1 && cleanedS1.length > 0
      ? cleanedS1
      : cleanSubjectRows(params.subjects, 'sub')
    : cleanSubjectRows(params.subjects, 'sub');

  if (hasSem) {
    if ((!cleanedS1 || cleanedS1.length === 0) && (!cleanedS2 || cleanedS2.length === 0)) {
      return { ok: false, error: 'Please include at least one subject in 1st or 2nd Semester.' };
    }
  } else if (cleanedMain.length === 0) {
    return { ok: false, error: 'Please include at least one subject.' };
  }

  const normalizedPhone = normalizeDigits(params.parentWhatsapp || '');
  const nowIso = new Date().toISOString();

  saveData({
    ...data,
    studentOverrides: {
      ...data.studentOverrides,
      [params.studentId]: {
        name: cleanName,
        fatherName: params.fatherName.trim(),
        parentWhatsapp: normalizedPhone,
        subjects: cleanedMain,
        semester1: hasSem ? cleanedS1 : undefined,
        semester2: hasSem ? cleanedS2 : undefined,
        remarks: params.remarks.trim(),
        updatedAt: nowIso,
      },
    },
  });

  return { ok: true };
}

export function addStudentToSection(params: {
  classLevel: ClassLevel;
  section: SectionLetter;
  rollNo: number;
  name: string;
  fatherName: string;
  parentWhatsapp: string;
  subjects: SubjectMark[];
  semester1?: SubjectMark[];
  semester2?: SubjectMark[];
  remarks: string;
}): { ok: boolean; student?: PortalStudentRecord; error?: string } {
  const data = loadData();
  const existing = getSectionStudents(params.classLevel, params.section);
  const cleanName = params.name.trim();
  if (!cleanName) return { ok: false, error: 'Student name is required.' };
  if (!Number.isFinite(params.rollNo) || params.rollNo <= 0) {
    return { ok: false, error: 'Please enter a valid Roll Number.' };
  }
  const dup = existing.find((s) => s.rollNo === params.rollNo);
  if (dup) {
    return {
      ok: false,
      error: `Roll No ${params.rollNo} already exists in ${params.classLevel} - Section ${params.section} (${dup.name}).`,
    };
  }

  const hasSem = isSemesterClass(params.classLevel);
  const cleanedS1 = hasSem && params.semester1 ? cleanSubjectRows(params.semester1, 's1') : undefined;
  const cleanedS2 = hasSem && params.semester2 ? cleanSubjectRows(params.semester2, 's2') : undefined;
  const cleanedMain = hasSem
    ? cleanedS1 && cleanedS1.length > 0
      ? cleanedS1
      : cleanSubjectRows(params.subjects, 'sub')
    : cleanSubjectRows(params.subjects, 'sub');

  if (cleanedMain.length === 0) {
    return { ok: false, error: 'Please add at least one subject.' };
  }

  const newStudent: PortalStudentRecord = {
    id: createId(`cust-${params.classLevel}-${params.section}`),
    classLevel: params.classLevel,
    section: params.section,
    rollNo: Math.round(params.rollNo),
    name: cleanName,
    fatherName: params.fatherName.trim(),
    parentWhatsapp: normalizeDigits(params.parentWhatsapp || ''),
    subjects: cleanedMain,
    semester1: hasSem ? cleanedS1 : undefined,
    semester2: hasSem ? cleanedS2 : undefined,
    remarks: params.remarks.trim(),
    updatedAt: new Date().toISOString(),
    isCustom: true,
  };

  saveData({
    ...data,
    customStudents: [...data.customStudents, newStudent],
  });

  return { ok: true, student: newStudent };
}

export function deleteStudentFromSection(studentId: string): void {
  const data = loadData();
  const nextDeleted = data.deletedStudentIds.includes(studentId)
    ? data.deletedStudentIds
    : [...data.deletedStudentIds, studentId];
  const nextCustom = data.customStudents.filter((s) => s.id !== studentId);
  const nextOverrides = { ...data.studentOverrides };
  delete nextOverrides[studentId];

  saveData({
    ...data,
    deletedStudentIds: nextDeleted,
    customStudents: nextCustom,
    studentOverrides: nextOverrides,
  });
}

// ── Attendance ──────────────────────────────────────────────────────────────

export function getSectionAttendanceMap(
  dateKey: string,
  classLevel: ClassLevel,
  section: SectionLetter,
): Record<string, AttendanceMark> {
  const data = loadData();
  const secKey = makeSectionKey(classLevel, section);
  return data.attendance[dateKey]?.[secKey] || {};
}

export function setStudentAttendance(
  dateKey: string,
  classLevel: ClassLevel,
  section: SectionLetter,
  studentId: string,
  status: AttendanceMark,
): void {
  const data = loadData();
  const secKey = makeSectionKey(classLevel, section);
  const dayMap = data.attendance[dateKey] || {};
  const secMap = dayMap[secKey] || {};

  saveData({
    ...data,
    attendance: {
      ...data.attendance,
      [dateKey]: {
        ...dayMap,
        [secKey]: {
          ...secMap,
          [studentId]: status,
        },
      },
    },
  });
}

export function markSectionAllPresent(
  dateKey: string,
  classLevel: ClassLevel,
  section: SectionLetter,
): void {
  const data = loadData();
  const secKey = makeSectionKey(classLevel, section);
  const students = getSectionStudents(classLevel, section);
  const nextSecMap: Record<string, AttendanceMark> = {};
  for (const st of students) {
    nextSecMap[st.id] = 'present';
  }
  const dayMap = data.attendance[dateKey] || {};
  saveData({
    ...data,
    attendance: {
      ...data.attendance,
      [dateKey]: {
        ...dayMap,
        [secKey]: nextSecMap,
      },
    },
  });
}

export function markSectionAllAbsent(
  dateKey: string,
  classLevel: ClassLevel,
  section: SectionLetter,
): void {
  const data = loadData();
  const secKey = makeSectionKey(classLevel, section);
  const students = getSectionStudents(classLevel, section);
  const nextSecMap: Record<string, AttendanceMark> = {};
  for (const st of students) {
    nextSecMap[st.id] = 'absent';
  }
  const dayMap = data.attendance[dateKey] || {};
  saveData({
    ...data,
    attendance: {
      ...data.attendance,
      [dateKey]: {
        ...dayMap,
        [secKey]: nextSecMap,
      },
    },
  });
}

export function formatOrdinal(n: number): string {
  const mod100 = n % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${n}th`;
  switch (n % 10) {
    case 1:
      return `${n}st`;
    case 2:
      return `${n}nd`;
    case 3:
      return `${n}rd`;
    default:
      return `${n}th`;
  }
}

export function computeSectionPositions(
  students: PortalStudentRecord[],
): Record<string, { rank: number; label: string }> {
  const scored = students.map((st) => {
    const br = computeStudentBreakdown(st);
    return {
      id: st.id,
      percentage: br.combined.percentage,
      totalObtained: br.combined.totalObtained,
      hasMarks: br.combined.totalMarks > 0,
    };
  });

  scored.sort((a, b) => {
    if (b.percentage !== a.percentage) return b.percentage - a.percentage;
    return b.totalObtained - a.totalObtained;
  });

  const positions: Record<string, { rank: number; label: string }> = {};
  let currentRank = 0;
  let prevPct: number | null = null;
  let prevObt: number | null = null;

  scored.forEach((item, index) => {
    if (
      prevPct === null ||
      Math.abs(item.percentage - prevPct) > 0.0001 ||
      item.totalObtained !== prevObt
    ) {
      currentRank = index + 1;
      prevPct = item.percentage;
      prevObt = item.totalObtained;
    }
    positions[item.id] = {
      rank: currentRank,
      label: formatOrdinal(currentRank),
    };
  });

  return positions;
}

export function getSectionAttendanceStats(
  dateKey: string,
  classLevel: ClassLevel,
  section: SectionLetter,
): { total: number; present: number; absent: number; unmarked: number } {
  const students = getSectionStudents(classLevel, section);
  const attMap = getSectionAttendanceMap(dateKey, classLevel, section);
  let present = 0;
  let absent = 0;
  for (const st of students) {
    const mark = attMap[st.id];
    if (mark === 'present') present++;
    else if (mark === 'absent') absent++;
  }
  return {
    total: students.length,
    present,
    absent,
    unmarked: Math.max(0, students.length - present - absent),
  };
}

// ── WhatsApp Official Letter & Absent Message Builders ──────────────────────

export function formatStudentAttendanceWhatsApp(params: {
  studentName: string;
  classLevel: ClassLevel;
  section: SectionLetter;
  dateKey: string;
  status?: AttendanceMark;
  teacherName?: string;
  senderPhone?: string;
  sentByPrincipal?: boolean;
}): string {
  const formattedDate = formatReadableDatePK(params.dateKey);
  const cleanTeacher = params.teacherName?.trim() || 'Class Teacher';
  const cleanSender = normalizeDigits(params.senderPhone || '');
  const mainLine =
    params.status === 'present'
      ? `Apka beta ${params.studentName} aaj hazir hai - Shangla Model School`
      : params.status === 'absent'
        ? `Apka beta ${params.studentName} aaj ghair hazir hai - Shangla Model School`
        : `Apka beta ${params.studentName} ki aaj ki haziri update - Shangla Model School`;

  return [
    `From: ${cleanTeacher} - Class ${params.classLevel}-${params.section}`,
    mainLine,
    ``,
    `*${SCHOOL_FULL_NAME}*`,
    `------------------------`,
    `Date: ${formattedDate}`,
    `Class: ${params.classLevel} - Section ${params.section}`,
    `Status: ${params.status === 'present' ? 'Present (Hazir)' : params.status === 'absent' ? 'Absent (Ghair Hazir)' : 'Unmarked'}`,
    ...(cleanSender ? [`Teacher Number: ${cleanSender}`] : []),
    ...(params.sentByPrincipal ? [``, `Sent by Principal`] : []),
  ].join('\n');
}

export function formatSingleStudentAttendanceSms(params: {
  studentName: string;
  classLevel: ClassLevel;
  section: SectionLetter;
  dateKey: string;
  status?: AttendanceMark;
  teacherName?: string;
  sentByPrincipal?: boolean;
}): string {
  const formattedDate = formatReadableDatePK(params.dateKey);
  const teacher = params.teacherName?.trim() || 'Class Teacher';
  const statusWord =
    params.status === 'present'
      ? 'aaj hazir hai'
      : params.status === 'absent'
        ? 'aaj ghair hazir hai'
        : 'attendance update';

  return [
    `GCMHS Shangla`,
    `${params.studentName} (${params.classLevel}-${params.section}) ${statusWord}.`,
    `Date: ${formattedDate}`,
    `Teacher: ${teacher}`,
    ...(params.sentByPrincipal ? [`Sent by Principal`] : []),
  ].join('\n');
}

export function formatSingleAbsentWhatsApp(params: {
  studentName: string;
  fatherName?: string;
  classLevel: ClassLevel;
  section: SectionLetter;
  dateKey: string;
}): string {
  return formatStudentAttendanceWhatsApp({
    studentName: params.studentName,
    classLevel: params.classLevel,
    section: params.section,
    dateKey: params.dateKey,
    status: 'absent',
  });
}

export function formatAllAbsentWhatsApp(params: {
  classLevel: ClassLevel;
  section: SectionLetter;
  dateKey: string;
  absentStudents: PortalStudentRecord[];
}): string {
  const formattedDate = formatReadableDatePK(params.dateKey);
  const lines = params.absentStudents.map(
    (st, idx) =>
      `${idx + 1}. *${st.name}* (Roll #${String(st.rollNo).padStart(3, '0')}) — Class: ${params.classLevel}, Section: ${params.section}, Date: ${formattedDate} — *Aaj Absent Hai*`,
  );

  return [
    `*${SCHOOL_FULL_NAME}*`,
    `Daily Absent Students List`,
    `------------------------`,
    ``,
    `Class: *${params.classLevel}*`,
    `Section: *${params.section}*`,
    `Date: *${formattedDate}*`,
    `Total Absent: *${params.absentStudents.length}*`,
    ``,
    `Respected Parents & Guardians,`,
    `Darj zail students aaj school se *Aaj Absent Hai*:`,
    ``,
    ...(lines.length > 0 ? lines : ['No absent students today.']),
    ``,
    `Baraye mehrbani apne bachon ki baqaidgi se haziri yaqeeni banayein.`,
    ``,
    `Regards,`,
    `*Class Teacher - ${SCHOOL_FULL_NAME}*`,
  ].join('\n');
}

export function formatOfficialTeacherLetter(params: {
  senderName: string;
  message: string;
  dateKey?: string;
  senderPhone?: string;
}): string {
  const formattedDate = formatReadableDatePK(params.dateKey);
  const cleanSender = normalizeDigits(params.senderPhone || '');
  const sender = params.senderName.trim() || 'Principal';
  return [
    `*${SCHOOL_FULL_NAME}*`,
    `OFFICIAL FACULTY LETTER`,
    `--------------------`,
    `To: All Respected Teachers`,
    `From: Office of the Principal`,
    ...(cleanSender ? [`WhatsApp: ${cleanSender}`] : []),
    `Date: ${formattedDate}`,
    `--------------------`,
    ``,
    `Respected Teachers,`,
    ``,
    params.message.trim(),
    ``,
    `Please acknowledge and act accordingly.`,
    ``,
    `--------------------`,
    `Regards,`,
    `*${sender}*`,
    `*${SCHOOL_FULL_NAME}*`,
    `Date: ${formattedDate}`,
    `--------------------`,
  ].join('\n');
}

export function formatOfficialAllStudentsLetter(params: {
  senderName: string;
  message: string;
  dateKey?: string;
  scopeLabel?: string;
  senderPhone?: string;
}): string {
  const formattedDate = formatReadableDatePK(params.dateKey);
  const cleanSender = normalizeDigits(params.senderPhone || '');
  const sender = params.senderName.trim() || 'Principal';
  return [
    `*${SCHOOL_FULL_NAME}*`,
    `OFFICIAL NOTICE - ${params.scopeLabel || 'ALL STUDENTS (CLASSES 6TH TO 10TH)'}`,
    `--------------------`,
    `To: All Parents & Students`,
    `From: Office of the Principal`,
    ...(cleanSender ? [`WhatsApp: ${cleanSender}`] : []),
    `Date: ${formattedDate}`,
    `--------------------`,
    ``,
    `Respected Parents & Dear Students,`,
    ``,
    params.message.trim(),
    ``,
    `Thank you for your kind cooperation.`,
    ``,
    `--------------------`,
    `Regards,`,
    `*${sender}*`,
    `*${SCHOOL_FULL_NAME}*`,
    `Date: ${formattedDate}`,
    `--------------------`,
  ].join('\n');
}

export function formatOfficialClassLetter(params: {
  classLevel: ClassLevel;
  section: SectionLetter;
  subject: string;
  teacherName: string;
  message: string;
  dateKey?: string;
  senderPhone?: string;
  sentByPrincipal?: boolean;
}): string {
  const formattedDate = formatReadableDatePK(params.dateKey);
  const cleanTeacher = params.teacherName.trim() || 'Class Teacher';
  const cleanSender = normalizeDigits(params.senderPhone || '');
  return [
    `*${SCHOOL_FULL_NAME}*`,
    `OFFICIAL CLASS LETTER`,
    `--------------------`,
    `Class: *${params.classLevel} - Section ${params.section}*`,
    `Subject: ${params.subject || 'General'}`,
    `Teacher: *${cleanTeacher}*`,
    ...(cleanSender ? [`WhatsApp: ${cleanSender}`] : []),
    `Date: ${formattedDate}`,
    `--------------------`,
    ``,
    `Respected Parents & Dear Students,`,
    ``,
    params.message.trim(),
    ``,
    `Thank you for your cooperation and support.`,
    ``,
    `--------------------`,
    `Regards,`,
    `*${cleanTeacher}*`,
    `*${SCHOOL_FULL_NAME}*`,
    `Date: ${formattedDate}`,
    ...(params.sentByPrincipal ? [`Sent by Principal`] : []),
    `--------------------`,
  ].join('\n');
}

export function buildWhatsAppShareUrl(message: string): string {
  return `https://wa.me/?text=${encodeURIComponent(message)}`;
}

export function formatClassAttendanceGroupShare(params: {
  classLevel: ClassLevel;
  section: SectionLetter;
  teacherName?: string;
  teacherPhone?: string;
  dateKey: string;
  students: PortalStudentRecord[];
  attendanceMap: Record<string, AttendanceMark | undefined>;
  sentByPrincipal?: boolean;
}): string {
  const formattedDate = formatReadableDatePK(params.dateKey);
  const teacher = params.teacherName?.trim() || 'Class Teacher';
  const cleanPhone = normalizeDigits(params.teacherPhone || '');
  let presentCount = 0;
  let absentCount = 0;
  let unmarkedCount = 0;

  const cards = params.students.map((st, idx) => {
    const mark = params.attendanceMap[st.id];
    if (mark === 'present') presentCount++;
    else if (mark === 'absent') absentCount++;
    else unmarkedCount++;
    const emoji = mark === 'present' ? '✅' : mark === 'absent' ? '❌' : '⬜';
    const label = mark === 'present' ? 'PRESENT' : mark === 'absent' ? 'ABSENT' : 'UNMARKED';
    return [
      `--------------------`,
      `${emoji} *${idx + 1}. ${st.name}*`,
      `👨 Father: ${st.fatherName || '-'}`,
      `Roll No: ${String(st.rollNo).padStart(3, '0')}`,
      `*Status: ${label}*`,
      `--------------------`,
    ].join('\n');
  });

  return [
    `*${SCHOOL_FULL_NAME}*`,
    `CLASS ATTENDANCE REPORT`,
    `--------------------`,
    `Class: *${params.classLevel} - Section ${params.section}*`,
    `Teacher: *${teacher}*`,
    ...(cleanPhone ? [`WhatsApp: ${cleanPhone}`] : []),
    `Date: ${formattedDate}`,
    `Total: ${params.students.length}`,
    `Present: ${presentCount}`,
    `Absent: ${absentCount}`,
    ...(unmarkedCount > 0 ? [`Unmarked: ${unmarkedCount}`] : []),
    `--------------------`,
    ``,
    cards.join('\n\n'),
    ...(params.sentByPrincipal ? [``, `Sent by Principal`] : []),
  ].join('\n');
}

export function formatClassResultsGroupShare(params: {
  classLevel: ClassLevel;
  section: SectionLetter;
  teacherName?: string;
  teacherPhone?: string;
  dateKey: string;
  students: PortalStudentRecord[];
  positions: Record<string, { rank: number; label: string }>;
  sentByPrincipal?: boolean;
}): string {
  const formattedDate = formatReadableDatePK(params.dateKey);
  const teacher = params.teacherName?.trim() || 'Class Teacher';
  const cleanPhone = normalizeDigits(params.teacherPhone || '');
  const isSem = isSemesterClass(params.classLevel);

  const cards = params.students.map((st, idx) => {
    const br = computeStudentBreakdown(st);
    const pos = params.positions[st.id]?.label;
    const status = br.combined.passed ? 'PASS' : 'FAIL';
    const lines = [
      `--------------------`,
      `*${idx + 1}. ${st.name}*`,
      `👨 Father: ${st.fatherName || '-'}`,
    ];

    if (isSem) {
      const s1 = br.sem1 ? `${br.sem1.percentage.toFixed(1)}%` : '-';
      const s2 = br.sem2 ? `${br.sem2.percentage.toFixed(1)}%` : '-';
      lines.push(`S1: ${s1} | S2: ${s2}`);
    } else {
      lines.push(`Marks: ${br.combined.totalObtained} / ${br.combined.totalMarks} | Grade: ${br.combined.grade}`);
    }

    lines.push(`*Total: ${br.combined.percentage.toFixed(1)}% - ${status}*`);
    if (pos) {
      lines.push(`Position: ${pos}`);
    }
    lines.push(`--------------------`);
    return lines.join('\n');
  });

  return [
    `*${SCHOOL_FULL_NAME}*`,
    `CLASS RESULT SHEET`,
    `--------------------`,
    `Class: *${params.classLevel} - Section ${params.section}*`,
    `Teacher: *${teacher}*`,
    ...(cleanPhone ? [`WhatsApp: ${cleanPhone}`] : []),
    `Date: ${formattedDate}`,
    `Total Students: ${params.students.length}`,
    `--------------------`,
    ``,
    cards.join('\n\n'),
    ...(params.sentByPrincipal ? [``, `Sent by Principal`] : []),
  ].join('\n');
}

export function formatSubjectWiseResultShare(params: {
  studentName: string;
  fatherName?: string;
  rollNo?: number;
  classLevel: ClassLevel;
  section: SectionLetter;
  teacherName?: string;
  teacherPhone?: string;
  dateKey?: string;
  termLabel?: string;
  subjects: SubjectMark[];
  sentByPrincipal?: boolean;
}): string {
  const formattedDate = formatReadableDatePK(params.dateKey);
  const teacher = params.teacherName?.trim() || 'Class Teacher';
  const cleanPhone = normalizeDigits(params.teacherPhone || '');
  const summary = computeResultSummary(params.subjects);
  const rollLabel = params.rollNo && params.rollNo > 0 ? `${params.rollNo}. ` : '';
  const subjectLines = params.subjects.map((s) => {
    const obtained = Number.isFinite(s.obtained) ? Math.max(0, Math.min(100, s.obtained)) : 0;
    return `📚 ${s.name.trim() || 'Subject'}: ${obtained}/100`;
  });

  return [
    `*${SCHOOL_FULL_NAME}*`,
    `Class: *${params.classLevel} - Section ${params.section}*`,
    ...(params.termLabel ? [`Term: *${params.termLabel}*`] : []),
    `Teacher: *${teacher}*`,
    ...(cleanPhone ? [`WhatsApp: ${cleanPhone}`] : []),
    `Date: ${formattedDate}`,
    `--------------------`,
    `*${rollLabel}${params.studentName.trim() || 'Student'}*`,
    `👨 Father: ${params.fatherName?.trim() || '-'}`,
    ...subjectLines,
    `*Total: ${summary.totalObtained}/${summary.totalMarks}*`,
    `*Percentage: ${summary.percentage.toFixed(1)}%*`,
    `*Result: ${summary.statusLabel}*`,
    `--------------------`,
    ...(params.sentByPrincipal ? [``, `Sent by Principal`] : []),
  ].join('\n');
}

export function formatIndividualAbsentLetterWhatsApp(params: {
  studentName: string;
  fatherName?: string;
  classLevel: ClassLevel;
  section: SectionLetter;
  dateKey: string;
  teacherName?: string;
  teacherPhone?: string;
  sentByPrincipal?: boolean;
}): string {
  const formattedDate = formatReadableDatePK(params.dateKey).replace(/\s+/g, '-');
  const teacher = params.teacherName?.trim() || 'Class Teacher';
  const cleanPhone = normalizeDigits(params.teacherPhone || '');

  return [
    `🏫 *Government Centennial Model High School*`,
    ``,
    `Assalam-o-Alaikum!`,
    ``,
    `Mohtaram Walid Sahab,`,
    `Apka beta *${params.studentName.trim() || 'Student'}*`,
    `👨 Father: ${params.fatherName?.trim() || '-'}`,
    `Class: *${params.classLevel} - Section ${params.section}*`,
    ``,
    `Aaj *${formattedDate}* ko school se *Absent* hai.`,
    `Baraye mehrbani kal school aate waqt wajah bata dein, ya is number pe rabta karein.`,
    ``,
    `Shukriya!`,
    ``,
    `*${teacher}*`,
    ...(cleanPhone ? [`📞 ${cleanPhone}`] : []),
    ...(params.sentByPrincipal ? [`Sent by Principal`] : []),
  ].join('\n');
}

export interface GroupResultSharePart {
  title: string;
  rangeLabel: string;
  text: string;
  studentCount: number;
}

export function formatFullClassGroupResultParts(params: {
  classLevel: ClassLevel;
  section: SectionLetter;
  teacherName?: string;
  teacherPhone?: string;
  dateKey?: string;
  students: PortalStudentRecord[];
  sentByPrincipal?: boolean;
  splitThresholdChars?: number;
}): GroupResultSharePart[] {
  const formattedDate = formatReadableDatePK(params.dateKey).replace(/\s+/g, '-');
  const teacher = params.teacherName?.trim() || 'Class Teacher';
  const cleanPhone = normalizeDigits(params.teacherPhone || '');
  const isSem = isSemesterClass(params.classLevel);
  const threshold = params.splitThresholdChars ?? 2200;

  const formatSubjectsLine = (list: SubjectMark[]): string =>
    list
      .map((s) => {
        const total = Number.isFinite(s.total) && s.total > 0 ? s.total : 100;
        const obtained = Number.isFinite(s.obtained)
          ? Math.max(0, Math.min(total, s.obtained))
          : 0;
        return `${s.name.trim() || 'Subject'}: ${obtained}/${total}`;
      })
      .join(', ');

  const formatStudentBlock = (st: PortalStudentRecord, displayIndex: number): string => {
    const header = `*${displayIndex}. ${st.name}* | Father: ${st.fatherName || '-'}`;
    if (isSem) {
      const s1List = st.semester1 && st.semester1.length > 0 ? st.semester1 : st.subjects;
      const s2List = st.semester2 && st.semester2.length > 0 ? st.semester2 : st.subjects;
      const s1Sum = computeResultSummary(s1List);
      const s2Sum = computeResultSummary(s2List);
      const combined = computeResultSummary([...s1List, ...s2List]);
      return [
        header,
        `📚 *1st Sem Subjects:*`,
        formatSubjectsLine(s1List),
        `*1st Total: ${s1Sum.totalObtained}/${s1Sum.totalMarks} - ${s1Sum.percentage.toFixed(1)}%*`,
        ``,
        `📚 *2nd Sem Subjects:*`,
        formatSubjectsLine(s2List),
        `*2nd Total: ${s2Sum.totalObtained}/${s2Sum.totalMarks} - ${s2Sum.percentage.toFixed(1)}%*`,
        ``,
        `🏆 *COMBINE RESULT: ${combined.totalObtained}/${combined.totalMarks} - ${combined.percentage.toFixed(1)}% - ${combined.statusLabel}*`,
      ].join('\n');
    }

    const totalSum = computeResultSummary(st.subjects);
    return [
      header,
      `📚 *Subjects:*`,
      formatSubjectsLine(st.subjects),
      ``,
      `🏆 *COMBINE RESULT: ${totalSum.totalObtained}/${totalSum.totalMarks} - ${totalSum.percentage.toFixed(1)}% - ${totalSum.statusLabel}*`,
    ].join('\n');
  };

  const buildPartText = (
    slice: PortalStudentRecord[],
    startIdx: number,
    partMeta?: { partNo: number; totalParts: number },
  ): string => {
    const blocks = slice.map((st, i) => formatStudentBlock(st, startIdx + i + 1));
    return [
      `*${SCHOOL_FULL_NAME}*`,
      `Class: *${params.classLevel} - Section ${params.section}*`,
      `Teacher: *${teacher}*`,
      ...(cleanPhone ? [`WhatsApp: ${cleanPhone}`] : []),
      `Date: ${formattedDate}`,
      ...(partMeta
        ? [
            `Part ${partMeta.partNo}/${partMeta.totalParts} (Students ${startIdx + 1} to ${startIdx + slice.length})`,
          ]
        : []),
      `--------------------`,
      ``,
      blocks.join('\n\n--------------------\n\n'),
      ``,
      `--------------------`,
      `*Sab ko Mubarak ho!*`,
      ...(params.sentByPrincipal ? [`Sent by Principal`] : []),
    ].join('\n');
  };

  const fullText = buildPartText(params.students, 0);
  if (fullText.length <= threshold || params.students.length <= 1) {
    return [
      {
        title: `Full Result (${params.students.length} Students)`,
        rangeLabel: `1–${params.students.length}`,
        text: fullText,
        studentCount: params.students.length,
      },
    ];
  }

  const mid = Math.ceil(params.students.length / 2);
  const firstHalf = params.students.slice(0, mid);
  const secondHalf = params.students.slice(mid);
  return [
    {
      title: `Part 1 of 2 (Students 1–${firstHalf.length})`,
      rangeLabel: `1–${firstHalf.length}`,
      text: buildPartText(firstHalf, 0, { partNo: 1, totalParts: 2 }),
      studentCount: firstHalf.length,
    },
    {
      title: `Part 2 of 2 (Students ${mid + 1}–${params.students.length})`,
      rangeLabel: `${mid + 1}–${params.students.length}`,
      text: buildPartText(secondHalf, mid, { partNo: 2, totalParts: 2 }),
      studentCount: secondHalf.length,
    },
  ];
}

export function buildWhatsAppSendUrl(phone: string | undefined, message: string): string {
  const digits = normalizeDigits(phone || '');
  if (!digits) {
    return `https://wa.me/?text=${encodeURIComponent(message)}`;
  }
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export function buildSmsSendUrl(phone: string | undefined, message: string): string {
  const digits = normalizeDigits(phone || '');
  if (!digits) {
    return `sms:?body=${encodeURIComponent(message)}`;
  }
  return `sms:${digits}?body=${encodeURIComponent(message)}`;
}

export function buildBulkSmsUrl(phones: string[], message: string): string {
  const unique = Array.from(
    new Set(phones.map((p) => normalizeDigits(p || '')).filter((d) => d.length >= 10)),
  );
  if (unique.length === 0) {
    return `sms:?body=${encodeURIComponent(message)}`;
  }
  return `sms:${unique.join(',')}?body=${encodeURIComponent(message)}`;
}

export function getAllStudentsQueueEntries(): Array<{
  id: string;
  label: string;
  phone: string;
}> {
  const list: Array<{ id: string; label: string; phone: string }> = [];
  for (const cls of CLASS_LEVELS) {
    for (const sec of getSectionsForClass(cls)) {
      const students = getSectionStudents(cls, sec);
      for (const st of students) {
        list.push({
          id: st.id,
          label: `${cls}-${sec} #${String(st.rollNo).padStart(3, '0')} ${st.name}`,
          phone: st.parentWhatsapp || '',
        });
      }
    }
  }
  return list;
}

export function getTeacherAttendanceMap(
  dateKey: string,
): Record<string, TeacherAttendanceMark> {
  const data = loadData();
  return data.teacherAttendance[dateKey] || {};
}

export function setTeacherAttendance(
  dateKey: string,
  facultyId: string,
  status: TeacherAttendanceMark,
): void {
  const data = loadData();
  const dayMap = data.teacherAttendance[dateKey] || {};
  saveData({
    ...data,
    teacherAttendance: {
      ...data.teacherAttendance,
      [dateKey]: {
        ...dayMap,
        [facultyId]: status,
      },
    },
  });
}

export function markAllTeachersPresent(dateKey: string): void {
  const data = loadData();
  const nextMap: Record<string, TeacherAttendanceMark> = {};
  for (const fac of data.facultyContacts) {
    nextMap[fac.id] = 'present';
  }
  saveData({
    ...data,
    teacherAttendance: {
      ...data.teacherAttendance,
      [dateKey]: nextMap,
    },
  });
}

export function formatSingleTeacherAbsentWhatsApp(params: {
  teacherName: string;
  subject: string;
  dateKey: string;
  senderName?: string;
}): string {
  const formattedDate = formatReadableDatePK(params.dateKey);
  return [
    `*GOVERNMENT CENTENNIAL MODEL HIGH SCHOOL SHANGLA, ALPURI*`,
    `FACULTY ATTENDANCE NOTICE`,
    `------------------------`,
    `Date: ${formattedDate}`,
    ``,
    `Respected *${params.teacherName}* (${params.subject}),`,
    ``,
    `Aaj (${formattedDate}) aap school ke attendance register mei *Absent* darj hain. Baraye mehrbani apni gair haziri ki wajah se Office of the Principal ko agah karein.`,
    ``,
    `Regards,`,
    `*${params.senderName?.trim() || 'Principal'}*`,
    `Government Centennial Model High School Shangla, Alpuri`,
    `Date: ${formattedDate}`,
  ].join('\n');
}

export function formatTeachersAttendanceSummaryWhatsApp(params: {
  dateKey: string;
  senderName?: string;
  faculty: FacultyContact[];
  attendanceMap: Record<string, TeacherAttendanceMark>;
}): string {
  const formattedDate = formatReadableDatePK(params.dateKey);
  const present = params.faculty.filter((f) => params.attendanceMap[f.id] === 'present');
  const absent = params.faculty.filter((f) => params.attendanceMap[f.id] === 'absent');
  const leave = params.faculty.filter((f) => params.attendanceMap[f.id] === 'leave');
  const unmarked = params.faculty.filter((f) => !params.attendanceMap[f.id]);

  const cards = params.faculty.map((f, idx) => {
    const mark = params.attendanceMap[f.id];
    const status =
      mark === 'present'
        ? 'PRESENT'
        : mark === 'absent'
          ? 'ABSENT'
          : mark === 'leave'
            ? 'LEAVE'
            : 'UNMARKED';
    return [
      `--------------------`,
      `*${idx + 1}. ${f.name}*`,
      `Subject: ${f.subject}`,
      `*Status: ${status}*`,
      `--------------------`,
    ].join('\n');
  });

  return [
    `*${SCHOOL_FULL_NAME}*`,
    `DAILY TEACHERS ATTENDANCE REPORT`,
    `--------------------`,
    `Date: ${formattedDate}`,
    `Total Teachers: ${params.faculty.length}`,
    `Present: ${present.length}`,
    `Absent: ${absent.length}`,
    `Leave: ${leave.length}`,
    ...(unmarked.length > 0 ? [`Unmarked: ${unmarked.length}`] : []),
    `--------------------`,
    ``,
    cards.join('\n\n'),
    ``,
    `--------------------`,
    `Regards,`,
    `*${params.senderName?.trim() || 'Principal'}*`,
    `*${SCHOOL_FULL_NAME}*`,
    `--------------------`,
  ].join('\n');
}

export function formatSingleStudentResultWhatsApp(params: {
  student: PortalStudentRecord;
  teacherName?: string;
  dateKey?: string;
  positionLabel?: string;
  senderPhone?: string;
  sentByPrincipal?: boolean;
}): string {
  const { student, positionLabel } = params;
  const formattedDate = formatReadableDatePK(params.dateKey);
  const br = computeStudentBreakdown(student);
  const teacher = params.teacherName?.trim() || 'Class Teacher';
  const cleanSender = normalizeDigits(params.senderPhone || '');
  const summaryLine = `${student.name} ne Exam me ${br.combined.totalObtained} / ${br.combined.totalMarks} liye${
    positionLabel ? ` - Position ${positionLabel}` : ''
  }`;

  const lines = [
    `From: ${teacher} - Class ${student.classLevel}-${student.section}`,
    summaryLine,
    ``,
    `*GOVERNMENT CENTENNIAL MODEL HIGH SCHOOL SHANGLA, ALPURI*`,
    `OFFICIAL STUDENT RESULT CARD`,
    `------------------------`,
    `Date: ${formattedDate}`,
    `Class: *${student.classLevel} - Section ${student.section}*`,
    `Roll No: *${String(student.rollNo).padStart(3, '0')}*`,
    `Student Name: *${student.name}*`,
    `Father Name: *${student.fatherName || '-'}*`,
    ...(positionLabel ? [`Position: *${positionLabel}*`] : []),
    ...(cleanSender ? [`Teacher Number: ${cleanSender}`] : []),
    ``,
  ];

  if (br.hasSemesters) {
    const s1 = student.semester1 && student.semester1.length > 0 ? student.semester1 : student.subjects;
    const s2 = student.semester2 && student.semester2.length > 0 ? student.semester2 : student.subjects;
    lines.push(`*1st Semester Marks (${br.sem1?.percentage.toFixed(1)}%):*`);
    s1.forEach((s) => lines.push(`- ${s.name}: ${s.obtained}/${s.total}`));
    lines.push(``);
    lines.push(`*2nd Semester Marks (${br.sem2?.percentage.toFixed(1)}%):*`);
    s2.forEach((s) => lines.push(`- ${s.name}: ${s.obtained}/${s.total}`));
    lines.push(``);
  } else {
    lines.push(`*Subject Marks:*`);
    student.subjects.forEach((s) => lines.push(`- ${s.name}: ${s.obtained}/${s.total}`));
    lines.push(``);
  }

  lines.push(
    `------------------------`,
    `*Total Marks:* ${br.combined.totalObtained} / ${br.combined.totalMarks}`,
    `*Percentage:* ${br.combined.percentage.toFixed(1)}%`,
    `*Grade:* ${br.combined.grade} | *Status:* ${br.combined.statusLabel}`,
    `------------------------`,
    student.remarks ? `Remarks: ${student.remarks}` : `Keep working hard!`,
    ``,
    `Regards,`,
    `*${teacher}*`,
    `Government Centennial Model High School Shangla, Alpuri`,
    ...(params.sentByPrincipal ? [``, `Sent by Principal`] : []),
  );

  return lines.join('\n');
}

export function formatSingleStudentResultSms(params: {
  student: PortalStudentRecord;
  teacherName?: string;
  sentByPrincipal?: boolean;
}): string {
  const { student } = params;
  const br = computeStudentBreakdown(student);
  const teacher = params.teacherName?.trim() || 'Class Teacher';
  const status = br.combined.passed ? 'Pass' : 'Fail';

  const lines = [
    `GCMHS Shangla`,
    `${student.name} (${student.classLevel}-${student.section})`,
  ];

  if (br.hasSemesters) {
    const s1 = br.sem1 ? `${br.sem1.percentage.toFixed(1)}%` : '-';
    const s2 = br.sem2 ? `${br.sem2.percentage.toFixed(1)}%` : '-';
    lines.push(`S1: ${s1} | S2: ${s2}`);
  } else {
    lines.push(`Marks: ${br.combined.totalObtained}/${br.combined.totalMarks}`);
  }

  lines.push(`Total: ${br.combined.percentage.toFixed(1)}% (${status})`);
  lines.push(`Teacher: ${teacher}`);
  if (params.sentByPrincipal) {
    lines.push(`Sent by Principal`);
  }

  return lines.join('\n');
}

export type ResultBroadcastTerm = 'combined' | 'sem1' | 'sem2';

export function formatSectionAllResultsWhatsApp(params: {
  classLevel: ClassLevel;
  section: SectionLetter;
  students: PortalStudentRecord[];
  teacherName?: string;
  dateKey?: string;
  term?: ResultBroadcastTerm;
  senderPhone?: string;
  sentByPrincipal?: boolean;
}): string {
  const formattedDate = formatReadableDatePK(params.dateKey);
  const teacher = params.teacherName?.trim() || 'Class Teacher';
  const cleanSender = normalizeDigits(params.senderPhone || '');
  const isSem = isSemesterClass(params.classLevel);
  const term: ResultBroadcastTerm = isSem ? params.term || 'combined' : 'combined';
  const termLabel =
    term === 'sem1'
      ? ' — 1ST SEMESTER'
      : term === 'sem2'
        ? ' — 2ND SEMESTER'
        : isSem
          ? ' — COMBINED (1ST & 2ND SEM)'
          : '';

  const lines = [
    `From: ${teacher} - Class ${params.classLevel}-${params.section}`,
    `*GOVERNMENT CENTENNIAL MODEL HIGH SCHOOL SHANGLA, ALPURI*`,
    `COMPLETE RESULT SHEET — CLASS ${params.classLevel} (${params.section})${termLabel}`,
    `------------------------`,
    `Date: ${formattedDate}`,
    `Total Students: ${params.students.length}`,
    ...(cleanSender ? [`Teacher Number: ${cleanSender}`] : []),
    ``,
  ];

  params.students.forEach((st) => {
    const br = computeStudentBreakdown(st);
    const roll = String(st.rollNo).padStart(3, '0');
    const fatherPart = st.fatherName ? ` (S/O ${st.fatherName})` : '';
    if (isSem && term === 'sem1' && br.sem1) {
      lines.push(
        `${roll}. ${st.name}${fatherPart} — 1st Sem: ${br.sem1.totalObtained}/${br.sem1.totalMarks} (${br.sem1.percentage.toFixed(1)}%, ${br.sem1.grade}, ${br.sem1.statusLabel})`,
      );
    } else if (isSem && term === 'sem2' && br.sem2) {
      lines.push(
        `${roll}. ${st.name}${fatherPart} — 2nd Sem: ${br.sem2.totalObtained}/${br.sem2.totalMarks} (${br.sem2.percentage.toFixed(1)}%, ${br.sem2.grade}, ${br.sem2.statusLabel})`,
      );
    } else if (isSem) {
      lines.push(
        `${roll}. ${st.name}${fatherPart} — S1: ${br.sem1?.percentage.toFixed(1)}% | S2: ${br.sem2?.percentage.toFixed(1)}% | Total: ${br.combined.percentage.toFixed(1)}% (${br.combined.grade}, ${br.combined.statusLabel})`,
      );
    } else {
      lines.push(
        `${roll}. ${st.name}${fatherPart} — ${br.combined.totalObtained}/${br.combined.totalMarks} (${br.combined.percentage.toFixed(1)}%, ${br.combined.grade}, ${br.combined.statusLabel})`,
      );
    }
  });

  lines.push(
    ``,
    `------------------------`,
    `Regards,`,
    `*${teacher}*`,
    `Government Centennial Model High School Shangla, Alpuri`,
    ...(params.sentByPrincipal ? [``, `Sent by Principal`] : []),
  );

  return lines.join('\n');
}

export function formatSectionCompactResultsWhatsApp(params: {
  classLevel: ClassLevel;
  section: SectionLetter;
  students: PortalStudentRecord[];
  teacherName?: string;
  dateKey?: string;
  term?: ResultBroadcastTerm;
  startIndex?: number;
  endIndex?: number;
  partLabel?: string;
}): string {
  const formattedDate = formatReadableDatePK(params.dateKey);
  const teacher = params.teacherName?.trim() || 'Class Teacher';
  const isSem = isSemesterClass(params.classLevel);
  const term: ResultBroadcastTerm = isSem ? params.term || 'combined' : 'combined';
  const start = Math.max(0, params.startIndex ?? 0);
  const end = Math.min(params.students.length, params.endIndex ?? params.students.length);
  const slice = params.students.slice(start, end);

  const pickSummary = (st: PortalStudentRecord) => {
    const br = computeStudentBreakdown(st);
    if (isSem && term === 'sem1' && br.sem1) return br.sem1;
    if (isSem && term === 'sem2' && br.sem2) return br.sem2;
    return br.combined;
  };

  const passedCount = slice.filter((st) => pickSummary(st).passed).length;
  const termHeader =
    term === 'sem1' ? ' 1st Sem' : term === 'sem2' ? ' 2nd Sem' : '';
  const headerPart = params.partLabel ? ` (${params.partLabel})` : '';

  const lines = [
    `*${SCHOOL_SHORT_NAME} - ${params.classLevel}(${params.section})${termHeader} Result${headerPart}*`,
    `Date: ${formattedDate} | Total: ${slice.length} | Pass: ${passedCount} | Fail: ${slice.length - passedCount}`,
    ``,
  ];

  slice.forEach((st) => {
    const br = computeStudentBreakdown(st);
    const active = pickSummary(st);
    const status = active.passed ? 'P' : 'F';
    if (isSem && term === 'sem1' && br.sem1) {
      lines.push(
        `${st.rollNo}.${st.name} ${br.sem1.totalObtained}/${br.sem1.totalMarks} ${br.sem1.percentage.toFixed(0)}% ${br.sem1.grade} ${status}`,
      );
    } else if (isSem && term === 'sem2' && br.sem2) {
      lines.push(
        `${st.rollNo}.${st.name} ${br.sem2.totalObtained}/${br.sem2.totalMarks} ${br.sem2.percentage.toFixed(0)}% ${br.sem2.grade} ${status}`,
      );
    } else if (isSem) {
      lines.push(
        `${st.rollNo}.${st.name} S1:${Math.round(br.sem1?.percentage ?? 0)}% S2:${Math.round(br.sem2?.percentage ?? 0)}% Tot:${br.combined.percentage.toFixed(0)}% ${br.combined.grade} ${status}`,
      );
    } else {
      lines.push(
        `${st.rollNo}.${st.name} ${br.combined.totalObtained}/${br.combined.totalMarks} ${br.combined.percentage.toFixed(0)}% ${br.combined.grade} ${status}`,
      );
    }
  });

  lines.push(``, `Regards: ${teacher}`);
  return lines.join('\n');
}

// ── WhatsApp Number Collections (Teachers, All Students, Per Class) ─────────

export function parseBulkWhatsAppNumbers(rawText: string): string[] {
  const tokens = rawText.split(/[\n,;|\t]+/).map((t) => t.trim()).filter(Boolean);
  const seen = new Set<string>();
  const result: string[] = [];
  for (const tok of tokens) {
    const digits = normalizeDigits(tok);
    if (digits.length >= 10 && !seen.has(digits)) {
      seen.add(digits);
      result.push(digits);
    }
  }
  return result;
}

export function getAllStudentsCollection(): string[] {
  return loadData().allStudentsCollection || [];
}

export function saveAllStudentsCollection(phones: string[]): void {
  const data = loadData();
  const unique = Array.from(new Set(phones.map((p) => normalizeDigits(p)).filter((p) => p.length >= 10)));
  saveData({
    ...data,
    allStudentsCollection: unique,
  });
}

export function collectNumbersFromAllStudents(): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const cls of CLASS_LEVELS) {
    for (const sec of SECTION_LETTERS) {
      const students = getSectionStudents(cls, sec);
      for (const st of students) {
        const d = normalizeDigits(st.parentWhatsapp);
        if (d.length >= 10 && !seen.has(d)) {
          seen.add(d);
          result.push(d);
        }
      }
    }
  }
  const existing = getAllStudentsCollection();
  for (const e of existing) {
    const d = normalizeDigits(e);
    if (d.length >= 10 && !seen.has(d)) {
      seen.add(d);
      result.push(d);
    }
  }
  saveAllStudentsCollection(result);
  return result;
}

export function getSectionCollection(classLevel: ClassLevel, section: SectionLetter): string[] {
  const data = loadData();
  const key = makeSectionKey(classLevel, section);
  return data.sectionCollections[key] || [];
}

export function saveSectionCollection(
  classLevel: ClassLevel,
  section: SectionLetter,
  phones: string[],
): void {
  const data = loadData();
  const key = makeSectionKey(classLevel, section);
  const unique = Array.from(new Set(phones.map((p) => normalizeDigits(p)).filter((p) => p.length >= 10)));
  saveData({
    ...data,
    sectionCollections: {
      ...data.sectionCollections,
      [key]: unique,
    },
  });
}

export function bulkAddFacultyNumbers(rawText: string): number {
  const phones = parseBulkWhatsAppNumbers(rawText);
  if (phones.length === 0) return 0;
  const data = loadData();
  const existingSet = new Set(data.facultyContacts.map((f) => normalizeDigits(f.whatsapp)));
  const newOnes: FacultyContact[] = [];
  let count = 0;
  for (const phone of phones) {
    if (existingSet.has(phone)) continue;
    existingSet.add(phone);
    count++;
    newOnes.push({
      id: createId('fac'),
      name: `Teacher ${data.facultyContacts.length + newOnes.length + 1}`,
      designation: 'Teacher',
      subject: 'General',
      whatsapp: phone,
    });
  }
  if (newOnes.length > 0) {
    saveData({
      ...data,
      facultyContacts: [...data.facultyContacts, ...newOnes],
    });
  }
  return count;
}

export function downloadContactsVcf(
  filename: string,
  contacts: Array<{ name: string; phone: string }>,
): boolean {
  if (contacts.length === 0 || typeof document === 'undefined') return false;
  const vcfLines: string[] = [];
  contacts.forEach((c) => {
    const cleanPhone = normalizeDigits(c.phone);
    if (cleanPhone.length < 10) return;
    const safeName = c.name.replace(/[\r\n;]+/g, ' ').trim() || `Contact ${cleanPhone}`;
    vcfLines.push(
      'BEGIN:VCARD',
      'VERSION:3.0',
      `FN:${safeName}`,
      `TEL;TYPE=CELL:+${cleanPhone}`,
      'END:VCARD',
    );
  });
  if (vcfLines.length === 0) return false;
  const blob = new Blob([vcfLines.join('\r\n')], { type: 'text/vcard;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename.endsWith('.vcf') ? filename : `${filename}.vcf`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return true;
}

/** Resize & compress an uploaded image into a compact Data URL safe for localStorage. */
export function compressImageToDataUrl(file: File, maxSize = 220): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file.'));
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const ratio = Math.min(maxSize / img.width, maxSize / img.height, 1);
        const w = Math.max(1, Math.round(img.width * ratio));
        const h = Math.max(1, Math.round(img.height * ratio));
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Could not process image.'));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', 0.78));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
