import { buildWhatsAppShareUrl } from './finalResultsStore';

export const ACADEMY_NAME = 'GCMHS - Centennial Model High School Shangla';
export const ACADEMY_SHORT_NAME = 'GCMHS Shangla';
export const ACADEMY_WEBSITE = 'Centennial Model High School Shangla (GCMHS)';
export const ACADEMY_LOCATION = 'Alpuri, Shangla · Khyber Pakhtunkhwa';

export const TEACHER_USERNAME = 'admin';
export const TEACHER_PASSWORD = '123456789';

export type AcademyClass = 'Class 9' | 'Class 10' | '1st Year' | '2nd Year';
export type AcademySection = 'Section A' | 'Section B' | 'Section C';

export const ACADEMY_CLASSES: AcademyClass[] = [
  'Class 9',
  'Class 10',
  '1st Year',
  '2nd Year',
];

export const ACADEMY_SECTIONS: AcademySection[] = [
  'Section A',
  'Section B',
  'Section C',
];

export interface AcademySubject {
  id: string;
  name: string;
  obtained: number;
  total: number;
}

export interface AcademyStudent {
  id: string;
  rollNo: string;
  name: string;
  fatherName: string;
  classLevel: AcademyClass;
  section: AcademySection;
  subjects: AcademySubject[];
  updatedAt: string;
}

export interface AcademyComputedResult {
  obtained: number;
  total: number;
  percentage: number;
  grade: string;
  passed: boolean;
  statusLabel: 'PASS' | 'FAIL';
}

export interface AcademyRankedInfo {
  sectionRank: number;
  sectionPosition: string;
  classRank: number;
  classPosition: string;
}

export const MAX_ACADEMY_STUDENTS_PER_SECTION = 110;

const STORAGE_KEY = 'gcmhs_smart_brain_academy_v1';
const SESSION_KEY = 'gcmhs_teacher_auth_v2';
const PASSWORD_STORAGE_KEY = 'gcmhs_teacher_password_v1';

const MATRIC_SUBJECTS = [
  'Urdu',
  'English',
  'Maths',
  'Physics',
  'Chemistry',
  'Biology',
  'Islamiat',
  'Pak Study',
];

const INTER_SUBJECTS = [
  'Urdu',
  'English',
  'Physics',
  'Chemistry',
  'Biology',
  'Maths',
  'Pak Study / Islamiat',
];

export function getDefaultAcademySubjects(
  classLevel: AcademyClass,
): string[] {
  return classLevel === 'Class 9' || classLevel === 'Class 10'
    ? MATRIC_SUBJECTS
    : INTER_SUBJECTS;
}

// Counts sum to exactly 110 students:
// Class 9: 10+10+9 = 29
// Class 10: 10+10+9 = 29
// 1st Year: 9+9+8 = 26
// 2nd Year: 9+9+8 = 26
// TOTAL = 110 Students
const INITIAL_SECTION_COUNTS: Record<
  AcademyClass,
  Record<AcademySection, number>
> = {
  'Class 9': { 'Section A': 10, 'Section B': 10, 'Section C': 9 },
  'Class 10': { 'Section A': 10, 'Section B': 10, 'Section C': 9 },
  '1st Year': { 'Section A': 9, 'Section B': 9, 'Section C': 8 },
  '2nd Year': { 'Section A': 9, 'Section B': 9, 'Section C': 8 },
};

const ROLL_PREFIX: Record<AcademyClass, number> = {
  'Class 9': 900,
  'Class 10': 1000,
  '1st Year': 1100,
  '2nd Year': 1200,
};

const FIRST_NAMES = [
  'Sohail', 'Ahmed', 'Bilal', 'Ayesha', 'Hamza', 'Usman', 'Fatima', 'Hassan',
  'Zain', 'Saad', 'Umar', 'Abdullah', 'Talha', 'Faisal', 'Maryam', 'Kamran',
  'Salman', 'Waqas', 'Danish', 'Adnan', 'Tariq', 'Zubair', 'Noman', 'Arslan',
  'Fahad', 'Asad', 'Rehan', 'Junaid', 'Shahzaib', 'Irfan', 'Farhan', 'Haris',
  'Yasir', 'Taimoor', 'Nadeem', 'Waseem', 'Kashif', 'Shoaib', 'Rizwan', 'Ahsan',
  'Hira', 'Sana', 'Zoya', 'Huzaifa', 'Hammad', 'Ubaid', 'Waqar', 'Ibrahim',
  'Ismail', 'Yousaf', 'Dawood', 'Muneeb', 'Awais', 'Noor', 'Kiran',
];

