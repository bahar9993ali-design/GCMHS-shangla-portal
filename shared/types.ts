export type StaffRole = 'principal' | 'teacher';

export type AttendanceStatus = 'present' | 'absent';

export type ClassLevel = '6th' | '7th' | '8th' | '9th' | '10th';

export type SectionLetter = 'A' | 'B' | 'C';

export type AuthMethod = 'password' | 'name-only';

export interface StaffMember {
  id: string;
  name: string;
  fullName: string;
  role: StaffRole;
  subject: string;
  phone: string;
  email: string;
  designation: string;
  signedUp: boolean;
  signedUpAt?: string;
}

export interface Student {
  id: string;
  rollNo: number;
  name: string;
  fatherName: string;
  whatsapp: string;
}

export interface ClassSection {
  id: string; // e.g., "7th-A"
  classLevel: ClassLevel;
  sectionLetter: SectionLetter;
  subject: string;
  teacherId: string;
  teacherName?: string;
  room: string;
  capacity: number;
  students: Student[];
}

export interface ExtraContact {
  id: string;
  name: string;
  label: string;
  phone: string;
  addedByStaffId: string;
  addedByName: string;
  createdAt: string;
}

export interface TeacherRoomMessage {
  id: string;
  senderId: string;
  senderName: string;
  senderRole: StaffRole;
  text: string;
  formattedLetter: string;
  recipientCount: number;
  createdAt: string;
}

export interface BroadcastLog {
  id: string;
  sectionId: string;
  classLabel: string;
  subject: string;
  teacherName: string;
  shortLine: string;
  formattedLetter: string;
  recipientCount: number;
  createdAt: string;
}

export interface OnlineSessionInfo {
  sessionId: string;
  staffId: string;
  name: string;
  role: StaffRole;
  loginAtIso: string;
  loginTimeDisplay: string;
  authMethod?: AuthMethod;
}

export interface LoginHistoryEntry {
  id: string;
  staffId: string;
  name: string;
  role: StaffRole;
  authMethod: AuthMethod;
  loginAtIso: string;
  loginDateDisplay: string;
  loginTimeDisplay: string;
}

export interface AttendanceSummary {
  totalStudents: number;
  totalTeachers: number;
  presentToday: number;
  absentToday: number;
  unmarkedToday: number;
  date: string;
}

export interface SectionSummary {
  id: string;
  classLevel: ClassLevel;
  sectionLetter: SectionLetter;
  subject: string;
  teacherId: string;
  teacherName: string;
  room: string;
  studentCount: number;
  presentToday: number;
  absentToday: number;
  unmarkedToday: number;
}

export interface BootstrapPayload {
  schoolName: string;
  schoolShortName: string;
  location: string;
  todayDate: string;
  passwordUpdatedAt: string;
  requirePasswordForTeachers: boolean;
  staff: StaffMember[];
  onlineUsers: OnlineSessionInfo[];
  loginHistory: LoginHistoryEntry[];
  sections: SectionSummary[];
  extraContacts: ExtraContact[];
  teacherRoomMessages: TeacherRoomMessage[];
  broadcastLogs: BroadcastLog[];
  summary: AttendanceSummary;
}

export interface SectionDetailPayload {
  section: ClassSection;
  teacher: StaffMember | null;
  date: string;
  attendance: Record<string, AttendanceStatus>;
}

export interface AuthResponse {
  token: string;
  staff: StaffMember;
  session: OnlineSessionInfo;
  otherOnlineUsers: OnlineSessionInfo[];
}
