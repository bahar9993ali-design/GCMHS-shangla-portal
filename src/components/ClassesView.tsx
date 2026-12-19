import { useState } from 'react';
import { ArrowRight, Check, Edit3, Save, X } from 'lucide-react';
import type { ClassLevel, SectionSummary, StaffMember } from '../../shared/types';
import { apiFetch } from '../utils/api';
import { CLASS_THEMES } from '../utils/classThemes';
import { SchoolLogo } from './SchoolLogo';

export const CLASS_6_7_BANNER_URL = '/assets/aistudio/IMG-20261220-WA5475_3e80181e.jpg';
export const CLASS_8_SCIENCE_BANNER_URL = '/assets/aistudio/IMG-20261220-WA1224_08304c05.jpg';
export const CLASS_9_10_SUCCESS_BANNER_URL = '/assets/aistudio/IMG-20261220-WA6885_16b3fb29.jpg';

const CLASS_ORDER: ClassLevel[] = ['6th', '7th', '8th', '9th', '10th'];

function ClassBanner({ url, alt, borderClass, bgClass }: { url: string; alt: string; borderClass: string; bgClass?: string }) {
  const [failed, setFailed] = useState(false);
  if (failed) return null;
  return (
    <div className={`overflow-hidden rounded-2xl border shadow-xs ${borderClass} ${bgClass || 'bg-white'}`}>
      <img
        src={url}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="block h-auto w-full object-contain"
      />
    </div>
  );
}

interface ClassesViewProps {
  currentStaff: StaffMember;
  sections: SectionSummary[];
  selectedLevel: 'all' | ClassLevel;
  onSelectLevel: (level: 'all' | ClassLevel) => void;
  onOpenSection: (sectionId: string) => void;
  onDataChanged: () => void;
}

