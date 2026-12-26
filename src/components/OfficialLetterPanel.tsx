import { useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  Check,
  Copy,
  Edit3,
  MessageCircle,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import type { ClassLevel, SectionLetter } from '../../shared/types';
import {
  SCHOOL_FULL_NAME,
  buildWhatsAppShareUrl,
  deleteFacultyContact,
  formatOfficialAllStudentsLetter,
  formatOfficialClassLetter,
  formatOfficialTeacherLetter,
  formatReadableDatePK,
  getFacultyContacts,
  getPrincipalSettings,
  getSectionStudents,
  getTeacherSenderPhone,
  getTodayDateKey,
  saveFacultyContact,
  savePrincipalSettings,
  subscribeSchoolPortal,
  type FacultyContact,
} from '../utils/schoolPortalStore';
import { formatPhoneDisplay, normalizeDigits } from '../utils/whatsapp';
import { SchoolLogo } from './SchoolLogo';

export type OfficialLetterMode = 'teachers' | 'all-students' | 'class-section';

interface OfficialLetterPanelProps {
  mode: OfficialLetterMode;
  dateKey: string;
  classLevel?: ClassLevel;
  section?: SectionLetter;
  teacherName?: string;
  teacherPhone?: string;
  subject?: string;
  sentByPrincipal?: boolean;
  onDataChange?: () => void;
}

export function OfficialLetterPanel({
  mode,
  dateKey,
  classLevel,
  section,
  teacherName,
  teacherPhone,
  subject,
  sentByPrincipal,
  onDataChange,
}: OfficialLetterPanelProps) {
  const settings = getPrincipalSettings();
  const [letterDate, setLetterDate] = useState<string>(dateKey || getTodayDateKey());
  const [senderName, setSenderName] = useState(
    mode === 'class-section' ? teacherName || 'Class Teacher' : settings.senderName,
  );
  const [messageText, setMessageText] = useState(
    mode === 'teachers'
      ? 'Kal meeting hai 10:00 baje tayar raho aur office me ajain.'
      : mode === 'class-section'
        ? 'Kal apka test hai, tyar raho aur time par school ajaw.'
        : 'Kal subah 8:00 baje sab students time par school hazir rahein.',
  );
  const [groupPhone, setGroupPhone] = useState(settings.studentGroupPhone);
  const [copied, setCopied] = useState(false);
  const [toast, setToast] = useState('');

  // Teacher directory state (live-synced with Teachers Attendance!)
  const [facultyList, setFacultyList] = useState<FacultyContact[]>(getFacultyContacts);
  const [selectedTeacherIds, setSelectedTeacherIds] = useState<string[]>(() =>
    getFacultyContacts().map((f) => f.id),
  );
  const [editingFacId, setEditingFacId] = useState<string | null>(null);
  const [editFacName, setEditFacName] = useState('');
  const [editFacDesig, setEditFacDesig] = useState('');
  const [editFacSubject, setEditFacSubject] = useState('');
  const [editFacPhone, setEditFacPhone] = useState('');

  // Add Teacher form
  const [showAddTeacher, setShowAddTeacher] = useState(false);
  const [newFacName, setNewFacName] = useState('');
  const [newFacDesig, setNewFacDesig] = useState('SST');
  const [newFacSubject, setNewFacSubject] = useState('');
  const [newFacPhone, setNewFacPhone] = useState('');

  const [senderPhone, setSenderPhone] = useState<string>(getTeacherSenderPhone);
  const [studentVersion, setStudentVersion] = useState(0);

  // Per-student selection state for Class-Section Letter mode (default: all selected)
  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>(() =>
    mode === 'class-section' && classLevel && section
      ? getSectionStudents(classLevel, section).map((s) => s.id)
      : [],
  );

  useEffect(() => {
    if (mode === 'class-section' && classLevel && section) {
      setSelectedStudentIds(getSectionStudents(classLevel, section).map((s) => s.id));
    }
  }, [mode, classLevel, section]);

  useEffect(() => {
    return subscribeSchoolPortal(() => {
      setFacultyList(getFacultyContacts());
      setSenderPhone(getTeacherSenderPhone());
      setStudentVersion((v) => v + 1);
    });
  }, []);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2600);
  };

  const effectiveDate = letterDate || getTodayDateKey();

  useEffect(() => {
    if (mode === 'class-section' && teacherName) {
      setSenderName(teacherName);
    }
  }, [mode, teacherName]);

  const effectiveSenderName =
    mode === 'class-section' ? teacherName?.trim() || senderName || 'Class Teacher' : senderName;
  const effectiveSenderPhone =
    mode === 'class-section' ? normalizeDigits(teacherPhone || '') : senderPhone;

  const formattedLetter =
    mode === 'teachers'
      ? formatOfficialTeacherLetter({
          senderName,
          message: messageText,
          dateKey: effectiveDate,
          senderPhone,
        })
      : mode === 'all-students'
        ? formatOfficialAllStudentsLetter({
            senderName,
            message: messageText,
            dateKey: effectiveDate,
            senderPhone,
          })
        : formatOfficialClassLetter({
            classLevel: classLevel || '6th',
            section: section || 'A',
            subject: subject || 'General',
            teacherName: effectiveSenderName,
            message: messageText,
            dateKey: effectiveDate,
            senderPhone: effectiveSenderPhone,
            sentByPrincipal: Boolean(sentByPrincipal),
          });

  const shareToWhatsAppUrl = buildWhatsAppShareUrl(formattedLetter);

  const sectionStudents = useMemo(() => {
    void studentVersion;
    return mode === 'class-section' && classLevel && section
      ? getSectionStudents(classLevel, section)
      : [];
  }, [mode, classLevel, section, studentVersion]);

  const selectedStudentSet = useMemo(() => new Set(selectedStudentIds), [selectedStudentIds]);
  const allSectionSelected =
    sectionStudents.length > 0 && sectionStudents.every((st) => selectedStudentSet.has(st.id));
  const selectedSectionStudents = useMemo(
    () => sectionStudents.filter((st) => selectedStudentSet.has(st.id)),
    [sectionStudents, selectedStudentSet],
  );

  const toggleSelectAllLetterStudents = () => {
    if (allSectionSelected) {
      setSelectedStudentIds([]);
    } else {
      setSelectedStudentIds(sectionStudents.map((st) => st.id));
    }
  };

  const toggleLetterStudent = (id: string) => {
    setSelectedStudentIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const selectedTeacherSet = useMemo(() => new Set(selectedTeacherIds), [selectedTeacherIds]);
  const allTeachersSelected =
    facultyList.length > 0 && facultyList.every((f) => selectedTeacherSet.has(f.id));
  const toggleSelectAllTeachers = () => {
    if (allTeachersSelected) {
      setSelectedTeacherIds([]);
    } else {
      setSelectedTeacherIds(facultyList.map((f) => f.id));
    }
  };
  const toggleTeacherSelection = (id: string) => {
    setSelectedTeacherIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(formattedLetter);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleSaveSenderAndGroup = () => {
    savePrincipalSettings({
      senderName,
      studentGroupPhone: groupPhone,
    });
    onDataChange?.();
    showToast('Official sender name & WhatsApp number saved.');
  };

  const handleAddFaculty = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFacName.trim()) return;
    saveFacultyContact({
      name: newFacName,
      designation: newFacDesig || 'Teacher',
      subject: newFacSubject || 'General',
      whatsapp: newFacPhone || groupPhone,
    });
    setFacultyList(getFacultyContacts());
    setNewFacName('');
    setNewFacSubject('');
    setNewFacDesig('SST');
    setNewFacPhone('');
    setShowAddTeacher(false);
    onDataChange?.();
    showToast('New teacher added to WhatsApp & Attendance list.');
  };

  const startEditTeacher = (fac: FacultyContact) => {
    setEditingFacId(fac.id);
    setEditFacName(fac.name);
    setEditFacDesig(fac.designation);
    setEditFacSubject(fac.subject);
    setEditFacPhone(fac.whatsapp);
  };

  const handleSaveEditTeacher = (id: string) => {
    if (!editFacName.trim()) return;
    saveFacultyContact({
      id,
      name: editFacName,
      designation: editFacDesig || 'Teacher',
      subject: editFacSubject || 'General',
      whatsapp: editFacPhone,
    });
    setFacultyList(getFacultyContacts());
    setEditingFacId(null);
    onDataChange?.();
    showToast('Teacher details saved.');
  };

  const handleRemoveFaculty = (id: string) => {
    deleteFacultyContact(id);
    setFacultyList(getFacultyContacts());
    if (editingFacId === id) setEditingFacId(null);
    onDataChange?.();
    showToast('Teacher removed from list.');
  };

  const quickTemplates =
    mode === 'teachers'
      ? [
          'Kal meeting hai 10:00 baje tayar raho aur office me ajain.',
          'Kal assembly aur class registers check honge, waqt par tashreef layein.',
          'Result cards aaj sham tak mukamal kar ke jama karwayein.',
        ]
      : mode === 'class-section'
        ? [
            'Kal apka test hai, tyar raho aur time par school ajaw.',
            'Kal apni complete notebooks check karne ke liye sath layein.',
            'Kal parents meeting hai, baraye mehrbani waqt par tashreef layein.',
          ]
        : [
            'Kal subah 8:00 baje sab students time par school hazir rahein.',
            'Imtehanat ki tyari mukamal rakhein, date sheet jaari kar di gayi hai.',
            'Kal school mei aam taaleemi chutti hai, parso baqaidgi se hazir hon.',
          ];

  const accentTitle =
    mode === 'teachers'
      ? 'Principal Official Letter — All Teachers'
      : mode === 'all-students'
        ? 'Principal Official Letter — All Students (6th to 10th)'
        : `Class Official Letter — ${classLevel} Section ${section}`;

  const accentSubtitle =
    mode === 'teachers'
      ? 'Write an official notice and tap Share to WhatsApp to send it to your Teachers Group.'
      : mode === 'all-students'
        ? 'Official letterhead notice sent from Principal Office directly to your WhatsApp Group.'
        : 'Select students and tap Share to WhatsApp to send this letter directly to your Class Group.';

  const shareButtonLabel = 'Share to WhatsApp';

  return (
    <div className="space-y-6">
      {toast && (
        <div className="flex items-center gap-2 rounded-xl border border-[#C0DFCE] bg-[#ECF7F1] px-4 py-2.5 text-xs font-semibold text-[#09432A]">
          <Check className="h-4 w-4 shrink-0" />
          {toast}
        </div>
      )}

      {/* Header Banner with Editable Auto-Fixed Date */}
      <div className="overflow-hidden rounded-2xl border border-[#E3CBD2] bg-white shadow-2xs">
        <div className="h-1.5 w-full bg-gradient-to-r from-[#5C2233] via-[#0D5C3A] to-[#C9A23F]" />
        <div className="flex flex-wrap items-center justify-between gap-3 bg-[#FAF2F4] px-6 py-4">
          <div className="flex items-center gap-3">
            <SchoolLogo sizeClass="h-12 w-12 shadow-xs ring-2 ring-[#C9A23F]/40" alt="GCMHS Logo" />
            <div>
              <h2 className="font-display text-lg font-bold text-[#441825]">{accentTitle}</h2>
              <p className="text-xs text-[#6E4954]">{accentSubtitle}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-2 rounded-lg border border-[#E3CBD2] bg-white px-3 py-1.5">
              <Calendar className="h-4 w-4 text-[#5C2233]" />
              <label htmlFor="letter-date-picker" className="text-[11px] font-semibold text-[#6E4954]">
                Letter Date:
              </label>
              <input
                id="letter-date-picker"
                type="date"
                value={effectiveDate}
                onChange={(e) => setLetterDate(e.target.value || getTodayDateKey())}
                className="bg-transparent font-mono text-xs font-bold text-[#111C16] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setLetterDate(getTodayDateKey())}
                className="btn-wave inline-flex items-center gap-1 rounded bg-[#FAF2F4] px-2 py-0.5 text-[10px] font-bold text-[#5C2233] hover:bg-[#F2E1E6]"
                title="Reset date to today (Pakistan time)"
              >
                <RotateCcw className="h-3 w-3" />
                Today
              </button>
            </div>
            <a
              href={shareToWhatsAppUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => showToast('Opening WhatsApp — select your Group to share!')}
              className="btn-wave inline-flex items-center gap-1.5 rounded-lg bg-[#16A34A] px-3.5 py-2 text-xs font-bold text-white shadow-xs hover:bg-[#15803D]"
            >
              <MessageCircle className="h-3.5 w-3.5" />
              {shareButtonLabel}
            </a>
          </div>
        </div>
        {mode === 'class-section' && (
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1 border-t border-[#E3CBD2] bg-white px-6 py-2.5 text-xs">
            <span>
              <span className="font-semibold text-[#6E4954]">Teacher:</span>{' '}
              <strong className="text-[#111C16]">{effectiveSenderName}</strong>
            </span>
            <span>
              <span className="font-semibold text-[#6E4954]">Subject:</span>{' '}
              <strong className="text-[#111C16]">{subject || 'General'}</strong>
            </span>
            <span>
              <span className="font-semibold text-[#6E4954]">WhatsApp Number:</span>{' '}
              <strong className="font-mono text-[#0D5C3A]">
                {effectiveSenderPhone || 'Not set'}
              </strong>
            </span>
          </div>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Select All (Class Letter) + Composer + Editable Teachers Directory */}
        <div className="space-y-4 lg:col-span-6">
          {mode === 'class-section' && (
            <div className="rounded-2xl border border-[#C0DFCE] bg-white p-4 shadow-2xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-[#14532D]">
                  <input
                    type="checkbox"
                    checked={allSectionSelected}
                    onChange={toggleSelectAllLetterStudents}
                    className="h-4 w-4 accent-[#16A34A]"
                  />
                  <span>Select All Students</span>
                </label>
                <span className="rounded-full bg-[#ECFDF3] px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#166534]">
                  Selected: {selectedSectionStudents.length} / {sectionStudents.length}
                </span>
              </div>

              <div className="portal-scroll mt-3 max-h-56 divide-y divide-[#EEF2EF] overflow-y-auto rounded-xl border border-[#EEF2EF]">
                {sectionStudents.map((st) => {
                  const isChecked = selectedStudentSet.has(st.id);
                  return (
                    <label
                      key={st.id}
                      className={`flex cursor-pointer items-center justify-between gap-2 px-3 py-2 text-xs ${
                        isChecked ? 'bg-[#ECFDF3]/70' : 'bg-white'
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => toggleLetterStudent(st.id)}
                          aria-label={`Select ${st.name}`}
                          className="h-4 w-4 shrink-0 accent-[#16A34A]"
                        />
                        <span className="font-mono text-[11px] font-bold text-[#52635A]">
                          #{String(st.rollNo).padStart(3, '0')}
                        </span>
                        <span className="truncate font-semibold text-[#111C16]">{st.name}</span>
                      </div>
                      <span className="shrink-0 text-[11px] text-[#52635A]">
                        {st.fatherName || '—'}
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>
          )}

          <div className="rounded-2xl border border-[#DCE4DF] bg-white p-5 shadow-2xs">
            <h3 className="font-display text-sm font-bold text-[#111C16]">
              1. Write Official Letter Message
            </h3>

            <div className="mt-3 space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#52635A]">
                    {mode === 'class-section' ? 'Teacher / Sender Name' : 'Principal / Sender Name'}
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={senderName}
                      onChange={(e) => setSenderName(e.target.value)}
                      placeholder="e.g. Principal Shahid"
                      className="h-10 w-full rounded-lg border border-[#DCE4DF] px-3 text-sm font-medium focus:border-[#0D5C3A] focus:outline-none"
                    />
                    {mode !== 'class-section' && (
                      <button
                        type="button"
                        onClick={handleSaveSenderAndGroup}
                        className="btn-wave inline-flex shrink-0 items-center gap-1 rounded-lg border border-[#DCE4DF] bg-[#F8FAF9] px-2.5 text-xs font-semibold text-[#111C16] hover:bg-[#ECF7F1]"
                        title="Save sender name"
                      >
                        <Save className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#52635A]">
                    Letter Date (Auto-Fixed)
                  </label>
                  <input
                    type="date"
                    value={effectiveDate}
                    onChange={(e) => setLetterDate(e.target.value || getTodayDateKey())}
                    className="h-10 w-full rounded-lg border border-[#DCE4DF] px-3 font-mono text-sm font-semibold focus:border-[#0D5C3A] focus:outline-none"
                  />
                </div>
              </div>

              {mode === 'all-students' && (
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#52635A]">
                    All Students WhatsApp / Broadcast Number
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={groupPhone}
                      onChange={(e) => setGroupPhone(e.target.value)}
                      placeholder="e.g. 923492827867"
                      className="h-10 flex-1 rounded-lg border border-[#DCE4DF] px-3 font-mono text-sm focus:border-[#0D5C3A] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={handleSaveSenderAndGroup}
                      className="btn-wave inline-flex items-center gap-1.5 rounded-lg border border-[#DCE4DF] bg-[#F8FAF9] px-3 text-xs font-semibold text-[#111C16] hover:bg-[#ECF7F1]"
                    >
                      <Save className="h-3.5 w-3.5" />
                      Save
                    </button>
                  </div>
                </div>
              )}

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#52635A]">
                  Message Text
                </label>
                <textarea
                  rows={4}
                  value={messageText}
                  onChange={(e) => setMessageText(e.target.value)}
                  placeholder="Type your message here..."
                  className="w-full rounded-lg border border-[#DCE4DF] p-3 text-sm text-[#111C16] focus:border-[#0D5C3A] focus:outline-none"
                />
              </div>

              <div>
                <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-[#52635A]">
                  Quick Templates
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {quickTemplates.map((tpl) => (
                    <button
                      key={tpl}
                      type="button"
                      onClick={() => setMessageText(tpl)}
                      className="btn-wave rounded-lg border border-[#DCE4DF] bg-[#F8FAF9] px-2.5 py-1.5 text-left text-[11px] font-medium text-[#111C16] hover:border-[#0D5C3A] hover:bg-[#ECF7F1]"
                    >
                      {tpl.slice(0, 44)}...
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Full Manageable Teachers List (Add + Edit Name/Subject/Phone + Delete + Individual WhatsApp) */}
          {mode === 'teachers' && (
            <div className="rounded-2xl border border-[#DCE4DF] bg-white p-5 shadow-2xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="flex items-center gap-2 font-display text-sm font-bold text-[#111C16]">
                  <Users className="h-4 w-4 text-[#5C2233]" />
                  All Teachers ({facultyList.length}) — Edit Name, Subject & Number
                </h3>
                <button
                  type="button"
                  onClick={() => setShowAddTeacher((prev) => !prev)}
                  className="btn-wave inline-flex items-center gap-1 rounded-lg bg-[#5C2233] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#441825]"
                >
                  {showAddTeacher ? <X className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
                  {showAddTeacher ? 'Close' : 'Add Teacher'}
                </button>
              </div>
              <div className="mt-2.5 flex items-center justify-between rounded-lg border border-[#C0DFCE] bg-[#F0FDF4] px-3 py-2 text-xs">
                <label className="flex cursor-pointer items-center gap-2 font-bold text-[#14532D]">
                  <input
                    type="checkbox"
                    checked={allTeachersSelected}
                    onChange={toggleSelectAllTeachers}
                    className="h-4 w-4 accent-[#16A34A]"
                  />
                  <span>Select All Teachers</span>
                </label>
                <span className="font-mono text-[11px] font-bold text-[#166534]">
                  {selectedTeacherIds.length} / {facultyList.length}
                </span>
              </div>

              {showAddTeacher && (
                <form
                  onSubmit={handleAddFaculty}
                  className="mt-3 space-y-2.5 rounded-xl border border-[#E3CBD2] bg-[#FAF2F4] p-3.5"
                >
                  <div className="text-xs font-bold text-[#441825]">Add New Teacher</div>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <input
                      type="text"
                      required
                      value={newFacName}
                      onChange={(e) => setNewFacName(e.target.value)}
                      placeholder="Teacher Name (e.g. Sir Ali Khan)"
                      className="h-9 rounded-lg border border-[#DCE4DF] bg-white px-2.5 text-xs focus:border-[#5C2233] focus:outline-none"
                    />
                    <input
                      type="text"
                      required
                      value={newFacSubject}
                      onChange={(e) => setNewFacSubject(e.target.value)}
                      placeholder="Subject (e.g. Physics)"
                      className="h-9 rounded-lg border border-[#DCE4DF] bg-white px-2.5 text-xs focus:border-[#5C2233] focus:outline-none"
                    />
                    <input
                      type="text"
                      value={newFacDesig}
                      onChange={(e) => setNewFacDesig(e.target.value)}
                      placeholder="Designation (e.g. SST / CT)"
                      className="h-9 rounded-lg border border-[#DCE4DF] bg-white px-2.5 text-xs focus:border-[#5C2233] focus:outline-none"
                    />
                    <input
                      type="text"
                      value={newFacPhone}
                      onChange={(e) => setNewFacPhone(e.target.value)}
                      placeholder="WhatsApp (923XXXXXXXXX)"
                      className="h-9 rounded-lg border border-[#DCE4DF] bg-white px-2.5 font-mono text-xs focus:border-[#5C2233] focus:outline-none"
                    />
                  </div>
                  <div className="flex justify-end">
                    <button
                      type="submit"
                      className="btn-wave inline-flex items-center gap-1.5 rounded-lg bg-[#0D5C3A] px-4 py-1.5 text-xs font-bold text-white hover:bg-[#09432A]"
                    >
                      <Save className="h-3.5 w-3.5" />
                      Save Teacher
                    </button>
                  </div>
                </form>
              )}

              <div className="portal-scroll mt-3 max-h-96 divide-y divide-[#EEF2EF] overflow-y-auto rounded-xl border border-[#EEF2EF]">
                {facultyList.map((fac) => {
                  const isEditing = editingFacId === fac.id;
                  return (
                    <div
                      key={fac.id}
                      className="bg-white p-3"
                    >
                      {isEditing ? (
                        <div className="space-y-2">
                          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                            <input
                              type="text"
                              value={editFacName}
                              onChange={(e) => setEditFacName(e.target.value)}
                              placeholder="Teacher Name"
                              className="h-8 rounded border border-[#5C2233]/40 px-2 text-xs font-semibold focus:border-[#5C2233] focus:outline-none"
                            />
                            <input
                              type="text"
                              value={editFacSubject}
                              onChange={(e) => setEditFacSubject(e.target.value)}
                              placeholder="Subject"
                              className="h-8 rounded border border-[#5C2233]/40 px-2 text-xs focus:border-[#5C2233] focus:outline-none"
                            />
                            <input
                              type="text"
                              value={editFacDesig}
                              onChange={(e) => setEditFacDesig(e.target.value)}
                              placeholder="Designation"
                              className="h-8 rounded border border-[#5C2233]/40 px-2 text-xs focus:border-[#5C2233] focus:outline-none"
                            />
                            <input
                              type="text"
                              value={editFacPhone}
                              onChange={(e) => setEditFacPhone(e.target.value)}
                              placeholder="WhatsApp Number"
                              className="h-8 rounded border border-[#5C2233]/40 px-2 font-mono text-xs focus:border-[#5C2233] focus:outline-none"
                            />
                          </div>
                          <div className="flex justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => setEditingFacId(null)}
                              className="rounded border border-[#DCE4DF] px-2.5 py-1 text-[11px] font-semibold text-[#52635A] hover:bg-[#F4F7F5]"
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              onClick={() => handleSaveEditTeacher(fac.id)}
                              className="btn-wave inline-flex items-center gap-1 rounded bg-[#0D5C3A] px-3 py-1 text-[11px] font-bold text-white hover:bg-[#09432A]"
                            >
                              <Save className="h-3 w-3" />
                              Save
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex min-w-0 items-center gap-2">
                            <input
                              type="checkbox"
                              checked={selectedTeacherSet.has(fac.id)}
                              onChange={() => toggleTeacherSelection(fac.id)}
                              aria-label={`Select ${fac.name}`}
                              className="h-4 w-4 shrink-0 accent-[#16A34A]"
                            />
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className="truncate text-xs font-bold text-[#111C16]">
                                  {fac.name}
                                </span>
                              </div>
                              <div className="text-[11px] text-[#52635A]">
                                {fac.subject} · {fac.designation}
                              </div>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5">
                            <input
                              key={`${fac.id}-${fac.whatsapp}`}
                              type="text"
                              defaultValue={formatPhoneDisplay(fac.whatsapp) || fac.whatsapp}
                              placeholder="923XXXXXXXXX"
                              onBlur={(e) => {
                                saveFacultyContact({
                                  id: fac.id,
                                  name: fac.name,
                                  designation: fac.designation,
                                  subject: fac.subject,
                                  whatsapp: e.target.value,
                                });
                                setFacultyList(getFacultyContacts());
                              }}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  (e.target as HTMLInputElement).blur();
                                }
                              }}
                              title={`WhatsApp number for ${fac.name} (auto-saves)`}
                              className="h-7 w-32 rounded-md border border-[#DCE4DF] bg-[#F8FAF9] px-2 font-mono text-[11px] font-semibold text-[#111C16] focus:border-[#0D5C3A] focus:bg-white focus:outline-none"
                            />
                            <button
                              type="button"
                              onClick={() => startEditTeacher(fac)}
                              className="btn-wave inline-flex items-center gap-1 rounded-md border border-[#DCE4DF] bg-[#F8FAF9] px-2 py-1 text-[11px] font-semibold text-[#111C16] hover:bg-[#FAF2F4]"
                              title="Edit Teacher Name, Subject & Number"
                            >
                              <Edit3 className="h-3 w-3" />
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRemoveFaculty(fac.id)}
                              className="rounded-md border border-[#F1C9C9] bg-[#FDF2F2] p-1 text-[#991B1B] hover:bg-[#FEE2E2]"
                              title="Remove teacher"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Right: Live Official School Letter Preview + One-Click Send ALL */}
        <div className="space-y-4 lg:col-span-6">
          <div className="overflow-hidden rounded-2xl border-2 border-[#0D5C3A]/20 bg-white shadow-sm">
            <div className="h-2 w-full bg-gradient-to-r from-[#0D5C3A] via-[#C9A23F] to-[#0D5C3A]" />

            {/* Authentic School Letterhead */}
            <div className="border-b-2 border-[#0D5C3A]/15 bg-[#F8FAF9] px-6 py-4 text-center">
              <div className="flex items-center justify-center gap-3">
                <SchoolLogo sizeClass="h-12 w-12 ring-2 ring-[#C9A23F]/40" alt="GCMHS Crest" />
                <div className="text-left">
                  <div className="font-display text-sm font-bold uppercase tracking-wide text-[#0D5C3A] sm:text-base">
                    {SCHOOL_FULL_NAME}
                  </div>
                  <div className="text-[11px] font-semibold uppercase tracking-widest text-[#8F6B13]">
                    {mode === 'teachers'
                      ? 'Official Faculty Letter'
                      : mode === 'all-students'
                        ? 'Official Principal Notice — All Students'
                        : `Official Class Letter — ${classLevel} (${section})`}
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-4 p-6 text-sm leading-relaxed text-[#111C16]">
              <div className="flex flex-wrap justify-between gap-2 text-xs font-medium text-[#52635A]">
                <span>
                  {mode === 'teachers'
                    ? 'To: All Respected Teachers / Faculty'
                    : mode === 'all-students'
                      ? 'To: All Parents & Students (Classes 6th–10th)'
                      : `Class: ${classLevel} — Section ${section} (${subject || 'General'})`}
                </span>
                <span className="font-mono font-bold text-[#111C16]">
                  Date: {formatReadableDatePK(effectiveDate)}
                </span>
              </div>

              <div className="font-semibold text-[#0D5C3A]">
                {mode === 'teachers' ? 'Respected Teachers,' : 'Respected Parents & Dear Students,'}
              </div>

              <div className="min-h-[72px] whitespace-pre-wrap rounded-xl border border-[#EEF2EF] bg-[#FAFCFB] p-4 font-medium text-[#111C16]">
                {messageText || 'Write your message on the left...'}
              </div>

              <div className="flex flex-wrap items-end justify-between gap-3 border-t border-[#EEF2EF] pt-4 text-xs">
                <div>
                  <div className="text-[#52635A]">With best regards,</div>
                  <div className="mt-1 font-display text-sm font-bold text-[#111C16]">
                    {senderName || 'Principal'}
                  </div>
                  <div className="text-[#52635A]">{SCHOOL_FULL_NAME}</div>
                </div>
                <div className="font-mono text-[11px] font-bold text-[#52635A]">
                  Date: {formatReadableDatePK(effectiveDate)}
                </div>
              </div>
            </div>

            {/* One-Click Share to WhatsApp Group Action Bar */}
            <div className="space-y-2.5 border-t border-[#C0DFCE] bg-[#ECF7F1] p-4">
              <a
                href={shareToWhatsAppUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => showToast('Opening WhatsApp — select your Group to share this letter!')}
                className="btn-wave flex w-full items-center justify-center gap-2.5 rounded-xl bg-[#16A34A] px-5 py-4 text-sm font-bold text-white shadow-md hover:bg-[#15803D] sm:text-base"
              >
                <MessageCircle className="h-5 w-5" />
                <span>{shareButtonLabel}</span>
              </a>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={handleCopy}
                  className="btn-wave inline-flex items-center gap-1.5 rounded-lg border border-[#C0DFCE] bg-white px-3.5 py-2 text-xs font-semibold text-[#09432A] hover:bg-[#ECF7F1]"
                >
                  {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  {copied ? 'Letter Copied!' : 'Copy Official Letter'}
                </button>
                <span className="text-[11px] font-semibold text-[#166534]">
                  WhatsApp khulte hi apna Class Group select karein.
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
