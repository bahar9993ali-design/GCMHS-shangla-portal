import { PAKISTAN_TIMEZONE, normalizeDigits } from './whatsapp';

export const SCHOOL_TITLE = 'GCMHS - Centennial Model High School Shangla';
export const SCHOOL_SUBTITLE = 'Alpuri, Shangla · Khyber Pakhtunkhwa';

export type ResultClassLevel = '6th' | '7th' | '8th' | '9th' | '10th';
export type ResultSection = 'A' | 'B' | 'C';
export type AttendanceStatus = 'present' | 'absent';
export type StudentSubgroup = 'all' | 'toppers' | 'fail' | 'absent';
export type SchoolLetterPreset = 'exam' | 'program' | 'event';

export const RESULT_CLASSES: ResultClassLevel[] = ['6th', '7th', '8th', '9th', '10th'];
export const RESULT_SECTIONS: ResultSection[] = ['A', 'B', 'C'];
export const STUDENTS_PER_CLASS_SECTION = 110;
export const MAX_STUDENTS_PER_SECTION = 110;

export const DEFAULT_SUBJECT_NAMES: string[] = [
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

export const SENIOR_SUBJECT_NAMES: string[] = [
  'Urdu',
  'English',
  'Maths',
  'Physics',
  'Chemistry',
  'Biology',
  'Islamiat',
  'Pak Study',
  'Computer',
  'Tarjuma Quran',
];

const STORAGE_KEY = 'gcmhs_final_results_v1';
export const DATA_UPDATED_EVENT = 'gcmhs:data-updated';

export interface ClassExamLetter {
  examDate: string;
  subject: string;
  updatedAt: string;
}

export interface SubjectScore {
  id: string;
  name: string;
  obtained: number;
  total: number;
}

export interface StudentCardRecord {
  id: string;
  classLevel: ResultClassLevel;
  section: ResultSection;
  rollNo: number;
  name: string;
  fatherName: string;
  parentWhatsapp: string;
  sem1: SubjectScore[];
  sem2: SubjectScore[];
  isCustom?: boolean;
}

export interface SummaryMetrics {
  obtained: number;
  total: number;
  percentage: number;
  grade: string;
  passed: boolean;
  statusLabel: 'PASS' | 'FAIL';
}

export interface ComputedStudentResult {
  hasSemesters: boolean;
  sem1: SummaryMetrics;
  sem2: SummaryMetrics;
  combine: SummaryMetrics;
}

export interface SectionClassMeta {
  teacherName: string;
  subject: string;
  teacherPhone: string;
}

interface StoredStudentOverride {
  name: string;
  fatherName: string;
  rollNo?: number;
  parentWhatsapp?: string;
  sem1: SubjectScore[];
  sem2: SubjectScore[];
}

interface StoredSectionData {
  teacherName?: string;
  subject?: string;
  teacherPhone?: string;
  students?: Record<string, StoredStudentOverride>;
  customStudents?: StudentCardRecord[];
  deletedIds?: string[];
  /** attendance[dateKey][studentId] = 'present' | 'absent' */
  attendance?: Record<string, Record<string, AttendanceStatus>>;
  examLetter?: ClassExamLetter;
}

interface PersistedResultsState {
  principalName?: string;
  sections: Record<string, StoredSectionData>;
}

const DEFAULT_CLASS_META: Record<string, SectionClassMeta> = {
  '6th-A': { teacherName: 'Sir Bahar Ali', subject: 'English', teacherPhone: '' },
  '6th-B': { teacherName: 'Sir Amjad Ali', subject: 'Urdu', teacherPhone: '' },
  '6th-C': { teacherName: 'Sir Waqar Khan', subject: 'Maths', teacherPhone: '' },
  '7th-A': { teacherName: 'Sir Saeed Ullah', subject: 'Science', teacherPhone: '' },
  '7th-B': { teacherName: 'Sir Tariq Mahmood', subject: 'Islamiat', teacherPhone: '' },
  '7th-C': { teacherName: 'Sir Irfan Shah', subject: 'Pak Study', teacherPhone: '' },
  '8th-A': { teacherName: 'Sir Kamran Yousafzai', subject: 'Science', teacherPhone: '' },
  '8th-B': { teacherName: 'Sir Nadeem Swati', subject: 'Maths', teacherPhone: '' },
  '8th-C': { teacherName: 'Sir Faisal Rahman', subject: 'Computer', teacherPhone: '' },
  '9th-A': { teacherName: 'Sir Rashid Iqbal', subject: 'Physics', teacherPhone: '' },
  '9th-B': { teacherName: 'Sir Zahid Khan', subject: 'Chemistry', teacherPhone: '' },
  '9th-C': { teacherName: 'Sir Khalid Afridi', subject: 'Biology', teacherPhone: '' },
  '10th-A': { teacherName: 'Sir Sohail Khattak', subject: 'Maths', teacherPhone: '' },
  '10th-B': { teacherName: 'Sir Arslan Malik', subject: 'English', teacherPhone: '' },
  '10th-C': { teacherName: 'Sir Naveed Akhtar', subject: 'Pak Study', teacherPhone: '' },
};

const STUDENT_FIRST_NAMES = [
  'Sohail', 'Ahmed', 'Bilal', 'Hamza', 'Usman', 'Hassan', 'Hussain', 'Zain', 'Saad', 'Umar',
  'Abdullah', 'Talha', 'Faisal', 'Imran', 'Kamran', 'Salman', 'Waqas', 'Danish', 'Adnan', 'Tariq',
  'Zubair', 'Noman', 'Arslan', 'Fahad', 'Asad', 'Rehan', 'Junaid', 'Shahzaib', 'Irfan', 'Farhan',
  'Haris', 'Yasir', 'Taimoor', 'Nadeem', 'Waseem', 'Kashif', 'Shoaib', 'Rizwan', 'Ahsan', 'Taha',
  'Huzaifa', 'Hammad', 'Ubaid', 'Waqar', 'Ibrahim', 'Ismail', 'Yousaf', 'Dawood', 'Muneeb', 'Awais',
];

const FATHER_FIRST_NAMES = [
  'Muhammad', 'Tariq', 'Saeed', 'Aslam', 'Farooq', 'Iqbal', 'Amjad', 'Nadeem', 'Kamran', 'Faisal',
  'Imran', 'Anwar', 'Javed', 'Rashid', 'Mahmood', 'Aziz', 'Kareem', 'Akram', 'Noor', 'Bashir',
  'Khalid', 'Zahid', 'Hamid', 'Majid', 'Sabir', 'Shakir', 'Tahir', 'Nasir', 'Rafiq', 'Saleem',
];

const LAST_NAMES = [
  'Khan', 'Ali', 'Ahmad', 'Shah', 'Zeb', 'Ullah', 'Rahman', 'Malik', 'Bacha', 'Raza',
  'Yousafzai', 'Swati', 'Afridi', 'Qureshi', 'Farooq', 'Hussain', 'Nawaz', 'Babar', 'Khattak', 'Alam',
];

export function isSemesterClass(classLevel: ResultClassLevel): boolean {
  return classLevel === '6th' || classLevel === '7th' || classLevel === '8th';
}

export function getDefaultSubjectNames(classLevel: ResultClassLevel): string[] {
  return isSemesterClass(classLevel) ? DEFAULT_SUBJECT_NAMES : SENIOR_SUBJECT_NAMES;
}

export function makeSectionKey(classLevel: ResultClassLevel, section: ResultSection): string {
  return `${classLevel}-${section}`;
}

export function getAllClassSectionKeys(): Array<{
  classLevel: ResultClassLevel;
  section: ResultSection;
  key: string;
  label: string;
}> {
  const list: Array<{
    classLevel: ResultClassLevel;
    section: ResultSection;
    key: string;
    label: string;
  }> = [];
  for (const classLevel of RESULT_CLASSES) {
    for (const section of RESULT_SECTIONS) {
      list.push({
        classLevel,
        section,
        key: makeSectionKey(classLevel, section),
        label: `${classLevel} ${section}`,
      });
    }
  }
  return list;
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
    return new Date(Date.UTC(y, m - 1, d, 12, 0, 0))
      .toLocaleDateString('en-PK', {
        timeZone: PAKISTAN_TIMEZONE,
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      })
      .replace(/\s+/g, '-');
  } catch {
    return key;
  }
}

