import type {
  AttendanceStatus,
  AuthMethod,
  AuthResponse,
  BootstrapPayload,
  BroadcastLog,
  ClassLevel,
  ClassSection,
  ExtraContact,
  LoginHistoryEntry,
  OnlineSessionInfo,
  SectionDetailPayload,
  SectionLetter,
  SectionSummary,
  StaffMember,
  Student,
  TeacherRoomMessage,
} from '../../shared/types';
import { PAKISTAN_TIMEZONE, formatPakistanTime } from './whatsapp';

export const SCHOOL_NAME = 'Government Centennial Model High School Shangla (GCMHS)';
export const SCHOOL_SHORT_NAME = 'GCMHS Shangla';
export const SCHOOL_LOCATION = 'Shangla, Khyber Pakhtunkhwa, Pakistan';
export const DEFAULT_WHATSAPP_NUMBER = '923492827867';
export const DEFAULT_PORTAL_PASSWORD = '2351040';
export const ADMIN_STAFF_ID = 'principal-1';

const LOCAL_DB_KEY = 'gcmhs_portal_local_db_v1';
const LOCAL_TOKEN_KEY = 'gcmhs_portal_active_token_v1';
const STATE_EVENT_NAME = 'gcmhs:state-updated';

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

interface StoredSession extends OnlineSessionInfo {
  token: string;
}

interface LocalDatabaseState {
  portalPassword: string;
  passwordUpdatedAt: string;
  requirePasswordForTeachers: boolean;
  staff: StaffMember[];
  sections: ClassSection[];
  attendance: Record<string, Record<string, Record<string, AttendanceStatus>>>;
  extraContacts: ExtraContact[];
  teacherRoomMessages: TeacherRoomMessage[];
  broadcastLogs: BroadcastLog[];
  loginHistory: LoginHistoryEntry[];
  sessions: StoredSession[];
}

