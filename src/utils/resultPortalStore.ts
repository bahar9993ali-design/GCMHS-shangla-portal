import type { ClassLevel, SectionLetter } from '../../shared/types';
import { PAKISTAN_TIMEZONE } from './whatsapp';

export const SCHOOL_FULL_NAME = 'Government Centennial Model High School Shangla (GCMHS)';
export const SCHOOL_SHORT_NAME = 'GCMHS Shangla';
export const SCHOOL_LOCATION = 'Shangla, Khyber Pakhtunkhwa, Pakistan';
export const DEFAULT_TEACHER_PASSWORD = '1234';

const STORAGE_KEY = 'gcmhs_result_portal_v1';
const UPDATE_EVENT = 'gcmhs:results-updated';

export interface SubjectMark {
  id: string;
  name: string;
  obtained: number;
  total: number;
}

export interface StudentResultRecord {
  id: string;
  classLevel: ClassLevel;
  section: SectionLetter;
  rollNo: number;
  name: string;
  fatherName: string;
  subjects: SubjectMark[];
  remarks: string;
  updatedAt: string;
}

export interface ResultPortalState {
  teacherPassword: string;
  passwordUpdatedAt: string;
  students: StudentResultRecord[];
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

export const CLASS_LEVELS: ClassLevel[] = ['6th', '7th', '8th', '9th', '10th'];
export const SECTION_LETTERS: SectionLetter[] = ['A', 'B', 'C'];

export function createId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function getDefaultSubjectsForClass(classLevel: ClassLevel): SubjectMark[] {
  const names =
    classLevel === '9th' || classLevel === '10th'
      ? [
          'English',
          'Urdu',
          'Mathematics',
          'Physics',
          'Chemistry',
          'Biology',
          'Islamic Studies',
          'Pakistan Studies',
        ]
      : [
          'English',
          'Urdu',
          'Mathematics',
          'General Science',
          'Islamic Studies',
          'Social Studies',
          'Computer Science',
        ];

  return names.map((name, idx) => ({
    id: `sub-${idx + 1}`,
    name,
    obtained: 0,
    total: 100,
  }));
}

export function computeResultSummary(subjects: SubjectMark[]): ComputedResultSummary {
  const totalObtained = Number(
    subjects.reduce((sum, s) => sum + (Number.isFinite(s.obtained) ? Math.max(0, s.obtained) : 0), 0).toFixed(1),
  );
  const totalMarks = Number(
    subjects.reduce((sum, s) => sum + (Number.isFinite(s.total) && s.total > 0 ? s.total : 100), 0).toFixed(1),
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

function makeSubjects(classLevel: ClassLevel, marks: number[]): SubjectMark[] {
  return getDefaultSubjectsForClass(classLevel).map((sub, idx) => ({
    ...sub,
    obtained: marks[idx] ?? 75,
  }));
}

function buildSeedStudents(): StudentResultRecord[] {
  const now = new Date().toISOString();
  return [
    // Class 6th
    {
      id: 'st-6a-1',
      classLevel: '6th',
      section: 'A',
      rollNo: 1,
      name: 'Ahmad Khan',
      fatherName: 'Muhammad Tariq',
      subjects: makeSubjects('6th', [84, 79, 88, 82, 91, 80, 86]),
      remarks: 'Excellent performance. Keep it up!',
      updatedAt: now,
    },
    {
      id: 'st-6a-2',
      classLevel: '6th',
      section: 'A',
      rollNo: 2,
      name: 'Bilal Zeb',
      fatherName: 'Saeed Ullah',
      subjects: makeSubjects('6th', [72, 75, 68, 74, 85, 70, 77]),
      remarks: 'Good effort and steady progress.',
      updatedAt: now,
    },
    {
      id: 'st-6b-3',
      classLevel: '6th',
      section: 'B',
      rollNo: 3,
      name: 'Hamza Ali',
      fatherName: 'Aslam Khan',
      subjects: makeSubjects('6th', [64, 70, 61, 66, 78, 63, 72]),
      remarks: 'Promising student. Focus more on Mathematics.',
      updatedAt: now,
    },
    // Class 7th
    {
      id: 'st-7a-1',
      classLevel: '7th',
      section: 'A',
      rollNo: 1,
      name: 'Usman Shah',
      fatherName: 'Farooq Shah',
      subjects: makeSubjects('7th', [89, 85, 92, 87, 94, 84, 90]),
      remarks: 'Outstanding position holder!',
      updatedAt: now,
    },
    {
      id: 'st-7a-2',
      classLevel: '7th',
      section: 'A',
      rollNo: 2,
      name: 'Zain Iqbal',
      fatherName: 'Iqbal Hussain',
      subjects: makeSubjects('7th', [76, 74, 79, 73, 84, 71, 80]),
      remarks: 'Very good work throughout the term.',
      updatedAt: now,
    },
    {
      id: 'st-7b-3',
      classLevel: '7th',
      section: 'B',
      rollNo: 3,
      name: 'Saad Rahman',
      fatherName: 'Abdul Rahman',
      subjects: makeSubjects('7th', [58, 62, 55, 60, 74, 61, 65]),
      remarks: 'Satisfactory. More revision recommended.',
      updatedAt: now,
    },
    // Class 8th
    {
      id: 'st-8a-1',
      classLevel: '8th',
      section: 'A',
      rollNo: 1,
      name: 'Samiullah Yousafzai',
      fatherName: 'Amjad Ali',
      subjects: makeSubjects('8th', [86, 81, 90, 88, 92, 83, 89]),
      remarks: 'Brilliant science aptitude and dedication.',
      updatedAt: now,
    },
    {
      id: 'st-8a-2',
      classLevel: '8th',
      section: 'A',
      rollNo: 2,
      name: 'Talha Malik',
      fatherName: 'Nadeem Malik',
      subjects: makeSubjects('8th', [70, 72, 75, 78, 82, 69, 76]),
      remarks: 'Consistent performance across all subjects.',
      updatedAt: now,
    },
    {
      id: 'st-8c-3',
      classLevel: '8th',
      section: 'C',
      rollNo: 3,
      name: 'Danish Swati',
      fatherName: 'Kamran Swati',
      subjects: makeSubjects('8th', [61, 66, 58, 64, 75, 62, 68]),
      remarks: 'Good improvement this semester.',
      updatedAt: now,
    },
    // Class 9th
    {
      id: 'st-9a-1',
      classLevel: '9th',
      section: 'A',
      rollNo: 1,
      name: 'Muhammad Abdullah',
      fatherName: 'Faisal Khan',
      subjects: makeSubjects('9th', [88, 84, 94, 90, 87, 89, 93, 86]),
      remarks: 'Distinction performance. Proud of you!',
      updatedAt: now,
    },
    {
      id: 'st-9a-2',
      classLevel: '9th',
      section: 'A',
      rollNo: 2,
      name: 'Huzaifa Ahmad',
      fatherName: 'Imran Ahmad',
      subjects: makeSubjects('9th', [74, 76, 80, 72, 71, 77, 85, 79]),
      remarks: 'Very good board preparation.',
      updatedAt: now,
    },
    {
      id: 'st-9b-3',
      classLevel: '9th',
      section: 'B',
      rollNo: 3,
      name: 'Fahad Khattak',
      fatherName: 'Waqas Khattak',
      subjects: makeSubjects('9th', [62, 68, 54, 58, 56, 61, 74, 65]),
      remarks: 'Keep practicing Science and Mathematics.',
      updatedAt: now,
    },
    // Class 10th
    {
      id: 'st-10a-1',
      classLevel: '10th',
      section: 'A',
      rollNo: 1,
      name: 'Shahzaib Khan',
      fatherName: 'Arslan Khan',
      subjects: makeSubjects('10th', [91, 87, 96, 92, 90, 93, 95, 89]),
      remarks: 'Exceptional SSC Board result — School Topper!',
      updatedAt: now,
    },
    {
      id: 'st-10a-2',
      classLevel: '10th',
      section: 'A',
      rollNo: 2,
      name: 'Haris Afridi',
      fatherName: 'Sohail Afridi',
      subjects: makeSubjects('10th', [78, 80, 82, 75, 74, 79, 86, 81]),
      remarks: 'Excellent effort. Ready for college!',
      updatedAt: now,
    },
    {
      id: 'st-10b-3',
      classLevel: '10th',
      section: 'B',
      rollNo: 3,
      name: 'Yasir Mahmood',
      fatherName: 'Tariq Mahmood',
      subjects: makeSubjects('10th', [66, 71, 64, 62, 60, 65, 77, 68]),
      remarks: 'Good pass result. Best wishes ahead.',
      updatedAt: now,
    },
  ];
}

function buildInitialState(): ResultPortalState {
  return {
    teacherPassword: DEFAULT_TEACHER_PASSWORD,
    passwordUpdatedAt: new Date().toISOString(),
    students: buildSeedStudents(),
  };
}

let cachedState: ResultPortalState | null = null;

export function loadResultPortalState(): ResultPortalState {
  if (cachedState) return cachedState;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<ResultPortalState>;
      if (Array.isArray(parsed.students)) {
        cachedState = {
          teacherPassword:
            typeof parsed.teacherPassword === 'string' && parsed.teacherPassword.length >= 4
              ? parsed.teacherPassword
              : DEFAULT_TEACHER_PASSWORD,
          passwordUpdatedAt: parsed.passwordUpdatedAt || new Date().toISOString(),
          students: parsed.students,
        };
        return cachedState;
      }
    }
  } catch {
    // fallback to seed state
  }
  const initial = buildInitialState();
  saveResultPortalState(initial, false);
  return initial;
}

function saveResultPortalState(next: ResultPortalState, notify = true): void {
  cachedState = next;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
  if (notify && typeof window !== 'undefined') {
    window.dispatchEvent(new Event(UPDATE_EVENT));
  }
}

export function subscribeResultPortal(callback: () => void): () => void {
  const onLocal = () => callback();
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) {
      cachedState = null;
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

export function verifyTeacherPassword(input: string): boolean {
  const state = loadResultPortalState();
  return input.trim() === state.teacherPassword;
}

export function changeTeacherPassword(
  oldPassword: string,
  newPassword: string,
): { ok: boolean; error?: string } {
  const state = loadResultPortalState();
  const cleanOld = oldPassword.trim();
  const cleanNew = newPassword.trim();

  if (!cleanOld) return { ok: false, error: 'Please enter your current password.' };
  if (cleanOld !== state.teacherPassword) {
    return { ok: false, error: 'Old password is incorrect.' };
  }
  if (cleanNew.length < 4 || cleanNew.length > 32) {
    return { ok: false, error: 'New password must be between 4 and 32 characters.' };
  }

  saveResultPortalState({
    ...state,
    teacherPassword: cleanNew,
    passwordUpdatedAt: new Date().toISOString(),
  });
  return { ok: true };
}

export function findStudentResult(
  classLevel: ClassLevel,
  rollNo: number,
  section?: 'ALL' | SectionLetter,
): StudentResultRecord | null {
  const state = loadResultPortalState();
  return (
    state.students.find((st) => {
      if (st.classLevel !== classLevel || st.rollNo !== rollNo) return false;
      if (section && section !== 'ALL' && st.section !== section) return false;
      return true;
    }) || null
  );
}

export function upsertStudentResult(
  record: Omit<StudentResultRecord, 'updatedAt'>,
): { ok: boolean; student?: StudentResultRecord; error?: string } {
  const state = loadResultPortalState();
  const cleanName = record.name.trim();
  if (!cleanName) {
    return { ok: false, error: 'Student name is required.' };
  }
  if (!Number.isFinite(record.rollNo) || record.rollNo <= 0) {
    return { ok: false, error: 'Please enter a valid Roll Number (1 or higher).' };
  }

  const duplicate = state.students.find(
    (st) =>
      st.id !== record.id &&
      st.classLevel === record.classLevel &&
      st.rollNo === record.rollNo,
  );
  if (duplicate) {
    return {
      ok: false,
      error: `Roll No ${record.rollNo} already exists in Class ${record.classLevel} (${duplicate.name}). Please use a different Roll No.`,
    };
  }

  const cleanedSubjects = record.subjects
    .filter((s) => s.name.trim())
    .map((s) => {
      const total = Number.isFinite(s.total) && s.total > 0 ? Math.round(s.total) : 100;
      const obtained = Number.isFinite(s.obtained)
        ? Math.max(0, Math.min(total, Number(s.obtained)))
        : 0;
      return {
        id: s.id || createId('sub'),
        name: s.name.trim(),
        obtained,
        total,
      };
    });

  if (cleanedSubjects.length === 0) {
    return { ok: false, error: 'Please add at least one subject with marks.' };
  }

  const savedRecord: StudentResultRecord = {
    ...record,
    name: cleanName,
    fatherName: record.fatherName.trim(),
    remarks: record.remarks.trim(),
    subjects: cleanedSubjects,
    updatedAt: new Date().toISOString(),
  };

  const exists = state.students.some((st) => st.id === savedRecord.id);
  const nextStudents = exists
    ? state.students.map((st) => (st.id === savedRecord.id ? savedRecord : st))
    : [...state.students, savedRecord];

  nextStudents.sort((a, b) => {
    const cDiff = CLASS_LEVELS.indexOf(a.classLevel) - CLASS_LEVELS.indexOf(b.classLevel);
    if (cDiff !== 0) return cDiff;
    return a.rollNo - b.rollNo;
  });

  saveResultPortalState({
    ...state,
    students: nextStudents,
  });

  return { ok: true, student: savedRecord };
}

export function deleteStudentResult(studentId: string): void {
  const state = loadResultPortalState();
  saveResultPortalState({
    ...state,
    students: state.students.filter((st) => st.id !== studentId),
  });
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