export function ClassesView({
  sections,
  selectedLevel,
  onSelectLevel,
  onOpenSection,
  onDataChanged,
}: ClassesViewProps) {
  const [editingSec, setEditingSec] = useState<SectionSummary | null>(null);
  const [editSubject, setEditSubject] = useState('');
  const [editTeacherName, setEditTeacherName] = useState('');
  const [editRoom, setEditRoom] = useState('');
  const [editCapacity, setEditCapacity] = useState('110');
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const levelsToShow = selectedLevel === 'all' ? CLASS_ORDER : [selectedLevel];
  const showSixSevenBanner = selectedLevel === '6th' || selectedLevel === '7th';
  const showEightScienceBanner = selectedLevel === '8th';
  const showNineTenSuccessBanner = selectedLevel === '9th' || selectedLevel === '10th';

  const openEditModal = (sec: SectionSummary) => {
    setEditingSec(sec);
    setEditSubject(sec.subject || '');
    setEditTeacherName(sec.teacherName || '');
    setEditRoom(sec.room || '');
    setEditCapacity(String(sec.studentCount || 110));
    setError('');
  };

  const handleSaveSection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSec) return;
    setSaving(true);
    setError('');
    try {
      await apiFetch(`/api/sections/${encodeURIComponent(editingSec.id)}`, {
        method: 'PUT',
        body: JSON.stringify({
          subject: editSubject.trim(),
          teacherName: editTeacherName.trim(),
          room: editRoom.trim(),
          capacity: Number(editCapacity) || 110,
        }),
      });
      setNotice(`Saved changes for Class ${editingSec.classLevel} - Section ${editingSec.sectionLetter}.`);
      setEditingSec(null);
      onDataChanged();
      setTimeout(() => setNotice(''), 2500);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const editingTheme = editingSec ? CLASS_THEMES[editingSec.classLevel] : CLASS_THEMES['7th'];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#DCE4DF] pb-5">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#111C16]">
            Classes & Sections
          </h1>
          <p className="mt-1 text-sm text-[#52635A]">
            Classes 6th through 10th — each class has its own distinct professional color theme.
          </p>
        </div>

        {/* Interactive Class Filter Tabs colored per class */}
        <div className="flex flex-wrap items-center gap-1.5 rounded-lg border border-[#DCE4DF] bg-white p-1">
          <button
            type="button"
            onClick={() => onSelectLevel('all')}
            className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
              selectedLevel === 'all'
                ? 'bg-[#111C16] text-white shadow-xs'
                : 'text-[#52635A] hover:bg-[#F4F7F5] hover:text-[#111C16]'
            }`}
          >
            All Classes
          </button>
          {CLASS_ORDER.map((lvl) => {
            const theme = CLASS_THEMES[lvl];
            const active = selectedLevel === lvl;
            return (
              <button
                key={lvl}
                type="button"
                onClick={() => onSelectLevel(lvl)}
                className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                  active ? theme.tabActive : theme.tabInactive
                }`}
              >
                {lvl}
              </button>
            );
          })}
        </div>
      </div>

      {notice && (
        <div className="flex items-center gap-2 rounded-lg border border-[#C8DBD0] bg-[#E6F2EC] px-4 py-2.5 text-sm font-medium text-[#0B4D30]">
          <Check className="h-4 w-4 shrink-0" />
          {notice}
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-[#F1C9C9] bg-[#FDF2F2] px-4 py-2.5 text-sm text-[#991B1B]">
          {error}
        </div>
      )}

      {showSixSevenBanner && (
        <ClassBanner
          url={CLASS_6_7_BANNER_URL}
          alt="Class 6th & 7th — LEARN • GROW • ACHIEVE"
          borderClass={CLASS_THEMES[selectedLevel as ClassLevel].bannerBorder}
        />
      )}

      {showEightScienceBanner && (
        <ClassBanner
          url={CLASS_8_SCIENCE_BANNER_URL}
          alt="Class 8th SCIENCE — LEARN • EXPLORE • DISCOVER"
          borderClass={CLASS_THEMES['8th'].bannerBorder}
        />
      )}

      {showNineTenSuccessBanner && (
        <ClassBanner
          url={CLASS_9_10_SUCCESS_BANNER_URL}
          alt="CLASS 9th & 10th SUCCESS"
          borderClass={CLASS_THEMES[selectedLevel as ClassLevel].bannerBorder}
          bgClass="bg-[#0A1E3D]"
        />
      )}

      <div className="space-y-8">
        {levelsToShow.map((level) => {
          const theme = CLASS_THEMES[level];
          const levelSections = sections
            .filter((s) => s.classLevel === level)
            .sort((a, b) => a.sectionLetter.localeCompare(b.sectionLetter));

          return (
            <section key={level} aria-labelledby={`class-heading-${level}`}>
              {selectedLevel === 'all' && level === '6th' && (
                <div className="mb-4">
                  <ClassBanner
                    url={CLASS_6_7_BANNER_URL}
                    alt="Class 6th & 7th — LEARN • GROW • ACHIEVE"
                    borderClass={theme.bannerBorder}
                  />
                </div>
              )}

              {selectedLevel === 'all' && level === '8th' && (
                <div className="mb-4">
                  <ClassBanner
                    url={CLASS_8_SCIENCE_BANNER_URL}
                    alt="Class 8th SCIENCE — LEARN • EXPLORE • DISCOVER"
                    borderClass={theme.bannerBorder}
                  />
                </div>
              )}

              {selectedLevel === 'all' && level === '9th' && (
                <div className="mb-4">
                  <ClassBanner
                    url={CLASS_9_10_SUCCESS_BANNER_URL}
                    alt="CLASS 9th & 10th SUCCESS"
                    borderClass={theme.bannerBorder}
                    bgClass="bg-[#0A1E3D]"
                  />
                </div>
              )}

              {/* Themed Class Heading Bar */}
              <div className={`mb-4 overflow-hidden rounded-xl border bg-white ${theme.cardBorder}`}>
                <div className={`h-1.5 w-full ${theme.topBarClass}`} />
                <div className={`flex flex-wrap items-center justify-between gap-2 px-5 py-3 ${theme.cardHeaderBg}`}>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h2
                      id={`class-heading-${level}`}
                      className={`font-display text-lg font-bold ${theme.titleText}`}
                    >
                      Class {level}
                    </h2>
                    <span className={`rounded-md px-2 py-0.5 text-[11px] font-semibold ${theme.badgeClass}`}>
                      {theme.label}
                    </span>
                    <span className={`hidden text-xs sm:inline ${theme.mutedText}`}>
                      {theme.tagline}
                    </span>
                  </div>
                  <span className={`font-mono text-xs font-semibold tabular-nums ${theme.titleText}`}>
                    3 sections · {levelSections.reduce((sum, s) => sum + s.studentCount, 0)} students
                  </span>
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-3">
                {levelSections.map((sec) => (
                  <div
                    key={sec.id}
                    className={`flex flex-col justify-between overflow-hidden rounded-xl border bg-white transition-all hover:shadow-sm ${theme.cardBorder} ${theme.cardHoverBorder}`}
                  >
                    <div className={`h-1.5 w-full ${theme.topBarClass}`} />
                    <div className="p-5">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className={`font-display text-xl font-bold ${theme.titleText}`}>
                            {sec.classLevel} — Section {sec.sectionLetter}
                          </div>
                          <div className={`mt-1 text-xs ${theme.mutedText}`}>
                            {sec.subject || 'Subject: Not set'}
                            {sec.room ? ` · ${sec.room}` : ''}
                          </div>
                        </div>
                        <SchoolLogo
                          sizeClass="h-9 w-9"
                          alt="GCMHS Shangla Emblem"
                        />
                      </div>

                      <div className="mt-4 flex items-center justify-between gap-2 text-xs text-[#52635A]">
                        <span>
                          Teacher:{' '}
                          <strong className="font-semibold text-[#111C16]">
                            {sec.teacherName || '—'}
                          </strong>
                        </span>
                        <span className={`rounded-md px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums ${theme.badgeClass}`}>
                          Total: {sec.studentCount}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 border-t border-[#EEF2EF] bg-[#FAFCFB] px-5 py-3">
                      <button
                        type="button"
                        onClick={() => openEditModal(sec)}
                        className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-semibold transition-colors ${theme.secondaryBtn}`}
                      >
                        <Edit3 className={`h-3.5 w-3.5 ${theme.iconColor}`} />
                        Edit
                      </button>

                      <button
                        type="button"
                        onClick={() => onOpenSection(sec.id)}
                        className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors ${theme.primaryBtn}`}
                      >
                        Open Section
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          );
        })}
      </div>

      {/* Themed Edit Class Section Modal */}
      {editingSec && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1710]/60 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleSaveSection}
            className={`w-full max-w-md overflow-hidden rounded-xl border bg-white shadow-xl ${editingTheme.cardBorder}`}
          >
            <div className={`h-1.5 w-full ${editingTheme.topBarClass}`} />
            <div className={`flex items-center justify-between border-b border-[#EEF2EF] px-6 py-4 ${editingTheme.modalHeaderBg}`}>
              <h3 className={`font-display text-lg font-bold ${editingTheme.titleText}`}>
                Edit Class {editingSec.classLevel} — Section {editingSec.sectionLetter}
              </h3>
              <button
                type="button"
                onClick={() => setEditingSec(null)}
                className="rounded-md p-1 text-[#52635A] hover:bg-white/80"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3.5 p-6">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#111C16]">
                  Subject Name
                </label>
                <input
                  type="text"
                  value={editSubject}
                  onChange={(e) => setEditSubject(e.target.value)}
                  placeholder="e.g. Urdu, Science, Maths"
                  className={`h-10 w-full rounded-lg border border-[#DCE4DF] px-3 text-sm focus:outline-none ${editingTheme.inputFocus}`}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#111C16]">
                  Class Teacher Name
                </label>
                <input
                  type="text"
                  value={editTeacherName}
                  onChange={(e) => setEditTeacherName(e.target.value)}
                  placeholder="Type teacher name"
                  className={`h-10 w-full rounded-lg border border-[#DCE4DF] px-3 text-sm focus:outline-none ${editingTheme.inputFocus}`}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#111C16]">
                    Room
                  </label>
                  <input
                    type="text"
                    value={editRoom}
                    onChange={(e) => setEditRoom(e.target.value)}
                    placeholder="e.g. Room 101"
                    className={`h-10 w-full rounded-lg border border-[#DCE4DF] px-3 text-sm focus:outline-none ${editingTheme.inputFocus}`}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#111C16]">
                    Total Students
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={200}
                    value={editCapacity}
                    onChange={(e) => setEditCapacity(e.target.value)}
                    className={`h-10 w-full rounded-lg border border-[#DCE4DF] px-3 font-mono text-sm tabular-nums focus:outline-none ${editingTheme.inputFocus}`}
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setEditingSec(null)}
                  className="rounded-lg border border-[#DCE4DF] px-4 py-2 text-sm font-medium text-[#111C16] hover:bg-[#F4F7F5]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-semibold disabled:opacity-60 ${editingTheme.primaryBtn}`}
                >
                  <Save className="h-4 w-4" />
                  {saving ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
