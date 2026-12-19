import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import { createServer as createViteServer } from 'vite';
import type {
  AttendanceStatus,
  AuthMethod,
  BootstrapPayload,
  BroadcastLog,
  ClassSection,
  ExtraContact,
  LoginHistoryEntry,
  OnlineSessionInfo,
  SectionSummary,
  StaffMember,
  TeacherRoomMessage,
} from './shared/types.ts';
import {
  DEFAULT_WHATSAPP_NUMBER,
  SCHOOL_LOCATION,
  SCHOOL_NAME,
  SCHOOL_SHORT_NAME,
  buildInitialAttendance,
  buildInitialExtraContacts,
  buildInitialSections,
  buildInitialTeacherRoomMessages,
  getTodayDateKey,
  INITIAL_STAFF,
} from './server/seedData.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.join(__dirname, 'data');
const DB_FILE = path.join(DATA_DIR, 'gcmhs_db.json');

interface PasswordRecord {
  salt: string;
  hash: string;
  updatedAt: string;
}

interface StoredSession extends OnlineSessionInfo {
  token: string;
}

interface DatabaseState {
  portalPassword: PasswordRecord;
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

function hashPassword(password: string, salt?: string): PasswordRecord {
  const actualSalt = salt ?? crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, actualSalt, 64).toString('hex');
  return {
    salt: actualSalt,
    hash: derived,
    updatedAt: new Date().toISOString(),
  };
}

function verifyPassword(password: string, record: PasswordRecord): boolean {
  try {
    const derived = crypto.scryptSync(password, record.salt, 64);
    const stored = Buffer.from(record.hash, 'hex');
    if (derived.length !== stored.length) return false;
    return crypto.timingSafeEqual(derived, stored);
  } catch {
    return false;
  }
}

function normalizePhone(input: string): string {
  const digits = input.replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('92')) return digits.slice(0, 12);
  if (digits.startsWith('0')) return `92${digits.slice(1, 11)}`;
  if (digits.length === 10 && digits.startsWith('3')) return `92${digits}`;
  return digits.slice(0, 15);
}

const PAKISTAN_TIMEZONE = 'Asia/Karachi';
const ADMIN_STAFF_ID = 'principal-1';