function getSectionSeed(classLevel: ResultClassLevel, section: ResultSection): number {
  const c = RESULT_CLASSES.indexOf(classLevel);
  const s = RESULT_SECTIONS.indexOf(section);
  return Math.max(0, c) * 3 + Math.max(0, s);
}

function loadPersisted(): PersistedResultsState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedResultsState>;
      if (parsed && parsed.sections && typeof parsed.sections === 'object') {
        return {
          principalName: parsed.principalName || 'Principal Shahid',
          sections: parsed.sections,
        };
      }
    }
  } catch {
    // ignore read errors
  }
  return { principalName: 'Principal Shahid', sections: {} };
}

function savePersisted(state: PersistedResultsState): void {
  try {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      window.dispatchEvent(new CustomEvent(DATA_UPDATED_EVENT));
    }
  } catch {
    // ignore quota errors
  }
}

export function getClassExamLetter(
  classLevel: ResultClassLevel,
  section: ResultSection,
): ClassExamLetter | null {
  const key = makeSectionKey(classLevel, section);
  const stored = loadPersisted().sections[key]?.examLetter;
  if (!stored || typeof stored !== 'object') return null;
  if (typeof stored.examDate !== 'string' && typeof stored.subject !== 'string') {
    return null;
  }
  return {
    examDate: stored.examDate || '',
    subject: stored.subject || '',
    updatedAt: stored.updatedAt || '',
  };
}

export function saveClassExamLetter(
  classLevel: ResultClassLevel,
  section: ResultSection,
  input: { examDate: string; subject: string },
): void {
  const key = makeSectionKey(classLevel, section);
  const state = loadPersisted();
  const existing = state.sections[key] || {};
  savePersisted({
    ...state,
    sections: {
      ...state.sections,
      [key]: {
        ...existing,
        examLetter: {
          examDate: input.examDate,
          subject: input.subject,
          updatedAt: new Date().toISOString(),
        },
      },
    },
  });
}

export function getPrincipalName(): string {
  return loadPersisted().principalName || 'Principal Shahid';
}

export function savePrincipalName(name: string): void {
  const state = loadPersisted();
  savePersisted({
    ...state,
    principalName: name.trim() || 'Principal Shahid',
  });
}

function buildDeterministicScores(
  names: string[],
  sectionSeed: number,
  rollNo: number,
  semOffset: number,
  prefix: string,
  baseTarget: number,
): SubjectScore[] {
  return names.map((subjectName, idx) => {
    const variance =
      ((rollNo * 13 + idx * 17 + sectionSeed * 11 + semOffset * 7) % 17) - 8;
    const obtained = Math.max(24, Math.min(99, Math.round(baseTarget + variance)));
    return {
      id: `${prefix}-${idx + 1}`,
      name: subjectName,
      obtained,
      total: 100,
    };
  });
}

function buildDefaultStudents(
  classLevel: ResultClassLevel,
  section: ResultSection,
): StudentCardRecord[] {
  const sectionSeed = getSectionSeed(classLevel, section);
  const subNames = getDefaultSubjectNames(classLevel);
  const list: StudentCardRecord[] = [];

  for (let roll = 1; roll <= STUDENTS_PER_CLASS_SECTION; roll++) {
    let name: string;
    let fatherName: string;
    let baseSem1: number;
    let baseSem2: number;

    if (classLevel === '6th' && section === 'A' && roll === 1) {
      name = 'Ahmed Khan';
      fatherName = 'Farooq Khan';
      baseSem1 = 93;
      baseSem2 = 92;
    } else if (classLevel === '6th' && section === 'A' && roll === 2) {
      name = 'Sohail Khan';
      fatherName = 'Muhammad Khan';
      const s1Exact = [78, 85, 90, 65, 88, 72, 95, 80, 70, 92];
      const s2Exact = [70, 65, 80, 75, 80, 70, 85, 75, 68, 82];
      list.push({
        id: `${classLevel}-${section}-R${String(roll).padStart(2, '0')}`,
        classLevel,
        section,
        rollNo: roll,
        name,
        fatherName,
        parentWhatsapp: '',
        sem1: DEFAULT_SUBJECT_NAMES.map((sub, i) => ({
          id: `s1-${i + 1}`,
          name: sub,
          obtained: s1Exact[i],
          total: 100,
        })),
        sem2: DEFAULT_SUBJECT_NAMES.map((sub, i) => ({
          id: `s2-${i + 1}`,
          name: sub,
          obtained: s2Exact[i],
          total: 100,
        })),
      });
      continue;
    } else if (classLevel === '6th' && section === 'A' && roll === 3) {
      name = 'Haris Ali';
      fatherName = 'Tariq Ali';
      baseSem1 = 91;
      baseSem2 = 89;
    } else if (classLevel === '6th' && section === 'A' && roll === 4) {
      name = 'Bilal Khan';
      fatherName = 'Aslam Khan';
      baseSem1 = 89;
      baseSem2 = 89;
    } else {
      const first =
        STUDENT_FIRST_NAMES[(sectionSeed * 19 + roll * 7 + 3) % STUDENT_FIRST_NAMES.length];
      const last = LAST_NAMES[(sectionSeed * 11 + roll * 13 + 5) % LAST_NAMES.length];
      const fatherFirst =
        FATHER_FIRST_NAMES[(sectionSeed * 17 + roll * 5 + 2) % FATHER_FIRST_NAMES.length];
      name = `${first} ${last}`;
      fatherName = `${fatherFirst} ${last}`;
      baseSem1 = 48 + ((sectionSeed * 13 + roll * 19) % 41);
      baseSem2 = 49 + ((sectionSeed * 17 + roll * 23) % 40);
      if (roll === 109 || roll === 110) {
        baseSem1 = 34;
        baseSem2 = 35;
      }
    }

    list.push({
      id: `${classLevel}-${section}-R${String(roll).padStart(2, '0')}`,
      classLevel,
      section,
      rollNo: roll,
      name,
      fatherName,
      parentWhatsapp: '',
      sem1: buildDeterministicScores(subNames, sectionSeed, roll, 1, 's1', baseSem1),
      sem2: buildDeterministicScores(subNames, sectionSeed, roll, 2, 's2', baseSem2),
    });
  }

  return list;
}