const FATHER_NAMES = [
  'Muhammad', 'Tariq', 'Saeed', 'Aslam', 'Farooq', 'Iqbal', 'Amjad', 'Nadeem',
  'Kamran', 'Faisal', 'Imran', 'Anwar', 'Javed', 'Rashid', 'Mahmood', 'Aziz',
  'Kareem', 'Akram', 'Noor', 'Bashir', 'Khalid', 'Zahid', 'Hamid', 'Majid',
  'Sabir', 'Shakir', 'Tahir', 'Nasir', 'Rafiq', 'Saleem', 'Qasim', 'Akbar',
];

const LAST_NAMES = [
  'Khan', 'Ali', 'Ahmad', 'Shah', 'Zeb', 'Ullah', 'Rahman', 'Malik', 'Bacha',
  'Raza', 'Yousafzai', 'Swati', 'Afridi', 'Qureshi', 'Farooq', 'Hussain',
  'Nawaz', 'Babar', 'Khattak', 'Alam',
];

function buildInitialStudents(): AcademyStudent[] {
  const students: AcademyStudent[] = [];
  const nowIso = new Date().toISOString();

  ACADEMY_CLASSES.forEach((classLevel, cIdx) => {
    const subjectNames = getDefaultAcademySubjects(classLevel);
    let classRollCounter = 1;

    ACADEMY_SECTIONS.forEach((section, sIdx) => {
      const count = INITIAL_SECTION_COUNTS[classLevel][section];
      for (let i = 0; i < count; i++) {
        const rollNum = ROLL_PREFIX[classLevel] + classRollCounter;
        const globalSeed = cIdx * 41 + sIdx * 17 + i * 7;

        let name = `${FIRST_NAMES[globalSeed % FIRST_NAMES.length]} ${LAST_NAMES[(globalSeed * 3 + i) % LAST_NAMES.length]}`;
        let fatherName = `${FATHER_NAMES[(globalSeed + 5) % FATHER_NAMES.length]} ${LAST_NAMES[(globalSeed * 3 + i) % LAST_NAMES.length]}`;

        // Memorable flagship sample students for quick testing
        if (classLevel === 'Class 9' && section === 'Section A' && i === 0) {
          name = 'Sohail Khan';
          fatherName = 'Muhammad Khan';
        } else if (
          classLevel === 'Class 9' &&
          section === 'Section A' &&
          i === 1
        ) {
          name = 'Ahmed Khan';
          fatherName = 'Farooq Khan';
        } else if (
          classLevel === 'Class 10' &&
          section === 'Section A' &&
          i === 0
        ) {
          name = 'Ayesha Ali';
          fatherName = 'Tariq Ali';
        } else if (
          classLevel === '1st Year' &&
          section === 'Section A' &&
          i === 0
        ) {
          name = 'Bilal Ahmad';
          fatherName = 'Saeed Ahmad';
        } else if (
          classLevel === '2nd Year' &&
          section === 'Section A' &&
          i === 0
        ) {
          name = 'Hamza Shah';
          fatherName = 'Anwar Shah';
        }

        // Base target gives nice mix of A+, A, B, C, and a few lower scores
        let baseScore = 54 + ((globalSeed * 13 + i * 11) % 38);
        if (i === 0) baseScore = 91;
        else if (i === 1) baseScore = 86;
        else if (i === count - 1 && sIdx === 2) baseScore = 31;

        const subjects: AcademySubject[] = subjectNames.map((subName, subIdx) => {
          const variance = ((globalSeed + subIdx * 9 + i * 5) % 13) - 6;
          const obtained = Math.max(
            24,
            Math.min(99, Math.round(baseScore + variance)),
          );
          return {
            id: `sub-${subIdx + 1}`,
            name: subName,
            obtained,
            total: 100,
          };
        });

        students.push({
          id: `acad-${rollNum}`,
          rollNo: String(rollNum),
          name,
          fatherName,
          classLevel,
          section,
          subjects,
          updatedAt: nowIso,
        });

        classRollCounter += 1;
      }
    });
  });

  return students;
}

