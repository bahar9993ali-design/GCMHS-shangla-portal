import type {
  ClassLevel,
  ClassSection,
  ExtraContact,
  SectionLetter,
  StaffMember,
  Student,
  TeacherRoomMessage,
} from '../shared/types.ts';

export const SCHOOL_NAME = 'Government Centennial Model High School Shangla (GCMHS)';
export const SCHOOL_SHORT_NAME = 'GCMHS Shangla';
export const SCHOOL_LOCATION = 'Shangla, Khyber Pakhtunkhwa, Pakistan';

export const CLASS_LEVELS: ClassLevel[] = ['6th', '7th', '8th', '9th', '10th'];
export const SECTION_LETTERS: SectionLetter[] = ['A', 'B', 'C'];

// Default WhatsApp number applied across all student & Teacher Room rows as requested
export const DEFAULT_WHATSAPP_NUMBER = '923492827867';

// Authentic Pakistani boys' first and last names (including KP/Shangla names)
const FIRST_NAMES = [
  'Muhammad', 'Ahmad', 'Ali', 'Hamza', 'Bilal', 'Usman', 'Hassan', 'Hussain', 'Zain', 'Saad',
  'Umar', 'Abdullah', 'Talha', 'Faisal', 'Imran', 'Kamran', 'Salman', 'Waqas', 'Danish', 'Adnan',
  'Sohail', 'Tariq', 'Zubair', 'Noman', 'Arslan', 'Fahad', 'Asad', 'Rehan', 'Junaid', 'Shahzaib',
  'Samiullah', 'Irfan', 'Farhan', 'Haris', 'Yasir', 'Taimoor', 'Nadeem', 'Waseem', 'Kashif', 'Shoaib',
  'Rizwan', 'Ahsan', 'Taha', 'Moiz', 'Huzaifa', 'Hammad', 'Ubaid', 'Waqar', 'Ibrahim', 'Ismail',
  'Yousaf', 'Dawood', 'Sulaiman', 'Muneeb', 'Awais', 'Qasim', 'Zeeshan', 'Atif', 'Naveed', 'Sajjad',
];

const LAST_NAMES = [
  'Khan', 'Ahmad', 'Ali', 'Zeb', 'Shah', 'Ullah', 'Rahman', 'Iqbal', 'Malik', 'Bacha',
  'Raza', 'Akram', 'Aslam', 'Yousafzai', 'Swati', 'Afridi', 'Shinwari', 'Qureshi', 'Farooq', 'Hussain',
  'Javed', 'Anwar', 'Saeed', 'Nawaz', 'Sadiq', 'Mahmood', 'Aziz', 'Rashid', 'Kareem', 'Babar',
  'Niazi', 'Abbasi', 'Khattak', 'Bangash', 'Wazir', 'Mehsud', 'Alam', 'Jamal', 'Jan', 'Gul',
];

// Deterministic pseudo-random generator so each section gets a realistic varied mix of Pakistani boys' names
function generateBoyName(sectionIndex: number, rollNo: number): string {
  const seedA = (sectionIndex * 37 + rollNo * 13 + 7) % FIRST_NAMES.length;
  const seedB = (sectionIndex * 53 + rollNo * 29 + 11) % LAST_NAMES.length;
  const first = FIRST_NAMES[seedA];
  const last = LAST_NAMES[seedB];
  if (first === 'Muhammad') {
    const middle = FIRST_NAMES[(seedA + seedB + rollNo) % FIRST_NAMES.length];
    return middle === 'Muhammad' ? `Muhammad ${last}` : `Muhammad ${middle}`;
  }
  return `${first} ${last}`;
}