export function getSectionResultData(
  classLevel: ResultClassLevel,
  section: ResultSection,
): { meta: SectionClassMeta; students: StudentCardRecord[] } {
  const key = makeSectionKey(classLevel, section);
  const stored = loadPersisted().sections[key];
  const def = DEFAULT_CLASS_META[key] || {
    teacherName: 'Class Teacher',
    subject: 'General',
    teacherPhone: '',
  };
  const meta: SectionClassMeta = {
    teacherName: stored?.teacherName?.trim() || def.teacherName,
    subject: stored?.subject?.trim() || def.subject,
    teacherPhone: normalizeDigits(stored?.teacherPhone || def.teacherPhone || ''),
  };

  const deletedSet = new Set(
    Array.isArray(stored?.deletedIds)
      ? stored.deletedIds.filter((id): id is string => typeof id === 'string')
      : [],
  );
  const baseStudents = buildDefaultStudents(classLevel, section).filter(
    (s) => !deletedSet.has(s.id),
  );
  const fallbackSubjects = (prefix: string): SubjectScore[] =>
    getDefaultSubjectNames(classLevel).map((subName, idx) => ({
      id: `${prefix}-${idx + 1}`,
      name: subName,
      obtained: 0,
      total: 100,
    }));
  const customStudents = (Array.isArray(stored?.customStudents) ? stored.customStudents : [])
    .filter(
      (s): s is StudentCardRecord =>
        Boolean(s && typeof s === 'object' && typeof s.id === 'string' && s.id.trim()),
    )
    .filter((s) => !deletedSet.has(s.id))
    .map((s, idx) => ({
      ...s,
      classLevel: RESULT_CLASSES.includes(s.classLevel) ? s.classLevel : classLevel,
      section: RESULT_SECTIONS.includes(s.section) ? s.section : section,
      rollNo: Number.isFinite(Number(s.rollNo)) ? Number(s.rollNo) : STUDENTS_PER_CLASS_SECTION + idx + 1,
      name: typeof s.name === 'string' && s.name.trim() ? s.name : 'Student',
      fatherName: typeof s.fatherName === 'string' ? s.fatherName : '',
      parentWhatsapp: typeof s.parentWhatsapp === 'string' ? normalizeDigits(s.parentWhatsapp) : '',
      sem1: Array.isArray(s.sem1) && s.sem1.length > 0 ? s.sem1 : fallbackSubjects('s1'),
      sem2: Array.isArray(s.sem2) && s.sem2.length > 0 ? s.sem2 : fallbackSubjects('s2'),
    }));

  const combined = [...baseStudents, ...customStudents].map((st) => {
    const ov = stored?.students && typeof stored.students === 'object' ? stored.students[st.id] : undefined;
    if (!ov || typeof ov !== 'object') return st;
    return {
      ...st,
      name: typeof ov.name === 'string' && ov.name.trim() ? ov.name.trim() : st.name,
      fatherName: typeof ov.fatherName === 'string' ? ov.fatherName.trim() : st.fatherName,
      rollNo:
        typeof ov.rollNo === 'number' && Number.isFinite(ov.rollNo) && ov.rollNo > 0
          ? Math.round(ov.rollNo)
          : st.rollNo,
      parentWhatsapp:
        ov.parentWhatsapp !== undefined
          ? normalizeDigits(ov.parentWhatsapp)
          : st.parentWhatsapp,
      sem1: Array.isArray(ov.sem1) && ov.sem1.length === 10 ? ov.sem1 : st.sem1,
      sem2: Array.isArray(ov.sem2) && ov.sem2.length === 10 ? ov.sem2 : st.sem2,
    };
  });

  combined.sort((a, b) => a.rollNo - b.rollNo);
  return { meta, students: combined };
}

export function saveSectionClassMeta(
  classLevel: ResultClassLevel,
  section: ResultSection,
  meta: Partial<SectionClassMeta>,
): void {
  const key = makeSectionKey(classLevel, section);
  const state = loadPersisted();
  const existing = state.sections[key] || {};
  const def = DEFAULT_CLASS_META[key] || {
    teacherName: 'Class Teacher',
    subject: 'General',
    teacherPhone: '',
  };

  savePersisted({
    ...state,
    sections: {
      ...state.sections,
      [key]: {
        ...existing,
        teacherName:
          meta.teacherName !== undefined
            ? meta.teacherName.trim() || def.teacherName
            : existing.teacherName || def.teacherName,
        subject:
          meta.subject !== undefined
            ? meta.subject.trim() || def.subject
            : existing.subject || def.subject,
        teacherPhone:
          meta.teacherPhone !== undefined
            ? normalizeDigits(meta.teacherPhone)
            : existing.teacherPhone || '',
      },
    },
  });
}

function clampTenSubjects(
  list: SubjectScore[],
  prefix: string,
  classLevel: ResultClassLevel,
): SubjectScore[] {
  const defaults = getDefaultSubjectNames(classLevel);
  return Array.from({ length: 10 }, (_, idx) => {
    const s = list[idx];
    return {
      id: s?.id || `${prefix}-${idx + 1}`,
      name: s?.name?.trim() || defaults[idx],
      obtained: Number.isFinite(s?.obtained)
        ? Math.max(0, Math.min(100, Math.round(s!.obtained)))
        : 0,
      total: 100,
    };
  });
}