function normalizeAcademyStudent(raw: unknown): AcademyStudent | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Partial<AcademyStudent>;
  if (
    typeof obj.id !== 'string' ||
    !obj.id.trim() ||
    !ACADEMY_CLASSES.includes(obj.classLevel as AcademyClass) ||
    !ACADEMY_SECTIONS.includes(obj.section as AcademySection)
  ) {
    return null;
  }
  const classLevel = obj.classLevel as AcademyClass;
  const section = obj.section as AcademySection;
  const defaultNames = getDefaultAcademySubjects(classLevel);
  const rawSubjects = Array.isArray(obj.subjects) ? obj.subjects : [];
  const subjects: AcademySubject[] =
    rawSubjects.length > 0
      ? rawSubjects.map((sub, idx) => {
          const item = sub && typeof sub === 'object' ? sub : ({} as Partial<AcademySubject>);
          const total =
            typeof item.total === 'number' && Number.isFinite(item.total) && item.total > 0
              ? Math.round(item.total)
              : 100;
          const obtained =
            typeof item.obtained === 'number' && Number.isFinite(item.obtained)
              ? Math.max(0, Math.min(total, Math.round(item.obtained)))
              : 0;
          return {
            id: typeof item.id === 'string' && item.id ? item.id : `sub-${idx + 1}`,
            name:
              typeof item.name === 'string' && item.name.trim()
                ? item.name.trim()
                : defaultNames[idx] || `Subject ${idx + 1}`,
            obtained,
            total,
          };
        })
      : defaultNames.map((subName, idx) => ({
          id: `sub-${idx + 1}`,
          name: subName,
          obtained: 0,
          total: 100,
        }));

  return {
    id: obj.id,
    rollNo: typeof obj.rollNo === 'string' ? obj.rollNo : String(obj.rollNo ?? ''),
    name: typeof obj.name === 'string' && obj.name.trim() ? obj.name : 'Student',
    fatherName: typeof obj.fatherName === 'string' ? obj.fatherName : '',
    classLevel,
    section,
    subjects,
    updatedAt: typeof obj.updatedAt === 'string' ? obj.updatedAt : new Date().toISOString(),
  };
}

function loadStudentsFromStorage(): AcademyStudent[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as unknown;
      if (Array.isArray(parsed)) {
        const cleaned = parsed
          .map((item) => normalizeAcademyStudent(item))
          .filter((item): item is AcademyStudent => item !== null);
        if (cleaned.length > 0 || parsed.length === 0) {
          return cleaned;
        }
      }
    }
  } catch {
    // fallback to seed
  }
  const seeded = buildInitialStudents();
  saveStudentsToStorage(seeded);
  return seeded;
}

function saveStudentsToStorage(students: AcademyStudent[]): void {
  try {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(students));
      window.dispatchEvent(new CustomEvent('gcmhs:data-updated'));
    }
  } catch {
    // ignore storage quota error
  }
}

export function getAllAcademyStudents(): AcademyStudent[] {
  return loadStudentsFromStorage();
}

export function getSectionStudents(
  classLevel: AcademyClass,
  section: AcademySection,
): AcademyStudent[] {
  return loadStudentsFromStorage()
    .filter((s) => s.classLevel === classLevel && s.section === section)
    .sort((a, b) => a.rollNo.localeCompare(b.rollNo, undefined, { numeric: true }));
}

export function getTeacherPassword(): string {
  try {
    const saved = window.localStorage.getItem(PASSWORD_STORAGE_KEY);
    if (saved && saved.trim().length > 0) return saved.trim();
  } catch {
    // ignore storage read error
  }
  return TEACHER_PASSWORD;
}

