import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Camera,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Edit3,
  Eye,
  EyeOff,
  FileSpreadsheet,
  KeyRound,
  LogOut,
  Mail,
  Menu,
  MessageCircle,
  Plus,
  Save,
  Search,
  Trash2,
  UserCheck,
  UserCircle2,
  UserPlus,
  Users,
  UserX,
  X,
  XCircle,
} from 'lucide-react';
import type { ClassLevel, SectionLetter } from '../../shared/types';
import { CLASS_THEMES, TEACHER_ROOM_THEME } from '../utils/classThemes';
import {
  CLASS_LEVELS,
  DEFAULT_PARENT_WHATSAPP,
  SCHOOL_SHORT_NAME,
  SECTION_LETTERS,
  addStudentToSection,
  buildWhatsAppSendUrl,
  changeTeacherPassword,
  compressImageToDataUrl,
  computeResultSummary,
  computeStudentBreakdown,
  createId,
  deleteStudentFromSection,
  formatReadableDatePK,
  formatSectionAllResultsWhatsApp,
  formatSingleAbsentWhatsApp,
  formatSingleStudentResultWhatsApp,
  getSectionAttendanceMap,
  getSectionAttendanceStats,
  getSectionMeta,
  getSectionStudents,
  getSubjectNamesForClass,
  getTodayDateKey,
  getTotalSchoolStudents,
  isSemesterClass,
  markSectionAllPresent,
  saveSectionMeta,
  saveStudentResult,
  setStudentAttendance,
  subscribeSchoolPortal,
  updateStudentRowInfo,
  type PortalStudentRecord,
  type SubjectMark,
} from '../utils/schoolPortalStore';
import { formatPhoneDisplay } from '../utils/whatsapp';
import { AbsentWhatsAppModal } from './AbsentWhatsAppModal';
import { BulkWhatsAppModal } from './BulkWhatsAppModal';
import {
  CLASS_6_7_BANNER_URL,
  CLASS_8_SCIENCE_BANNER_URL,
  CLASS_9_10_SUCCESS_BANNER_URL,
} from './ClassesView';
import { OfficialLetterPanel } from './OfficialLetterPanel';
import { ResultCardModal } from './ResultCardModal';
import { SchoolLogo } from './SchoolLogo';
import { TeachersAttendancePanel } from './TeachersAttendancePanel';

interface TeacherPortalRoomProps {
  onLogout: () => void;
}

type TopRoomTab = 'classes' | 'teachers-attendance' | 'teachers-letter' | 'all-students-letter';
type SectionTab = 'attendance' | 'results' | 'class-letter';
type AttFilter = 'all' | 'present' | 'absent' | 'unmarked';
type ModalSemTab = 'sem1' | 'sem2';

function getBannerForClass(level: ClassLevel): { url: string; alt: string; bgClass?: string } {
  if (level === '6th' || level === '7th') {
    return {
      url: CLASS_6_7_BANNER_URL,
      alt: 'Class 6th & 7th — LEARN • GROW • ACHIEVE',
    };
  }
  if (level === '8th') {
    return {
      url: CLASS_8_SCIENCE_BANNER_URL,
      alt: 'Class 8th SCIENCE — LEARN • EXPLORE • DISCOVER',
    };
  }
  return {
    url: CLASS_9_10_SUCCESS_BANNER_URL,
    alt: 'CLASS 9th & 10th SUCCESS',
    bgClass: 'bg-[#0A1E3D]',
  };
}