export function saveStudentMarks(student: StudentCardRecord): void {
  const key = makeSectionKey(student.classLevel, student.section);
  const state = loadPersisted();
  const existing = state.sections[key] || {};

  savePersisted({
    ...state,
    sections: {
      ...state.sections,
      [key]: {
        ...existing,
        students: {
          ...(existing.students || {}),
          [student.id]: {
            name: student.name.trim() || 'Student',
            fatherName: student.fatherName.trim(),
            rollNo:
              Number.isFinite(student.rollNo) && student.rollNo > 0
                ? Math.round(student.rollNo)
                : undefined,
            parentWhatsapp: normalizeDigits(student.parentWhatsapp || ''),
            sem1: clampTenSubjects(student.sem1, 's1', student.classLevel),
            sem2: clampTenSubjects(student.sem2, 's2', student.classLevel),
          },
        },
      },
    },
  });
}

function distributeMarksAcrossSubjects(
  subjects: SubjectScore[],
  targetObtained: number,
  prefix: string,
  classLevel: ResultClassLevel,
): SubjectScore[] {
  const base = clampTenSubjects(subjects, prefix, classLevel);
  const count = base.length;
  const maxTotal = count * 100;
  const clampedTarget = Math.max(0, Math.min(maxTotal, Math.round(targetObtained)));
  const currentSum = base.reduce((sum, s) => sum + s.obtained, 0);

  let rawValues: number[];
  if (currentSum <= 0) {
    const avg = clampedTarget / count;
    rawValues = base.map(() => Math.floor(avg));
  } else {
    rawValues = base.map((s) =>
      Math.max(0, Math.min(100, Math.floor((s.obtained / currentSum) * clampedTarget))),
    );
  }

  let remainder = clampedTarget - rawValues.reduce((a, b) => a + b, 0);
  // Distribute remainder +1 or -1 evenly while clamping to 0..100
  let safety = 0;
  while (remainder !== 0 && safety < 5000) {
    const idx = safety % count;
    if (remainder > 0 && rawValues[idx] < 100) {
      rawValues[idx] += 1;
      remainder -= 1;
    } else if (remainder < 0 && rawValues[idx] > 0) {
      rawValues[idx] -= 1;
      remainder += 1;
    }
    safety += 1;
  }

  return base.map((s, idx) => ({
    ...s,
    obtained: rawValues[idx],
    total: 100,
  }));
}

export function updateSchoolTopperRecord(params: {
  sourceClass: ResultClassLevel;
  sourceSection: ResultSection;
  studentId: string;
  name: string;
  fatherName: string;
  targetClass: ResultClassLevel;
  targetSection: ResultSection;
  rollNo: number;
  targetObtained: number;
}): boolean {
  const { students } = getSectionResultData(params.sourceClass, params.sourceSection);
  const existingStudent = students.find((s) => s.id === params.studentId);
  if (!existingStudent) return false;

  const hasSem = isSemesterClass(params.targetClass);
  const maxMarks = hasSem ? 2000 : 1000;
  const clampedObtained = Math.max(0, Math.min(maxMarks, Math.round(params.targetObtained)));

  const nextSem1Obt = hasSem ? Math.round(clampedObtained / 2) : clampedObtained;
  const nextSem2Obt = hasSem ? clampedObtained - nextSem1Obt : existingStudent.sem2.reduce((s, r) => s + r.obtained, 0);

  const nextSem1 = distributeMarksAcrossSubjects(
    existingStudent.sem1,
    nextSem1Obt,
    's1',
    params.targetClass,
  );
  const nextSem2 = hasSem
    ? distributeMarksAcrossSubjects(existingStudent.sem2, nextSem2Obt, 's2', params.targetClass)
    : clampTenSubjects(existingStudent.sem2, 's2', params.targetClass);

  const cleanRoll = Math.max(1, Math.round(params.rollNo || existingStudent.rollNo || 1));

  // Same section: update in place directly
  if (
    params.sourceClass === params.targetClass &&
    params.sourceSection === params.targetSection
  ) {
    saveStudentMarks({
      ...existingStudent,
      name: params.name.trim() || existingStudent.name,
      fatherName: params.fatherName.trim(),
      rollNo: cleanRoll,
      sem1: nextSem1,
      sem2: nextSem2,
    });
    return true;
  }

  // Class or Section changed: move student cleanly from old section to new section
  const oldKey = makeSectionKey(params.sourceClass, params.sourceSection);
  const newKey = makeSectionKey(params.targetClass, params.targetSection);
  const state = loadPersisted();
  const oldSec = state.sections[oldKey] || {};
  const newSec = state.sections[newKey] || {};

  const movedRecord: StudentCardRecord = {
    ...existingStudent,
    id: `${newKey}-MOVED-${Date.now().toString(36)}`,
    classLevel: params.targetClass,
    section: params.targetSection,
    rollNo: cleanRoll,
    name: params.name.trim() || existingStudent.name,
    fatherName: params.fatherName.trim(),
    sem1: nextSem1,
    sem2: nextSem2,
    isCustom: true,
  };

  savePersisted({
    ...state,
    sections: {
      ...state.sections,
      [oldKey]: {
        ...oldSec,
        deletedIds: Array.from(new Set([...(oldSec.deletedIds || []), existingStudent.id])),
      },
      [newKey]: {
        ...newSec,
        customStudents: [...(newSec.customStudents || []), movedRecord],
      },
    },
  });
  return true;
}

export function updateStudentParentPhone(
  classLevel: ResultClassLevel,
  section: ResultSection,
  student: StudentCardRecord,
  rawPhone: string,
): void {
  saveStudentMarks({
    ...student,
    classLevel,
    section,
    parentWhatsapp: normalizeDigits(rawPhone),
  });
}