export function changeTeacherPassword(
  oldPassword: string,
  newPassword: string,
): { ok: boolean; error?: string } {
  const current = getTeacherPassword();
  if (oldPassword.trim() !== current) {
    return { ok: false, error: 'Current password is incorrect.' };
  }
  const cleanNew = newPassword.trim();
  if (cleanNew.length < 4) {
    return { ok: false, error: 'New password must be at least 4 characters long.' };
  }
  try {
    window.localStorage.setItem(PASSWORD_STORAGE_KEY, cleanNew);
    return { ok: true };
  } catch {
    return { ok: false, error: 'Could not save password. Please try again.' };
  }
}

export function validateTeacherCredentials(
  password: string,
): boolean {
  return password.trim() === getTeacherPassword();
}

export function getTeacherSession(): boolean {
  try {
    return window.localStorage.getItem(SESSION_KEY) === 'true';
  } catch {
    return false;
  }
}

export function setTeacherSession(loggedIn: boolean): void {
  try {
    if (loggedIn) {
      window.localStorage.setItem(SESSION_KEY, 'true');
    } else {
      window.localStorage.removeItem(SESSION_KEY);
    }
  } catch {
    // ignore
  }
}

export function addAcademyStudent(input: {
  rollNo: string;
  name: string;
  fatherName: string;
  classLevel: AcademyClass;
  section: AcademySection;
  subjects: AcademySubject[];
}): AcademyStudent | null {
  const all = loadStudentsFromStorage();
  const sectionCount = all.filter(
    (s) => s.classLevel === input.classLevel && s.section === input.section,
  ).length;
  if (sectionCount >= MAX_ACADEMY_STUDENTS_PER_SECTION) {
    return null;
  }
  const cleanRoll =
    input.rollNo.trim() ||
    String(
      ROLL_PREFIX[input.classLevel] +
        all.filter((s) => s.classLevel === input.classLevel).length +
        1,
    );

  const newStudent: AcademyStudent = {
    id: `acad-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    rollNo: cleanRoll,
    name: input.name.trim(),
    fatherName: input.fatherName.trim(),
    classLevel: input.classLevel,
    section: input.section,
    subjects: input.subjects.map((sub, idx) => ({
      id: sub.id || `sub-${idx + 1}`,
      name: sub.name.trim() || `Subject ${idx + 1}`,
      obtained: Math.max(0, Math.min(sub.total || 100, Math.round(sub.obtained || 0))),
      total: Math.max(1, Math.round(sub.total || 100)),
    })),
    updatedAt: new Date().toISOString(),
  };

  saveStudentsToStorage([...all, newStudent]);
  return newStudent;
}

export function updateAcademyStudent(updated: AcademyStudent): AcademyStudent {
  const all = loadStudentsFromStorage();
  const clean: AcademyStudent = {
    ...updated,
    rollNo: updated.rollNo.trim(),
    name: updated.name.trim(),
    fatherName: updated.fatherName.trim(),
    subjects: updated.subjects.map((sub, idx) => ({
      id: sub.id || `sub-${idx + 1}`,
      name: sub.name.trim() || `Subject ${idx + 1}`,
      obtained: Math.max(0, Math.min(sub.total || 100, Math.round(sub.obtained || 0))),
      total: Math.max(1, Math.round(sub.total || 100)),
    })),
    updatedAt: new Date().toISOString(),
  };

  const next = all.map((st) => (st.id === clean.id ? clean : st));
  saveStudentsToStorage(next);
  return clean;
}

export function deleteAcademyStudent(studentId: string): void {
  const all = loadStudentsFromStorage();
  saveStudentsToStorage(all.filter((st) => st.id !== studentId));
}

export function computeAcademyResult(
  student: AcademyStudent,
): AcademyComputedResult {
  const subjects = Array.isArray(student?.subjects) ? student.subjects : [];
  const total = subjects.reduce((sum, s) => sum + (s?.total || 100), 0);
  const obtained = subjects.reduce(
    (sum, s) => sum + Math.max(0, Math.min(s?.total || 100, Number(s?.obtained) || 0)),
    0,
  );
  const percentage = total > 0 ? (obtained / total) * 100 : 0;
  const failedAny = subjects.some((s) => {
    const passMark = Math.ceil((s?.total || 100) * 0.33);
    return (Number(s?.obtained) || 0) < passMark;
  });
  const passed = total > 0 && percentage >= 33 && !failedAny;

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

export function formatOrdinalPosition(rank: number): string {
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

export function computeAcademyRankMap(
  allStudents: AcademyStudent[],
): Record<string, AcademyRankedInfo> {
  const rankMap: Record<string, AcademyRankedInfo> = {};

  const safeStudents = Array.isArray(allStudents)
    ? allStudents.filter((s): s is AcademyStudent => Boolean(s && typeof s === 'object'))
    : [];

  ACADEMY_CLASSES.forEach((cls) => {
    const clsStudents = safeStudents.filter((s) => s.classLevel === cls);
    const clsSorted = [...clsStudents].sort(
      (a, b) =>
        computeAcademyResult(b).percentage - computeAcademyResult(a).percentage,
    );
    let clsRank = 0;
    let prevClsPct = -1;
    const clsRankById: Record<string, number> = {};
    clsSorted.forEach((st, idx) => {
      const pct = Number(computeAcademyResult(st).percentage.toFixed(2));
      if (pct !== prevClsPct) {
        clsRank = idx + 1;
        prevClsPct = pct;
      }
      clsRankById[st.id] = clsRank;
    });

    ACADEMY_SECTIONS.forEach((sec) => {
      const secStudents = clsStudents.filter((s) => s.section === sec);
      const secSorted = [...secStudents].sort(
        (a, b) =>
          computeAcademyResult(b).percentage -
          computeAcademyResult(a).percentage,
      );
      let secRank = 0;
      let prevSecPct = -1;
      secSorted.forEach((st, idx) => {
        const pct = Number(computeAcademyResult(st).percentage.toFixed(2));
        if (pct !== prevSecPct) {
          secRank = idx + 1;
          prevSecPct = pct;
        }
        const cRank = clsRankById[st.id] || 1;
        rankMap[st.id] = {
          sectionRank: secRank,
          sectionPosition: formatOrdinalPosition(secRank),
          classRank: cRank,
          classPosition: formatOrdinalPosition(cRank),
        };
      });
    });
  });

  return rankMap;
}

export function searchAcademyStudents(query: string): AcademyStudent[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const all = loadStudentsFromStorage();
  return all
    .filter(
      (st) =>
        st.rollNo.toLowerCase() === q ||
        st.rollNo.toLowerCase().includes(q) ||
        st.name.toLowerCase().includes(q) ||
        st.fatherName.toLowerCase().includes(q),
    )
    .sort((a, b) => {
      const aExact = a.rollNo.toLowerCase() === q ? 0 : 1;
      const bExact = b.rollNo.toLowerCase() === q ? 0 : 1;
      if (aExact !== bExact) return aExact - bExact;
      return a.name.localeCompare(b.name);
    });
}

export function getAcademyWhatsAppShareUrl(
  student: AcademyStudent,
  rankInfo?: AcademyRankedInfo,
): string {
  const res = computeAcademyResult(student);
  const lines = [
    `*${ACADEMY_NAME}*`,
    `${ACADEMY_WEBSITE}`,
    `--------------------`,
    `*${student.name.toUpperCase()}*`,
    `Father: ${student.fatherName || '-'}`,
    `Roll No: ${student.rollNo} | ${student.classLevel} (${student.section})`,
    `--------------------`,
    ...student.subjects.map(
      (s) => `${s.name}: ${s.obtained}/${s.total}`,
    ),
    `--------------------`,
    `*Total: ${res.obtained}/${res.total} (${res.percentage.toFixed(1)}%)*`,
    `*Grade: ${res.grade} - ${res.statusLabel}*`,
    ...(rankInfo
      ? [`*Position: ${rankInfo.sectionPosition} (Section) | ${rankInfo.classPosition} (Class)*`]
      : []),
  ];
  return buildWhatsAppShareUrl(lines.join('\n'));
}