// 1 Admin (Shahid) + 13 Teacher Slots — WhatsApp number set to 03492827867 on ALL rows
export const INITIAL_STAFF: StaffMember[] = [
  {
    id: 'principal-1',
    name: 'Shahid',
    fullName: 'Shahid',
    role: 'principal',
    subject: 'Administration',
    phone: DEFAULT_WHATSAPP_NUMBER,
    email: '',
    designation: 'Admin (Principal)',
    signedUp: true,
    signedUpAt: '2026-08-01T08:00:00.000Z',
  },
  ...Array.from({ length: 13 }, (_, idx) => {
    const num = String(idx + 1).padStart(2, '0');
    return {
      id: `teacher-${num}`,
      name: '',
      fullName: '',
      role: 'teacher' as const,
      subject: '',
      phone: DEFAULT_WHATSAPP_NUMBER,
      email: '',
      designation: `Teacher ${idx + 1}`,
      signedUp: false,
    };
  }),
];

const SECTION_ASSIGNMENTS: Array<{
  classLevel: ClassLevel;
  sectionLetter: SectionLetter;
  subject: string;
  teacherId: string;
  room: string;
}> = [
  { classLevel: '6th', sectionLetter: 'A', subject: '', teacherId: 'teacher-01', room: '' },
  { classLevel: '6th', sectionLetter: 'B', subject: '', teacherId: 'teacher-02', room: '' },
  { classLevel: '6th', sectionLetter: 'C', subject: '', teacherId: 'teacher-03', room: '' },

  { classLevel: '7th', sectionLetter: 'A', subject: '', teacherId: 'teacher-04', room: '' },
  { classLevel: '7th', sectionLetter: 'B', subject: '', teacherId: 'teacher-05', room: '' },
  { classLevel: '7th', sectionLetter: 'C', subject: '', teacherId: 'teacher-06', room: '' },

  { classLevel: '8th', sectionLetter: 'A', subject: '', teacherId: 'teacher-07', room: '' },
  { classLevel: '8th', sectionLetter: 'B', subject: '', teacherId: 'teacher-08', room: '' },
  { classLevel: '8th', sectionLetter: 'C', subject: '', teacherId: 'teacher-09', room: '' },

  { classLevel: '9th', sectionLetter: 'A', subject: '', teacherId: 'teacher-10', room: '' },
  { classLevel: '9th', sectionLetter: 'B', subject: '', teacherId: 'teacher-11', room: '' },
  { classLevel: '9th', sectionLetter: 'C', subject: '', teacherId: 'teacher-12', room: '' },

  { classLevel: '10th', sectionLetter: 'A', subject: '', teacherId: 'teacher-13', room: '' },
  { classLevel: '10th', sectionLetter: 'B', subject: '', teacherId: 'teacher-01', room: '' },
  { classLevel: '10th', sectionLetter: 'C', subject: '', teacherId: 'teacher-02', room: '' },
];

export function buildInitialSections(): ClassSection[] {
  const sections: ClassSection[] = [];

  SECTION_ASSIGNMENTS.forEach((assign, sectionIndex) => {
    const id = `${assign.classLevel}-${assign.sectionLetter}`;
    const students: Student[] = [];

    // 110 student rows with random Pakistani boys' names and WhatsApp number 03492827867 (fatherName kept blank)
    for (let roll = 1; roll <= 110; roll++) {
      students.push({
        id: `${id}-R${String(roll).padStart(3, '0')}`,
        rollNo: roll,
        name: generateBoyName(sectionIndex, roll),
        fatherName: '',
        whatsapp: DEFAULT_WHATSAPP_NUMBER,
      });
    }

    sections.push({
      id,
      classLevel: assign.classLevel,
      sectionLetter: assign.sectionLetter,
      subject: assign.subject,
      teacherId: assign.teacherId,
      room: assign.room,
      capacity: 110,
      students,
    });
  });

  return sections;
}

export function buildInitialExtraContacts(): ExtraContact[] {
  return [];
}

export function buildInitialTeacherRoomMessages(): TeacherRoomMessage[] {
  return [];
}

export function getTodayDateKey(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Karachi',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

export function buildInitialAttendance(
  _sections: ClassSection[],
  _dateKey: string,
): Record<string, Record<string, Record<string, 'present' | 'absent'>>> {
  // Start completely blank — zero pre-filled present/absent counts
  return {};
}