export function addStudentToSection(params: {
  classLevel: ResultClassLevel;
  section: ResultSection;
  name: string;
  fatherName: string;
  parentWhatsapp?: string;
}): StudentCardRecord | null {
  const key = makeSectionKey(params.classLevel, params.section);
  const current = getSectionResultData(params.classLevel, params.section).students;
  if (current.length >= MAX_STUDENTS_PER_SECTION) {
    return null;
  }
  const maxRoll = current.reduce((m, s) => Math.max(m, s.rollNo), 0);
  const subNames = getDefaultSubjectNames(params.classLevel);
  const newStudent: StudentCardRecord = {
    id: `${key}-CUST-${Date.now().toString(36)}`,
    classLevel: params.classLevel,
    section: params.section,
    rollNo: maxRoll + 1,
    name: params.name.trim() || `Student ${maxRoll + 1}`,
    fatherName: params.fatherName.trim(),
    parentWhatsapp: normalizeDigits(params.parentWhatsapp || ''),
    sem1: subNames.map((n, i) => ({ id: `s1-${i + 1}`, name: n, obtained: 0, total: 100 })),
    sem2: subNames.map((n, i) => ({ id: `s2-${i + 1}`, name: n, obtained: 0, total: 100 })),
    isCustom: true,
  };
  const state = loadPersisted();
  const existing = state.sections[key] || {};
  savePersisted({
    ...state,
    sections: {
      ...state.sections,
      [key]: {
        ...existing,
        customStudents: [...(existing.customStudents || []), newStudent],
      },
    },
  });
  return newStudent;
}

export function deleteStudentRecord(
  classLevel: ResultClassLevel,
  section: ResultSection,
  studentId: string,
): void {
  const key = makeSectionKey(classLevel, section);
  const state = loadPersisted();
  const existing = state.sections[key] || {};
  const nextDeleted = Array.from(new Set([...(existing.deletedIds || []), studentId]));
  savePersisted({
    ...state,
    sections: {
      ...state.sections,
      [key]: {
        ...existing,
        deletedIds: nextDeleted,
      },
    },
  });
}

// ── Attendance ───────────────────────────────────────────────────────────────

export function getSectionAttendanceMap(
  classLevel: ResultClassLevel,
  section: ResultSection,
  dateKey: string,
): Record<string, AttendanceStatus> {
  const key = makeSectionKey(classLevel, section);
  return loadPersisted().sections[key]?.attendance?.[dateKey] || {};
}

export function setStudentAttendanceStatus(
  classLevel: ResultClassLevel,
  section: ResultSection,
  dateKey: string,
  studentId: string,
  status: AttendanceStatus,
): void {
  const key = makeSectionKey(classLevel, section);
  const state = loadPersisted();
  const existing = state.sections[key] || {};
  const att = existing.attendance || {};
  const day = att[dateKey] || {};

  savePersisted({
    ...state,
    sections: {
      ...state.sections,
      [key]: {
        ...existing,
        attendance: {
          ...att,
          [dateKey]: {
            ...day,
            [studentId]: status,
          },
        },
      },
    },
  });
}

export function markAllSectionAttendance(
  classLevel: ResultClassLevel,
  section: ResultSection,
  dateKey: string,
  status: AttendanceStatus,
): void {
  const key = makeSectionKey(classLevel, section);
  const students = getSectionResultData(classLevel, section).students;
  const nextDay: Record<string, AttendanceStatus> = {};
  students.forEach((st) => {
    nextDay[st.id] = status;
  });

  const state = loadPersisted();
  const existing = state.sections[key] || {};
  const att = existing.attendance || {};
  savePersisted({
    ...state,
    sections: {
      ...state.sections,
      [key]: {
        ...existing,
        attendance: {
          ...att,
          [dateKey]: nextDay,
        },
      },
    },
  });
}

// ── Calculations ─────────────────────────────────────────────────────────────

export function computeSummary(subjects: SubjectScore[]): SummaryMetrics {
  const list = Array.isArray(subjects) ? subjects : [];
  const obtained = list.reduce(
    (sum, s) =>
      sum + (s && Number.isFinite(Number(s.obtained)) ? Math.max(0, Math.min(100, Number(s.obtained))) : 0),
    0,
  );
  const total = list.length * 100;
  const percentage = total > 0 ? (obtained / total) * 100 : 0;
  const hasFailedSubject = list.some((s) => (Number(s?.obtained) || 0) < 33);
  const passed = total > 0 && percentage >= 33 && !hasFailedSubject;

  let grade = 'F';
  if (!passed) grade = 'F';
  else if (percentage >= 80) grade = 'A+';
  else if (percentage >= 70) grade = 'A';
  else if (percentage >= 60) grade = 'B';
  else if (percentage >= 50) grade = 'C';
  else if (percentage >= 40) grade = 'D';
  else grade = 'E';

  return {
    obtained,
    total,
    percentage,
    grade,
    passed,
    statusLabel: passed ? 'PASS' : 'FAIL',
  };
}

export function computeStudentResult(student: StudentCardRecord): ComputedStudentResult {
  const hasSem = isSemesterClass(student.classLevel);
  const sem1List = Array.isArray(student.sem1) ? student.sem1 : [];
  const sem2List = Array.isArray(student.sem2) ? student.sem2 : [];
  const sem1 = computeSummary(sem1List);
  const sem2 = computeSummary(sem2List);
  const combine = hasSem ? computeSummary([...sem1List, ...sem2List]) : sem1;
  return { hasSemesters: hasSem, sem1, sem2, combine };
}

