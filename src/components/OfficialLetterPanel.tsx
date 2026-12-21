import { useEffect, useState } from 'react';
import {
  Calendar,
  Check,
  Copy,
  Edit3,
  ExternalLink,
  MessageCircle,
  Plus,
  RotateCcw,
  Save,
  Send,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import type { ClassLevel, SectionLetter } from '../../shared/types';
import {
  SCHOOL_FULL_NAME,
  buildWhatsAppSendUrl,
  bulkAddFacultyNumbers,
  collectNumbersFromAllStudents,
  deleteFacultyContact,
  formatOfficialAllStudentsLetter,
  formatOfficialClassLetter,
  formatOfficialTeacherLetter,
  formatReadableDatePK,
  getAllStudentsCollection,
  getAllStudentsQueueEntries,
  getFacultyContacts,
  getPrincipalSettings,
  getSectionCollection,
  getSectionStudents,
  getTodayDateKey,
  parseBulkWhatsAppNumbers,
  saveAllStudentsCollection,
  saveFacultyContact,
  savePrincipalSettings,
  saveSectionCollection,
  subscribeSchoolPortal,
  type FacultyContact,
} from '../utils/schoolPortalStore';
import { formatPhoneDisplay } from '../utils/whatsapp';
import { BulkWhatsAppModal, type BulkQueueItem } from './BulkWhatsAppModal';
import { SchoolLogo } from './SchoolLogo';
import { WhatsAppCollectionBar } from './WhatsAppCollectionBar';

export type OfficialLetterMode = 'teachers' | 'all-students' | 'class-section';

interface OfficialLetterPanelProps {
  mode: OfficialLetterMode;
  dateKey: string;
  classLevel?: ClassLevel;
  section?: SectionLetter;
  teacherName?: string;
  subject?: string;
  onDataChange?: () => void;
}

export function OfficialLetterPanel({
  mode,
  dateKey,
  classLevel,
  section,
  teacherName,
  subject,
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
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [toast, setToast] = useState('');

  // Teacher directory state (live-synced with Teachers Attendance!)
  const [facultyList, setFacultyList] = useState<FacultyContact[]>(getFacultyContacts);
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

  // Number collection states (All Students & Class-Section)
  const [allStudentNums, setAllStudentNums] = useState<string[]>(getAllStudentsCollection);
  const [sectionExtraNums, setSectionExtraNums] = useState<string[]>(() =>
    classLevel && section ? getSectionCollection(classLevel, section) : [],
  );

  useEffect(() => {
    return subscribeSchoolPortal(() => {
      setFacultyList(getFacultyContacts());
      setAllStudentNums(getAllStudentsCollection());
      if (classLevel && section) {
        setSectionExtraNums(getSectionCollection(classLevel, section));
      }
    });
  }, [classLevel, section]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2600);
  };

  const effectiveDate = letterDate || getTodayDateKey();

  const formattedLetter =
    mode === 'teachers'
      ? formatOfficialTeacherLetter({
          senderName,
          message: messageText,
          dateKey: effectiveDate,
        })
      : mode === 'all-students'
        ? formatOfficialAllStudentsLetter({
            senderName,
            message: messageText,
            dateKey: effectiveDate,
          })
        : formatOfficialClassLetter({
            classLevel: classLevel || '6th',
            section: section || 'A',
            subject: subject || 'General',
            teacherName: teacherName || senderName,
            message: messageText,
            dateKey: effectiveDate,
          });

  const combinedShareUrl = `https://wa.me/?text=${encodeURIComponent(formattedLetter)}`;
  const directSavedGroupUrl = buildWhatsAppSendUrl(groupPhone, formattedLetter);

  const sectionStudents =
    mode === 'class-section' && classLevel && section
      ? getSectionStudents(classLevel, section)
      : [];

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
      ? 'Edit letter date, manage teachers (name, subject, WhatsApp), and send to ALL teachers or individually.'
      : mode === 'all-students'
        ? 'Official letterhead notice sent from Principal Office to all students and parents across Classes 6th–10th.'
        : 'Teacher writes a short message (e.g., tomorrow test notice) formatted on official letterhead for WhatsApp.';

  const bulkButtonLabel =
    mode === 'teachers'
      ? 'Send Letter To ALL Teachers - 1 Click'
      : mode === 'all-students'
        ? 'Send Letter To ALL Students - 1 Click'
        : 'Send Class Letter To All - 1 Click';

  const bulkQueueItems: BulkQueueItem[] =
    mode === 'teachers'
      ? facultyList.map((f) => ({
          id: f.id,
          label: `${f.name} (${f.subject})`,
          phone: f.whatsapp,
          message: formattedLetter,
        }))
      : mode === 'all-students'
        ? [
            ...getAllStudentsQueueEntries().map((st) => ({
              id: st.id,
              label: st.label,
              phone: st.phone,
              message: formattedLetter,
            })),
            ...allStudentNums.map((phone, idx) => ({
              id: `extra-all-${idx}`,
              label: `Saved Contact #${idx + 1}`,
              phone,
              message: formattedLetter,
            })),
          ]
        : [
            ...sectionStudents.map((st) => ({
              id: st.id,
              label: `#${String(st.rollNo).padStart(3, '0')} ${st.name}`,
              phone: st.parentWhatsapp,
              message: formattedLetter,
            })),
            ...sectionExtraNums.map((phone, idx) => ({
              id: `extra-sec-${idx}`,
              label: `Saved Contact #${idx + 1}`,
              phone,
              message: formattedLetter,
            })),
          ];

  const bulkRecipientCount =
    mode === 'teachers'
      ? facultyList.length
      : mode === 'all-students'
        ? bulkQueueItems.length
        : sectionStudents.length;

  const bulkRecipientLabel =
    mode === 'teachers'
      ? 'Teachers'
      : mode === 'all-students'
        ? 'Students / Parents'
        : `Students (${classLevel}-${section})`;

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
            <button
              type="button"
              onClick={() => setShowBulkModal(true)}
              className="btn-wave inline-flex items-center gap-1.5 rounded-lg bg-[#16A34A] px-3.5 py-2 text-xs font-bold text-white shadow-xs hover:bg-[#15803D]"
            >
              <Send className="h-3.5 w-3.5" />
              {bulkButtonLabel}
            </button>
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Composer + Editable Teachers Directory */}
        <div className="space-y-4 lg:col-span-6">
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
                      placeholder="e.g. 03492827867"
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
                      placeholder="WhatsApp (03xx...)"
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

                          <div className="flex flex-wrap items-center gap-1.5">
                            <input
                              key={`${fac.id}-${fac.whatsapp}`}
                              type="text"
                              defaultValue={formatPhoneDisplay(fac.whatsapp) || fac.whatsapp}
                              placeholder="03xx-xxxxxxx"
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

            {/* One-Click BULK WhatsApp Action Bar */}
            <div className="space-y-2.5 border-t border-[#DCFCE7] bg-[#F0FDF4] p-4">
              <button
                type="button"
                onClick={() => setShowBulkModal(true)}
                className="btn-wave flex w-full items-center justify-center gap-2 rounded-xl bg-[#16A34A] px-5 py-4 text-sm font-bold text-white shadow-md hover:bg-[#15803D] sm:text-base"
              >
                <Send className="h-4 w-4" />
                {bulkButtonLabel}
                <ExternalLink className="h-4 w-4" />
              </button>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={handleCopy}
                  className="btn-wave inline-flex items-center gap-1.5 rounded-lg border border-[#86EFAC] bg-white px-3.5 py-2 text-xs font-semibold text-[#166534] hover:bg-[#DCFCE7]"
                >
                  {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  {copied ? 'Letter Copied!' : 'Copy Official Letter'}
                </button>
                <span className="text-[11px] font-semibold text-[#166534]">
                  Bulk Mode: {bulkRecipientCount} {bulkRecipientLabel}
                </span>
              </div>

              {mode === 'teachers' && (
                <WhatsAppCollectionBar
                  title="All Teachers WhatsApp Collection"
                  vcfFilename="GCMHS-All-Teachers.vcf"
                  contacts={facultyList.map((f) => ({
                    name: `GCMHS Teacher - ${f.name} (${f.subject})`,
                    phone: f.whatsapp,
                  }))}
                  onBulkAdd={(raw) => {
                    const added = bulkAddFacultyNumbers(raw);
                    setFacultyList(getFacultyContacts());
                    onDataChange?.();
                    showToast(
                      added > 0
                        ? `Added ${added} new teacher number(s) to Teachers Collection.`
                        : 'Numbers are already in the Teachers Collection.',
                    );
                  }}
                />
              )}

              {mode === 'all-students' && (
                <WhatsAppCollectionBar
                  title="All Students WhatsApp Collection (6th–10th)"
                  vcfFilename="GCMHS-All-Students-Parents.vcf"
                  contacts={allStudentNums.map((phone, idx) => ({
                    name: `GCMHS Parent #${idx + 1}`,
                    phone,
                  }))}
                  onAutoCollect={() => {
                    const collected = collectNumbersFromAllStudents();
                    setAllStudentNums(collected);
                    showToast(`Collected ${collected.length} unique number(s) from all classes (6th–10th).`);
                  }}
                  autoCollectLabel="Collect All Classes"
                  onBulkAdd={(raw) => {
                    const added = parseBulkWhatsAppNumbers(raw);
                    const merged = Array.from(new Set([...allStudentNums, ...added]));
                    saveAllStudentsCollection(merged);
                    setAllStudentNums(merged);
                    showToast(`Collection updated (${merged.length} total numbers).`);
                  }}
                  onRemovePhone={(phone) => {
                    const digits = phone.replace(/\D/g, '');
                    const next = allStudentNums.filter((p) => p.replace(/\D/g, '') !== digits);
                    saveAllStudentsCollection(next);
                    setAllStudentNums(next);
                  }}
                />
              )}

              {mode === 'class-section' && classLevel && section && (
                <WhatsAppCollectionBar
                  title={`Class ${classLevel}-${section} WhatsApp Collection`}
                  vcfFilename={`GCMHS-${classLevel}-${section}-Parents.vcf`}
                  contacts={[
                    ...sectionStudents.map((st) => ({
                      name: `GCMHS ${classLevel}${section} - #${String(st.rollNo).padStart(3, '0')} ${st.name}`,
                      phone: st.parentWhatsapp,
                    })),
                    ...sectionExtraNums.map((phone, idx) => ({
                      name: `GCMHS ${classLevel}${section} - Contact ${idx + 1}`,
                      phone,
                    })),
                  ]}
                  onBulkAdd={(raw) => {
                    const added = parseBulkWhatsAppNumbers(raw);
                    const merged = Array.from(new Set([...sectionExtraNums, ...added]));
                    saveSectionCollection(classLevel, section, merged);
                    setSectionExtraNums(merged);
                    showToast(`Added ${added.length} number(s) to Class ${classLevel}-${section} collection.`);
                  }}
                  onRemovePhone={
                    sectionExtraNums.length > 0
                      ? (phone) => {
                          const digits = phone.replace(/\D/g, '');
                          const next = sectionExtraNums.filter((p) => p.replace(/\D/g, '') !== digits);
                          saveSectionCollection(classLevel, section, next);
                          setSectionExtraNums(next);
                        }
                      : undefined
                  }
                />
              )}

              {mode !== 'teachers' && (
                <p className="text-[11px] font-medium text-[#166534]">
                  Add or collect numbers above, save as phone contacts (.vcf) for your WhatsApp Broadcast/Group, then tap the big green button to send to everyone in one click.
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
      {showBulkModal && (
        <BulkWhatsAppModal
          title={bulkButtonLabel}
          subtitle={accentTitle}
          recipientLabel={bulkRecipientLabel}
          queueItems={bulkQueueItems}
          fallbackCopyMessage={formattedLetter}
          onClose={() => setShowBulkModal(false)}
        />
      )}
    </div>
  );
}