function isAdminStaff(staff?: StaffMember | null): boolean {
  return Boolean(staff && staff.id === ADMIN_STAFF_ID && staff.role === 'principal');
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

function formatDisplayTime(iso: string): string {
  try {
    const dt = new Date(iso);
    if (Number.isNaN(dt.getTime())) return '';
    return dt.toLocaleTimeString('en-US', {
      timeZone: PAKISTAN_TIMEZONE,
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });
  } catch {
    return '';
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

function createInitialDb(): DatabaseState {
  const initialPass = process.env.GCMHS_INITIAL_PASSWORD || '2351040';
  const sections = buildInitialSections();
  const today = getTodayDateKey();
  return {
    portalPassword: hashPassword(initialPass),
    requirePasswordForTeachers: true,
    staff: structuredClone(INITIAL_STAFF),
    sections,
    attendance: buildInitialAttendance(sections, today),
    extraContacts: buildInitialExtraContacts(),
    teacherRoomMessages: buildInitialTeacherRoomMessages(),
    broadcastLogs: [],
    loginHistory: [],
    sessions: [],
  };
}

function loadDb(): DatabaseState {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_FILE)) {
    const initial = createInitialDb();
    saveDb(initial);
    return initial;
  }
  try {
    const raw = fs.readFileSync(DB_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<DatabaseState>;
    if (!parsed.portalPassword || !Array.isArray(parsed.staff) || !Array.isArray(parsed.sections)) {
      throw new Error('Corrupt DB structure');
    }
    let mutated = false;
    const staffList = parsed.staff.map((m) => {
      if (m.id === ADMIN_STAFF_ID) {
        if (m.name !== 'Shahid' || m.fullName !== 'Shahid' || m.designation !== 'Admin (Principal)' || m.role !== 'principal') {
          mutated = true;
          return {
            ...m,
            name: 'Shahid',
            fullName: 'Shahid',
            designation: 'Admin (Principal)',
            role: 'principal' as const,
          };
        }
        return m;
      }
      if (m.role === 'principal') {
        mutated = true;
        return { ...m, role: 'teacher' as const };
      }
      return m;
    });

    const loginHistoryList = Array.isArray(parsed.loginHistory)
      ? parsed.loginHistory.map((entry) => {
          const nextDate = entry.loginAtIso ? formatDisplayDate(entry.loginAtIso) : entry.loginDateDisplay;
          const nextTime = entry.loginAtIso ? formatDisplayTime(entry.loginAtIso) : entry.loginTimeDisplay;
          const nextName =
            entry.staffId === ADMIN_STAFF_ID && entry.name === 'Principal Sahib'
              ? 'Shahid'
              : entry.name;
          if (
            nextDate !== entry.loginDateDisplay ||
            nextTime !== entry.loginTimeDisplay ||
            nextName !== entry.name
          ) {
            mutated = true;
            return {
              ...entry,
              name: nextName,
              loginDateDisplay: nextDate,
              loginTimeDisplay: nextTime,
            };
          }
          return entry;
        })
      : [];

    const sessionsList = Array.isArray(parsed.sessions)
      ? parsed.sessions
          .filter((s) => s.authMethod === 'password')
          .map((s) => {
            const nextTime = s.loginAtIso ? formatDisplayTime(s.loginAtIso) : s.loginTimeDisplay;
            const nextName =
              s.staffId === ADMIN_STAFF_ID && s.name === 'Principal Sahib' ? 'Shahid' : s.name;
            if (nextTime !== s.loginTimeDisplay || nextName !== s.name) {
              mutated = true;
              return { ...s, name: nextName, loginTimeDisplay: nextTime };
            }
            return s;
          })
      : [];

    const loaded: DatabaseState = {
      portalPassword: parsed.portalPassword,
      requirePasswordForTeachers: true,
      staff: staffList,
      sections: parsed.sections,
      attendance: parsed.attendance || {},
      extraContacts: Array.isArray(parsed.extraContacts) ? parsed.extraContacts : [],
      teacherRoomMessages: Array.isArray(parsed.teacherRoomMessages)
        ? parsed.teacherRoomMessages
        : [],
      broadcastLogs: Array.isArray(parsed.broadcastLogs) ? parsed.broadcastLogs : [],
      loginHistory: loginHistoryList,
      sessions: sessionsList,
    };

    if (mutated) {
      saveDb(loaded);
    }
    return loaded;
  } catch {
    const initial = createInitialDb();
    saveDb(initial);
    return initial;
  }
}

function saveDb(state: DatabaseState): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpFile = `${DB_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(state), 'utf-8');
  fs.renameSync(tmpFile, DB_FILE);
}

const db = loadDb();

// SSE clients for real-time updates (online presence, login history, classes, teacher room)
const sseClients = new Set<Response>();

function broadcastEvent(event: string, data: unknown): void {
  const payload = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
  for (const res of sseClients) {
    try {
      res.write(payload);
    } catch {
      sseClients.delete(res);
    }
  }
}

function getOnlineUsers(): OnlineSessionInfo[] {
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

function recordLoginHistory(member: StaffMember, authMethod: AuthMethod, nowIso: string): void {
  const entry: LoginHistoryEntry = {
    id: `log-${crypto.randomUUID().slice(0, 8)}`,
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

function buildSectionSummaries(dateKey: string): SectionSummary[] {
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

function buildBootstrapPayload(): BootstrapPayload {
  const todayDate = getTodayDateKey();
  const sections = buildSectionSummaries(todayDate);
  const totalStudents = sections.reduce((sum, s) => sum + s.studentCount, 0);
  const presentToday = sections.reduce((sum, s) => sum + s.presentToday, 0);
  const absentToday = sections.reduce((sum, s) => sum + s.absentToday, 0);
  const totalTeachers = db.staff.filter((s) => s.role === 'teacher').length;

  return {
    schoolName: SCHOOL_NAME,
    schoolShortName: SCHOOL_SHORT_NAME,
    location: SCHOOL_LOCATION,
    todayDate,
    passwordUpdatedAt: db.portalPassword.updatedAt,
    requirePasswordForTeachers: db.requirePasswordForTeachers,
    staff: db.staff,
    onlineUsers: getOnlineUsers(),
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

interface AuthedRequest extends Request {
  session?: StoredSession;
  currentStaff?: StaffMember;
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Please log in to the GCMHS Teacher Portal first.' });
    return;
  }
  const token = authHeader.slice(7).trim();
  const session = db.sessions.find((s) => s.token === token && s.authMethod === 'password');
  if (!session) {
    res.status(401).json({ error: 'Please log in with your name and password.' });
    return;
  }
  const staff = db.staff.find((m) => m.id === session.staffId);
  if (!staff) {
    res.status(401).json({ error: 'Staff profile not found.' });
    return;
  }
  req.session = session;
  req.currentStaff = staff;
  next();
}

function sanitizeText(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function isPrincipalNameInput(name: string): boolean {
  return isReservedAdminName(name);
}

const app = express();
app.use(express.json({ limit: '1mb' }));

// Serve uploaded/generated assets if present
app.use('/assets', express.static(path.join(__dirname, 'public', 'assets')));

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

// Real-time SSE events stream
app.get('/api/events', (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();
  res.write(`event: connected\ndata: ${JSON.stringify({ ok: true })}\n\n`);
  sseClients.add(res);

  const heartbeat = setInterval(() => {
    try {
      res.write(': ping\n\n');
    } catch {
      clearInterval(heartbeat);
      sseClients.delete(res);
    }
  }, 25000);

  req.on('close', () => {
    clearInterval(heartbeat);
    sseClients.delete(res);
  });
});

// Public portal bootstrap (no secrets/hashes exposed)
app.get('/api/bootstrap', (_req, res) => {
  res.json(buildBootstrapPayload());
});

// Verify current session
app.get('/api/auth/me', requireAuth, (req: AuthedRequest, res) => {
  res.json({
    staff: req.currentStaff,
    session: {
      sessionId: req.session!.sessionId,
      staffId: req.session!.staffId,
      name: req.session!.name,
      role: req.session!.role,
      loginAtIso: req.session!.loginAtIso,
      loginTimeDisplay: formatDisplayTime(req.session!.loginAtIso),
      authMethod: req.session!.authMethod || 'password',
    },
    onlineUsers: getOnlineUsers(),
  });
});

function findOrCreateStaffByName(
  typedName: string,
  extra?: { fullName?: string; phone?: string; subject?: string },
): { member: StaffMember; created: boolean } {
  const normalized = typedName.trim().toLowerCase().replace(/\s+/g, ' ');

  // Route Shahid / Admin aliases directly to the sole Admin account (principal-1)
  if (isReservedAdminName(normalized)) {
    const admin = db.staff.find((s) => s.id === ADMIN_STAFF_ID);
    if (admin) {
      return { member: admin, created: false };
    }
  }

  const existing = db.staff.find((s) => {
    if (s.id === ADMIN_STAFF_ID) return false;
    const dName = s.name.trim().toLowerCase().replace(/\s+/g, ' ');
    const fName = s.fullName.trim().toLowerCase().replace(/\s+/g, ' ');
    return (dName && dName === normalized) || (fName && fName === normalized);
  });

  if (existing) {
    return { member: existing, created: false };
  }

  // Reuse first empty teacher slot so staff stays at 13 teachers + 1 Principal
  const emptySlot = db.staff.find((s) => s.role === 'teacher' && !s.name.trim());
  if (emptySlot) {
    emptySlot.name = sanitizeText(typedName, 60);
    emptySlot.fullName = sanitizeText(extra?.fullName || typedName, 100);
    if (extra?.subject) emptySlot.subject = sanitizeText(extra.subject, 80);
    if (extra?.phone) emptySlot.phone = normalizePhone(extra.phone);
    emptySlot.signedUp = true;
    emptySlot.signedUpAt = new Date().toISOString();
    return { member: emptySlot, created: false };
  }

  const newMember: StaffMember = {
    id: `teacher-${crypto.randomUUID().slice(0, 8)}`,
    name: sanitizeText(typedName, 60),
    fullName: sanitizeText(extra?.fullName || typedName, 100),
    role: 'teacher',
    subject: sanitizeText(extra?.subject, 80) || '',
    phone: normalizePhone(extra?.phone || '') || DEFAULT_WHATSAPP_NUMBER,
    email: '',
    designation: 'Faculty Teacher',
    signedUp: true,
    signedUpAt: new Date().toISOString(),
  };

  db.staff.push(newMember);
  return { member: newMember, created: true };
}

// Login:
// - Every login (Teachers AND Admin) strictly requires the special portal password.
// - Password can be changed after logging in by providing the current password.
app.post('/api/auth/login', (req, res) => {
  const typedName = sanitizeText(req.body?.name, 80);
  const password = typeof req.body?.password === 'string' ? req.body.password.trim() : '';

  if (!typedName) {
    res.status(400).json({ error: 'Please type your name to enter the portal.' });
    return;
  }
  if (!password) {
    res.status(400).json({
      error: 'Password is required to log in.',
      requirePassword: true,
    });
    return;
  }
  if (!verifyPassword(password, db.portalPassword)) {
    res.status(401).json({
      error: 'Incorrect password. Only the special GCMHS portal password is accepted.',
      onlineUsers: getOnlineUsers(),
      requirePassword: true,
    });
    return;
  }

  const authMethod: AuthMethod = 'password';

  const { member } = findOrCreateStaffByName(typedName);
  if (!member.signedUp) {
    member.signedUp = true;
    member.signedUpAt = new Date().toISOString();
  }

  const otherOnlineUsers = getOnlineUsers().filter((u) => u.staffId !== member.id);
  const nowIso = new Date().toISOString();
  const session: StoredSession = {
    sessionId: crypto.randomUUID(),
    token: crypto.randomBytes(24).toString('hex'),
    staffId: member.id,
    name: member.name,
    role: member.role,
    loginAtIso: nowIso,
    loginTimeDisplay: formatDisplayTime(nowIso),
    authMethod,
  };

  db.sessions = db.sessions.filter((s) => s.staffId !== member.id);
  db.sessions.push(session);
  recordLoginHistory(member, authMethod, nowIso);
  saveDb(db);
  broadcastEvent('state:updated', { type: 'presence' });

  res.json({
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
    otherOnlineUsers,
  });
});

// Logout
app.post('/api/auth/logout', requireAuth, (req: AuthedRequest, res) => {
  db.sessions = db.sessions.filter((s) => s.token !== req.session!.token);
  saveDb(db);
  broadcastEvent('state:updated', { type: 'presence' });
  res.json({ ok: true });
});

// Security mode endpoint: password login stays enforced for all accounts
app.post('/api/auth/security-mode', requireAuth, (req: AuthedRequest, res) => {
  if (!isAdminStaff(req.currentStaff)) {
    res.status(403).json({
      error: 'Permission denied. Only Admin (Shahid) can manage portal security.',
    });
    return;
  }
  db.requirePasswordForTeachers = true;
  saveDb(db);
  broadcastEvent('state:updated', { type: 'security' });
  res.json({
    ok: true,
    requirePasswordForTeachers: true,
    message: 'Password protection is strictly enabled for all logins.',
  });
});

// Authenticated teachers & Admin can change the portal password after login
app.post('/api/auth/password', requireAuth, (req: AuthedRequest, res) => {

  const currentPassword =
    typeof req.body?.currentPassword === 'string' ? req.body.currentPassword.trim() : '';
  const newPassword =
    typeof req.body?.newPassword === 'string' ? req.body.newPassword.trim() : '';

  if (!currentPassword || !newPassword) {
    res.status(400).json({ error: 'Both current password and new password are required.' });
    return;
  }
  if (newPassword.length < 4 || newPassword.length > 32) {
    res.status(400).json({ error: 'New password must be between 4 and 32 characters.' });
    return;
  }
  if (!verifyPassword(currentPassword, db.portalPassword)) {
    res.status(401).json({ error: 'Current password is incorrect.' });
    return;
  }

  db.portalPassword = hashPassword(newPassword);
  saveDb(db);
  broadcastEvent('state:updated', { type: 'password' });

  res.json({
    ok: true,
    updatedAt: db.portalPassword.updatedAt,
    message: 'Portal password updated successfully.',
  });
});

// Get full section details
app.get('/api/sections/:sectionId', requireAuth, (req: AuthedRequest, res) => {
  const section = db.sections.find((s) => s.id === req.params.sectionId);
  if (!section) {
    res.status(404).json({ error: 'Class section not found.' });
    return;
  }
  const dateParam = sanitizeText(req.query.date, 20) || getTodayDateKey();
  const safeDate = /^\d{4}-\d{2}-\d{2}$/.test(dateParam) ? dateParam : getTodayDateKey();
  const teacher = db.staff.find((s) => s.id === section.teacherId) || null;
  const attendance = db.attendance[safeDate]?.[section.id] || {};

  res.json({
    section,
    teacher,
    date: safeDate,
    attendance,
  });
});

// Update section metadata
app.put('/api/sections/:sectionId', requireAuth, (req: AuthedRequest, res) => {
  const section = db.sections.find((s) => s.id === req.params.sectionId);
  if (!section) {
    res.status(404).json({ error: 'Class section not found.' });
    return;
  }

  if (typeof req.body?.subject === 'string') {
    section.subject = sanitizeText(req.body.subject, 80);
  }
  if (typeof req.body?.room === 'string') {
    section.room = sanitizeText(req.body.room, 40);
  }
  if (typeof req.body?.teacherName === 'string') {
    section.teacherName = sanitizeText(req.body.teacherName, 80);
  }
  if (typeof req.body?.teacherId === 'string' && req.body.teacherId.trim()) {
    const validTeacher = db.staff.find((m) => m.id === req.body.teacherId);
    if (validTeacher) {
      section.teacherId = validTeacher.id;
    }
  }
  if (typeof req.body?.capacity === 'number' && Number.isFinite(req.body.capacity)) {
    const clamped = Math.max(1, Math.min(200, Math.round(req.body.capacity)));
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

  saveDb(db);
  broadcastEvent('state:updated', { type: 'section', sectionId: section.id });
  res.json({ ok: true, section });
});

// Mark or clear student attendance
app.post('/api/attendance', requireAuth, (req: AuthedRequest, res) => {
  const sectionId = sanitizeText(req.body?.sectionId, 20);
  const studentId = sanitizeText(req.body?.studentId, 40);
  const status = req.body?.status as AttendanceStatus | 'clear';
  const dateParam = sanitizeText(req.body?.date, 20) || getTodayDateKey();
  const safeDate = /^\d{4}-\d{2}-\d{2}$/.test(dateParam) ? dateParam : getTodayDateKey();

  const section = db.sections.find((s) => s.id === sectionId);
  if (!section) {
    res.status(404).json({ error: 'Class section not found.' });
    return;
  }

  const student = section.students.find((st) => st.id === studentId);
  if (!student) {
    res.status(404).json({ error: 'Student not found in this section.' });
    return;
  }

  if (status !== 'present' && status !== 'absent' && status !== 'clear') {
    res.status(400).json({ error: 'Invalid attendance status.' });
    return;
  }

  if (!db.attendance[safeDate]) db.attendance[safeDate] = {};
  if (!db.attendance[safeDate][sectionId]) db.attendance[safeDate][sectionId] = {};

  if (status === 'clear') {
    delete db.attendance[safeDate][sectionId][studentId];
  } else {
    db.attendance[safeDate][sectionId][studentId] = status;
  }

  saveDb(db);
  broadcastEvent('state:updated', { type: 'attendance', sectionId, date: safeDate });

  res.json({
    ok: true,
    date: safeDate,
    sectionId,
    studentId,
    status,
    summary: buildBootstrapPayload().summary,
  });
});

// Edit student details
app.put('/api/sections/:sectionId/students/:studentId', requireAuth, (req: AuthedRequest, res) => {
  const section = db.sections.find((s) => s.id === req.params.sectionId);
  if (!section) {
    res.status(404).json({ error: 'Class section not found.' });
    return;
  }

  const student = section.students.find((st) => st.id === req.params.studentId);
  if (!student) {
    res.status(404).json({ error: 'Student not found.' });
    return;
  }

  if (typeof req.body?.name === 'string') student.name = sanitizeText(req.body.name, 80);
  if (typeof req.body?.fatherName === 'string') student.fatherName = sanitizeText(req.body.fatherName, 80);
  if (typeof req.body?.whatsapp === 'string') {
    student.whatsapp = req.body.whatsapp.trim() ? normalizePhone(sanitizeText(req.body.whatsapp, 24)) : '';
  }

  saveDb(db);
  broadcastEvent('state:updated', { type: 'student', sectionId: section.id });
  res.json({ ok: true, student });
});

// Batch save multiple student rows
app.put('/api/sections/:sectionId/students-batch', requireAuth, (req: AuthedRequest, res) => {
  const section = db.sections.find((s) => s.id === req.params.sectionId);
  if (!section) {
    res.status(404).json({ error: 'Class section not found.' });
    return;
  }

  const updates = Array.isArray(req.body?.students) ? req.body.students : [];
  let updatedCount = 0;
  for (const item of updates) {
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

  saveDb(db);
  broadcastEvent('state:updated', { type: 'student', sectionId: section.id });
  res.json({ ok: true, updatedCount, students: section.students });
});

// Clear all student data inside a section
app.post('/api/sections/:sectionId/clear-students', requireAuth, (req: AuthedRequest, res) => {
  const section = db.sections.find((s) => s.id === req.params.sectionId);
  if (!section) {
    res.status(404).json({ error: 'Class section not found.' });
    return;
  }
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
  saveDb(db);
  broadcastEvent('state:updated', { type: 'student', sectionId: section.id });
  res.json({ ok: true, students: section.students });
});

// Edit staff profile
app.put('/api/staff/:staffId', requireAuth, (req: AuthedRequest, res) => {
  const target = db.staff.find((s) => s.id === req.params.staffId);
  if (!target) {
    res.status(404).json({ error: 'Staff member not found.' });
    return;
  }

  const adminUser = isAdminStaff(req.currentStaff);

  if (!adminUser && target.id === ADMIN_STAFF_ID) {
    res.status(403).json({ error: 'Only Admin (Shahid) can edit the Admin profile.' });
    return;
  }
  if (!adminUser && typeof req.body?.name === 'string' && isReservedAdminName(req.body.name)) {
    res.status(403).json({ error: 'This name is reserved exclusively for Admin (Shahid).' });
    return;
  }

  if (typeof req.body?.name === 'string' && target.id !== ADMIN_STAFF_ID) {
    target.name = sanitizeText(req.body.name, 60);
  }
  if (typeof req.body?.fullName === 'string' && target.id !== ADMIN_STAFF_ID) {
    target.fullName = sanitizeText(req.body.fullName, 100);
  }
  if (typeof req.body?.subject === 'string') target.subject = sanitizeText(req.body.subject, 80);
  if (typeof req.body?.phone === 'string') {
    target.phone = req.body.phone.trim() ? normalizePhone(sanitizeText(req.body.phone, 24)) : '';
  }
  if (typeof req.body?.email === 'string') target.email = sanitizeText(req.body.email, 100);
  if (adminUser && typeof req.body?.designation === 'string' && target.id !== ADMIN_STAFF_ID) {
    target.designation = sanitizeText(req.body.designation, 60);
  }

  db.sessions.forEach((sess) => {
    if (sess.staffId === target.id && target.name) {
      sess.name = target.name;
    }
  });

  saveDb(db);
  broadcastEvent('state:updated', { type: 'staff' });
  res.json({ ok: true, staff: target });
});

// Teacher Room: Add extra WhatsApp contact
app.post('/api/teacher-room/contacts', requireAuth, (req: AuthedRequest, res) => {
  const name = sanitizeText(req.body?.name, 80);
  const label = sanitizeText(req.body?.label, 50) || 'Staff Contact';
  const phone = normalizePhone(sanitizeText(req.body?.phone, 24));

  if (!name || phone.length < 10) {
    res.status(400).json({ error: 'Please provide a valid name and WhatsApp number (e.g. 03492827867).' });
    return;
  }

  const contact: ExtraContact = {
    id: `ext-${crypto.randomUUID().slice(0, 8)}`,
    name,
    label,
    phone,
    addedByStaffId: req.currentStaff!.id,
    addedByName: req.currentStaff!.name,
    createdAt: new Date().toISOString(),
  };

  db.extraContacts.unshift(contact);
  saveDb(db);
  broadcastEvent('state:updated', { type: 'teacher-room' });
  res.status(201).json({ ok: true, contact });
});

// Teacher Room: Delete extra WhatsApp contact
app.delete('/api/teacher-room/contacts/:contactId', requireAuth, (req: AuthedRequest, res) => {
  const contact = db.extraContacts.find((c) => c.id === req.params.contactId);
  if (!contact) {
    res.status(404).json({ error: 'Contact not found.' });
    return;
  }
  const adminUser = isAdminStaff(req.currentStaff);
  const isOwner = contact.addedByStaffId === req.currentStaff!.id;
  if (!adminUser && !isOwner) {
    res.status(403).json({ error: 'Only Admin (Shahid) or the teacher who added this number can remove it.' });
    return;
  }

  db.extraContacts = db.extraContacts.filter((c) => c.id !== req.params.contactId);
  saveDb(db);
  broadcastEvent('state:updated', { type: 'teacher-room' });
  res.json({ ok: true });
});

// Teacher Room: Record broadcast message
app.post('/api/teacher-room/messages', requireAuth, (req: AuthedRequest, res) => {
  const text = sanitizeText(req.body?.text, 1000);
  const formattedLetter = sanitizeText(req.body?.formattedLetter, 2500);
  const recipientCount = Number(req.body?.recipientCount) || 0;

  if (!text || !formattedLetter) {
    res.status(400).json({ error: 'Message text cannot be empty.' });
    return;
  }

  const msg: TeacherRoomMessage = {
    id: `tr-${crypto.randomUUID().slice(0, 8)}`,
    senderId: req.currentStaff!.id,
    senderName: req.currentStaff!.name,
    senderRole: req.currentStaff!.role,
    text,
    formattedLetter,
    recipientCount,
    createdAt: new Date().toISOString(),
  };

  db.teacherRoomMessages.unshift(msg);
  if (db.teacherRoomMessages.length > 100) {
    db.teacherRoomMessages = db.teacherRoomMessages.slice(0, 100);
  }
  saveDb(db);
  broadcastEvent('state:updated', { type: 'teacher-room' });
  res.status(201).json({ ok: true, message: msg });
});

// Log class-wise formal WhatsApp letter broadcast
app.post('/api/broadcasts', requireAuth, (req: AuthedRequest, res) => {
  const sectionId = sanitizeText(req.body?.sectionId, 20);
  const shortLine = sanitizeText(req.body?.shortLine, 1000);
  const formattedLetter = sanitizeText(req.body?.formattedLetter, 2500);
  const recipientCount = Number(req.body?.recipientCount) || 0;

  const section = db.sections.find((s) => s.id === sectionId);
  if (!section) {
    res.status(404).json({ error: 'Class section not found.' });
    return;
  }

  if (!shortLine || !formattedLetter) {
    res.status(400).json({ error: 'Please write a message line first.' });
    return;
  }

  const log: BroadcastLog = {
    id: `bc-${crypto.randomUUID().slice(0, 8)}`,
    sectionId: section.id,
    classLabel: `${section.classLevel} - ${section.sectionLetter}`,
    subject: section.subject,
    teacherName: req.currentStaff!.name,
    shortLine,
    formattedLetter,
    recipientCount,
    createdAt: new Date().toISOString(),
  };

  db.broadcastLogs.unshift(log);
  if (db.broadcastLogs.length > 100) {
    db.broadcastLogs = db.broadcastLogs.slice(0, 100);
  }
  saveDb(db);
  broadcastEvent('state:updated', { type: 'broadcast' });
  res.status(201).json({ ok: true, log });
});

async function startServer(): Promise<void> {
  const PORT = Number(process.env.PORT) || 3000;
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.join(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`GCMHS Shangla Portal server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start GCMHS server:', err);
  process.exit(1);
});