export function formatOrdinal(rank: number): string {
  const mod100 = rank % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${rank}th`;
  switch (rank % 10) {
    case 1:
      return `${rank}st`;
    case 2:
      return `${rank}nd`;
    case 3:
      return `${rank}rd`;
    default:
      return `${rank}th`;
  }
}

export function computeToppersAndPositions(students: StudentCardRecord[]): {
  toppers: Array<{ student: StudentCardRecord; result: ComputedStudentResult; rank: number }>;
  positionMap: Record<string, { rank: number; label: string }>;
} {
  const enriched = students.map((student) => ({
    student,
    result: computeStudentResult(student),
  }));

  const sorted = [...enriched].sort((a, b) => {
    if (b.result.combine.percentage !== a.result.combine.percentage) {
      return b.result.combine.percentage - a.result.combine.percentage;
    }
    return b.result.combine.obtained - a.result.combine.obtained;
  });

  const positionMap: Record<string, { rank: number; label: string }> = {};
  let currentRank = 0;
  let prevObt = -1;

  sorted.forEach((item, idx) => {
    if (item.result.combine.obtained !== prevObt) {
      currentRank = idx + 1;
      prevObt = item.result.combine.obtained;
    }
    positionMap[item.student.id] = {
      rank: currentRank,
      label: formatOrdinal(currentRank),
    };
  });

  const toppers = sorted.slice(0, 3).map((item, idx) => ({
    student: item.student,
    result: item.result,
    rank: idx + 1,
  }));

  return { toppers, positionMap };
}

// ── WhatsApp Message Builders ────────────────────────────────────────────────

function formatSubjectsGridLines(subjects: SubjectScore[]): string[] {
  const rows: string[] = [];
  for (let i = 0; i < subjects.length; i += 3) {
    const chunk = subjects
      .slice(i, i + 3)
      .map((s) => `${s.name.trim() || 'Subject'} ${s.obtained}/100`)
      .join(' | ');
    rows.push(chunk);
  }
  return rows;
}

export function formatStudentCardWhatsAppMessage(params: {
  student: StudentCardRecord;
  teacherName: string;
  teacherPhone?: string;
}): string {
  const { student, teacherName } = params;
  const res = computeStudentResult(student);
  const cleanPhone = normalizeDigits(params.teacherPhone || '');

  const lines = [
    `🏫 *${SCHOOL_TITLE}*`,
    `🏆 *FINAL RESULT - Class ${student.classLevel} Section ${student.section}*`,
    `👨‍🏫 ${teacherName || 'Class Teacher'}${cleanPhone ? ` (${cleanPhone})` : ''}`,
    `--------------------`,
    `*👦 ${student.name.toUpperCase()}*`,
    `👨 Father: ${student.fatherName || '-'}`,
    ``,
  ];

  if (res.hasSemesters) {
    lines.push(
      `📚 *1ST SEMESTER*`,
      ...formatSubjectsGridLines(student.sem1),
      `➡️ *1st Total: ${res.sem1.obtained}/${res.sem1.total} = ${res.sem1.percentage.toFixed(1)}%*`,
      ``,
      `📖 *2ND SEMESTER*`,
      ...formatSubjectsGridLines(student.sem2),
      `➡️ *2nd Total: ${res.sem2.obtained}/${res.sem2.total} = ${res.sem2.percentage.toFixed(1)}%*`,
      ``,
    );
  } else {
    lines.push(`📚 *SUBJECT MARKS*`, ...formatSubjectsGridLines(student.sem1), ``);
  }

  lines.push(
    `🏆 *COMBINE RESULT*`,
    `⭐ *${res.combine.obtained}/${res.combine.total} = ${res.combine.percentage.toFixed(1)}% - GRADE ${res.combine.grade} - ${res.combine.statusLabel} ${res.combine.passed ? '✅' : '❌'}*`,
  );
  return lines.join('\n');
}

export function formatStudentResultSummaryWhatsAppMessage(params: {
  student: StudentCardRecord;
  teacherName: string;
  teacherPhone?: string;
  positionLabel?: string;
}): string {
  const { student, teacherName, positionLabel } = params;
  const res = computeStudentResult(student);
  const cleanPhone = normalizeDigits(params.teacherPhone || '');

  const lines = [
    `🏫 *${SCHOOL_TITLE}*`,
    `👦 *Student Name: ${student.name.toUpperCase()}*`,
    `👨 Father Name: ${student.fatherName || '-'}`,
    `📚 Class: ${student.classLevel} | Section: ${student.section} | Roll #${student.rollNo}`,
    `👨‍🏫 Teacher: ${teacherName || 'Class Teacher'}${cleanPhone ? ` (${cleanPhone})` : ''}`,
    `--------------------`,
  ];

  if (res.hasSemesters) {
    lines.push(
      `*Subjects Marks (1st Semester):*`,
      ...student.sem1.map(
        (s) => `${s.name.trim() || 'Subject'}: ${s.obtained}/${s.total || 100}`,
      ),
      `1st Semester Total: ${res.sem1.obtained}/${res.sem1.total} (${res.sem1.percentage.toFixed(1)}%)`,
      ``,
      `*Subjects Marks (2nd Semester):*`,
      ...student.sem2.map(
        (s) => `${s.name.trim() || 'Subject'}: ${s.obtained}/${s.total || 100}`,
      ),
      `2nd Semester Total: ${res.sem2.obtained}/${res.sem2.total} (${res.sem2.percentage.toFixed(1)}%)`,
      `--------------------`,
      `*FINAL TOTAL:*`,
      `1st Semester Total (${res.sem1.total}) + 2nd Semester Total (${res.sem2.total}) = ${res.combine.total}`,
      `1st Semester Obtained (${res.sem1.obtained}) + 2nd Semester Obtained (${res.sem2.obtained}) = ${res.combine.obtained}`,
      `Final Percentage: ${res.combine.percentage.toFixed(1)}% | Final Grade: ${res.combine.grade}`,
      ...(positionLabel ? [`Position: ${positionLabel}`] : []),
      `*Result: ${res.combine.statusLabel} ${res.combine.passed ? '✅' : '❌'}*`,
    );
  } else {
    lines.push(
      `*Subjects Marks:*`,
      ...student.sem1.map(
        (s) => `${s.name.trim() || 'Subject'}: ${s.obtained}/${s.total || 100}`,
      ),
      `--------------------`,
      `*Total Marks: ${res.combine.total}*`,
      `*Obtained Marks: ${res.combine.obtained}*`,
      `*Percentage: ${res.combine.percentage.toFixed(1)}%*`,
      `*Grade: ${res.combine.grade}*`,
      ...(positionLabel ? [`*Position: ${positionLabel}*`] : []),
      `*Result: ${res.combine.statusLabel} ${res.combine.passed ? '✅' : '❌'}*`,
    );
  }

  return lines.join('\n');
}

export function formatStudentSubjectsOnlyWhatsAppMessage(params: {
  student: StudentCardRecord;
  teacherName: string;
  teacherPhone?: string;
  semester: 'sem1' | 'sem2';
  subjects: SubjectScore[];
}): string {
  const { student, teacherName, semester, subjects } = params;
  const summary = computeSummary(subjects);
  const cleanPhone = normalizeDigits(params.teacherPhone || '');
  const hasSem = isSemesterClass(student.classLevel);
  const semTag = hasSem
    ? semester === 'sem1'
      ? ' (1st Semester)'
      : ' (2nd Semester)'
    : '';

  return [
    `👦 *${student.name.toUpperCase()}* | 👨 ${student.fatherName || '-'}`,
    `🏫 ${SCHOOL_TITLE} | 📚 Class: ${student.classLevel} ${student.section} | 👨‍🏫 Teacher: ${teacherName || 'Class Teacher'}${cleanPhone ? ` (${cleanPhone})` : ''}`,
    `--------------------`,
    `📚 *SUBJECTS MARKS${semTag}:*`,
    ...formatSubjectsGridLines(subjects),
    ``,
    `*Total Marks: ${summary.total} | Obtained Marks: ${summary.obtained} | Percentage: ${summary.percentage.toFixed(1)}% - GRADE ${summary.grade}*`,
  ].join('\n');
}