export function TeacherPortalRoom({ onLogout }: TeacherPortalRoomProps) {
  const [topTab, setTopTab] = useState<TopRoomTab>('classes');
  const [selectedClass, setSelectedClass] = useState<ClassLevel | null>(null);
  const [selectedSection, setSelectedSection] = useState<SectionLetter | null>(null);
  const [sectionTab, setSectionTab] = useState<SectionTab>('attendance');
  const [filterLevel, setFilterLevel] = useState<'all' | ClassLevel>('all');
  const [dateKey, setDateKey] = useState<string>(getTodayDateKey);
  const [searchQuery, setSearchQuery] = useState('');
  const [attFilter, setAttFilter] = useState<AttFilter>('all');
  const [dataVersion, setDataVersion] = useState(0);
  const [bannerFailed, setBannerFailed] = useState(false);
  const [notice, setNotice] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);

  // Result View / Edit / Add / Delete Modals
  const [previewStudent, setPreviewStudent] = useState<PortalStudentRecord | null>(null);
  const [editingStudent, setEditingStudent] = useState<PortalStudentRecord | null>(null);
  const [isAddingNew, setIsAddingNew] = useState(false);
  const [formRollNo, setFormRollNo] = useState('');
  const [formName, setFormName] = useState('');
  const [formFather, setFormFather] = useState('');
  const [formWhatsapp, setFormWhatsapp] = useState('');
  const [formRemarks, setFormRemarks] = useState('');
  const [formSubjects, setFormSubjects] = useState<SubjectMark[]>([]);
  const [formSem1, setFormSem1] = useState<SubjectMark[]>([]);
  const [formSem2, setFormSem2] = useState<SubjectMark[]>([]);
  const [modalSemTab, setModalSemTab] = useState<ModalSemTab>('sem1');
  const [formError, setFormError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<PortalStudentRecord | null>(null);

  // Edit Section Teacher Header Modal (Name, Subject, Photo)
  const [editingMetaTarget, setEditingMetaTarget] = useState<{
    classLevel: ClassLevel;
    section: SectionLetter;
  } | null>(null);
  const [metaTeacherName, setMetaTeacherName] = useState('');
  const [metaSubject, setMetaSubject] = useState('');
  const [metaPhoto, setMetaPhoto] = useState<string | undefined>(undefined);
  const [metaError, setMetaError] = useState('');
  const photoInputRef = useRef<HTMLInputElement | null>(null);

  // Absent WhatsApp All Modal
  const [showAbsentAllModal, setShowAbsentAllModal] = useState(false);

  // Section Results WhatsApp All Modal
  const [resultsWaTarget, setResultsWaTarget] = useState<{
    classLevel: ClassLevel;
    section: SectionLetter;
  } | null>(null);

  // Inline Edit Student Row State (Attendance tab)
  const [editingRowId, setEditingRowId] = useState<string | null>(null);
  const [rowEditName, setRowEditName] = useState('');
  const [rowEditFather, setRowEditFather] = useState('');
  const [rowEditPhone, setRowEditPhone] = useState('');

  // Change Password Modal
  const [showPwModal, setShowPwModal] = useState(false);
  const [oldPw, setOldPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [showPwText, setShowPwText] = useState(false);
  const [pwError, setPwError] = useState('');

  useEffect(() => {
    return subscribeSchoolPortal(() => {
      setDataVersion((v) => v + 1);
    });
  }, []);

  useEffect(() => {
    setBannerFailed(false);
  }, [selectedClass, filterLevel]);

  const showToast = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(''), 3200);
  };

  const totalSchoolStudents = useMemo(() => {
    void dataVersion;
    return getTotalSchoolStudents();
  }, [dataVersion]);

  const schoolTodayStats = useMemo(() => {
    void dataVersion;
    let present = 0;
    let absent = 0;
    for (const cls of CLASS_LEVELS) {
      for (const sec of SECTION_LETTERS) {
        const s = getSectionAttendanceStats(dateKey, cls, sec);
        present += s.present;
        absent += s.absent;
      }
    }
    return { present, absent };
  }, [dataVersion, dateKey]);

  const sectionStudents = useMemo(() => {
    void dataVersion;
    if (!selectedClass || !selectedSection) return [];
    return getSectionStudents(selectedClass, selectedSection);
  }, [selectedClass, selectedSection, dataVersion]);

  const sectionMeta = useMemo(() => {
    void dataVersion;
    if (!selectedClass || !selectedSection) return null;
    return getSectionMeta(selectedClass, selectedSection);
  }, [selectedClass, selectedSection, dataVersion]);

  const attendanceMap = useMemo(() => {
    void dataVersion;
    if (!selectedClass || !selectedSection) return {};
    return getSectionAttendanceMap(dateKey, selectedClass, selectedSection);
  }, [selectedClass, selectedSection, dateKey, dataVersion]);

  const sectionStats = useMemo(() => {
    let present = 0;
    let absent = 0;
    for (const st of sectionStudents) {
      const m = attendanceMap[st.id];
      if (m === 'present') present++;
      else if (m === 'absent') absent++;
    }
    return {
      total: sectionStudents.length,
      present,
      absent,
      unmarked: Math.max(0, sectionStudents.length - present - absent),
    };
  }, [sectionStudents, attendanceMap]);

  const absentStudents = useMemo(() => {
    return sectionStudents.filter((st) => attendanceMap[st.id] === 'absent');
  }, [sectionStudents, attendanceMap]);

  const filteredStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return sectionStudents.filter((st) => {
      if (sectionTab === 'attendance' && attFilter !== 'all') {
        const mark = attendanceMap[st.id];
        if (attFilter === 'present' && mark !== 'present') return false;
        if (attFilter === 'absent' && mark !== 'absent') return false;
        if (attFilter === 'unmarked' && mark !== undefined) return false;
      }
      if (!q) return true;
      return (
        st.name.toLowerCase().includes(q) ||
        st.fatherName.toLowerCase().includes(q) ||
        String(st.rollNo).includes(q)
      );
    });
  }, [sectionStudents, searchQuery, sectionTab, attFilter, attendanceMap]);

  const editingIsSem = editingStudent ? isSemesterClass(editingStudent.classLevel) : false;

  const liveFormSem1 = useMemo(() => computeResultSummary(formSem1), [formSem1]);
  const liveFormSem2 = useMemo(() => computeResultSummary(formSem2), [formSem2]);
  const liveFormCombined = useMemo(
    () => computeResultSummary(editingIsSem ? [...formSem1, ...formSem2] : formSubjects),
    [editingIsSem, formSem1, formSem2, formSubjects],
  );

  const openSection = (cls: ClassLevel, sec: SectionLetter, tab: SectionTab = 'attendance') => {
    setTopTab('classes');
    setSelectedClass(cls);
    setSelectedSection(sec);
    setSectionTab(tab);
    setSearchQuery('');
    setAttFilter('all');
    setEditingRowId(null);
  };

  const startRowEdit = (st: PortalStudentRecord) => {
    setEditingRowId(st.id);
    setRowEditName(st.name);
    setRowEditFather(st.fatherName);
    setRowEditPhone(st.parentWhatsapp);
  };

  const handleSaveRowEdit = (st: PortalStudentRecord) => {
    const res = updateStudentRowInfo({
      student: st,
      name: rowEditName,
      fatherName: rowEditFather,
      parentWhatsapp: rowEditPhone,
    });
    if (!res.ok) {
      showToast(res.error || 'Could not save student row.');
      return;
    }
    setEditingRowId(null);
    showToast(`Saved "${rowEditName.trim()}" — updated in Attendance, Results & Student View!`);
  };

  const openEditMetaModal = (classLevel: ClassLevel, section: SectionLetter) => {
    const meta = getSectionMeta(classLevel, section);
    setEditingMetaTarget({ classLevel, section });
    setMetaTeacherName(meta.teacherName);
    setMetaSubject(meta.subject);
    setMetaPhoto(meta.photoDataUrl);
    setMetaError('');
  };

  const handlePhotoFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setMetaError('Please select a valid image file (JPG, PNG, etc.).');
      return;
    }
    try {
      const dataUrl = await compressImageToDataUrl(file, 220);
      setMetaPhoto(dataUrl);
      setMetaError('');
    } catch (err) {
      setMetaError((err as Error).message || 'Could not load image.');
    }
  };

  const handleSaveMeta = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMetaTarget) return;
    saveSectionMeta(editingMetaTarget.classLevel, editingMetaTarget.section, {
      teacherName: metaTeacherName,
      subject: metaSubject,
      photoDataUrl: metaPhoto,
    });
    showToast(
      `Saved teacher info & photo for Class ${editingMetaTarget.classLevel} — Section ${editingMetaTarget.section}.`,
    );
    setEditingMetaTarget(null);
  };

  const openEditResult = (st: PortalStudentRecord) => {
    setIsAddingNew(false);
    setEditingStudent(st);
    setFormRollNo(String(st.rollNo));
    setFormName(st.name);
    setFormFather(st.fatherName);
    setFormWhatsapp(st.parentWhatsapp || '');
    setFormRemarks(st.remarks);
    setModalSemTab('sem1');
    if (isSemesterClass(st.classLevel)) {
      setFormSem1((st.semester1 || st.subjects).map((s) => ({ ...s })));
      setFormSem2((st.semester2 || st.subjects).map((s) => ({ ...s })));
      setFormSubjects(st.subjects.map((s) => ({ ...s })));
    } else {
      setFormSubjects(st.subjects.map((s) => ({ ...s })));
      setFormSem1([]);
      setFormSem2([]);
    }
    setFormError('');
  };

  const openAddStudent = () => {
    if (!selectedClass || !selectedSection) return;
    const maxRoll = sectionStudents.reduce((m, s) => Math.max(m, s.rollNo), 0);
    setIsAddingNew(true);
    setEditingStudent({
      id: '',
      classLevel: selectedClass,
      section: selectedSection,
      rollNo: maxRoll + 1,
      name: '',
      fatherName: '',
      parentWhatsapp: '',
      subjects: [],
      remarks: '',
      updatedAt: new Date().toISOString(),
    });
    setFormRollNo(String(maxRoll + 1));
    setFormName('');
    setFormFather('');
    setFormWhatsapp('');
    setFormRemarks('Good academic performance.');
    setModalSemTab('sem1');
    const defaults = (prefix: string) =>
      getSubjectNamesForClass(selectedClass).map((name, idx) => ({
        id: `${prefix}-${idx + 1}`,
        name,
        obtained: 0,
        total: 100,
      }));
    if (isSemesterClass(selectedClass)) {
      setFormSem1(defaults('s1'));
      setFormSem2(defaults('s2'));
      setFormSubjects([]);
    } else {
      setFormSubjects(defaults('sub'));
      setFormSem1([]);
      setFormSem2([]);
    }
    setFormError('');
  };

  const handleSaveStudentForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStudent) return;
    setFormError('');

    if (isAddingNew) {
      const res = addStudentToSection({
        classLevel: editingStudent.classLevel,
        section: editingStudent.section,
        rollNo: Number(formRollNo),
        name: formName,
        fatherName: formFather,
        parentWhatsapp: formWhatsapp,
        subjects: formSubjects,
        semester1: editingIsSem ? formSem1 : undefined,
        semester2: editingIsSem ? formSem2 : undefined,
        remarks: formRemarks,
      });
      if (!res.ok) {
        setFormError(res.error || 'Could not add student.');
        return;
      }
      setEditingStudent(null);
      showToast(
        `Added ${formName.trim()} to Class ${editingStudent.classLevel}-${editingStudent.section}.`,
      );
    } else {
      const res = saveStudentResult({
        studentId: editingStudent.id,
        classLevel: editingStudent.classLevel,
        name: formName,
        fatherName: formFather,
        parentWhatsapp: formWhatsapp,
        subjects: formSubjects,
        semester1: editingIsSem ? formSem1 : undefined,
        semester2: editingIsSem ? formSem2 : undefined,
        remarks: formRemarks,
      });
      if (!res.ok) {
        setFormError(res.error || 'Could not save result.');
        return;
      }
      setEditingStudent(null);
      showToast(`Result saved for ${formName.trim()} — Student View Card updated automatically!`);
    }
  };

  const activeSubjectRows = editingIsSem
    ? modalSemTab === 'sem1'
      ? formSem1
      : formSem2
    : formSubjects;

  const setActiveSubjectRows = (updater: (prev: SubjectMark[]) => SubjectMark[]) => {
    if (editingIsSem) {
      if (modalSemTab === 'sem1') setFormSem1(updater);
      else setFormSem2(updater);
    } else {
      setFormSubjects(updater);
    }
  };

  const handleConfirmDelete = () => {
    if (!deleteTarget) return;
    deleteStudentFromSection(deleteTarget.id);
    showToast(
      `Deleted ${deleteTarget.name} from Class ${deleteTarget.classLevel}-${deleteTarget.section}.`,
    );
    setDeleteTarget(null);
  };

  const handleChangePassword = (e: React.FormEvent) => {
    e.preventDefault();
    setPwError('');
    if (newPw.trim() !== confirmPw.trim()) {
      setPwError('New password and Confirm password do not match.');
      return;
    }
    const res = changeTeacherPassword(oldPw, newPw);
    if (!res.ok) {
      setPwError(res.error || 'Unable to change password.');
      return;
    }
    setShowPwModal(false);
    setOldPw('');
    setNewPw('');
    setConfirmPw('');
    showToast('Teacher Room password updated and saved successfully.');
  };

  const levelsToShow = filterLevel === 'all' ? CLASS_LEVELS : [filterLevel];

  return (
    <div className="min-h-screen bg-[#F4F7F5] text-[#111C16]">
      {/* Teacher Room Header — Compact Single Line + Collapsible ☰ Menu Drawer */}
      <header className="sticky top-0 z-30 border-b border-[#E3CBD2] bg-white shadow-2xs print:hidden">
        <div className={`h-1 w-full ${TEACHER_ROOM_THEME.topBarClass}`} />
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
          <button
            type="button"
            onClick={() => {
              setTopTab('classes');
              setSelectedClass(null);
              setSelectedSection(null);
              setMenuOpen(false);
            }}
            className="btn-wave flex min-w-0 items-center gap-2.5 rounded-lg pr-2 text-left"
          >
            <SchoolLogo
              sizeClass="h-8 w-8 shrink-0 shadow-xs ring-1 ring-[#B5841A]/40"
              alt="GCMHS Shangla Emblem"
            />
            <span className="truncate font-display text-sm font-bold text-[#5C2233] sm:text-base">
              GCMHS - Teacher Room
            </span>
          </button>

          <button
            type="button"
            onClick={() => setMenuOpen((open) => !open)}
            aria-expanded={menuOpen}
            aria-label="Open Teacher Room menu"
            className={`btn-wave inline-flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-xs font-bold ${
              menuOpen
                ? 'bg-[#5C2233] text-white'
                : 'border border-[#E3CBD2] bg-[#FAF2F4] text-[#441825] hover:bg-[#F2E1E6]'
            }`}
          >
            {menuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            <span>Menu</span>
          </button>
        </div>

        {/* Collapsible Drawer Menu (Mobile & Desktop) */}
        {menuOpen && (
          <>
            <div
              className="fixed inset-0 top-[60px] z-30 bg-[#0B1710]/35 backdrop-blur-[1px]"
              onClick={() => setMenuOpen(false)}
              aria-hidden="true"
            />
            <nav
              aria-label="Teacher Room navigation"
              className="fixed inset-x-0 top-[60px] z-40 mx-auto max-w-7xl px-3 pt-2 sm:left-auto sm:right-6 sm:w-80 sm:px-0"
            >
              <div className="overflow-hidden rounded-2xl border border-[#E3CBD2] bg-white shadow-2xl">
                <div className="divide-y divide-[#F2E8EB] p-2">
                  <button
                    type="button"
                    onClick={() => {
                      setTopTab('classes');
                      setSelectedClass(null);
                      setSelectedSection(null);
                      setMenuOpen(false);
                    }}
                    className={`btn-wave flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left text-sm font-semibold ${
                      topTab === 'classes'
                        ? 'bg-[#5C2233] text-white'
                        : 'text-[#111C16] hover:bg-[#FAF2F4]'
                    }`}
                  >
                    <ClipboardCheck className="h-4 w-4 shrink-0" />
                    <span>Classes</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setTopTab('teachers-attendance');
                      setSelectedClass(null);
                      setSelectedSection(null);
                      setMenuOpen(false);
                    }}
                    className={`btn-wave flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left text-sm font-semibold ${
                      topTab === 'teachers-attendance'
                        ? 'bg-[#0B4F8C] text-white'
                        : 'text-[#083A68] hover:bg-[#EBF4FC]'
                    }`}
                  >
                    <UserCheck className="h-4 w-4 shrink-0" />
                    <span>Teachers Attendance</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setTopTab('teachers-letter');
                      setSelectedClass(null);
                      setSelectedSection(null);
                      setMenuOpen(false);
                    }}
                    className={`btn-wave flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left text-sm font-semibold ${
                      topTab === 'teachers-letter'
                        ? 'bg-[#16A34A] text-white'
                        : 'text-[#09432A] hover:bg-[#ECF7F1]'
                    }`}
                  >
                    <Mail className="h-4 w-4 shrink-0" />
                    <span>Teachers Letter</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setTopTab('all-students-letter');
                      setSelectedClass(null);
                      setSelectedSection(null);
                      setMenuOpen(false);
                    }}
                    className={`btn-wave flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left text-sm font-semibold ${
                      topTab === 'all-students-letter'
                        ? 'bg-[#0D5C3A] text-white'
                        : 'text-[#09432A] hover:bg-[#ECF7F1]'
                    }`}
                  >
                    <Users className="h-4 w-4 shrink-0" />
                    <span>All Students Letter</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setShowPwModal(true);
                      setPwError('');
                      setOldPw('');
                      setNewPw('');
                      setConfirmPw('');
                      setMenuOpen(false);
                    }}
                    className="btn-wave flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left text-sm font-semibold text-[#441825] hover:bg-[#FAF2F4]"
                  >
                    <KeyRound className="h-4 w-4 shrink-0" />
                    <span>Change Password</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onLogout();
                    }}
                    className="btn-wave flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left text-sm font-semibold text-[#991B1B] hover:bg-[#FDF2F2]"
                  >
                    <LogOut className="h-4 w-4 shrink-0" />
                    <span>Logout</span>
                  </button>
                </div>
              </div>
            </nav>
          </>
        )}
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 pb-28 sm:px-6 print:hidden">
        {notice && (
          <div className="flex items-center gap-2 rounded-xl border border-[#C0DFCE] bg-[#ECF7F1] px-4 py-3 text-sm font-semibold text-[#09432A] shadow-2xs">
            <Check className="h-4 w-4 shrink-0" />
            <span>{notice}</span>
          </div>
        )}

        {topTab === 'teachers-attendance' ? (
          <TeachersAttendancePanel />
        ) : topTab === 'teachers-letter' ? (
          <OfficialLetterPanel mode="teachers" dateKey={dateKey} />
        ) : topTab === 'all-students-letter' ? (
          <OfficialLetterPanel mode="all-students" dateKey={dateKey} />
        ) : !selectedClass || !selectedSection ? (
          /* ── TEACHER ROOM DASHBOARD: Classes 6th–10th, Sections A/B/C ────── */
          <>
            <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#DCE4DF] pb-5">
              <div>
                <h1 className="font-display text-2xl font-bold text-[#441825] sm:text-3xl">
                  Teacher Room Dashboard
                </h1>
                <p className="mt-1 text-sm text-[#52635A]">
                  Edit 1st & 2nd Semester marks (6th–8th), 9th–10th results, teacher photos & attendance with WhatsApp notices.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <label className="inline-flex items-center gap-2 rounded-lg border border-[#DCE4DF] bg-white px-3 py-2 text-xs font-semibold text-[#111C16]">
                  <Calendar className="h-3.5 w-3.5 text-[#5C2233]" />
                  <input
                    type="date"
                    value={dateKey}
                    onChange={(e) => setDateKey(e.target.value)}
                    className="bg-transparent font-mono text-xs focus:outline-none"
                  />
                </label>

                <div className="flex flex-wrap items-center gap-1 rounded-lg border border-[#DCE4DF] bg-white p-1">
                  <button
                    type="button"
                    onClick={() => setFilterLevel('all')}
                    className={`btn-wave rounded-md px-2.5 py-1.5 text-xs font-semibold ${
                      filterLevel === 'all'
                        ? 'bg-[#5C2233] text-white'
                        : 'text-[#52635A] hover:bg-[#FAF2F4]'
                    }`}
                  >
                    All
                  </button>
                  {CLASS_LEVELS.map((lvl) => {
                    const t = CLASS_THEMES[lvl];
                    return (
                      <button
                        key={lvl}
                        type="button"
                        onClick={() => setFilterLevel(lvl)}
                        className={`btn-wave rounded-md px-2.5 py-1.5 text-xs font-semibold ${
                          filterLevel === lvl ? t.tabActive : t.tabInactive
                        }`}
                      >
                        {lvl}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* KPIs */}
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="card-wave rounded-xl border border-[#DCE4DF] bg-white p-5">
                <div className="text-xs font-medium text-[#52635A]">Total Students</div>
                <div className="mt-1.5 font-mono text-3xl font-bold tabular-nums text-[#111C16]">
                  {totalSchoolStudents.toLocaleString()}
                </div>
                <div className="mt-1 text-xs text-[#52635A]">15 Sections · 110 per section</div>
              </div>
              <div className="card-wave rounded-xl border border-[#C0DFCE] bg-[#ECF7F1] p-5">
                <div className="text-xs font-medium text-[#09432A]">
                  Present ({formatReadableDatePK(dateKey)})
                </div>
                <div className="mt-1.5 font-mono text-3xl font-bold tabular-nums text-[#0D5C3A]">
                  {schoolTodayStats.present}
                </div>
                <div className="mt-1 text-xs text-[#3A614E]">Marked present across school</div>
              </div>
              <div className="card-wave rounded-xl border border-[#F1C9C9] bg-[#FDF2F2] p-5">
                <div className="text-xs font-medium text-[#991B1B]">
                  Absent ({formatReadableDatePK(dateKey)})
                </div>
                <div className="mt-1.5 font-mono text-3xl font-bold tabular-nums text-[#991B1B]">
                  {schoolTodayStats.absent}
                </div>
                <div className="mt-1 text-xs text-[#991B1B]/80">WhatsApp notices ready in sections</div>
              </div>
            </div>

            {/* Classes & Sections Grid */}
            <div className="space-y-6">
              {levelsToShow.map((level) => {
                const theme = CLASS_THEMES[level];
                const banner = getBannerForClass(level);
                const showBanner =
                  filterLevel !== 'all' || level === '6th' || level === '8th' || level === '9th';
                const isSem = isSemesterClass(level);

                return (
                  <section key={level} className="space-y-3.5">
                    {showBanner && !bannerFailed && (
                      <div
                        className={`overflow-hidden rounded-2xl border shadow-2xs ${theme.bannerBorder} ${
                          banner.bgClass || 'bg-white'
                        }`}
                      >
                        <img
                          src={banner.url}
                          alt={banner.alt}
                          onError={() => setBannerFailed(true)}
                          className="mx-auto block max-h-40 w-full object-contain"
                        />
                      </div>
                    )}

                    <div className={`overflow-hidden rounded-xl border bg-white ${theme.cardBorder}`}>
                      <div className={`h-1.5 w-full ${theme.topBarClass}`} />
                      <div className={`flex flex-wrap items-center justify-between gap-2 px-5 py-3 ${theme.cardHeaderBg}`}>
                        <div className="flex items-center gap-2.5">
                          <h2 className={`font-display text-lg font-bold ${theme.titleText}`}>
                            Class {level}
                          </h2>
                          <span className={`rounded-md px-2 py-0.5 text-[11px] font-semibold ${theme.badgeClass}`}>
                            {isSem ? '1st & 2nd Semester' : 'Standard Result'}
                          </span>
                        </div>
                        <span className={`font-mono text-xs font-semibold ${theme.titleText}`}>
                          3 Sections (A, B, C)
                        </span>
                      </div>
                    </div>

                    <div className="grid gap-4 md:grid-cols-3">
                      {SECTION_LETTERS.map((sec) => {
                        const stats = getSectionAttendanceStats(dateKey, level, sec);
                        const meta = getSectionMeta(level, sec);
                        return (
                          <div
                            key={sec}
                            className={`card-wave flex flex-col justify-between overflow-hidden rounded-xl border bg-white ${theme.cardBorder}`}
                          >
                            <div className={`h-1.5 w-full ${theme.topBarClass}`} />
                            <div className="p-5">
                              <div className="flex items-start justify-between gap-3">
                                <div className="min-w-0">
                                  <div className={`font-display text-xl font-bold ${theme.titleText}`}>
                                    {level} — Section {sec}
                                  </div>
                                  <div className="mt-1 truncate text-xs font-semibold text-[#111C16]">
                                    {meta.teacherName}
                                  </div>
                                  <div className="truncate text-[11px] text-[#52635A]">
                                    Subject: {meta.subject}
                                  </div>
                                </div>
                                {meta.photoDataUrl ? (
                                  <img
                                    src={meta.photoDataUrl}
                                    alt={meta.teacherName}
                                    className="h-12 w-12 shrink-0 rounded-full object-cover ring-2 ring-[#C9A23F]/40"
                                  />
                                ) : (
                                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#F4F7F5] text-[#52635A] ring-1 ring-[#DCE4DF]">
                                    <UserCircle2 className="h-7 w-7" />
                                  </div>
                                )}
                              </div>

                              <div className="mt-4 grid grid-cols-3 gap-2 rounded-lg border border-[#EEF2EF] bg-[#F8FAF9] p-2.5 text-center text-[11px]">
                                <div>
                                  <div className="text-[#52635A]">Present</div>
                                  <div className="font-mono font-bold text-[#0D5C3A]">{stats.present}</div>
                                </div>
                                <div>
                                  <div className="text-[#52635A]">Absent</div>
                                  <div className="font-mono font-bold text-[#991B1B]">{stats.absent}</div>
                                </div>
                                <div>
                                  <div className="text-[#52635A]">Total</div>
                                  <div className="font-mono font-bold text-[#111C16]">{stats.total}</div>
                                </div>
                              </div>
                            </div>

                            <div className="space-y-1.5 border-t border-[#EEF2EF] bg-[#FAFCFB] p-3">
                              <div className="grid grid-cols-3 gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => openEditMetaModal(level, sec)}
                                  className="btn-wave inline-flex items-center justify-center gap-1 rounded-lg border border-[#DCE4DF] bg-white px-2 py-2 text-[11px] font-semibold text-[#111C16] hover:bg-[#FAF2F4]"
                                  title="Edit Teacher Name, Subject & Photo"
                                >
                                  <Camera className="h-3.5 w-3.5" />
                                  Teacher
                                </button>
                                <button
                                  type="button"
                                  onClick={() => openSection(level, sec, 'attendance')}
                                  className="btn-wave inline-flex items-center justify-center gap-1 rounded-lg border border-[#DCE4DF] bg-white px-2 py-2 text-[11px] font-semibold text-[#0D5C3A] hover:bg-[#ECF7F1]"
                                >
                                  <ClipboardCheck className="h-3.5 w-3.5" />
                                  Attend.
                                </button>
                                <button
                                  type="button"
                                  onClick={() => openSection(level, sec, 'results')}
                                  className={`btn-wave inline-flex items-center justify-center gap-1 rounded-lg px-2 py-2 text-[11px] font-semibold ${theme.primaryBtn}`}
                                >
                                  <FileSpreadsheet className="h-3.5 w-3.5" />
                                  Results
                                </button>
                              </div>
                              <button
                                type="button"
                                onClick={() => setResultsWaTarget({ classLevel: level, section: sec })}
                                className="btn-wave flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#16A34A] px-3 py-1.5 text-[11px] font-bold text-white hover:bg-[#15803D]"
                              >
                                <MessageCircle className="h-3.5 w-3.5" />
                                Send All Results - 1 Click
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </section>
                );
              })}
            </div>
          </>
        ) : (
          /* ── SECTION MANAGER: Editable Teacher Header + Attendance + Results + Class Letter ── */
          (() => {
            const theme = CLASS_THEMES[selectedClass];
            const banner = getBannerForClass(selectedClass);
            const isSem = isSemesterClass(selectedClass);

            return (
              <div className="space-y-5">
                {/* Section Header WITH Editable Teacher Photo, Name & Subject */}
                <div className={`overflow-hidden rounded-2xl border bg-white shadow-2xs ${theme.cardBorder}`}>
                  <div className={`h-1.5 w-full ${theme.topBarClass}`} />
                  <div className={`flex flex-wrap items-center justify-between gap-4 px-5 py-4 ${theme.cardHeaderBg}`}>
                    <div className="flex flex-wrap items-center gap-4">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedClass(null);
                          setSelectedSection(null);
                        }}
                        className="btn-wave inline-flex items-center gap-1.5 rounded-lg border border-[#DCE4DF] bg-white px-3 py-2 text-xs font-semibold text-[#111C16] hover:bg-[#F4F7F5]"
                      >
                        <ArrowLeft className="h-3.5 w-3.5" />
                        All Classes
                      </button>

                      {/* Teacher Profile Header */}
                      <div className="flex items-center gap-3 rounded-xl border border-white/80 bg-white/95 px-3.5 py-2 shadow-2xs">
                        {sectionMeta?.photoDataUrl ? (
                          <img
                            src={sectionMeta.photoDataUrl}
                            alt={sectionMeta.teacherName}
                            className="h-14 w-14 rounded-full object-cover ring-2 ring-[#C9A23F]/60"
                          />
                        ) : (
                          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#FAF2F4] text-[#5C2233] ring-1 ring-[#E3CBD2]">
                            <UserCircle2 className="h-9 w-9" />
                          </div>
                        )}
                        <div>
                          <div className={`font-display text-lg font-bold leading-tight ${theme.titleText}`}>
                            Class {selectedClass} — Section {selectedSection}
                          </div>
                          <div className="mt-0.5 text-xs font-bold text-[#111C16]">
                            {sectionMeta?.teacherName || 'Class Teacher'}{' '}
                            <span className="font-medium text-[#52635A]">
                              · Subject: {sectionMeta?.subject || 'General'}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => openEditMetaModal(selectedClass, selectedSection)}
                            className="btn-wave mt-1 inline-flex items-center gap-1 rounded-md border border-[#E3CBD2] bg-[#FAF2F4] px-2 py-0.5 text-[11px] font-semibold text-[#441825] hover:bg-[#F2E1E6]"
                          >
                            <Camera className="h-3 w-3" />
                            Edit Teacher Name / Subject / Photo
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <label className="inline-flex items-center gap-2 rounded-lg border border-[#DCE4DF] bg-white px-3 py-1.5 text-xs font-semibold text-[#111C16]">
                        <Calendar className="h-3.5 w-3.5 text-[#5C2233]" />
                        <input
                          type="date"
                          value={dateKey}
                          onChange={(e) => setDateKey(e.target.value)}
                          className="bg-transparent font-mono text-xs focus:outline-none"
                        />
                      </label>

                      <div className="flex items-center gap-1 rounded-lg border border-[#DCE4DF] bg-white p-1">
                        {SECTION_LETTERS.map((sec) => (
                          <button
                            key={sec}
                            type="button"
                            onClick={() => openSection(selectedClass, sec, sectionTab)}
                            className={`btn-wave rounded-md px-3 py-1 text-xs font-semibold ${
                              selectedSection === sec ? theme.tabActive : theme.tabInactive
                            }`}
                          >
                            Sec {sec}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Mode Switcher Tabs: Attendance | Results | Class Letter */}
                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#EEF2EF] bg-white px-5 py-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setSectionTab('attendance');
                          setAttFilter('all');
                        }}
                        className={`btn-wave inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-bold ${
                          sectionTab === 'attendance'
                            ? 'bg-[#0D5C3A] text-white'
                            : 'border border-[#DCE4DF] bg-[#F8FAF9] text-[#111C16] hover:bg-[#ECF7F1]'
                        }`}
                      >
                        <ClipboardCheck className="h-4 w-4" />
                        Attendance ({sectionStats.present} P / {sectionStats.absent} A)
                      </button>
                      <button
                        type="button"
                        onClick={() => setSectionTab('results')}
                        className={`btn-wave inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-bold ${
                          sectionTab === 'results'
                            ? 'bg-[#5C2233] text-white'
                            : 'border border-[#DCE4DF] bg-[#F8FAF9] text-[#111C16] hover:bg-[#FAF2F4]'
                        }`}
                      >
                        <FileSpreadsheet className="h-4 w-4" />
                        {isSem ? '1st & 2nd Semester Results' : 'Add / Edit Results'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setSectionTab('class-letter')}
                        className={`btn-wave inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-bold ${
                          sectionTab === 'class-letter'
                            ? 'bg-[#16A34A] text-white'
                            : 'border border-[#C0DFCE] bg-[#ECF7F1] text-[#09432A] hover:bg-[#DDF0E6]'
                        }`}
                      >
                        <Mail className="h-4 w-4" />
                        Class Letter (WhatsApp)
                      </button>
                    </div>

                    {sectionTab === 'attendance' && (
                      <button
                        type="button"
                        onClick={() => {
                          markSectionAllPresent(dateKey, selectedClass, selectedSection);
                          showToast(
                            `All students in ${selectedClass}-${selectedSection} marked Present.`,
                          );
                        }}
                        className="btn-wave inline-flex items-center gap-1.5 rounded-lg border border-[#C0DFCE] bg-[#ECF7F1] px-3.5 py-2 text-xs font-semibold text-[#09432A] hover:bg-[#DDF0E6]"
                      >
                        <UserCheck className="h-3.5 w-3.5" />
                        Mark All Present
                      </button>
                    )}

                    {sectionTab === 'results' && (
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            setResultsWaTarget({
                              classLevel: selectedClass,
                              section: selectedSection,
                            })
                          }
                          className="btn-wave inline-flex items-center gap-1.5 rounded-lg bg-[#16A34A] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#15803D]"
                        >
                          <MessageCircle className="h-3.5 w-3.5" />
                          Send All Results - 1 Click
                        </button>
                        <button
                          type="button"
                          onClick={openAddStudent}
                          className="btn-wave inline-flex items-center gap-1.5 rounded-lg bg-[#5C2233] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#441825]"
                        >
                          <UserPlus className="h-3.5 w-3.5" />
                          Add Student
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {sectionTab === 'class-letter' ? (
                  <OfficialLetterPanel
                    mode="class-section"
                    dateKey={dateKey}
                    classLevel={selectedClass}
                    section={selectedSection}
                    teacherName={sectionMeta?.teacherName}
                    subject={sectionMeta?.subject}
                  />
                ) : (
                  <>
                    {!bannerFailed && (
                      <div
                        className={`overflow-hidden rounded-2xl border shadow-2xs ${theme.bannerBorder} ${
                          banner.bgClass || 'bg-white'
                        }`}
                      >
                        <img
                          src={banner.url}
                          alt={banner.alt}
                          onError={() => setBannerFailed(true)}
                          className="mx-auto block max-h-36 w-full object-contain"
                        />
                      </div>
                    )}

                    {/* Search & Filter Toolbar */}
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#DCE4DF] bg-white p-4">
                      <div className="relative min-w-[240px] flex-1">
                        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7A8C82]" />
                        <input
                          type="text"
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          placeholder="Search by student name, father name, or roll number..."
                          className={`h-10 w-full rounded-lg border border-[#DCE4DF] bg-[#F8FAF9] pl-9 pr-3 text-sm focus:bg-white focus:outline-none ${theme.inputFocus}`}
                        />
                      </div>

                      {sectionTab === 'attendance' ? (
                        <div className="flex flex-wrap items-center gap-1.5">
                          {(
                            [
                              { id: 'all', label: `All (${sectionStats.total})` },
                              { id: 'present', label: `Present (${sectionStats.present})` },
                              { id: 'absent', label: `Absent (${sectionStats.absent})` },
                              { id: 'unmarked', label: `Unmarked (${sectionStats.unmarked})` },
                            ] as const
                          ).map((f) => (
                            <button
                              key={f.id}
                              type="button"
                              onClick={() => setAttFilter(f.id)}
                              className={`btn-wave rounded-lg px-3 py-1.5 text-xs font-semibold ${
                                attFilter === f.id
                                  ? f.id === 'absent'
                                    ? 'bg-[#991B1B] text-white'
                                    : f.id === 'present'
                                      ? 'bg-[#0D5C3A] text-white'
                                      : 'bg-[#111C16] text-white'
                                  : 'border border-[#DCE4DF] bg-[#F8FAF9] text-[#52635A] hover:bg-white'
                              }`}
                            >
                              {f.label}
                            </button>
                          ))}
                        </div>
                      ) : (
                        <div className="font-mono text-xs font-semibold tabular-nums text-[#52635A]">
                          {filteredStudents.length} of {sectionStudents.length} students
                        </div>
                      )}
                    </div>

                    {sectionTab === 'attendance' ? (
                      /* ── ATTENDANCE TABLE ── */
                      <div className="overflow-hidden rounded-xl border border-[#DCE4DF] bg-white">
                        <div className="overflow-x-auto">
                          <table className="w-full min-w-[880px] border-collapse text-left text-sm">
                            <thead>
                              <tr className={`border-b border-[#DCE4DF] text-xs font-semibold ${theme.tableHeaderBg} ${theme.tableHeaderText}`}>
                                <th className="px-4 py-3">Roll</th>
                                <th className="px-4 py-3">Student Name</th>
                                <th className="px-4 py-3">Father Name</th>
                                <th className="px-4 py-3">Parent WhatsApp Number</th>
                                <th className="px-4 py-3 text-center">Attendance</th>
                                <th className="px-4 py-3 text-right">Edit / WhatsApp</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-[#EEF2EF]">
                              {filteredStudents.map((st) => {
                                const status = attendanceMap[st.id];
                                const isAbsent = status === 'absent';
                                const isPresent = status === 'present';
                                const isRowEditing = editingRowId === st.id;
                                const waMessage = isAbsent
                                  ? formatSingleAbsentWhatsApp({
                                      studentName: st.name,
                                      fatherName: st.fatherName,
                                      classLevel: selectedClass,
                                      section: selectedSection,
                                      dateKey,
                                    })
                                  : '';
                                const waHref = isAbsent
                                  ? buildWhatsAppSendUrl(st.parentWhatsapp, waMessage)
                                  : '#';

                                return (
                                  <tr
                                    key={st.id}
                                    className={
                                      isRowEditing
                                        ? 'bg-[#FFFBEB]'
                                        : isAbsent
                                          ? 'bg-[#FEF2F2]/70'
                                          : isPresent
                                            ? 'bg-[#F0FDF4]/50'
                                            : theme.rowHover
                                    }
                                  >
                                    <td className="px-4 py-2.5 font-mono text-xs font-bold tabular-nums text-[#52635A]">
                                      {String(st.rollNo).padStart(3, '0')}
                                    </td>
                                    <td className="px-4 py-2.5 font-semibold text-[#111C16]">
                                      {isRowEditing ? (
                                        <input
                                          type="text"
                                          value={rowEditName}
                                          onChange={(e) => setRowEditName(e.target.value)}
                                          onKeyDown={(e) => {
                                            if (e.key === 'Enter') handleSaveRowEdit(st);
                                            if (e.key === 'Escape') setEditingRowId(null);
                                          }}
                                          placeholder="Student name"
                                          autoFocus
                                          className="h-8 w-full min-w-[140px] rounded-md border border-[#5C2233] bg-white px-2 text-xs font-semibold text-[#111C16] focus:outline-none"
                                        />
                                      ) : (
                                        st.name
                                      )}
                                    </td>
                                    <td className="px-4 py-2.5 text-xs text-[#52635A]">
                                      {isRowEditing ? (
                                        <input
                                          type="text"
                                          value={rowEditFather}
                                          onChange={(e) => setRowEditFather(e.target.value)}
                                          onKeyDown={(e) => {
                                            if (e.key === 'Enter') handleSaveRowEdit(st);
                                            if (e.key === 'Escape') setEditingRowId(null);
                                          }}
                                          placeholder="Father name"
                                          className="h-8 w-full min-w-[130px] rounded-md border border-[#5C2233]/60 bg-white px-2 text-xs text-[#111C16] focus:border-[#5C2233] focus:outline-none"
                                        />
                                      ) : (
                                        st.fatherName || '—'
                                      )}
                                    </td>
                                    <td className="px-4 py-2.5 font-mono text-xs tabular-nums text-[#52635A]">
                                      {isRowEditing ? (
                                        <input
                                          type="text"
                                          value={rowEditPhone}
                                          onChange={(e) => setRowEditPhone(e.target.value)}
                                          onKeyDown={(e) => {
                                            if (e.key === 'Enter') handleSaveRowEdit(st);
                                            if (e.key === 'Escape') setEditingRowId(null);
                                          }}
                                          placeholder="03xx..."
                                          className="h-8 w-full min-w-[125px] rounded-md border border-[#5C2233]/60 bg-white px-2 font-mono text-xs text-[#111C16] focus:border-[#5C2233] focus:outline-none"
                                        />
                                      ) : (
                                        <input
                                          key={`${st.id}-att-${st.parentWhatsapp}`}
                                          type="text"
                                          defaultValue={formatPhoneDisplay(st.parentWhatsapp) || st.parentWhatsapp}
                                          placeholder="03xx-xxxxxxx"
                                          onBlur={(e) => {
                                            updateStudentRowInfo({
                                              student: st,
                                              name: st.name,
                                              fatherName: st.fatherName,
                                              parentWhatsapp: e.target.value,
                                            });
                                          }}
                                          onKeyDown={(e) => {
                                            if (e.key === 'Enter') {
                                              (e.target as HTMLInputElement).blur();
                                            }
                                          }}
                                          title={`Parent WhatsApp number for ${st.name} (auto-saves)`}
                                          className="h-8 w-36 rounded-lg border border-[#DCE4DF] bg-[#F8FAF9] px-2.5 font-mono text-xs font-semibold text-[#111C16] focus:border-[#0D5C3A] focus:bg-white focus:outline-none"
                                        />
                                      )}
                                    </td>
                                    <td className="px-4 py-2.5">
                                      <div className="flex items-center justify-center gap-1.5">
                                        <button
                                          type="button"
                                          onClick={() =>
                                            setStudentAttendance(
                                              dateKey,
                                              selectedClass,
                                              selectedSection,
                                              st.id,
                                              'present',
                                            )
                                          }
                                          className={`btn-wave inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-bold ${
                                            isPresent
                                              ? 'bg-[#0D5C3A] text-white shadow-xs'
                                              : 'border border-[#DCE4DF] bg-white text-[#52635A] hover:border-[#0D5C3A] hover:text-[#0D5C3A]'
                                          }`}
                                        >
                                          <UserCheck className="h-3.5 w-3.5" />
                                          Present
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() =>
                                            setStudentAttendance(
                                              dateKey,
                                              selectedClass,
                                              selectedSection,
                                              st.id,
                                              'absent',
                                            )
                                          }
                                          className={`btn-wave inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-bold ${
                                            isAbsent
                                              ? 'bg-[#DC2626] text-white shadow-xs'
                                              : 'border border-[#DCE4DF] bg-white text-[#52635A] hover:border-[#DC2626] hover:text-[#DC2626]'
                                          }`}
                                        >
                                          <UserX className="h-3.5 w-3.5" />
                                          Absent
                                        </button>
                                      </div>
                                    </td>
                                    <td className="px-4 py-2.5 text-right">
                                      <div className="flex items-center justify-end gap-1.5">
                                        {isRowEditing ? (
                                          <>
                                            <button
                                              type="button"
                                              onClick={() => handleSaveRowEdit(st)}
                                              className="btn-wave inline-flex items-center gap-1 rounded-lg bg-[#0D5C3A] px-2.5 py-1.5 text-xs font-bold text-white hover:bg-[#09432A]"
                                            >
                                              <Save className="h-3.5 w-3.5" />
                                              Save
                                            </button>
                                            <button
                                              type="button"
                                              onClick={() => setEditingRowId(null)}
                                              className="inline-flex items-center rounded-lg border border-[#DCE4DF] bg-white px-2 py-1.5 text-xs font-semibold text-[#52635A] hover:bg-[#F4F7F5]"
                                            >
                                              Cancel
                                            </button>
                                          </>
                                        ) : (
                                          <>
                                            <button
                                              type="button"
                                              onClick={() => startRowEdit(st)}
                                              className="btn-wave inline-flex items-center gap-1 rounded-lg border border-[#DCE4DF] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#111C16] hover:border-[#5C2233] hover:bg-[#FAF2F4]"
                                              title="Edit student name, father name & WhatsApp"
                                            >
                                              <Edit3 className="h-3.5 w-3.5" />
                                              Edit
                                            </button>
                                            {isAbsent && (
                                              <a
                                                href={waHref}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="btn-wave inline-flex items-center gap-1 rounded-lg bg-[#16A34A] px-2.5 py-1.5 text-xs font-bold text-white shadow-xs hover:bg-[#15803D]"
                                              >
                                                <MessageCircle className="h-3.5 w-3.5" />
                                                WhatsApp
                                              </a>
                                            )}
                                          </>
                                        )}
                                      </div>
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    ) : (
                      /* ── RESULTS MANAGEMENT TABLE (1st/2nd Sem for 6th–8th) ── */
                      <div className="overflow-hidden rounded-xl border border-[#DCE4DF] bg-white">
                        <div className="overflow-x-auto">
                          <table className="w-full min-w-[920px] border-collapse text-left text-sm">
                            <thead>
                              <tr className={`border-b border-[#DCE4DF] text-xs font-semibold ${theme.tableHeaderBg} ${theme.tableHeaderText}`}>
                                <th className="px-4 py-3">Roll</th>
                                <th className="px-4 py-3">Student Name</th>
                                <th className="px-4 py-3">Father Name</th>
                                <th className="px-4 py-3">Parent WhatsApp Number</th>
                                {isSem ? (
                                  <>
                                    <th className="px-4 py-3 text-right">1st Sem</th>
                                    <th className="px-4 py-3 text-right">2nd Sem</th>
                                    <th className="px-4 py-3 text-right">Combined</th>
                                  </>
                                ) : (
                                  <>
                                    <th className="px-4 py-3 text-right">Marks</th>
                                    <th className="px-4 py-3 text-right">%</th>
                                    <th className="px-4 py-3 text-center">Grade</th>
                                  </>
                                )}
                                <th className="px-4 py-3 text-center">Status</th>
                                <th className="px-4 py-3 text-right">Actions</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-[#EEF2EF]">
                              {filteredStudents.map((st) => {
                                const br = computeStudentBreakdown(st);
                                return (
                                  <tr key={st.id} className={theme.rowHover}>
                                    <td className="px-4 py-2.5 font-mono text-xs font-bold tabular-nums text-[#52635A]">
                                      {String(st.rollNo).padStart(3, '0')}
                                    </td>
                                    <td className="px-4 py-2.5 font-semibold text-[#111C16]">
                                      {st.name}
                                    </td>
                                    <td className="px-4 py-2.5 text-xs text-[#52635A]">
                                      {st.fatherName || '—'}
                                    </td>
                                    <td className="px-4 py-2.5">
                                      <input
                                        key={`${st.id}-${st.parentWhatsapp}`}
                                        type="text"
                                        defaultValue={formatPhoneDisplay(st.parentWhatsapp) || st.parentWhatsapp}
                                        placeholder="03xx-xxxxxxx"
                                        onBlur={(e) => {
                                          updateStudentRowInfo({
                                            student: st,
                                            name: st.name,
                                            fatherName: st.fatherName,
                                            parentWhatsapp: e.target.value,
                                          });
                                        }}
                                        onKeyDown={(e) => {
                                          if (e.key === 'Enter') {
                                            (e.target as HTMLInputElement).blur();
                                          }
                                        }}
                                        title={`Parent WhatsApp number for ${st.name} (auto-saves)`}
                                        className="h-8 w-36 rounded-lg border border-[#DCE4DF] bg-[#F8FAF9] px-2.5 font-mono text-xs font-semibold text-[#111C16] focus:border-[#0D5C3A] focus:bg-white focus:outline-none"
                                      />
                                    </td>
                                    {isSem ? (
                                      <>
                                        <td className="px-4 py-2.5 text-right font-mono text-xs font-bold text-[#0B4F8C]">
                                          {br.sem1?.percentage.toFixed(1)}%
                                        </td>
                                        <td className="px-4 py-2.5 text-right font-mono text-xs font-bold text-[#0F5E59]">
                                          {br.sem2?.percentage.toFixed(1)}%
                                        </td>
                                        <td className="px-4 py-2.5 text-right font-mono text-xs font-bold text-[#0D5C3A]">
                                          {br.combined.percentage.toFixed(1)}%
                                        </td>
                                      </>
                                    ) : (
                                      <>
                                        <td className="px-4 py-2.5 text-right font-mono text-xs font-semibold tabular-nums">
                                          {br.combined.totalObtained}/{br.combined.totalMarks}
                                        </td>
                                        <td className="px-4 py-2.5 text-right font-mono text-xs font-bold tabular-nums text-[#0D5C3A]">
                                          {br.combined.percentage.toFixed(1)}%
                                        </td>
                                        <td className={`px-4 py-2.5 text-center font-display text-xs font-bold ${br.combined.gradeColor}`}>
                                          {br.combined.grade}
                                        </td>
                                      </>
                                    )}
                                    <td className="px-4 py-2.5 text-center">
                                      <span
                                        className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                                          br.combined.passed
                                            ? 'bg-[#E6F2EC] text-[#0D5C3A]'
                                            : 'bg-[#FDF2F2] text-[#991B1B]'
                                        }`}
                                      >
                                        {br.combined.statusLabel}
                                      </span>
                                    </td>
                                    <td className="px-4 py-2.5 text-right">
                                      <div className="flex items-center justify-end gap-1.5">
                                        <button
                                          type="button"
                                          onClick={() => setPreviewStudent(st)}
                                          className="btn-wave inline-flex items-center gap-1 rounded-lg border border-[#DCE4DF] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#111C16] hover:bg-[#F4F7F5]"
                                        >
                                          <Eye className="h-3.5 w-3.5" />
                                          View
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => openEditResult(st)}
                                          className="btn-wave inline-flex items-center gap-1 rounded-lg bg-[#5C2233] px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-[#441825]"
                                        >
                                          <Edit3 className="h-3.5 w-3.5" />
                                          {isSem ? 'Edit Semesters' : 'Edit Result'}
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => setDeleteTarget(st)}
                                          className="btn-wave inline-flex items-center justify-center rounded-lg border border-[#F1C9C9] bg-[#FDF2F2] p-1.5 text-[#991B1B] hover:bg-[#FEE2E2]"
                                          title="Delete Student"
                                        >
                                          <Trash2 className="h-3.5 w-3.5" />
                                        </button>
                                      </div>
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}

                    {/* BIG BOTTOM WHATSAPP BUTTON */}
                    <div className="sticky bottom-3 z-20 pt-2">
                      {sectionTab === 'results' ? (
                        <button
                          type="button"
                          onClick={() =>
                            setResultsWaTarget({
                              classLevel: selectedClass,
                              section: selectedSection,
                            })
                          }
                          className="btn-wave flex w-full items-center justify-center gap-3 rounded-2xl bg-[#16A34A] px-6 py-4 text-sm font-bold text-white shadow-lg hover:bg-[#15803D] sm:text-base"
                        >
                          <MessageCircle className="h-5 w-5 shrink-0 sm:h-6 sm:w-6" />
                          <span>Send All Students Results Together - 1 Click</span>
                          <ArrowRight className="h-5 w-5 shrink-0" />
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            if (absentStudents.length === 0) {
                              showToast('No students are marked Absent in this section yet.');
                              return;
                            }
                            setShowAbsentAllModal(true);
                          }}
                          className={`btn-wave flex w-full items-center justify-center gap-3 rounded-2xl px-6 py-4 text-sm font-bold shadow-lg sm:text-base ${
                            absentStudents.length > 0
                              ? 'bg-[#16A34A] text-white hover:bg-[#15803D]'
                              : 'border border-[#C8DBD0] bg-white text-[#52635A] hover:bg-[#F8FAF9]'
                          }`}
                        >
                          <MessageCircle className="h-5 w-5 shrink-0 sm:h-6 sm:w-6" />
                          <span>
                            Send Absent Message To All
                            {absentStudents.length > 0
                              ? ` (${absentStudents.length} Absent — Class ${selectedClass} ${selectedSection})`
                              : ' (0 Absent Today)'}
                          </span>
                          <ArrowRight className="h-5 w-5 shrink-0" />
                        </button>
                      )}
                    </div>
                  </>
                )}
              </div>
            );
          })()
        )}
      </main>

      {/* Read-Only Result Card Preview */}
      {previewStudent && (
        <ResultCardModal student={previewStudent} onClose={() => setPreviewStudent(null)} />
      )}

      {/* Absent WhatsApp Broadcast Modal */}
      {showAbsentAllModal && selectedClass && selectedSection && (
        <AbsentWhatsAppModal
          classLevel={selectedClass}
          section={selectedSection}
          dateKey={dateKey}
          absentStudents={absentStudents}
          onClose={() => setShowAbsentAllModal(false)}
        />
      )}

      {/* Unified Personalized Bulk Results Queue Popup (Each student gets ONLY their OWN 1st+2nd Sem Result!) */}
      {resultsWaTarget && (() => {
        const targetStudents = getSectionStudents(
          resultsWaTarget.classLevel,
          resultsWaTarget.section,
        );
        const targetTeacher = getSectionMeta(
          resultsWaTarget.classLevel,
          resultsWaTarget.section,
        ).teacherName;
        const isSem = isSemesterClass(resultsWaTarget.classLevel);
        const queueItems = targetStudents.map((st) => ({
          id: st.id,
          label: `#${String(st.rollNo).padStart(3, '0')} ${st.name}`,
          phone: st.parentWhatsapp,
          message: formatSingleStudentResultWhatsApp({
            student: st,
            teacherName: targetTeacher,
            dateKey,
          }),
        }));
        const fullSummary = formatSectionAllResultsWhatsApp({
          classLevel: resultsWaTarget.classLevel,
          section: resultsWaTarget.section,
          students: targetStudents,
          teacherName: targetTeacher,
          dateKey,
          term: 'combined',
        });
        return (
          <BulkWhatsAppModal
            title="Send All Students Results Together - 1 Click"
            subtitle={`Class ${resultsWaTarget.classLevel} (Section ${resultsWaTarget.section})${isSem ? ' · Each student gets ONLY their own 1st + 2nd Semester Result' : ' · Each student gets ONLY their own Result Card'}`}
            recipientLabel={`Students (${resultsWaTarget.classLevel}-${resultsWaTarget.section})`}
            queueItems={queueItems}
            fallbackCopyMessage={fullSummary}
            onClose={() => setResultsWaTarget(null)}
          />
        );
      })()}

      {/* Edit Section Teacher Name, Subject & Photo Modal */}
      {editingMetaTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1710]/65 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleSaveMeta}
            className="w-full max-w-md overflow-hidden rounded-2xl border border-[#E3CBD2] bg-white shadow-2xl"
          >
            <div className={`h-2 w-full ${TEACHER_ROOM_THEME.topBarClass}`} />
            <div className="flex items-center justify-between border-b border-[#EEF2EF] bg-[#FAF2F4] px-6 py-4">
              <div>
                <h3 className="font-display text-base font-bold text-[#441825]">
                  Class {editingMetaTarget.classLevel} — Section {editingMetaTarget.section} Teacher
                </h3>
                <p className="text-xs text-[#6E4954]">
                  Add or edit Teacher Name, Subject & Picture (syncs to Student View).
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingMetaTarget(null)}
                className="rounded-lg p-1 text-[#6E4954] hover:bg-white/80"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-4 p-6">
              {/* Photo Upload Preview */}
              <div className="flex items-center gap-4">
                {metaPhoto ? (
                  <img
                    src={metaPhoto}
                    alt="Teacher Preview"
                    className="h-20 w-20 rounded-full object-cover ring-2 ring-[#C9A23F]/60"
                  />
                ) : (
                  <div className="flex h-20 w-20 items-center justify-center rounded-full bg-[#FAF2F4] text-[#5C2233] ring-1 ring-[#E3CBD2]">
                    <UserCircle2 className="h-12 w-12" />
                  </div>
                )}
                <div className="space-y-2">
                  <input
                    ref={photoInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoFileChange}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => photoInputRef.current?.click()}
                    className="btn-wave inline-flex items-center gap-1.5 rounded-lg bg-[#5C2233] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#441825]"
                  >
                    <Camera className="h-3.5 w-3.5" />
                    {metaPhoto ? 'Change Picture' : 'Add Teacher Picture'}
                  </button>
                  {metaPhoto && (
                    <button
                      type="button"
                      onClick={() => setMetaPhoto(undefined)}
                      className="block text-xs font-semibold text-[#991B1B] hover:underline"
                    >
                      Remove Picture
                    </button>
                  )}
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#111C16]">
                  Teacher Name
                </label>
                <input
                  type="text"
                  required
                  value={metaTeacherName}
                  onChange={(e) => setMetaTeacherName(e.target.value)}
                  placeholder="e.g. Sir Amjad Ali"
                  className="h-10 w-full rounded-lg border border-[#DCE4DF] px-3 text-sm focus:border-[#5C2233] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#111C16]">
                  Subject Name
                </label>
                <input
                  type="text"
                  required
                  value={metaSubject}
                  onChange={(e) => setMetaSubject(e.target.value)}
                  placeholder="e.g. Mathematics, English, Science"
                  className="h-10 w-full rounded-lg border border-[#DCE4DF] px-3 text-sm focus:border-[#5C2233] focus:outline-none"
                />
              </div>

              {metaError && (
                <div className="rounded-lg border border-[#F1C9C9] bg-[#FDF2F2] px-3 py-2 text-xs text-[#991B1B]">
                  {metaError}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingMetaTarget(null)}
                  className="btn-wave rounded-lg border border-[#DCE4DF] px-4 py-2 text-xs font-semibold text-[#111C16] hover:bg-[#F4F7F5]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn-wave inline-flex items-center gap-1.5 rounded-lg bg-[#0D5C3A] px-5 py-2 text-xs font-bold text-white hover:bg-[#09432A]"
                >
                  <Save className="h-3.5 w-3.5" />
                  Save Teacher Info
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* Add / Edit Student Result Modal (with 1st & 2nd Semester tabs for 6th–8th) */}
      {editingStudent && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1710]/65 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleSaveStudentForm}
            className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[#E3CBD2] bg-white shadow-2xl"
          >
            <div className={`h-2 w-full ${TEACHER_ROOM_THEME.topBarClass}`} />
            <div className="flex items-center justify-between border-b border-[#EEF2EF] bg-[#FAF2F4] px-6 py-4">
              <div>
                <h3 className="font-display text-lg font-bold text-[#441825]">
                  {isAddingNew
                    ? `Add Student — Class ${editingStudent.classLevel} (${editingStudent.section})`
                    : `Edit Result — ${editingStudent.name} (Roll #${editingStudent.rollNo})`}
                </h3>
                <p className="text-xs text-[#6E4954]">
                  {editingIsSem
                    ? 'Edit 1st Semester and 2nd Semester marks — auto-syncs to Student View Card.'
                    : 'Changes save instantly and automatically update the Student View Card.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingStudent(null)}
                className="rounded-lg p-1.5 text-[#6E4954] hover:bg-white/80"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="portal-scroll flex-1 space-y-5 overflow-y-auto p-6">
              {/* Student Details */}
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#111C16]">
                    Student Name
                  </label>
                  <input
                    type="text"
                    required
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    className="h-10 w-full rounded-lg border border-[#DCE4DF] px-3 text-sm focus:border-[#5C2233] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#111C16]">
                    Father Name
                  </label>
                  <input
                    type="text"
                    value={formFather}
                    onChange={(e) => setFormFather(e.target.value)}
                    className="h-10 w-full rounded-lg border border-[#DCE4DF] px-3 text-sm focus:border-[#5C2233] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#111C16]">
                    Parent WhatsApp Number
                  </label>
                  <input
                    type="text"
                    value={formWhatsapp}
                    onChange={(e) => setFormWhatsapp(e.target.value)}
                    placeholder="e.g. 03492827867"
                    className="h-10 w-full rounded-lg border border-[#DCE4DF] px-3 font-mono text-sm focus:border-[#5C2233] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#111C16]">
                    Roll Number
                  </label>
                  <input
                    type="number"
                    min={1}
                    disabled={!isAddingNew}
                    value={formRollNo}
                    onChange={(e) => setFormRollNo(e.target.value)}
                    className="h-10 w-full rounded-lg border border-[#DCE4DF] px-3 font-mono text-sm disabled:bg-[#F4F7F5] focus:border-[#5C2233] focus:outline-none"
                  />
                </div>
              </div>

              {/* 1st / 2nd Semester Switcher ONLY for 6th, 7th, 8th */}
              {editingIsSem && (
                <div className="flex items-center gap-2 rounded-xl border border-[#DCE4DF] bg-[#F8FAF9] p-1.5">
                  <button
                    type="button"
                    onClick={() => setModalSemTab('sem1')}
                    className={`btn-wave flex-1 rounded-lg px-4 py-2 text-xs font-bold ${
                      modalSemTab === 'sem1'
                        ? 'bg-[#0B4F8C] text-white'
                        : 'text-[#52635A] hover:bg-white'
                    }`}
                  >
                    1st Semester Marks ({liveFormSem1.percentage.toFixed(1)}%)
                  </button>
                  <button
                    type="button"
                    onClick={() => setModalSemTab('sem2')}
                    className={`btn-wave flex-1 rounded-lg px-4 py-2 text-xs font-bold ${
                      modalSemTab === 'sem2'
                        ? 'bg-[#0F5E59] text-white'
                        : 'text-[#52635A] hover:bg-white'
                    }`}
                  >
                    2nd Semester Marks ({liveFormSem2.percentage.toFixed(1)}%)
                  </button>
                </div>
              )}

              {/* Subject Marks Editor */}
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wide text-[#441825]">
                    {editingIsSem
                      ? modalSemTab === 'sem1'
                        ? '1st Semester Subject Marks'
                        : '2nd Semester Subject Marks'
                      : 'Subject Marks'}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setActiveSubjectRows((prev) => [
                        ...prev,
                        { id: createId(editingIsSem ? modalSemTab : 'sub'), name: '', obtained: 0, total: 100 },
                      ])
                    }
                    className="btn-wave inline-flex items-center gap-1 rounded-md border border-[#E3CBD2] bg-[#FAF2F4] px-2.5 py-1 text-xs font-semibold text-[#441825] hover:bg-[#F2E1E6]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add Subject
                  </button>
                </div>

                <div className="mb-1.5 grid grid-cols-12 gap-2 px-1 text-[11px] font-semibold uppercase tracking-wide text-[#52635A]">
                  <div className="col-span-6">Subject Name</div>
                  <div className="col-span-3 text-center">Obtained</div>
                  <div className="col-span-2 text-center">Total</div>
                  <div className="col-span-1" />
                </div>

                <div className="space-y-2">
                  {activeSubjectRows.map((sub, idx) => (
                    <div key={sub.id} className="grid grid-cols-12 items-center gap-2">
                      <input
                        type="text"
                        value={sub.name}
                        onChange={(e) =>
                          setActiveSubjectRows((prev) =>
                            prev.map((s, i) => (i === idx ? { ...s, name: e.target.value } : s)),
                          )
                        }
                        placeholder="Subject name"
                        className="col-span-6 h-9 rounded-lg border border-[#DCE4DF] px-2.5 text-sm focus:border-[#5C2233] focus:outline-none"
                      />
                      <input
                        type="number"
                        min={0}
                        max={sub.total || 100}
                        value={sub.obtained}
                        onFocus={(e) => e.target.select()}
                        onChange={(e) =>
                          setActiveSubjectRows((prev) =>
                            prev.map((s, i) =>
                              i === idx
                                ? { ...s, obtained: e.target.value === '' ? 0 : Number(e.target.value) }
                                : s,
                            ),
                          )
                        }
                        className="col-span-3 h-9 rounded-lg border border-[#DCE4DF] px-2 text-center font-mono text-sm font-semibold tabular-nums focus:border-[#5C2233] focus:outline-none"
                      />
                      <input
                        type="number"
                        min={1}
                        value={sub.total}
                        onFocus={(e) => e.target.select()}
                        onChange={(e) =>
                          setActiveSubjectRows((prev) =>
                            prev.map((s, i) =>
                              i === idx
                                ? { ...s, total: e.target.value === '' ? 100 : Number(e.target.value) }
                                : s,
                            ),
                          )
                        }
                        className="col-span-2 h-9 rounded-lg border border-[#DCE4DF] px-2 text-center font-mono text-sm tabular-nums focus:border-[#5C2233] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setActiveSubjectRows((prev) => prev.filter((_, i) => i !== idx))
                        }
                        className="col-span-1 flex h-9 items-center justify-center rounded-lg text-[#991B1B] hover:bg-[#FDF2F2]"
                        title="Remove subject"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Live Summary Strip */}
              <div className="grid grid-cols-2 gap-3 rounded-xl border border-[#DCE4DF] bg-[#F8FAF9] p-3.5 sm:grid-cols-4">
                <div className="text-center">
                  <div className="text-[11px] font-medium text-[#52635A]">
                    {editingIsSem ? 'Grand Total' : 'Total'}
                  </div>
                  <div className="font-mono text-base font-bold tabular-nums text-[#111C16]">
                    {liveFormCombined.totalObtained}/{liveFormCombined.totalMarks}
                  </div>
                </div>
                <div className="text-center">
                  <div className="text-[11px] font-medium text-[#52635A]">Percentage</div>
                  <div className="font-mono text-base font-bold tabular-nums text-[#0D5C3A]">
                    {liveFormCombined.percentage.toFixed(1)}%
                  </div>
                </div>
                <div className="text-center">
                  <div className="text-[11px] font-medium text-[#52635A]">Grade</div>
                  <div className={`font-display text-base font-bold ${liveFormCombined.gradeColor}`}>
                    {liveFormCombined.grade}
                  </div>
                </div>
                <div className="text-center">
                  <div className="text-[11px] font-medium text-[#52635A]">Status</div>
                  <div
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold ${
                      liveFormCombined.passed
                        ? 'bg-[#E6F2EC] text-[#0D5C3A]'
                        : 'bg-[#FDF2F2] text-[#991B1B]'
                    }`}
                  >
                    {liveFormCombined.passed ? (
                      <CheckCircle2 className="h-3.5 w-3.5" />
                    ) : (
                      <XCircle className="h-3.5 w-3.5" />
                    )}
                    {liveFormCombined.statusLabel}
                  </div>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#111C16]">
                  Teacher Remarks
                </label>
                <input
                  type="text"
                  value={formRemarks}
                  onChange={(e) => setFormRemarks(e.target.value)}
                  placeholder="e.g. Excellent performance. Keep it up!"
                  className="h-10 w-full rounded-lg border border-[#DCE4DF] px-3 text-sm focus:border-[#5C2233] focus:outline-none"
                />
              </div>

              {formError && (
                <div className="rounded-lg border border-[#F1C9C9] bg-[#FDF2F2] px-3.5 py-2.5 text-xs font-medium text-[#991B1B]">
                  {formError}
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-[#EEF2EF] bg-[#FAFCFB] px-6 py-4">
              <button
                type="button"
                onClick={() => setEditingStudent(null)}
                className="btn-wave rounded-lg border border-[#DCE4DF] bg-white px-4 py-2 text-xs font-semibold text-[#111C16] hover:bg-[#F4F7F5]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn-wave inline-flex items-center gap-1.5 rounded-lg bg-[#5C2233] px-5 py-2 text-xs font-bold text-white hover:bg-[#441825]"
              >
                <Save className="h-4 w-4" />
                {isAddingNew ? 'Add Student' : 'Save & Sync Result'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1710]/65 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm overflow-hidden rounded-2xl border border-[#F1C9C9] bg-white shadow-2xl">
            <div className="p-6">
              <h3 className="font-display text-lg font-bold text-[#991B1B]">Delete Student?</h3>
              <p className="mt-2 text-sm text-[#52635A]">
                Are you sure you want to remove{' '}
                <strong className="text-[#111C16]">{deleteTarget.name}</strong> (Roll #
                {deleteTarget.rollNo}) from Class {deleteTarget.classLevel} — Section{' '}
                {deleteTarget.section}?
              </p>
              <div className="mt-5 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setDeleteTarget(null)}
                  className="btn-wave rounded-lg border border-[#DCE4DF] px-4 py-2 text-xs font-semibold text-[#111C16] hover:bg-[#F4F7F5]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmDelete}
                  className="btn-wave rounded-lg bg-[#DC2626] px-4 py-2 text-xs font-bold text-white hover:bg-[#B91C1C]"
                >
                  Delete
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Change Teacher Password Modal */}
      {showPwModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1710]/65 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleChangePassword}
            className="w-full max-w-md overflow-hidden rounded-2xl border border-[#E3CBD2] bg-white shadow-2xl"
          >
            <div className={`h-2 w-full ${TEACHER_ROOM_THEME.topBarClass}`} />
            <div className="flex items-center justify-between border-b border-[#EEF2EF] bg-[#FAF2F4] px-6 py-4">
              <div className="flex items-center gap-2">
                <KeyRound className="h-4 w-4 text-[#5C2233]" />
                <h3 className="font-display text-base font-bold text-[#441825]">
                  Change Teacher Room Password
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowPwModal(false)}
                className="rounded-lg p-1 text-[#6E4954] hover:bg-white/80"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-4 p-6">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#111C16]">
                  Old Password
                </label>
                <input
                  type={showPwText ? 'text' : 'password'}
                  required
                  value={oldPw}
                  onChange={(e) => setOldPw(e.target.value)}
                  placeholder="Enter old password"
                  className="h-10 w-full rounded-lg border border-[#DCE4DF] px-3 font-mono text-sm focus:border-[#5C2233] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#111C16]">
                  New Password
                </label>
                <input
                  type={showPwText ? 'text' : 'password'}
                  required
                  value={newPw}
                  onChange={(e) => setNewPw(e.target.value)}
                  placeholder="Minimum 4 characters"
                  className="h-10 w-full rounded-lg border border-[#DCE4DF] px-3 font-mono text-sm focus:border-[#5C2233] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#111C16]">
                  Confirm New Password
                </label>
                <input
                  type={showPwText ? 'text' : 'password'}
                  required
                  value={confirmPw}
                  onChange={(e) => setConfirmPw(e.target.value)}
                  placeholder="Re-enter new password"
                  className="h-10 w-full rounded-lg border border-[#DCE4DF] px-3 font-mono text-sm focus:border-[#5C2233] focus:outline-none"
                />
              </div>

              <button
                type="button"
                onClick={() => setShowPwText((p) => !p)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#52635A] hover:text-[#111C16]"
              >
                {showPwText ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                {showPwText ? 'Hide passwords' : 'Show passwords'}
              </button>

              {pwError && (
                <div className="rounded-lg border border-[#F1C9C9] bg-[#FDF2F2] px-3.5 py-2.5 text-xs font-medium text-[#991B1B]">
                  {pwError}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowPwModal(false)}
                  className="btn-wave rounded-lg border border-[#DCE4DF] px-4 py-2 text-xs font-semibold text-[#111C16] hover:bg-[#F4F7F5]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn-wave inline-flex items-center gap-1.5 rounded-lg bg-[#5C2233] px-4 py-2 text-xs font-bold text-white hover:bg-[#441825]"
                >
                  <Save className="h-3.5 w-3.5" />
                  Save New Password
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