function generateId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Math.random().toString(36).slice(2, 10)}`;
}

function generateToken(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const bytes = new Uint8Array(16);
    crypto.getRandomValues(bytes);
    return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  }
  return `${Date.now().toString(16)}${Math.random().toString(16).slice(2)}`;
}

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

function normalizePhone(input: string): string {
  const digits = input.replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('92')) return digits.slice(0, 12);
  if (digits.startsWith('0')) return `92${digits.slice(1, 11)}`;
  if (digits.length === 10 && digits.startsWith('3')) return `92${digits}`;
  return digits.slice(0, 15);
}

function sanitizeText(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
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
    const now = new Date();
    return now.toISOString().slice(0, 10);
  }
}

function formatDisplayDate(iso: string): string {
  try {
    const dt = new Date(iso);
    if (Number.isNaN(dt.getTime())) return iso.slice(0, 10);
    return dt.toLocaleDateString('en-PK', {
      timeZone: PAKISTAN_TIMEZONE,
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return iso.slice(0, 10);
  }
}

function formatDisplayTime(iso: string): string {
  return formatPakistanTime(iso) || '12:00 PM';
}

function buildInitialStaff(): StaffMember[] {
  return [
    {
      id: ADMIN_STAFF_ID,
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
}

function buildInitialSections(): ClassSection[] {
  return SECTION_ASSIGNMENTS.map((assign, sectionIndex) => {
    const id = `${assign.classLevel}-${assign.sectionLetter}`;
    const students: Student[] = [];
    for (let roll = 1; roll <= 110; roll++) {
      students.push({
        id: `${id}-R${String(roll).padStart(3, '0')}`,
        rollNo: roll,
        name: generateBoyName(sectionIndex, roll),
        fatherName: '',
        whatsapp: DEFAULT_WHATSAPP_NUMBER,
      });
    }
    return {
      id,
      classLevel: assign.classLevel,
      sectionLetter: assign.sectionLetter,
      subject: assign.subject,
      teacherId: assign.teacherId,
      room: assign.room,
      capacity: 110,
      students,
    };
  });
}

function buildInitialDb(): LocalDatabaseState {
  const nowIso = new Date().toISOString();
  const staff = buildInitialStaff();
  const admin = staff[0];
  return {
    portalPassword: DEFAULT_PORTAL_PASSWORD,
    passwordUpdatedAt: nowIso,
    requirePasswordForTeachers: true,
    staff,
    sections: buildInitialSections(),
    attendance: {},
    extraContacts: [],
    teacherRoomMessages: [],
    broadcastLogs: [],
    loginHistory: [
      {
        id: generateId('log'),
        staffId: admin.id,
        name: admin.name,
        role: admin.role,
        authMethod: 'password',
        loginAtIso: nowIso,
        loginDateDisplay: formatDisplayDate(nowIso),
        loginTimeDisplay: formatDisplayTime(nowIso),
      },
    ],
    sessions: [],
  };
}

let memoryDb: LocalDatabaseState | null = null;

function readDb(): LocalDatabaseState {
  if (memoryDb) return memoryDb;
  try {
    const raw = window.localStorage.getItem(LOCAL_DB_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<LocalDatabaseState>;
      if (Array.isArray(parsed.staff) && Array.isArray(parsed.sections) && parsed.sections.length > 0) {
        memoryDb = {
          portalPassword:
            typeof parsed.portalPassword === 'string' && parsed.portalPassword.trim()
              ? parsed.portalPassword
              : DEFAULT_PORTAL_PASSWORD,
          passwordUpdatedAt: parsed.passwordUpdatedAt || new Date().toISOString(),
          requirePasswordForTeachers: true,
          staff: parsed.staff,
          sections: parsed.sections,
          attendance: parsed.attendance || {},
          extraContacts: Array.isArray(parsed.extraContacts) ? parsed.extraContacts : [],
          teacherRoomMessages: Array.isArray(parsed.teacherRoomMessages)
            ? parsed.teacherRoomMessages
            : [],
          broadcastLogs: Array.isArray(parsed.broadcastLogs) ? parsed.broadcastLogs : [],
          loginHistory: Array.isArray(parsed.loginHistory) ? parsed.loginHistory : [],
          sessions: Array.isArray(parsed.sessions) ? parsed.sessions : [],
        };
        return memoryDb;
      }
    }
  } catch {
    // fallback to fresh seed
  }
  const initial = buildInitialDb();
  memoryDb = initial;
  writeDb(initial, false);
  return initial;
}

function writeDb(state: LocalDatabaseState, notify = true): void {
  memoryDb = state;
  try {
    window.localStorage.setItem(LOCAL_DB_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota errors gracefully
  }
  if (notify && typeof window !== 'undefined') {
    window.dispatchEvent(new Event(STATE_EVENT_NAME));
  }
}

export function subscribeLocalDbChanges(callback: () => void): () => void {
  const onLocal = () => callback();
  const onStorage = (e: StorageEvent) => {
    if (e.key === LOCAL_DB_KEY) {
      memoryDb = null;
      callback();
    }
  };
  window.addEventListener(STATE_EVENT_NAME, onLocal);
  window.addEventListener('storage', onStorage);
  return () => {
    window.removeEventListener(STATE_EVENT_NAME, onLocal);
    window.removeEventListener('storage', onStorage);
  };
}

function isReservedAdminName(name: string): boolean {
  const norm = name.trim().toLowerCase().replace(/\s+/g, ' ');
  return (
    norm === 'shahid' ||
    norm === 'admin shahid' ||
    norm === 'shahid admin' ||
    norm === 'admin' ||
    norm === 'principal' ||
    norm === 'principal sahib' ||
    norm === 'headmaster'
  );
}

function isAdminStaff(staff?: StaffMember | null): boolean {
  return Boolean(staff && staff.id === ADMIN_STAFF_ID && staff.role === 'principal');
}

function getOnlineUsers(db: LocalDatabaseState): OnlineSessionInfo[] {
  const byStaff = new Map<string, OnlineSessionInfo>();
  for (const s of db.sessions) {
    byStaff.set(s.staffId, {
      sessionId: s.sessionId,
      staffId: s.staffId,
      name: s.staffId === ADMIN_STAFF_ID ? 'Shahid' : s.name,
      role: s.role,
      loginAtIso: s.loginAtIso,
      loginTimeDisplay: formatDisplayTime(s.loginAtIso),
      authMethod: s.authMethod || 'password',
    });
  }
  return Array.from(byStaff.values());
}

function recordLoginHistory(
  db: LocalDatabaseState,
  member: StaffMember,
  authMethod: AuthMethod,
  nowIso: string,
): void {
  const entry: LoginHistoryEntry = {
    id: generateId('log'),
    staffId: member.id,
    name: member.name || member.designation,
    role: member.role,
    authMethod,
    loginAtIso: nowIso,
    loginDateDisplay: formatDisplayDate(nowIso),
    loginTimeDisplay: formatDisplayTime(nowIso),
  };
  db.loginHistory.unshift(entry);
  if (db.loginHistory.length > 100) {
    db.loginHistory = db.loginHistory.slice(0, 100);
  }
}

function buildSectionSummaries(db: LocalDatabaseState, dateKey: string): SectionSummary[] {
  const dayMap = db.attendance[dateKey] || {};
  return db.sections.map((section) => {
    const teacher = db.staff.find((s) => s.id === section.teacherId);
    const secAtt = dayMap[section.id] || {};
    let present = 0;
    let absent = 0;
    for (const st of section.students) {
      const val = secAtt[st.id];
      if (val === 'present') present++;
      else if (val === 'absent') absent++;
    }
    return {
      id: section.id,
      classLevel: section.classLevel,
      sectionLetter: section.sectionLetter,
      subject: section.subject,
      teacherId: section.teacherId,
      teacherName: section.teacherName ?? (teacher?.name || ''),
      room: section.room,
      studentCount: section.students.length,
      presentToday: present,
      absentToday: absent,
      unmarkedToday: Math.max(0, section.students.length - present - absent),
    };
  });
}

export function getBootstrapSnapshot(): BootstrapPayload {
  const db = readDb();
  const todayDate = getTodayDateKey();
  const sections = buildSectionSummaries(db, todayDate);
  const totalStudents = sections.reduce((sum, s) => sum + s.studentCount, 0);
  const presentToday = sections.reduce((sum, s) => sum + s.presentToday, 0);
  const absentToday = sections.reduce((sum, s) => sum + s.absentToday, 0);
  const totalTeachers = db.staff.filter((s) => s.role === 'teacher').length;

  return {
    schoolName: SCHOOL_NAME,
    schoolShortName: SCHOOL_SHORT_NAME,
    location: SCHOOL_LOCATION,
    todayDate,
    passwordUpdatedAt: db.passwordUpdatedAt,
    requirePasswordForTeachers: db.requirePasswordForTeachers,
    staff: db.staff.map((m) => ({ ...m })),
    onlineUsers: getOnlineUsers(db),
    loginHistory: db.loginHistory.slice(0, 50),
    sections,
    extraContacts: db.extraContacts,
    teacherRoomMessages: db.teacherRoomMessages.slice(0, 40),
    broadcastLogs: db.broadcastLogs.slice(0, 40),
    summary: {
      totalStudents,
      totalTeachers,
      presentToday,
      absentToday,
      unmarkedToday: Math.max(0, totalStudents - presentToday - absentToday),
      date: todayDate,
    },
  };
}

export function getSavedSessionInfo(): {
  token: string;
  staff: StaffMember;
  session: OnlineSessionInfo;
} | null {
  const db = readDb();
  let token: string | null = null;
  try {
    token = window.localStorage.getItem(LOCAL_TOKEN_KEY);
  } catch {
    token = null;
  }
  if (!token) return null;
  const session = db.sessions.find((s) => s.token === token);
  if (!session) return null;
  const staff = db.staff.find((m) => m.id === session.staffId);
  if (!staff) return null;
  return {
    token: session.token,
    staff,
    session: {
      sessionId: session.sessionId,
      staffId: session.staffId,
      name: session.staffId === ADMIN_STAFF_ID ? 'Shahid' : session.name,
      role: session.role,
      loginAtIso: session.loginAtIso,
      loginTimeDisplay: formatDisplayTime(session.loginAtIso),
      authMethod: session.authMethod,
    },
  };
}

export function saveActiveToken(token: string): void {
  try {
    window.localStorage.setItem(LOCAL_TOKEN_KEY, token);
  } catch {
    // ignore
  }
}

export function clearActiveToken(): void {
  try {
    window.localStorage.removeItem(LOCAL_TOKEN_KEY);
  } catch {
    // ignore
  }
}

export function createDemoSession(): AuthResponse {
  const db = readDb();
  const member = db.staff.find((s) => s.id === ADMIN_STAFF_ID) || db.staff[0];
  const nowIso = new Date().toISOString();
  const session: StoredSession = {
    sessionId: generateId('sess'),
    token: generateToken(),
    staffId: member.id,
    name: member.name || 'Shahid',
    role: member.role,
    loginAtIso: nowIso,
    loginTimeDisplay: formatDisplayTime(nowIso),
    authMethod: 'password',
  };
  db.sessions = db.sessions.filter((s) => s.staffId !== member.id);
  db.sessions.push(session);
  saveActiveToken(session.token);
  writeDb(db, true);

  return {
    token: session.token,
    staff: member,
    session: {
      sessionId: session.sessionId,
      staffId: session.staffId,
      name: session.name,
      role: session.role,
      loginAtIso: session.loginAtIso,
      loginTimeDisplay: session.loginTimeDisplay,
      authMethod: session.authMethod,
    },
    otherOnlineUsers: getOnlineUsers(db).filter((u) => u.staffId !== member.id),
  };
}

function getAuthenticatedMember(db: LocalDatabaseState): {
  session: StoredSession;
  member: StaffMember;
} {
  let token: string | null = null;
  try {
    token = window.localStorage.getItem(LOCAL_TOKEN_KEY);
  } catch {
    token = null;
  }
  const session =
    (token ? db.sessions.find((s) => s.token === token) : undefined) || db.sessions[0];
  if (!session) {
    throw new Error('Please log in to the GCMHS Teacher Portal first.');
  }
  const member = db.staff.find((m) => m.id === session.staffId);
  if (!member) {
    throw new Error('Staff profile not found.');
  }
  return { session, member };
}

function findOrCreateStaffByName(
  db: LocalDatabaseState,
  typedName: string,
): StaffMember {
  const normalized = typedName.trim().toLowerCase().replace(/\s+/g, ' ');
  if (isReservedAdminName(normalized)) {
    const admin = db.staff.find((s) => s.id === ADMIN_STAFF_ID);
    if (admin) return admin;
  }

  const existing = db.staff.find((s) => {
    if (s.id === ADMIN_STAFF_ID) return false;
    const dName = s.name.trim().toLowerCase().replace(/\s+/g, ' ');
    const fName = s.fullName.trim().toLowerCase().replace(/\s+/g, ' ');
    return (dName && dName === normalized) || (fName && fName === normalized);
  });
  if (existing) return existing;

  const emptySlot = db.staff.find((s) => s.role === 'teacher' && !s.name.trim());
  if (emptySlot) {
    emptySlot.name = sanitizeText(typedName, 60);
    emptySlot.fullName = sanitizeText(typedName, 100);
    emptySlot.signedUp = true;
    emptySlot.signedUpAt = new Date().toISOString();
    return emptySlot;
  }

  const newMember: StaffMember = {
    id: generateId('teacher'),
    name: sanitizeText(typedName, 60),
    fullName: sanitizeText(typedName, 100),
    role: 'teacher',
    subject: '',
    phone: DEFAULT_WHATSAPP_NUMBER,
    email: '',
    designation: 'Faculty Teacher',
    signedUp: true,
    signedUpAt: new Date().toISOString(),
  };
  db.staff.push(newMember);
  return newMember;
}

export function handleLocalRequest<T>(rawUrl: string, options?: RequestInit): T {
  const db = readDb();
  const method = (options?.method || 'GET').toUpperCase();
  const body =
    typeof options?.body === 'string' && options.body
      ? (JSON.parse(options.body) as Record<string, unknown>)
      : {};

  const parsedUrl = new URL(rawUrl, 'http://local.portal');
  const pathname = parsedUrl.pathname;

  // GET /api/bootstrap
  if (method === 'GET' && pathname === '/api/bootstrap') {
    return getBootstrapSnapshot() as T;
  }

  // POST /api/auth/login
  if (method === 'POST' && pathname === '/api/auth/login') {
    const typedName = sanitizeText(body.name, 80);
    const password = typeof body.password === 'string' ? body.password.trim() : '';
    if (!typedName) {
      throw new Error('Please type your name to enter the portal.');
    }
    if (!password) {
      throw new Error('Password is required to log in.');
    }
    if (password !== db.portalPassword) {
      throw new Error('Incorrect password. Only the special GCMHS portal password is accepted.');
    }
    const member = findOrCreateStaffByName(db, typedName);
    if (!member.signedUp) {
      member.signedUp = true;
      member.signedUpAt = new Date().toISOString();
    }
    const otherOnlineUsers = getOnlineUsers(db).filter((u) => u.staffId !== member.id);
    const nowIso = new Date().toISOString();
    const session: StoredSession = {
      sessionId: generateId('sess'),
      token: generateToken(),
      staffId: member.id,
      name: member.name,
      role: member.role,
      loginAtIso: nowIso,
      loginTimeDisplay: formatDisplayTime(nowIso),
      authMethod: 'password',
    };
    db.sessions = db.sessions.filter((s) => s.staffId !== member.id);
    db.sessions.push(session);
    recordLoginHistory(db, member, 'password', nowIso);
    saveActiveToken(session.token);
    writeDb(db);

    const response: AuthResponse = {
      token: session.token,
      staff: { ...member },
      session: {
        sessionId: session.sessionId,
        staffId: session.staffId,
        name: session.name,
        role: session.role,
        loginAtIso: session.loginAtIso,
        loginTimeDisplay: session.loginTimeDisplay,
        authMethod: session.authMethod,
      },
      otherOnlineUsers,
    };
    return response as T;
  }

  // POST /api/auth/logout
  if (method === 'POST' && pathname === '/api/auth/logout') {
    let token: string | null = null;
    try {
      token = window.localStorage.getItem(LOCAL_TOKEN_KEY);
    } catch {
      token = null;
    }
    if (token) {
      db.sessions = db.sessions.filter((s) => s.token !== token);
    }
    clearActiveToken();
    writeDb(db);
    return { ok: true } as T;
  }

  // POST /api/auth/security-mode
  if (method === 'POST' && pathname === '/api/auth/security-mode') {
    const { member } = getAuthenticatedMember(db);
    if (!isAdminStaff(member)) {
      throw new Error('Permission denied. Only Admin (Shahid) can manage portal security.');
    }
    db.requirePasswordForTeachers = true;
    writeDb(db);
    return {
      ok: true,
      requirePasswordForTeachers: true,
      message: 'Password protection is strictly enabled for all logins.',
    } as T;
  }

  // POST /api/auth/password
  if (method === 'POST' && pathname === '/api/auth/password') {
    getAuthenticatedMember(db);
    const currentPassword =
      typeof body.currentPassword === 'string' ? body.currentPassword.trim() : '';
    const newPassword =
      typeof body.newPassword === 'string' ? body.newPassword.trim() : '';
    if (!currentPassword || !newPassword) {
      throw new Error('Both current password and new password are required.');
    }
    if (newPassword.length < 4 || newPassword.length > 32) {
      throw new Error('New password must be between 4 and 32 characters.');
    }
    if (currentPassword !== db.portalPassword) {
      throw new Error('Current password is incorrect.');
    }
    db.portalPassword = newPassword;
    db.passwordUpdatedAt = new Date().toISOString();
    writeDb(db);
    return {
      ok: true,
      updatedAt: db.passwordUpdatedAt,
      message: 'Portal password updated successfully (saved on this device).',
    } as T;
  }

  // GET /api/sections/:sectionId
  const sectionGetMatch = pathname.match(/^\/api\/sections\/([^/]+)$/);
  if (method === 'GET' && sectionGetMatch) {
    const sectionId = decodeURIComponent(sectionGetMatch[1]);
    const section = db.sections.find((s) => s.id === sectionId);
    if (!section) {
      throw new Error('Class section not found.');
    }
    const dateParam = sanitizeText(parsedUrl.searchParams.get('date'), 20) || getTodayDateKey();
    const safeDate = /^\d{4}-\d{2}-\d{2}$/.test(dateParam) ? dateParam : getTodayDateKey();
    const teacher = db.staff.find((s) => s.id === section.teacherId) || null;
    const attendance = db.attendance[safeDate]?.[section.id] || {};
    const payload: SectionDetailPayload = {
      section: { ...section, students: section.students.map((st) => ({ ...st })) },
      teacher: teacher ? { ...teacher } : null,
      date: safeDate,
      attendance: { ...attendance },
    };
    return payload as T;
  }

  // PUT /api/sections/:sectionId
  if (method === 'PUT' && sectionGetMatch) {
    const sectionId = decodeURIComponent(sectionGetMatch[1]);
    const section = db.sections.find((s) => s.id === sectionId);
    if (!section) throw new Error('Class section not found.');

    if (typeof body.subject === 'string') section.subject = sanitizeText(body.subject, 80);
    if (typeof body.room === 'string') section.room = sanitizeText(body.room, 40);
    if (typeof body.teacherName === 'string') section.teacherName = sanitizeText(body.teacherName, 80);
    if (typeof body.teacherId === 'string' && body.teacherId.trim()) {
      const valid = db.staff.find((m) => m.id === body.teacherId);
      if (valid) section.teacherId = valid.id;
    }
    if (typeof body.capacity === 'number' && Number.isFinite(body.capacity)) {
      const clamped = Math.max(1, Math.min(200, Math.round(body.capacity)));
      section.capacity = clamped;
      if (section.students.length < clamped) {
        for (let r = section.students.length + 1; r <= clamped; r++) {
          section.students.push({
            id: `${section.id}-R${String(r).padStart(3, '0')}`,
            rollNo: r,
            name: '',
            fatherName: '',
            whatsapp: DEFAULT_WHATSAPP_NUMBER,
          });
        }
      }
    }
    writeDb(db);
    return { ok: true, section } as T;
  }

  // POST /api/attendance
  if (method === 'POST' && pathname === '/api/attendance') {
    const sectionId = sanitizeText(body.sectionId, 20);
    const studentId = sanitizeText(body.studentId, 40);
    const status = body.status as AttendanceStatus | 'clear';
    const dateParam = sanitizeText(body.date, 20) || getTodayDateKey();
    const safeDate = /^\d{4}-\d{2}-\d{2}$/.test(dateParam) ? dateParam : getTodayDateKey();

    const section = db.sections.find((s) => s.id === sectionId);
    if (!section) throw new Error('Class section not found.');
    const student = section.students.find((st) => st.id === studentId);
    if (!student) throw new Error('Student not found in this section.');
    if (status !== 'present' && status !== 'absent' && status !== 'clear') {
      throw new Error('Invalid attendance status.');
    }

    if (!db.attendance[safeDate]) db.attendance[safeDate] = {};
    if (!db.attendance[safeDate][sectionId]) db.attendance[safeDate][sectionId] = {};
    if (status === 'clear') {
      delete db.attendance[safeDate][sectionId][studentId];
    } else {
      db.attendance[safeDate][sectionId][studentId] = status;
    }
    writeDb(db);
    return {
      ok: true,
      date: safeDate,
      sectionId,
      studentId,
      status,
      summary: getBootstrapSnapshot().summary,
    } as T;
  }

  // PUT /api/sections/:sectionId/students/:studentId
  const studentPutMatch = pathname.match(/^\/api\/sections\/([^/]+)\/students\/([^/]+)$/);
  if (method === 'PUT' && studentPutMatch) {
    const sectionId = decodeURIComponent(studentPutMatch[1]);
    const studentId = decodeURIComponent(studentPutMatch[2]);
    const section = db.sections.find((s) => s.id === sectionId);
    if (!section) throw new Error('Class section not found.');
    const student = section.students.find((st) => st.id === studentId);
    if (!student) throw new Error('Student not found.');

    if (typeof body.name === 'string') student.name = sanitizeText(body.name, 80);
    if (typeof body.fatherName === 'string') student.fatherName = sanitizeText(body.fatherName, 80);
    if (typeof body.whatsapp === 'string') {
      student.whatsapp = body.whatsapp.trim() ? normalizePhone(sanitizeText(body.whatsapp, 24)) : '';
    }
    writeDb(db);
    return { ok: true, student: { ...student } } as T;
  }

  // PUT /api/sections/:sectionId/students-batch
  const batchMatch = pathname.match(/^\/api\/sections\/([^/]+)\/students-batch$/);
  if (method === 'PUT' && batchMatch) {
    const sectionId = decodeURIComponent(batchMatch[1]);
    const section = db.sections.find((s) => s.id === sectionId);
    if (!section) throw new Error('Class section not found.');
    const updates = Array.isArray(body.students) ? body.students : [];
    let updatedCount = 0;
    for (const rawItem of updates) {
      const item = rawItem as Record<string, unknown>;
      const id = sanitizeText(item?.id, 40);
      const student = section.students.find((st) => st.id === id);
      if (!student) continue;
      if (typeof item.name === 'string') student.name = sanitizeText(item.name, 80);
      if (typeof item.fatherName === 'string') student.fatherName = sanitizeText(item.fatherName, 80);
      if (typeof item.whatsapp === 'string') {
        student.whatsapp = item.whatsapp.trim() ? normalizePhone(sanitizeText(item.whatsapp, 24)) : '';
      }
      updatedCount++;
    }
    writeDb(db);
    return { ok: true, updatedCount, students: section.students.map((s) => ({ ...s })) } as T;
  }

  // POST /api/sections/:sectionId/clear-students
  const clearMatch = pathname.match(/^\/api\/sections\/([^/]+)\/clear-students$/);
  if (method === 'POST' && clearMatch) {
    const sectionId = decodeURIComponent(clearMatch[1]);
    const section = db.sections.find((s) => s.id === sectionId);
    if (!section) throw new Error('Class section not found.');
    for (const st of section.students) {
      st.name = '';
      st.fatherName = '';
      st.whatsapp = '';
    }
    for (const dateKey of Object.keys(db.attendance)) {
      if (db.attendance[dateKey]?.[section.id]) {
        delete db.attendance[dateKey][section.id];
      }
    }
    writeDb(db);
    return { ok: true, students: section.students.map((s) => ({ ...s })) } as T;
  }

  // PUT /api/staff/:staffId
  const staffMatch = pathname.match(/^\/api\/staff\/([^/]+)$/);
  if (method === 'PUT' && staffMatch) {
    const { member: current } = getAuthenticatedMember(db);
    const staffId = decodeURIComponent(staffMatch[1]);
    const target = db.staff.find((s) => s.id === staffId);
    if (!target) throw new Error('Staff member not found.');

    const adminUser = isAdminStaff(current);
    if (!adminUser && target.id === ADMIN_STAFF_ID) {
      throw new Error('Only Admin (Shahid) can edit the Admin profile.');
    }
    if (!adminUser && typeof body.name === 'string' && isReservedAdminName(body.name)) {
      throw new Error('This name is reserved exclusively for Admin (Shahid).');
    }

    if (typeof body.name === 'string' && target.id !== ADMIN_STAFF_ID) {
      target.name = sanitizeText(body.name, 60);
    }
    if (typeof body.fullName === 'string' && target.id !== ADMIN_STAFF_ID) {
      target.fullName = sanitizeText(body.fullName, 100);
    }
    if (typeof body.subject === 'string') target.subject = sanitizeText(body.subject, 80);
    if (typeof body.phone === 'string') {
      target.phone = body.phone.trim() ? normalizePhone(sanitizeText(body.phone, 24)) : '';
    }
    if (typeof body.email === 'string') target.email = sanitizeText(body.email, 100);
    if (adminUser && typeof body.designation === 'string' && target.id !== ADMIN_STAFF_ID) {
      target.designation = sanitizeText(body.designation, 60);
    }

    db.sessions.forEach((sess) => {
      if (sess.staffId === target.id && target.name) sess.name = target.name;
    });
    writeDb(db);
    return { ok: true, staff: { ...target } } as T;
  }

  // POST /api/teacher-room/contacts
  if (method === 'POST' && pathname === '/api/teacher-room/contacts') {
    const { member: current } = getAuthenticatedMember(db);
    const name = sanitizeText(body.name, 80);
    const label = sanitizeText(body.label, 50) || 'Staff Contact';
    const phone = normalizePhone(sanitizeText(body.phone, 24));
    if (!name || phone.length < 10) {
      throw new Error('Please provide a valid name and WhatsApp number (e.g. 03492827867).');
    }
    const contact: ExtraContact = {
      id: generateId('ext'),
      name,
      label,
      phone,
      addedByStaffId: current.id,
      addedByName: current.name,
      createdAt: new Date().toISOString(),
    };
    db.extraContacts.unshift(contact);
    writeDb(db);
    return { ok: true, contact } as T;
  }

  // DELETE /api/teacher-room/contacts/:contactId
  const contactDelMatch = pathname.match(/^\/api\/teacher-room\/contacts\/([^/]+)$/);
  if (method === 'DELETE' && contactDelMatch) {
    const { member: current } = getAuthenticatedMember(db);
    const contactId = decodeURIComponent(contactDelMatch[1]);
    const contact = db.extraContacts.find((c) => c.id === contactId);
    if (!contact) throw new Error('Contact not found.');
    if (!isAdminStaff(current) && contact.addedByStaffId !== current.id) {
      throw new Error('Only Admin (Shahid) or the teacher who added this number can remove it.');
    }
    db.extraContacts = db.extraContacts.filter((c) => c.id !== contactId);
    writeDb(db);
    return { ok: true } as T;
  }

  // POST /api/teacher-room/messages
  if (method === 'POST' && pathname === '/api/teacher-room/messages') {
    const { member: current } = getAuthenticatedMember(db);
    const text = sanitizeText(body.text, 1000);
    const formattedLetter = sanitizeText(body.formattedLetter, 2500);
    const recipientCount = Number(body.recipientCount) || 0;
    if (!text || !formattedLetter) throw new Error('Message text cannot be empty.');
    const msg: TeacherRoomMessage = {
      id: generateId('tr'),
      senderId: current.id,
      senderName: current.name,
      senderRole: current.role,
      text,
      formattedLetter,
      recipientCount,
      createdAt: new Date().toISOString(),
    };
    db.teacherRoomMessages.unshift(msg);
    if (db.teacherRoomMessages.length > 100) {
      db.teacherRoomMessages = db.teacherRoomMessages.slice(0, 100);
    }
    writeDb(db);
    return { ok: true, message: msg } as T;
  }

  // POST /api/broadcasts
  if (method === 'POST' && pathname === '/api/broadcasts') {
    const { member: current } = getAuthenticatedMember(db);
    const sectionId = sanitizeText(body.sectionId, 20);
    const shortLine = sanitizeText(body.shortLine, 1000);
    const formattedLetter = sanitizeText(body.formattedLetter, 2500);
    const recipientCount = Number(body.recipientCount) || 0;
    const section = db.sections.find((s) => s.id === sectionId);
    if (!section) throw new Error('Class section not found.');
    if (!shortLine || !formattedLetter) throw new Error('Please write a message line first.');
    const log: BroadcastLog = {
      id: generateId('bc'),
      sectionId: section.id,
      classLabel: `${section.classLevel} - ${section.sectionLetter}`,
      subject: section.subject,
      teacherName: current.name,
      shortLine,
      formattedLetter,
      recipientCount,
      createdAt: new Date().toISOString(),
    };
    db.broadcastLogs.unshift(log);
    if (db.broadcastLogs.length > 100) {
      db.broadcastLogs = db.broadcastLogs.slice(0, 100);
    }
    writeDb(db);
    return { ok: true, log } as T;
  }

  throw new Error(`Unsupported local action: ${method} ${pathname}`);
}