export function formatBulkResultsWhatsAppMessage(params: {
  classLevel: ResultClassLevel;
  section: ResultSection;
  teacherName: string;
  teacherPhone?: string;
  students: StudentCardRecord[];
  positions: Record<string, { rank: number; label: string }>;
  heading?: string;
  dateKey?: string;
}): string {
  const dateLabel = formatReadableDatePK(params.dateKey);
  const cleanPhone = normalizeDigits(params.teacherPhone || '');

  const blocks = params.students.map((st, idx) => {
    const res = computeStudentResult(st);
    const pos = params.positions[st.id]?.label;

    const lines = [
      `*${idx + 1}. ${st.name.toUpperCase()}* | S/O ${st.fatherName || '-'} | Roll #${st.rollNo}`,
    ];

    if (res.hasSemesters) {
      lines.push(
        `*1st Sem:*`,
        ...formatSubjectsGridLines(st.sem1),
        `1st Total: ${res.sem1.obtained}/${res.sem1.total} (${res.sem1.percentage.toFixed(1)}%)`,
        `*2nd Sem:*`,
        ...formatSubjectsGridLines(st.sem2),
        `2nd Total: ${res.sem2.obtained}/${res.sem2.total} (${res.sem2.percentage.toFixed(1)}%)`,
        `*FINAL:* ${res.sem1.obtained}+${res.sem2.obtained}=${res.combine.obtained}/${res.combine.total} (${res.combine.percentage.toFixed(1)}%) | Grade ${res.combine.grade}${pos ? ` | Pos ${pos}` : ''} | *${res.combine.statusLabel} ${res.combine.passed ? '✅' : '❌'}*`,
      );
    } else {
      lines.push(
        `*Subjects Marks:*`,
        ...formatSubjectsGridLines(st.sem1),
        `*Total:* ${res.combine.obtained}/${res.combine.total} (${res.combine.percentage.toFixed(1)}%) | Grade ${res.combine.grade}${pos ? ` | Pos ${pos}` : ''} | *${res.combine.statusLabel} ${res.combine.passed ? '✅' : '❌'}*`,
      );
    }

    return lines.join('\n');
  });

  return [
    `🏫 *${SCHOOL_TITLE}*`,
    `🏆 *${params.heading || `FULL DETAIL RESULT - Class ${params.classLevel} Section ${params.section}`}*`,
    `👨‍🏫 Teacher: ${params.teacherName || 'Class Teacher'}${cleanPhone ? ` | 📞 ${cleanPhone}` : ''}`,
    `Date: ${dateLabel} | Total Students: ${params.students.length}`,
    `--------------------`,
    ``,
    blocks.join('\n\n--------------------\n\n'),
    ``,
    `--------------------`,
    `*Congratulations to All!*`,
  ].join('\n');
}

export function formatBulkSubjectsWhatsAppMessage(params: {
  classLevel: ResultClassLevel;
  section: ResultSection;
  teacherName: string;
  teacherPhone?: string;
  semester: 'sem1' | 'sem2';
  students: StudentCardRecord[];
  dateKey?: string;
}): string {
  const dateLabel = formatReadableDatePK(params.dateKey);
  const cleanPhone = normalizeDigits(params.teacherPhone || '');
  const hasSem = isSemesterClass(params.classLevel);
  const semLabel = hasSem
    ? params.semester === 'sem1'
      ? '1st Semester'
      : '2nd Semester'
    : 'Subjects Marks';

  const blocks = params.students.map((st, idx) => {
    const subjects = hasSem && params.semester === 'sem2' ? st.sem2 : st.sem1;
    const summary = computeSummary(subjects);
    return [
      `*${idx + 1}. ${st.name.toUpperCase()}* (Roll #${st.rollNo})`,
      `Father: ${st.fatherName || '-'}`,
      ...formatSubjectsGridLines(subjects),
      `*Total: ${summary.obtained}/${summary.total} (${summary.percentage.toFixed(1)}%) - Grade ${summary.grade}*`,
    ].join('\n');
  });

  return [
    `🏫 *${SCHOOL_TITLE}*`,
    `📚 *SUBJECTS MARKS (${semLabel}) - Class ${params.classLevel} Section ${params.section}*`,
    `👨‍🏫 Teacher: ${params.teacherName || 'Class Teacher'}${cleanPhone ? ` | 📞 ${cleanPhone}` : ''}`,
    `Date: ${dateLabel} | Students: ${params.students.length}`,
    `--------------------`,
    ``,
    blocks.join('\n\n--------------------\n\n'),
  ].join('\n');
}

export function formatBulkLetterWhatsAppMessage(params: {
  classLevel: ResultClassLevel;
  section: ResultSection;
  teacherName: string;
  teacherPhone?: string;
  students?: StudentCardRecord[];
  letterBody: string;
  heading: string;
  dateKey?: string;
}): string {
  return [
    `GCMHS - Centennial Model High School Shangla`,
    `*${params.heading}*`,
    ``,
    `Class: *${params.classLevel} - Section ${params.section}*`,
    ``,
    `Dear Students / Dear Parents,`,
    ``,
    params.letterBody.trim(),
    ``,
    `Thank you.`,
    `Principal - GCMHS Shangla`,
  ].join('\n');
}

export function formatIndividualAbsentLetterWhatsApp(params: {
  student: StudentCardRecord;
  teacherName: string;
  teacherPhone?: string;
  dateKey: string;
}): string {
  const dateLabel = formatReadableDatePK(params.dateKey);

  return [
    `GCMHS - Centennial Model High School Shangla`,
    `*ABSENT NOTICE - Class ${params.student.classLevel} ${params.student.section}*`,
    ``,
    `Dear Parent, your son/daughter ${params.student.name} is Absent from school today (${dateLabel}). Please contact school.`,
    ``,
    `Thank you.`,
  ].join('\n');
}

