import { useState } from 'react';
import {
  Check,
  Edit3,
  MessageSquare,
  Plus,
  Save,
  Search,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import type {
  ExtraContact,
  OnlineSessionInfo,
  StaffMember,
  TeacherRoomMessage,
} from '../../shared/types';
import { apiFetch } from '../utils/api';
import { TEACHER_ROOM_THEME } from '../utils/classThemes';
import {
  buildWhatsAppHref,
  formatPhoneDisplay,
  formatReadableDate,
  formatTeacherRoomLetter,
  normalizeDigits,
} from '../utils/whatsapp';
import { WhatsAppDispatchModal } from './WhatsAppDispatchModal';
import { SchoolLogo } from './SchoolLogo';

interface TeacherRoomViewProps {
  currentStaff: StaffMember;
  staff: StaffMember[];
  onlineUsers: OnlineSessionInfo[];
  extraContacts: ExtraContact[];
  messages: TeacherRoomMessage[];
  todayDate: string;
  onDataChanged: () => void;
}

export function TeacherRoomView({
  currentStaff,
  staff,
  onlineUsers,
  extraContacts,
  messages,
  todayDate,
  onDataChanged,
}: TeacherRoomViewProps) {
  const theme = TEACHER_ROOM_THEME;

  // Editable SMS message (NO Staff Notice Preview panel!)
  const [smsText, setSmsText] = useState('');
  const [editingSms, setEditingSms] = useState(true);
  const [showDispatchModal, setShowDispatchModal] = useState(false);

  const [showAddForm, setShowAddForm] = useState(false);
  const [newName, setNewName] = useState('');
  const [newLabel, setNewLabel] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [adding, setAdding] = useState(false);

  const [editingStaffId, setEditingStaffId] = useState<string | null>(null);
  const [staffDraft, setStaffDraft] = useState<{
    name: string;
    subject: string;
    phone: string;
  }>({ name: '', subject: '', phone: '' });
  const [savingStaff, setSavingStaff] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const showToast = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(''), 2500);
  };

  const recipientsWithNumbers = [
    ...staff
      .filter((s) => s.phone.trim())
      .map((s) => ({
        id: s.id,
        name: s.name || s.designation,
        subtitle: s.subject ? `${s.designation} · ${s.subject}` : s.designation,
        phone: s.phone,
      })),
    ...extraContacts
      .filter((c) => c.phone.trim())
      .map((c) => ({
        id: c.id,
        name: c.name,
        subtitle: c.label,
        phone: c.phone,
      })),
  ];

  const uniqueRecipientMap = new Map<string, (typeof recipientsWithNumbers)[number]>();
  for (const rec of recipientsWithNumbers) {
    const key = normalizeDigits(rec.phone);
    if (key && !uniqueRecipientMap.has(key)) {
      uniqueRecipientMap.set(key, rec);
    }
  }
  const uniqueRecipients = Array.from(uniqueRecipientMap.values());
  const singleDirectTarget = uniqueRecipients.length === 1 ? uniqueRecipients[0] : null;
  const canSendNotice = Boolean(smsText.trim()) && uniqueRecipients.length > 0;

  const q = searchQuery.trim().toLowerCase();
  const filteredStaff = q
    ? staff.filter(
        (s) =>
          s.name.toLowerCase().includes(q) ||
          s.designation.toLowerCase().includes(q) ||
          s.subject.toLowerCase().includes(q) ||
          s.phone.includes(q),
      )
    : staff;

  const filteredExtra = q
    ? extraContacts.filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          c.label.toLowerCase().includes(q) ||
          c.phone.includes(q),
      )
    : extraContacts;

  const formattedStaffNotice = formatTeacherRoomLetter({
    senderName: currentStaff.name || 'GCMHS Staff',
    text: smsText.trim(),
    date: todayDate,
  });

  const startEditStaff = (member: StaffMember) => {
    setEditingStaffId(member.id);
    setStaffDraft({
      name: member.name,
      subject: member.subject,
      phone: member.phone,
    });
    setError('');
  };

  const handleSaveStaffRow = async (member: StaffMember) => {
    setSavingStaff(true);
    setError('');
    try {
      await apiFetch(`/api/staff/${encodeURIComponent(member.id)}`, {
        method: 'PUT',
        body: JSON.stringify({
          name: staffDraft.name.trim(),
          subject: staffDraft.subject.trim(),
          phone: staffDraft.phone.trim(),
        }),
      });
      setEditingStaffId(null);
      showToast(`Saved ${member.designation}.`);
      onDataChanged();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSavingStaff(false);
    }
  };

  const handleAddContact = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setAdding(true);
    try {
      await apiFetch('/api/teacher-room/contacts', {
        method: 'POST',
        body: JSON.stringify({
          name: newName.trim(),
          label: newLabel.trim() || 'Added Contact',
          phone: newPhone.trim(),
        }),
      });
      setNewName('');
      setNewLabel('');
      setNewPhone('');
      setShowAddForm(false);
      showToast('New WhatsApp number added to Teacher Room.');
      onDataChanged();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setAdding(false);
    }
  };

  const handleDeleteContact = async (id: string) => {
    setError('');
    try {
      await apiFetch(`/api/teacher-room/contacts/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
      onDataChanged();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handleRecordMessage = async () => {
    if (!smsText.trim()) return;
    try {
      await apiFetch('/api/teacher-room/messages', {
        method: 'POST',
        body: JSON.stringify({
          text: smsText.trim(),
          formattedLetter: formattedStaffNotice,
          recipientCount: recipientsWithNumbers.length,
        }),
      });
      onDataChanged();
    } catch {
      // non-fatal
    }
  };

  const onlineStaffIds = new Set(onlineUsers.map((u) => u.staffId));

  return (
    <div className="space-y-6">
      {/* Themed Faculty Lounge Header */}
      <div className={`overflow-hidden rounded-xl border bg-white ${theme.cardBorder}`}>
        <div className={`h-2 w-full ${theme.topBarClass}`} />
        <div className={`flex flex-wrap items-center justify-between gap-4 px-5 py-5 sm:px-6 ${theme.cardHeaderBg}`}>
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className={`font-display text-2xl font-bold ${theme.titleText}`}>
                Teacher Room
              </h1>
              <span className={`rounded-md px-2 py-0.5 text-[11px] font-semibold ${theme.badgeClass}`}>
                {theme.label}
              </span>
            </div>
            <p className={`mt-1 text-sm ${theme.mutedText}`}>
              Edit and save faculty names, subjects, and WhatsApp numbers below.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowAddForm((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${theme.primaryBtn}`}
          >
            <Plus className="h-4 w-4" />
            Add New Number
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-[#F1C9C9] bg-[#FDF2F2] px-4 py-2.5 text-sm text-[#991B1B]">
          {error}
        </div>
      )}
      {notice && (
        <div className="flex items-center gap-2 rounded-lg border border-[#C8DBD0] bg-[#E6F2EC] px-4 py-2.5 text-sm font-medium text-[#0B4D30]">
          <Check className="h-4 w-4 shrink-0" />
          {notice}
        </div>
      )}

      {showAddForm && (
        <form
          onSubmit={handleAddContact}
          className={`rounded-xl border p-5 ${theme.softPanelBg}`}
        >
          <h2 className={`font-display text-sm font-semibold ${theme.titleText}`}>
            Add New WhatsApp Number to Teacher Room
          </h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            <input
              type="text"
              required
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Name"
              className={`h-10 rounded-lg border border-[#DCE4DF] bg-white px-3 text-sm focus:outline-none ${theme.inputFocus}`}
            />
            <input
              type="text"
              value={newLabel}
              onChange={(e) => setNewLabel(e.target.value)}
              placeholder="Role / Subject"
              className={`h-10 rounded-lg border border-[#DCE4DF] bg-white px-3 text-sm focus:outline-none ${theme.inputFocus}`}
            />
            <input
              type="text"
              required
              value={newPhone}
              onChange={(e) => setNewPhone(e.target.value)}
              placeholder="WhatsApp No (e.g. 03492827867)"
              className={`h-10 rounded-lg border border-[#DCE4DF] bg-white px-3 font-mono text-sm tabular-nums focus:outline-none ${theme.inputFocus}`}
            />
          </div>
          <div className="mt-3 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="rounded-lg border border-[#DCE4DF] bg-white px-3.5 py-2 text-xs font-medium text-[#111C16]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={adding}
              className={`rounded-lg px-4 py-2 text-xs font-semibold disabled:opacity-60 ${theme.primaryBtn}`}
            >
              {adding ? 'Saving...' : 'Save Contact'}
            </button>
          </div>
        </form>
      )}

      {/* Main Split: Composer (NO Staff Preview Panel) | Editable Faculty Directory */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-5">
          <div className={`overflow-hidden rounded-xl border bg-white ${theme.cardBorder}`}>
            <div className={`flex items-start justify-between gap-2 border-b border-[#EEF2EF] px-5 py-4 ${theme.cardHeaderBg}`}>
              <div>
                <h2 className={`font-display text-lg font-bold ${theme.titleText}`}>
                  Send SMS to All Teachers & Principal
                </h2>
                <p className={`mt-0.5 text-xs ${theme.mutedText}`}>
                  Write your notice in English. Pressing the WhatsApp button sends it as an official school letter.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingSms((prev) => !prev)}
                className={`inline-flex shrink-0 items-center gap-1 rounded-md border bg-white px-2.5 py-1 text-xs font-semibold ${theme.secondaryBtn}`}
              >
                <Edit3 className={`h-3.5 w-3.5 ${theme.iconColor}`} />
                {editingSms ? 'Lock' : 'Edit'}
              </button>
            </div>

            <div className="p-5 sm:p-6">
              <textarea
                rows={5}
                value={smsText}
                onChange={(e) => setSmsText(e.target.value)}
                disabled={!editingSms}
                placeholder="Write your official staff notice here (e.g., There will be a staff meeting tomorrow at 10:30 AM in the Teacher Room)..."
                className={`w-full rounded-lg border border-[#DCE4DF] bg-white p-3.5 text-sm text-[#111C16] placeholder:text-[#7A8C82] focus:outline-none disabled:bg-[#F8FAF9] ${theme.inputFocus}`}
              />

              <div className="mt-3 text-xs text-[#52635A] tabular-nums">
                {recipientsWithNumbers.length} staff rows · {uniqueRecipients.length} unique WhatsApp{' '}
                {uniqueRecipients.length === 1 ? 'number' : 'numbers'}
              </div>

              {singleDirectTarget && canSendNotice ? (
                <a
                  href={buildWhatsAppHref(singleDirectTarget.phone, formattedStaffNotice)}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => {
                    handleRecordMessage();
                    showToast('Opening WhatsApp with your formal English staff letter.');
                  }}
                  className="mt-4 flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#16A34A] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#15803D]"
                >
                  <Send className="h-4 w-4" />
                  Send to All on WhatsApp
                </a>
              ) : (
                <button
                  type="button"
                  disabled={!canSendNotice}
                  onClick={() => {
                    handleRecordMessage();
                    setShowDispatchModal(true);
                  }}
                  className="mt-4 flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#16A34A] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#15803D] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Send className="h-4 w-4" />
                  Send to All on WhatsApp ({uniqueRecipients.length})
                </button>
              )}
            </div>
          </div>

          <div className={`overflow-hidden rounded-xl border bg-white ${theme.cardBorder}`}>
            <div className={`flex items-center justify-between border-b border-[#EEF2EF] px-5 py-3.5 ${theme.cardHeaderBg}`}>
              <h2 className={`font-display text-base font-bold ${theme.titleText}`}>
                Notice Board History
              </h2>
              <MessageSquare className={`h-4 w-4 ${theme.iconColor}`} />
            </div>
            <div className="divide-y divide-[#EEF2EF] px-5">
              {messages.map((msg) => (
                <div key={msg.id} className="py-3">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-[#111C16]">
                      {msg.senderName}
                    </span>
                    <span className="font-mono tabular-nums text-[#52635A]">
                      {formatReadableDate(msg.createdAt.slice(0, 10))} · {msg.recipientCount} sent
                    </span>
                  </div>
                  <p className="mt-1.5 text-sm text-[#111C16]">{msg.text}</p>
                </div>
              ))}
              {messages.length === 0 && (
                <div className="py-6 text-center text-sm text-[#52635A]">
                  No staff notices sent yet.
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right: Editable Faculty WhatsApp Directory */}
        <div className="lg:col-span-7">
          <div className={`overflow-hidden rounded-xl border bg-white ${theme.cardBorder}`}>
            <div className={`flex flex-wrap items-center justify-between gap-3 border-b border-[#DCE4DF] px-5 py-4 ${theme.cardHeaderBg}`}>
              <div>
                <h2 className={`font-display text-base font-bold ${theme.titleText}`}>
                  Teachers & Principal Directory (Editable)
                </h2>
                <div className={`text-xs ${theme.mutedText}`}>
                  Click <strong>Edit</strong> on any row to add or change Name, Subject, and WhatsApp Number, then click <strong>Save</strong>.
                </div>
              </div>
              <div className="relative w-full sm:w-52">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#7A8C82]" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search directory..."
                  className={`h-9 w-full rounded-lg border border-[#DCE4DF] bg-white pl-8 pr-3 text-xs focus:outline-none ${theme.inputFocus}`}
                />
              </div>
            </div>

            <div className="portal-scroll max-h-[640px] divide-y divide-[#EEF2EF] overflow-y-auto">
              {filteredStaff.map((member) => {
                const isEditing = editingStaffId === member.id;
                const isOnline = onlineStaffIds.has(member.id);

                return (
                  <div
                    key={member.id}
                    className={`px-4 py-3 sm:px-5 ${theme.rowHover}`}
                  >
                    {isEditing ? (
                      <div className="space-y-2.5">
                        <div className={`flex items-center gap-2 text-xs font-semibold ${theme.titleText}`}>
                          <SchoolLogo sizeClass="h-6 w-6" alt="GCMHS Emblem" />
                          Editing {member.designation}
                        </div>
                        <div className="grid gap-2 sm:grid-cols-3">
                          <input
                            type="text"
                            value={staffDraft.name}
                            onChange={(e) =>
                              setStaffDraft({ ...staffDraft, name: e.target.value })
                            }
                            placeholder="Teacher Name"
                            className={`h-9 rounded-md border bg-white px-2.5 text-sm focus:outline-none ${theme.cardBorder} ${theme.inputFocus}`}
                          />
                          <input
                            type="text"
                            value={staffDraft.subject}
                            onChange={(e) =>
                              setStaffDraft({ ...staffDraft, subject: e.target.value })
                            }
                            placeholder="Subject"
                            className={`h-9 rounded-md border bg-white px-2.5 text-sm focus:outline-none ${theme.cardBorder} ${theme.inputFocus}`}
                          />
                          <input
                            type="text"
                            value={staffDraft.phone}
                            onChange={(e) =>
                              setStaffDraft({ ...staffDraft, phone: e.target.value })
                            }
                            placeholder="WhatsApp No"
                            className={`h-9 rounded-md border bg-white px-2.5 font-mono text-xs tabular-nums focus:outline-none ${theme.cardBorder} ${theme.inputFocus}`}
                          />
                        </div>
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setEditingStaffId(null)}
                            className="inline-flex items-center gap-1 rounded-md border border-[#DCE4DF] bg-white px-3 py-1 text-xs font-semibold text-[#111C16]"
                          >
                            <X className="h-3.5 w-3.5" />
                            Cancel
                          </button>
                          <button
                            type="button"
                            disabled={savingStaff}
                            onClick={() => handleSaveStaffRow(member)}
                            className={`inline-flex items-center gap-1 rounded-md px-3.5 py-1 text-xs font-semibold disabled:opacity-60 ${theme.primaryBtn}`}
                          >
                            <Save className="h-3.5 w-3.5" />
                            {savingStaff ? 'Saving...' : 'Save'}
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-2.5">
                          <SchoolLogo sizeClass="h-8 w-8" alt="GCMHS Emblem" />
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span
                                className={`truncate text-sm font-semibold ${
                                  member.name ? 'text-[#111C16]' : 'text-[#8C9C93]'
                                }`}
                              >
                                {member.name || `${member.designation} (Blank)`}
                              </span>
                              {isOnline && (
                                <span className="text-[11px] font-semibold text-[#0D5C3A]">
                                  · Online
                                </span>
                              )}
                            </div>
                            <div className="truncate text-xs text-[#52635A]">
                              {member.designation}
                              {member.subject ? ` · ${member.subject}` : ''}
                            </div>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-3">
                          <span
                            className={`font-mono text-xs tabular-nums ${
                              member.phone ? 'text-[#111C16]' : 'text-[#A0B0A7]'
                            }`}
                          >
                            {member.phone ? formatPhoneDisplay(member.phone) : 'No number'}
                          </span>
                          <button
                            type="button"
                            onClick={() => startEditStaff(member)}
                            className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-xs font-semibold ${theme.secondaryBtn}`}
                          >
                            <Edit3 className={`h-3 w-3 ${theme.iconColor}`} />
                            Edit
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}

              {filteredExtra.map((person) => (
                <div
                  key={person.id}
                  className="flex flex-wrap items-center justify-between gap-3 bg-[#FCF7F8] px-4 py-3 sm:px-5"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <SchoolLogo sizeClass="h-8 w-8" alt="GCMHS Emblem" />
                    <div className="min-w-0">
                      <div className="truncate text-sm font-semibold text-[#111C16]">
                        {person.name}
                      </div>
                      <div className="truncate text-xs text-[#52635A]">{person.label}</div>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <span className="font-mono text-xs tabular-nums text-[#111C16]">
                      {formatPhoneDisplay(person.phone)}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleDeleteContact(person.id)}
                      aria-label={`Remove ${person.name}`}
                      className="rounded-md p-1.5 text-[#7A8C82] hover:bg-[#FDF2F2] hover:text-[#991B1B]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}

              {filteredStaff.length === 0 && filteredExtra.length === 0 && (
                <div className="px-5 py-8 text-center text-sm text-[#52635A]">
                  No contacts matched your search.
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {showDispatchModal && (
        <WhatsAppDispatchModal
          title="Teacher Room — Formal Staff Letter"
          subtitle={`Official English letter ready for ${uniqueRecipients.length} unique WhatsApp ${uniqueRecipients.length === 1 ? 'number' : 'numbers'} (${recipientsWithNumbers.length} staff rows)`}
          formattedLetter={formattedStaffNotice}
          recipients={uniqueRecipients}
          onClose={() => setShowDispatchModal(false)}
        />
      )}
    </div>
  );
}