export function formatAttendanceGroupWhatsApp(params: {
  classLevel: ResultClassLevel;
  section: ResultSection;
  teacherName: string;
  teacherPhone?: string;
  dateKey: string;
  students: StudentCardRecord[];
  attendanceMap: Record<string, AttendanceStatus | undefined>;
}): string {
  const dateLabel = formatReadableDatePK(params.dateKey);
  const cleanPhone = normalizeDigits(params.teacherPhone || '');
  let present = 0;
  let absent = 0;

  const cards = params.students.map((st, idx) => {
    const status = params.attendanceMap[st.id];
    if (status === 'present') present++;
    else if (status === 'absent') absent++;
    const emoji = status === 'present' ? '✅' : status === 'absent' ? '❌' : '⬜';
    const label = status === 'present' ? 'PRESENT' : status === 'absent' ? 'ABSENT' : 'UNMARKED';
    return `${emoji} *${idx + 1}. ${st.name}*\n👨 Father: ${st.fatherName || '-'}\n*Status: ${label}*`;
  });

  return [
    `🏫 *${SCHOOL_TITLE}*`,
    `📋 *ATTENDANCE REPORT - Class ${params.classLevel} Section ${params.section}*`,
    `👨‍🏫 ${params.teacherName || 'Class Teacher'}${cleanPhone ? ` | 📞 ${cleanPhone}` : ''}`,
    `Date: ${dateLabel}`,
    `Present: ${present} | Absent: ${absent} | Total: ${params.students.length}`,
    `--------------------`,
    ``,
    cards.join('\n\n--------------------\n\n'),
  ].join('\n');
}

export function formatSubgroupWhatsAppMessage(params: {
  subgroup: StudentSubgroup;
  classLevel: ResultClassLevel;
  section: ResultSection;
  teacherName: string;
  teacherPhone?: string;
  dateKey: string;
  students: StudentCardRecord[];
  positions: Record<string, { rank: number; label: string }>;
}): string {
  const dateLabel = formatReadableDatePK(params.dateKey);
  const cleanPhone = normalizeDigits(params.teacherPhone || '');

  const title =
    params.subgroup === 'toppers'
      ? `🥇 TOPPERS CONGRATULATIONS - Class ${params.classLevel} ${params.section}`
      : params.subgroup === 'fail'
        ? `⚠️ EXTRA ATTENTION / FAIL GROUP - Class ${params.classLevel} ${params.section}`
        : `❌ ABSENT STUDENTS NOTICE - Class ${params.classLevel} ${params.section}`;

  const intro =
    params.subgroup === 'toppers'
      ? `Congratulations! The following students achieved top positions in Class ${params.classLevel}-${params.section}:`
      : params.subgroup === 'fail'
        ? `Dear Parents, the following students need extra effort and attention:`
        : `Dear Parents, the following students are Absent from school today (${dateLabel}):`;

  const lines = params.students.map((st, idx) => {
    const res = computeStudentResult(st);
    const pos = params.positions[st.id]?.label;
    if (params.subgroup === 'absent') {
      return `❌ *${idx + 1}. ${st.name}*\n👨 Father: ${st.fatherName || '-'}\nRoll #${st.rollNo}`;
    }
    return `*${idx + 1}. ${st.name}*${pos ? ` (${pos})` : ''}\n👨 Father: ${st.fatherName || '-'}\n⭐ *${res.combine.obtained}/${res.combine.total} = ${res.combine.percentage.toFixed(1)}% (${res.combine.statusLabel})*`;
  });

  return [
    `🏫 *${SCHOOL_TITLE}*`,
    `*${title}*`,
    `👨‍🏫 ${params.teacherName || 'Class Teacher'}${cleanPhone ? ` | 📞 ${cleanPhone}` : ''}`,
    `Date: ${dateLabel}`,
    `--------------------`,
    intro,
    ``,
    lines.join('\n\n--------------------\n\n'),
    ``,
    params.subgroup === 'toppers'
      ? `*Congratulations to All Toppers!*`
      : `Please contact the school for any assistance.`,
  ].join('\n');
}

export function formatExamLetterWhatsApp(params: {
  classLevel: ResultClassLevel;
  section: ResultSection;
  examDate: string;
  subject: string;
  teacherName?: string;
  teacherPhone?: string;
}): string {
  const dateLabel = params.examDate
    ? formatReadableDatePK(params.examDate)
    : 'To Be Announced';
  const cleanSubject = params.subject.trim() || 'All Subjects';

  return [
    `GCMHS - Centennial Model High School Shangla`,
    `*EXAM NOTICE / EXAM LETTER*`,
    ``,
    `Class: *${params.classLevel} - Section ${params.section}*`,
    ``,
    `Dear Students / Dear Parents,`,
    ``,
    `This is to inform you that your Exam will be held on *${dateLabel}*.`,
    `Subject: *${cleanSubject}*`,
    ``,
    `All students are requested to come to school on time with full preparation. Please bring your Roll No Slip, Pen and Geometry Box.`,
    ``,
    `Thank you.`,
    `Principal - GCMHS Shangla`,
  ].join('\n');
}

export const SCHOOL_LETTER_PRESETS: Record<
  SchoolLetterPreset,
  { label: string; title: string; body: string }
> = {
  exam: {
    label: 'Exam Letter',
    title: 'EXAM NOTICE / EXAM LETTER',
    body: 'Dear Students / Dear Parents,\n\nThis is to inform you that school examinations are starting soon. Please ensure regular attendance and full preparation. Bring your Books, Copies and Stationery on time.',
  },
  program: {
    label: 'Program Letter',
    title: 'SCHOOL PROGRAM INVITATION',
    body: 'Dear Parents / Dear Students,\n\nWe are pleased to inform you that a special school program is being organized. All students must arrive on time in clean uniform, and parents are cordially invited to attend.',
  },
  event: {
    label: 'Event Letter',
    title: 'SPECIAL SCHOOL EVENT',
    body: 'Dear Students / Dear Parents,\n\nYou are kindly informed that a special school event has been arranged. All students are encouraged to participate actively and maintain school discipline.',
  },
};

export function formatPrincipalSchoolLetter(params: {
  presetTitle: string;
  targetLabel: string;
  message: string;
  principalName: string;
  dateKey?: string;
}): string {
  const dateLabel = formatReadableDatePK(params.dateKey);
  return [
    `🏫 *${SCHOOL_TITLE}*`,
    `📢 *${params.presetTitle}*`,
    `--------------------`,
    `To: *${params.targetLabel}*`,
    `Date: ${dateLabel}`,
    `--------------------`,
    ``,
    `Dear Parents / Dear Students,`,
    ``,
    params.message.trim(),
    ``,
    `Thank you for your cooperation,`,
    ``,
    `--------------------`,
    `*${params.principalName.trim() || 'Principal'}*`,
    `Principal, ${SCHOOL_TITLE}`,
    `Date: ${dateLabel}`,
    `--------------------`,
  ].join('\n');
}

export function buildWhatsAppShareUrl(message: string): string {
  return `https://wa.me/?text=${encodeURIComponent(message)}`;
}

export function buildWhatsAppSendUrl(phone: string | undefined, message: string): string {
  const digits = normalizeDigits(phone || '');
  if (!digits) return buildWhatsAppShareUrl(message);
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}
