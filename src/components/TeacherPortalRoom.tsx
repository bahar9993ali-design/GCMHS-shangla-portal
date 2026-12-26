import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Camera,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  Edit3,
  Eye,
  EyeOff,
  FileSpreadsheet,
  KeyRound,
  LogOut,
  Mail,
  Menu,
  MessageCircle,
  Phone,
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
  DEFAULT_TEN_SUBJECTS,
  addSectionToClass,
  addStudentToSection,
  buildWhatsAppSendUrl,
  buildWhatsAppShareUrl,
  changeTeacherPassword,
  compressImageToDataUrl,
  computeResultSummary,
  computeSectionPositions,
  computeStudentBreakdown,
  createId,
  deleteStudentFromSection,
  formatClassAttendanceGroupShare,
  formatClassResultsGroupShare,
  formatFullClassGroupResultParts,
  formatIndividualAbsentLetterWhatsApp,
  formatReadableDatePK,
  formatSubjectWiseResultShare,
  getSectionAttendanceMap,
  getSectionAttendanceStats,
  getSectionMeta,
  getSectionStudents,
  getSectionsForClass,
  getTeacherSenderPhone,
  getTodayDateKey,
  getTotalSchoolStudents,
  isSemesterClass,
  markSectionAllAbsent,
  markSectionAllPresent,
  saveSectionMeta,
  saveStudentResult,
  saveTeacherSenderPhone,
  setStudentAttendance,
  subscribeSchoolPortal,
  updateStudentRowInfo,
  type PortalStudentRecord,
  type SubjectMark,
} from '../utils/schoolPortalStore';
import { normalizeDigits } from '../utils/whatsapp';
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

function ensureTenSubjects(rows: SubjectMark[], prefix: string): SubjectMark[] {
  const result: SubjectMark[] = [];
  for (let i = 0; i < 10; i++) {
    const existing = rows[i];
    if (existing) {
      const obtained = Number.isFinite(existing.obtained)
        ? Math.max(0, Math.min(100, existing.obtained))
        : 0;
      result.push({
        id: existing.id || `${prefix}-${i + 1}`,
        name: existing.name?.trim() ? existing.name : DEFAULT_TEN_SUBJECTS[i],
        obtained,
        total: 100,
      });
    } else {
      result.push({
        id: `${prefix}-${i + 1}`,
        name: DEFAULT_TEN_SUBJECTS[i],
        obtained: 0,
        total: 100,
      });
    }
  }
  if (rows.length > 10) {
    for (let i = 10; i < rows.length; i++) {
      const extra = rows[i];
      const obtained = Number.isFinite(extra.obtained)
        ? Math.max(0, Math.min(100, extra.obtained))
        : 0;
      result.push({
        id: extra.id || `${prefix}-${i + 1}`,
        name: extra.name || `Subject ${i + 1}`,
        obtained,
        total: 100,
      });
    }
  }
  return result;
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

  // Teacher's "Mera Number" / "Bhejne Wala Number" (Sender)
  const [senderPhone, setSenderPhone] = useState<string>(getTeacherSenderPhone);
  const [senderPhoneInput, setSenderPhoneInput] = useState<string>(getTeacherSenderPhone);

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
  const [showGroupResultModal, setShowGroupResultModal] = useState(false);
  const [copiedGroupPartIdx, setCopiedGroupPartIdx] = useState<number | null>(null);

  // Edit Section Teacher Header Modal (Name, Subject, WhatsApp Number, Photo)
  const [editingMetaTarget, setEditingMetaTarget] = useState<{
    classLevel: ClassLevel;
    section: SectionLetter;
  } | null>(null);
  const [metaTeacherName, setMetaTeacherName] = useState('');
  const [metaSubject, setMetaSubject] = useState('');
  const [metaTeacherPhone, setMetaTeacherPhone] = useState('');
  const [metaPhoto, setMetaPhoto] = useState<string | undefined>(undefined);
  const [metaError, setMetaError] = useState('');
  const photoInputRef = useRef<HTMLInputElement | null>(null);

  // Add Section Modal State
  const [addSectionTarget, setAddSectionTarget] = useState<ClassLevel | null>(null);
  const [newSecName, setNewSecName] = useState('');
  const [newSecTeacher, setNewSecTeacher] = useState('');
  const [newSecSubject, setNewSecSubject] = useState('');
  const [newSecPhone, setNewSecPhone] = useState('');
  const [newSecError, setNewSecError] = useState('');

  // Per-class sender role toggle: Teacher vs Principal ("Sent by Principal")
  const [sendAsPrincipal, setSendAsPrincipal] = useState(false);

  // Selection states (Attendance & Results)
  const [selectedAttIds, setSelectedAttIds] = useState<string[]>([]);
  const [selectedResultIds, setSelectedResultIds] = useState<string[]>([]);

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
      const latestSender = getTeacherSenderPhone();
      setSenderPhone(latestSender);
      setSenderPhoneInput(latestSender);
    });
  }, []);

  const handleSaveSenderPhone = (raw?: string) => {
    const value = raw !== undefined ? raw : senderPhoneInput;
    const saved = saveTeacherSenderPhone(value);
    setSenderPhone(saved);
    setSenderPhoneInput(saved);
    if (saved) {
      showToast(`Bhejne Wala Number (Sender) save ho gaya: ${saved}`);
    } else {
      showToast('Bhejne Wala Number clear kar diya gaya.');
    }
  };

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

  const totalSectionsCount = useMemo(() => {
    void dataVersion;
    return CLASS_LEVELS.reduce((sum, cls) => sum + getSectionsForClass(cls).length, 0);
  }, [dataVersion]);

  const schoolTodayStats = useMemo(() => {
    void dataVersion;
    let present = 0;
    let absent = 0;
    for (const cls of CLASS_LEVELS) {
      for (const sec of getSectionsForClass(cls)) {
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

  const sectionPositions = useMemo(
    () => computeSectionPositions(sectionStudents),
    [sectionStudents],
  );

  // Keep selections initialized to all students when switching class/section
  useEffect(() => {
    if (selectedClass && selectedSection) {
      const ids = getSectionStudents(selectedClass, selectedSection).map((s) => s.id);
      setSelectedAttIds(ids);
      setSelectedResultIds(ids);
    }
  }, [selectedClass, selectedSection]);

  const selectedAttSet = useMemo(() => new Set(selectedAttIds), [selectedAttIds]);
  const selectedResultSet = useMemo(() => new Set(selectedResultIds), [selectedResultIds]);

  const allAttVisibleSelected =
    filteredStudents.length > 0 && filteredStudents.every((st) => selectedAttSet.has(st.id));
  const allResultVisibleSelected =
    filteredStudents.length > 0 && filteredStudents.every((st) => selectedResultSet.has(st.id));

  const allMarkedPresent =
    sectionStudents.length > 0 && sectionStats.present === sectionStudents.length;
  const allMarkedAbsent =
    sectionStudents.length > 0 && sectionStats.absent === sectionStudents.length;

  const selectedAttStudents = useMemo(
    () => sectionStudents.filter((st) => selectedAttSet.has(st.id)),
    [sectionStudents, selectedAttSet],
  );
  const selectedResultStudents = useMemo(
    () => sectionStudents.filter((st) => selectedResultSet.has(st.id)),
    [sectionStudents, selectedResultSet],
  );

  const toggleSelectAllAtt = () => {
    if (allAttVisibleSelected) {
      const visibleIds = new Set(filteredStudents.map((s) => s.id));
      setSelectedAttIds((prev) => prev.filter((id) => !visibleIds.has(id)));
    } else {
      setSelectedAttIds((prev) => Array.from(new Set([...prev, ...filteredStudents.map((s) => s.id)])));
    }
  };

  const toggleSelectAllPresent = () => {
    if (!selectedClass || !selectedSection) return;
    markSectionAllPresent(dateKey, selectedClass, selectedSection);
    setSelectedAttIds(sectionStudents.map((s) => s.id));
    showToast(`All ${sectionStudents.length} students marked Present & selected for WhatsApp.`);
  };

  const toggleSelectAllAbsent = () => {
    if (!selectedClass || !selectedSection) return;
    markSectionAllAbsent(dateKey, selectedClass, selectedSection);
    setSelectedAttIds(sectionStudents.map((s) => s.id));
    showToast(`All ${sectionStudents.length} students marked Absent & selected for WhatsApp.`);
  };

  const toggleAttStudent = (id: string) => {
    setSelectedAttIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const toggleSelectAllResults = () => {
    if (allResultVisibleSelected) {
      const visibleIds = new Set(filteredStudents.map((s) => s.id));
      setSelectedResultIds((prev) => prev.filter((id) => !visibleIds.has(id)));
    } else {
      setSelectedResultIds((prev) =>
        Array.from(new Set([...prev, ...filteredStudents.map((s) => s.id)])),
      );
    }
  };

  const toggleResultStudent = (id: string) => {
    setSelectedResultIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const editingIsSem = editingStudent ? isSemesterClass(editingStudent.classLevel) : false;

  const liveFormSem1 = useMemo(() => computeResultSummary(formSem1), [formSem1]);
  const liveFormSem2 = useMemo(() => computeResultSummary(formSem2), [formSem2]);
  const liveFormCombined = useMemo(
    () => computeResultSummary(editingIsSem ? [...formSem1, ...formSem2] : formSubjects),
    [editingIsSem, formSem1, formSem2, formSubjects],
  );
  const liveActiveSummary = useMemo(
    () =>
      computeResultSummary(
        editingIsSem ? (modalSemTab === 'sem1' ? formSem1 : formSem2) : formSubjects,
      ),
    [editingIsSem, modalSemTab, formSem1, formSem2, formSubjects],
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
    setMetaTeacherPhone(meta.teacherPhone || '');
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
      teacherPhone: metaTeacherPhone,
      photoDataUrl: metaPhoto,
    });
    showToast(
      `Saved teacher info & number for Class ${editingMetaTarget.classLevel} — Section ${editingMetaTarget.section}.`,
    );
    setEditingMetaTarget(null);
  };

  const openAddSectionModal = (classLevel: ClassLevel) => {
    setAddSectionTarget(classLevel);
    setNewSecName('');
    setNewSecTeacher('');
    setNewSecSubject('');
    setNewSecPhone('');
    setNewSecError('');
  };

  const handleAddSection = (e: React.FormEvent) => {
    e.preventDefault();
    if (!addSectionTarget) return;
    const res = addSectionToClass({
      classLevel: addSectionTarget,
      sectionName: newSecName,
      teacherName: newSecTeacher,
      subject: newSecSubject,
      teacherPhone: newSecPhone,
    });
    if (!res.ok || !res.section) {
      setNewSecError(res.error || 'Could not add section.');
      return;
    }
    const createdClass = addSectionTarget;
    const createdSec = res.section;
    setAddSectionTarget(null);
    setDataVersion((v) => v + 1);
    showToast(`Added Section ${createdSec} to Class ${createdClass}.`);
    openSection(createdClass, createdSec, 'attendance');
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
      const s1 = ensureTenSubjects(st.semester1 || st.subjects, 's1');
      const s2 = ensureTenSubjects(st.semester2 || st.subjects, 's2');
      setFormSem1(s1);
      setFormSem2(s2);
      setFormSubjects(s1);
    } else {
      setFormSubjects(ensureTenSubjects(st.subjects, 'sub'));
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
    if (isSemesterClass(selectedClass)) {
      setFormSem1(ensureTenSubjects([], 's1'));
      setFormSem2(ensureTenSubjects([], 's2'));
      setFormSubjects([]);
    } else {
      setFormSubjects(ensureTenSubjects([], 'sub'));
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
        {/* Top "Mera Number" / "Bhejne Wala Number" (Sender) Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E3CBD2] bg-white px-4 py-3 shadow-2xs">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#FAF2F4] text-[#5C2233]">
              <Phone className="h-4 w-4" />
            </span>
            <label
              htmlFor="teacher-sender-phone"
              className="text-xs font-bold text-[#441825] sm:text-sm"
            >
              Principal Number:
            </label>
            <input
              id="teacher-sender-phone"
              type="text"
              value={senderPhoneInput}
              onChange={(e) => setSenderPhoneInput(e.target.value)}
              onBlur={() => {
                if (normalizeDigits(senderPhoneInput) !== senderPhone) {
                  handleSaveSenderPhone(senderPhoneInput);
                }
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleSaveSenderPhone(senderPhoneInput);
                }
              }}
              placeholder="0300-XXXXXXX"
              className="h-9 w-44 rounded-lg border border-[#DCE4DF] bg-[#F8FAF9] px-3 font-mono text-xs font-bold text-[#111C16] focus:border-[#5C2233] focus:bg-white focus:outline-none sm:text-sm"
            />
            <button
              type="button"
              onClick={() => handleSaveSenderPhone(senderPhoneInput)}
              className="btn-wave inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#5C2233] px-3.5 text-xs font-bold text-white hover:bg-[#441825]"
            >
              <Save className="h-3.5 w-3.5" />
              Save
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold">
            {senderPhone ? (
              <span className="rounded-full bg-[#ECFDF3] px-2.5 py-1 font-mono font-bold text-[#166534] ring-1 ring-[#C0DFCE]">
                Principal: {senderPhone}
              </span>
            ) : (
              <span className="rounded-full bg-[#FDF8E8] px-2.5 py-1 font-semibold text-[#8F6B13] ring-1 ring-[#F5E0A3]">
                Har class ka apna Teacher Number alag hai
              </span>
            )}
            <span className="text-[#52635A]">
              Classes use apna Teacher Number
            </span>
          </div>
        </div>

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
                  Edit 1st & 2nd Semester marks (6th–8th), 9th–10th results, sections, teacher details & attendance — share directly to Class WhatsApp Group.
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
                <div className="mt-1 text-xs text-[#52635A]">{totalSectionsCount} Sections across 5 Classes</div>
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
                <div className="mt-1 text-xs text-[#991B1B]/80">Ready to share to Class WhatsApp Groups</div>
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
                        <div className="flex flex-wrap items-center gap-2">
                          <span className={`font-mono text-xs font-semibold ${theme.titleText}`}>
                            {getSectionsForClass(level).length} Sections ({getSectionsForClass(level).join(', ')})
                          </span>
                          <button
                            type="button"
                            onClick={() => openAddSectionModal(level)}
                            className="btn-wave inline-flex items-center gap-1 rounded-lg bg-[#5C2233] px-3 py-1.5 text-[11px] font-bold text-white hover:bg-[#441825]"
                          >
                            <Plus className="h-3.5 w-3.5" />
                            Add Section
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="grid gap-4 md:grid-cols-3">
                      {getSectionsForClass(level).map((sec) => {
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
                                  <div className="mt-1 truncate text-xs font-bold text-[#111C16]">
                                    Teacher: {meta.teacherName}
                                  </div>
                                  <div className="truncate text-[11px] text-[#52635A]">
                                    Subject: {meta.subject}
                                  </div>
                                  <div className="truncate font-mono text-[11px] font-semibold text-[#083A68]">
                                    WhatsApp: {meta.teacherPhone ? normalizeDigits(meta.teacherPhone) : 'Not set'}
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
                                  title="Edit Teacher Name, Subject, Number & Photo"
                                >
                                  <Camera className="h-3.5 w-3.5" />
                                  Edit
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
                              <a
                                href={buildWhatsAppShareUrl(
                                  formatClassResultsGroupShare({
                                    classLevel: level,
                                    section: sec,
                                    teacherName: meta.teacherName,
                                    teacherPhone: meta.teacherPhone,
                                    dateKey,
                                    students: getSectionStudents(level, sec),
                                    positions: computeSectionPositions(getSectionStudents(level, sec)),
                                    sentByPrincipal: sendAsPrincipal,
                                  }),
                                )}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={() =>
                                  showToast(`Opening WhatsApp with Class ${level}-${sec} full result sheet!`)
                                }
                                className="btn-wave flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#16A34A] px-3 py-1.5 text-[11px] font-bold text-white hover:bg-[#15803D]"
                              >
                                <MessageCircle className="h-3.5 w-3.5" />
                                Share to WhatsApp
                              </a>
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
                          <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                            <span className="font-bold text-[#111C16]">
                              Teacher: {sectionMeta?.teacherName || 'Class Teacher'}
                            </span>
                            <span className="font-medium text-[#52635A]">
                              · Subject: {sectionMeta?.subject || 'General'}
                            </span>
                            <span className="font-mono font-semibold text-[#083A68]">
                              · WhatsApp: {sectionMeta?.teacherPhone ? normalizeDigits(sectionMeta.teacherPhone) : 'Not set'}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => openEditMetaModal(selectedClass, selectedSection)}
                            className="btn-wave mt-1 inline-flex items-center gap-1 rounded-md border border-[#E3CBD2] bg-[#FAF2F4] px-2 py-0.5 text-[11px] font-semibold text-[#441825] hover:bg-[#F2E1E6]"
                          >
                            <Camera className="h-3 w-3" />
                            Edit Teacher / Subject / Number / Photo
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

                      <div className="flex flex-wrap items-center gap-1 rounded-lg border border-[#DCE4DF] bg-white p-1">
                        {getSectionsForClass(selectedClass).map((sec) => (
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
                        <button
                          type="button"
                          onClick={() => openAddSectionModal(selectedClass)}
                          className="btn-wave inline-flex items-center gap-1 rounded-md bg-[#FAF2F4] px-2.5 py-1 text-xs font-bold text-[#5C2233] hover:bg-[#F2E1E6]"
                          title="Add new section"
                        >
                          <Plus className="h-3 w-3" />
                          Section
                        </button>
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
                      <div className="flex flex-wrap items-center gap-2">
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

                    {sectionTab === 'results' && (
                      <div className="flex flex-wrap items-center gap-2">
                        <a
                          href={buildWhatsAppShareUrl(
                            formatClassResultsGroupShare({
                              classLevel: selectedClass,
                              section: selectedSection,
                              teacherName: sectionMeta?.teacherName,
                              teacherPhone: sectionMeta?.teacherPhone,
                              dateKey,
                              students:
                                selectedResultStudents.length > 0
                                  ? selectedResultStudents
                                  : sectionStudents,
                              positions: sectionPositions,
                              sentByPrincipal: sendAsPrincipal,
                            }),
                          )}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() =>
                            showToast(
                              `Opening WhatsApp — select Class ${selectedClass}-${selectedSection} Group!`,
                            )
                          }
                          className="btn-wave inline-flex items-center gap-1.5 rounded-lg bg-[#16A34A] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#15803D]"
                        >
                          <MessageCircle className="h-3.5 w-3.5" />
                          Share to WhatsApp ({selectedResultStudents.length})
                        </a>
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
                  {/* Per-Class Teacher Ka Naam & Teacher Ka Mobile Number (Separate for every class!) */}
                  <div className="flex flex-wrap items-end justify-between gap-3 border-t border-[#EEF2EF] bg-[#FAFCFB] px-5 py-3">
                    <div className="flex flex-wrap items-end gap-3">
                      <div>
                        <label className="mb-1 block text-[11px] font-bold text-[#441825]">
                          Teacher Ka Naam
                        </label>
                        <input
                          key={`${selectedClass}-${selectedSection}-tname-${sectionMeta?.teacherName || ''}`}
                          type="text"
                          defaultValue={sectionMeta?.teacherName || ''}
                          placeholder="e.g. Sir Amjad Ali"
                          onBlur={(e) => {
                            const val = e.target.value.trim();
                            if (val && val !== (sectionMeta?.teacherName || '')) {
                              saveSectionMeta(selectedClass, selectedSection, {
                                teacherName: val,
                                subject: sectionMeta?.subject || 'General Subjects',
                                teacherPhone: sectionMeta?.teacherPhone || '',
                                photoDataUrl: sectionMeta?.photoDataUrl,
                              });
                              showToast(`Class ${selectedClass}-${selectedSection} Teacher Ka Naam save ho gaya.`);
                            }
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
                          }}
                          className="h-9 w-48 rounded-lg border border-[#DCE4DF] bg-white px-3 text-xs font-bold text-[#111C16] focus:border-[#5C2233] focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className="mb-1 block text-[11px] font-bold text-[#441825]">
                          Subject
                        </label>
                        <input
                          key={`${selectedClass}-${selectedSection}-tsub-${sectionMeta?.subject || ''}`}
                          type="text"
                          defaultValue={sectionMeta?.subject || ''}
                          placeholder="e.g. Mathematics"
                          onBlur={(e) => {
                            const val = e.target.value.trim();
                            if (val && val !== (sectionMeta?.subject || '')) {
                              saveSectionMeta(selectedClass, selectedSection, {
                                teacherName: sectionMeta?.teacherName || 'Class Teacher',
                                subject: val,
                                teacherPhone: sectionMeta?.teacherPhone || '',
                                photoDataUrl: sectionMeta?.photoDataUrl,
                              });
                              showToast(`Class ${selectedClass}-${selectedSection} Subject save ho gaya.`);
                            }
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
                          }}
                          className="h-9 w-40 rounded-lg border border-[#DCE4DF] bg-white px-3 text-xs font-bold text-[#111C16] focus:border-[#5C2233] focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className="mb-1 block text-[11px] font-bold text-[#441825]">
                          WhatsApp Number
                        </label>
                        <input
                          key={`${selectedClass}-${selectedSection}-tphone-${sectionMeta?.teacherPhone || ''}`}
                          type="text"
                          defaultValue={normalizeDigits(sectionMeta?.teacherPhone || '')}
                          placeholder="0300-XXXXXXX"
                          onBlur={(e) => {
                            const clean = normalizeDigits(e.target.value);
                            if (clean !== normalizeDigits(sectionMeta?.teacherPhone || '')) {
                              saveSectionMeta(selectedClass, selectedSection, {
                                teacherName: sectionMeta?.teacherName || 'Class Teacher',
                                subject: sectionMeta?.subject || 'General Subjects',
                                teacherPhone: clean,
                                photoDataUrl: sectionMeta?.photoDataUrl,
                              });
                              showToast(
                                clean
                                  ? `Class ${selectedClass}-${selectedSection} Teacher Number save ho gaya: ${clean}`
                                  : `Class ${selectedClass}-${selectedSection} Teacher Number clear kar diya.`,
                              );
                            }
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
                          }}
                          className="h-9 w-44 rounded-lg border border-[#DCE4DF] bg-white px-3 font-mono text-xs font-bold text-[#111C16] focus:border-[#5C2233] focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[11px] font-bold text-[#52635A]">Send As:</span>
                      <div className="inline-flex rounded-lg border border-[#DCE4DF] bg-white p-0.5 text-[11px] font-bold">
                        <button
                          type="button"
                          onClick={() => setSendAsPrincipal(false)}
                          className={`btn-wave rounded-md px-2.5 py-1 ${
                            !sendAsPrincipal ? 'bg-[#0D5C3A] text-white' : 'text-[#52635A] hover:bg-[#F4F7F5]'
                          }`}
                        >
                          Teacher
                        </button>
                        <button
                          type="button"
                          onClick={() => setSendAsPrincipal(true)}
                          className={`btn-wave rounded-md px-2.5 py-1 ${
                            sendAsPrincipal ? 'bg-[#5C2233] text-white' : 'text-[#52635A] hover:bg-[#FAF2F4]'
                          }`}
                        >
                          Principal
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                {sectionTab === 'class-letter' ? (
                  <OfficialLetterPanel
                    mode="class-section"
                    dateKey={dateKey}
                    classLevel={selectedClass}
                    section={selectedSection}
                    teacherName={sectionMeta?.teacherName}
                    teacherPhone={sectionMeta?.teacherPhone}
                    subject={sectionMeta?.subject}
                    sentByPrincipal={sendAsPrincipal}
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
                      <div className="space-y-2.5">
                        {/* Top Select All Strip: Present / Absent / All Students */}
                        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#C0DFCE] bg-[#F0FDF4] px-4 py-2.5">
                          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-bold">
                            <label className="flex cursor-pointer items-center gap-1.5 text-[#0D5C3A]">
                              <input
                                type="checkbox"
                                checked={allMarkedPresent}
                                onChange={toggleSelectAllPresent}
                                className="h-4 w-4 accent-[#0D5C3A]"
                              />
                              <span>Select All Present</span>
                            </label>
                            <label className="flex cursor-pointer items-center gap-1.5 text-[#991B1B]">
                              <input
                                type="checkbox"
                                checked={allMarkedAbsent}
                                onChange={toggleSelectAllAbsent}
                                className="h-4 w-4 accent-[#DC2626]"
                              />
                              <span>Select All Absent</span>
                            </label>
                            <label className="flex cursor-pointer items-center gap-1.5 text-[#14532D]">
                              <input
                                type="checkbox"
                                checked={allAttVisibleSelected}
                                onChange={toggleSelectAllAtt}
                                className="h-4 w-4 accent-[#16A34A]"
                              />
                              <span>Select All Students</span>
                            </label>
                          </div>
                          <span className="rounded-full bg-white px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#166534] ring-1 ring-[#C0DFCE]">
                            Selected: {selectedAttStudents.length} / {sectionStudents.length}
                          </span>
                        </div>

                        <div className="overflow-hidden rounded-xl border border-[#DCE4DF] bg-white">
                          <div className="overflow-x-auto">
                            <table className="w-full min-w-[920px] border-collapse text-left text-sm">
                              <thead>
                                <tr className={`border-b border-[#DCE4DF] text-xs font-semibold ${theme.tableHeaderBg} ${theme.tableHeaderText}`}>
                                  <th className="w-10 px-3 py-3 text-center">
                                    <input
                                      type="checkbox"
                                      checked={allAttVisibleSelected}
                                      onChange={toggleSelectAllAtt}
                                      aria-label="Select all students in attendance"
                                      className="h-4 w-4 accent-[#16A34A]"
                                    />
                                  </th>
                                  <th className="px-3 py-3">Roll</th>
                                  <th className="px-4 py-3">Student Name</th>
                                  <th className="px-4 py-3">Father Name</th>
                                  <th className="px-4 py-3">Parents Ka WhatsApp Number</th>
                                  <th className="px-4 py-3 text-center">Attendance</th>
                                  <th className="px-4 py-3 text-right">Edit / Delete</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-[#EEF2EF]">
                                {filteredStudents.map((st) => {
                                  const status = attendanceMap[st.id];
                                  const isAbsent = status === 'absent';
                                  const isPresent = status === 'present';
                                  const isRowEditing = editingRowId === st.id;
                                  const isChecked = selectedAttSet.has(st.id);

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
                                      <td className="px-3 py-2.5 text-center">
                                        <input
                                          type="checkbox"
                                          checked={isChecked}
                                          onChange={() => toggleAttStudent(st.id)}
                                          aria-label={`Select ${st.name}`}
                                          className="h-4 w-4 accent-[#16A34A]"
                                        />
                                      </td>
                                      <td className="px-3 py-2.5 font-mono text-xs font-bold tabular-nums text-[#52635A]">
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
                                          <div>
                                            <div className="font-semibold text-[#111C16]">{st.name}</div>
                                            <div className="text-[11px] font-medium text-[#52635A]">
                                              Father: {st.fatherName || '—'}
                                            </div>
                                          </div>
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
                                          <input
                                            key={`${st.id}-father-${st.fatherName}`}
                                            type="text"
                                            defaultValue={st.fatherName || ''}
                                            placeholder="Father name"
                                            onBlur={(e) => {
                                              const nextFather = e.target.value.trim();
                                              if (nextFather !== (st.fatherName || '')) {
                                                updateStudentRowInfo({
                                                  student: st,
                                                  name: st.name,
                                                  fatherName: nextFather,
                                                  parentWhatsapp: st.parentWhatsapp,
                                                });
                                              }
                                            }}
                                            onKeyDown={(e) => {
                                              if (e.key === 'Enter') {
                                                (e.target as HTMLInputElement).blur();
                                              }
                                            }}
                                            title={`Father name for ${st.name} (auto-saves)`}
                                            className="h-8 w-36 rounded-lg border border-[#DCE4DF] bg-[#F8FAF9] px-2.5 text-xs font-medium text-[#111C16] focus:border-[#0D5C3A] focus:bg-white focus:outline-none"
                                          />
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
                                            placeholder="923XXXXXXXXX"
                                            className="h-8 w-full min-w-[125px] rounded-md border border-[#5C2233]/60 bg-white px-2 font-mono text-xs text-[#111C16] focus:border-[#5C2233] focus:outline-none"
                                          />
                                        ) : (
                                          <input
                                            key={`${st.id}-att-${st.parentWhatsapp}`}
                                            type="text"
                                            defaultValue={normalizeDigits(st.parentWhatsapp)}
                                            placeholder="923XXXXXXXXX"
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
                                            title={`Parent WhatsApp number for ${st.name} (auto-saves as 92XXXXXXXXXX)`}
                                            className="h-8 w-36 rounded-lg border border-[#DCE4DF] bg-[#F8FAF9] px-2.5 font-mono text-xs font-semibold text-[#111C16] focus:border-[#0D5C3A] focus:bg-white focus:outline-none"
                                          />
                                        )}
                                      </td>
                                      <td className="px-4 py-2.5">
                                        <div className="flex flex-col items-center gap-1.5">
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
                                          {isAbsent && (() => {
                                            const parentDigits = normalizeDigits(st.parentWhatsapp);
                                            const letterText = formatIndividualAbsentLetterWhatsApp({
                                              studentName: st.name,
                                              fatherName: st.fatherName,
                                              classLevel: selectedClass,
                                              section: selectedSection,
                                              dateKey,
                                              teacherName: sectionMeta?.teacherName,
                                              teacherPhone: sectionMeta?.teacherPhone,
                                              sentByPrincipal: sendAsPrincipal,
                                            });
                                            return (
                                              <a
                                                href={buildWhatsAppSendUrl(st.parentWhatsapp, letterText)}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                onClick={(e) => {
                                                  if (!parentDigits) {
                                                    e.preventDefault();
                                                    showToast(
                                                      `Pehle ${st.name} ke Parents ka WhatsApp Number enter karein.`,
                                                    );
                                                    return;
                                                  }
                                                  showToast(
                                                    `${st.name} ka Absent Letter WhatsApp (${parentDigits}) pe khul raha hai — sirf Send dabain!`,
                                                  );
                                                }}
                                                title={
                                                  parentDigits
                                                    ? `Send Absent Letter to ${parentDigits}`
                                                    : 'Parents ka WhatsApp Number pehle enter karein'
                                                }
                                                className="btn-wave inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-[#25D366] px-2.5 py-1 text-[11px] font-bold text-white shadow-xs hover:bg-[#1EB858]"
                                              >
                                                <MessageCircle className="h-3 w-3" />
                                                Send Absent Letter
                                              </a>
                                            );
                                          })()}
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
                                                title="Edit student name, father name & number"
                                              >
                                                <Edit3 className="h-3.5 w-3.5" />
                                                Edit
                                              </button>
                                              <button
                                                type="button"
                                                onClick={() => setDeleteTarget(st)}
                                                className="btn-wave inline-flex items-center justify-center rounded-lg border border-[#F1C9C9] bg-[#FDF2F2] p-1.5 text-[#991B1B] hover:bg-[#FEE2E2]"
                                                title="Delete Student"
                                              >
                                                <Trash2 className="h-3.5 w-3.5" />
                                              </button>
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
                      </div>
                    ) : (
                      /* ── RESULTS MANAGEMENT TABLE (1st/2nd Sem for 6th–8th) ── */
                      <div className="space-y-2.5">
                        {/* Top Select All Strip + Share Full Result to Student Group */}
                        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#C0DFCE] bg-[#F0FDF4] px-4 py-2.5">
                          <div className="flex flex-wrap items-center gap-3">
                            <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-[#14532D]">
                              <input
                                type="checkbox"
                                checked={allResultVisibleSelected}
                                onChange={toggleSelectAllResults}
                                className="h-4 w-4 accent-[#16A34A]"
                              />
                              <span>Select All Students</span>
                            </label>
                            <span className="rounded-full bg-white px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#166534] ring-1 ring-[#C0DFCE]">
                              Selected: {selectedResultStudents.length} / {sectionStudents.length}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setCopiedGroupPartIdx(null);
                              setShowGroupResultModal(true);
                            }}
                            className="btn-wave inline-flex items-center gap-1.5 rounded-lg bg-[#25D366] px-3.5 py-2 text-xs font-bold text-white shadow-xs hover:bg-[#1EB858]"
                          >
                            <MessageCircle className="h-3.5 w-3.5" />
                            Share Full Result to Student Group
                          </button>
                        </div>

                        <div className="overflow-hidden rounded-xl border border-[#DCE4DF] bg-white">
                          <div className="overflow-x-auto">
                            <table className="w-full min-w-[960px] border-collapse text-left text-sm">
                              <thead>
                                <tr className={`border-b border-[#DCE4DF] text-xs font-semibold ${theme.tableHeaderBg} ${theme.tableHeaderText}`}>
                                  <th className="w-10 px-3 py-3 text-center">
                                    <input
                                      type="checkbox"
                                      checked={allResultVisibleSelected}
                                      onChange={toggleSelectAllResults}
                                      aria-label="Select all students in results"
                                      className="h-4 w-4 accent-[#16A34A]"
                                    />
                                  </th>
                                  <th className="px-3 py-3">Roll</th>
                                  <th className="px-4 py-3">Student Name</th>
                                  <th className="px-4 py-3">Father Name</th>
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
                                  <th className="px-3 py-3 text-center">Pos</th>
                                  <th className="px-3 py-3 text-center">Status</th>
                                  <th className="px-4 py-3 text-right">Actions</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-[#EEF2EF]">
                                {filteredStudents.map((st) => {
                                  const br = computeStudentBreakdown(st);
                                  const pos = sectionPositions[st.id]?.label;
                                  const isChecked = selectedResultSet.has(st.id);

                                  return (
                                    <tr key={st.id} className={theme.rowHover}>
                                      <td className="px-3 py-2.5 text-center">
                                        <input
                                          type="checkbox"
                                          checked={isChecked}
                                          onChange={() => toggleResultStudent(st.id)}
                                          aria-label={`Select ${st.name}`}
                                          className="h-4 w-4 accent-[#16A34A]"
                                        />
                                      </td>
                                      <td className="px-3 py-2.5 font-mono text-xs font-bold tabular-nums text-[#52635A]">
                                        {String(st.rollNo).padStart(3, '0')}
                                      </td>
                                      <td className="px-4 py-2.5 font-semibold text-[#111C16]">
                                        <div>
                                          <div>{st.name}</div>
                                          <div className="text-[11px] font-medium text-[#52635A]">
                                            Father: {st.fatherName || '—'}
                                          </div>
                                        </div>
                                      </td>
                                      <td className="px-4 py-2.5 text-xs text-[#52635A]">
                                        {st.fatherName || '—'}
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
                                      <td className="px-3 py-2.5 text-center font-mono text-xs font-bold text-[#8F6B13]">
                                        {pos || '—'}
                                      </td>
                                      <td className="px-3 py-2.5 text-center">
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
                      </div>
                    )}

                    {/* BIG BOTTOM SHARE TO WHATSAPP BUTTON (https://wa.me/?text=...) */}
                    <div className="sticky bottom-3 z-20 pt-2">
                      {sectionTab === 'results' ? (
                        <a
                          href={buildWhatsAppShareUrl(
                            formatClassResultsGroupShare({
                              classLevel: selectedClass,
                              section: selectedSection,
                              teacherName: sectionMeta?.teacherName,
                              teacherPhone: sectionMeta?.teacherPhone,
                              dateKey,
                              students:
                                selectedResultStudents.length > 0
                                  ? selectedResultStudents
                                  : sectionStudents,
                              positions: sectionPositions,
                              sentByPrincipal: sendAsPrincipal,
                            }),
                          )}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => {
                            if (selectedResultStudents.length === 0) {
                              e.preventDefault();
                              showToast('Pehle kam az kam ek student select karein.');
                              return;
                            }
                            showToast(
                              `Opening WhatsApp — select Class ${selectedClass}-${selectedSection} Group!`,
                            );
                          }}
                          className="btn-wave flex w-full items-center justify-center gap-3 rounded-2xl bg-[#16A34A] px-6 py-4 text-sm font-bold text-white shadow-lg hover:bg-[#15803D] sm:text-base"
                        >
                          <MessageCircle className="h-5 w-5 shrink-0 sm:h-6 sm:w-6" />
                          <span>
                            Share to WhatsApp ({selectedResultStudents.length} Selected)
                          </span>
                          <ArrowRight className="h-5 w-5 shrink-0" />
                        </a>
                      ) : (
                        <a
                          href={buildWhatsAppShareUrl(
                            formatClassAttendanceGroupShare({
                              classLevel: selectedClass,
                              section: selectedSection,
                              teacherName: sectionMeta?.teacherName,
                              teacherPhone: sectionMeta?.teacherPhone,
                              dateKey,
                              students:
                                selectedAttStudents.length > 0
                                  ? selectedAttStudents
                                  : sectionStudents,
                              attendanceMap,
                              sentByPrincipal: sendAsPrincipal,
                            }),
                          )}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => {
                            if (selectedAttStudents.length === 0) {
                              e.preventDefault();
                              showToast('Pehle kam az kam ek student select karein.');
                              return;
                            }
                            showToast(
                              `Opening WhatsApp — select Class ${selectedClass}-${selectedSection} Group!`,
                            );
                          }}
                          className="btn-wave flex w-full items-center justify-center gap-3 rounded-2xl bg-[#16A34A] px-6 py-4 text-sm font-bold text-white shadow-lg hover:bg-[#15803D] sm:text-base"
                        >
                          <MessageCircle className="h-5 w-5 shrink-0 sm:h-6 sm:w-6" />
                          <span>
                            Share to WhatsApp ({selectedAttStudents.length} Selected)
                          </span>
                          <ArrowRight className="h-5 w-5 shrink-0" />
                        </a>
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
                  Teacher Mobile Number
                </label>
                <input
                  type="text"
                  value={metaTeacherPhone}
                  onChange={(e) => setMetaTeacherPhone(e.target.value)}
                  placeholder="0300-XXXXXXX"
                  className="h-10 w-full rounded-lg border border-[#DCE4DF] px-3 font-mono text-sm focus:border-[#5C2233] focus:outline-none"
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

              {/* Subject Marks Editor (10 Subjects — Total 100 Fixed) */}
              <div>
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-wide text-[#441825]">
                    {editingIsSem
                      ? modalSemTab === 'sem1'
                        ? '1st Semester — 10 Subjects Marks'
                        : '2nd Semester — 10 Subjects Marks'
                      : '10 Subjects Marks'}
                  </span>
                  <span className="text-[11px] font-semibold text-[#52635A]">
                    Total Marks: 100 (Fixed)
                  </span>
                </div>

                <div className="mb-1.5 grid grid-cols-12 gap-2 px-1 text-[11px] font-semibold uppercase tracking-wide text-[#52635A]">
                  <div className="col-span-6">Subject Name (Editable)</div>
                  <div className="col-span-3 text-center">Total (Fixed)</div>
                  <div className="col-span-3 text-center">Obtained Marks</div>
                </div>

                <div className="space-y-2">
                  {activeSubjectRows.map((sub, idx) => (
                    <div key={sub.id} className="grid grid-cols-12 items-center gap-2">
                      <div className="col-span-6 flex items-center gap-1.5">
                        <span className="w-5 shrink-0 text-right font-mono text-xs font-bold text-[#6E4954]">
                          {idx + 1}.
                        </span>
                        <input
                          type="text"
                          value={sub.name}
                          onChange={(e) =>
                            setActiveSubjectRows((prev) =>
                              prev.map((s, i) => (i === idx ? { ...s, name: e.target.value } : s)),
                            )
                          }
                          placeholder={DEFAULT_TEN_SUBJECTS[idx] || `Subject ${idx + 1}`}
                          className="h-9 w-full rounded-lg border border-[#DCE4DF] px-2.5 text-sm focus:border-[#5C2233] focus:outline-none"
                        />
                      </div>
                      <input
                        type="number"
                        value={100}
                        readOnly
                        tabIndex={-1}
                        aria-label="Total Marks Fixed 100"
                        className="col-span-3 h-9 cursor-not-allowed rounded-lg border border-[#DCE4DF] bg-[#F4F7F5] px-2 text-center font-mono text-sm font-semibold tabular-nums text-[#52635A] focus:outline-none"
                      />
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={sub.obtained}
                        onFocus={(e) => e.target.select()}
                        onChange={(e) => {
                          const raw = e.target.value === '' ? 0 : Number(e.target.value);
                          const clamped = Number.isFinite(raw) ? Math.max(0, Math.min(100, raw)) : 0;
                          setActiveSubjectRows((prev) =>
                            prev.map((s, i) =>
                              i === idx ? { ...s, obtained: clamped, total: 100 } : s,
                            ),
                          );
                        }}
                        aria-label={`${sub.name || `Subject ${idx + 1}`} Obtained Marks`}
                        className="col-span-3 h-9 rounded-lg border border-[#DCE4DF] px-2 text-center font-mono text-sm font-semibold tabular-nums text-[#111C16] focus:border-[#5C2233] focus:outline-none"
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* Auto-Calculated Subject-Wise Result Summary */}
              <div className="space-y-3 rounded-xl border border-[#DCE4DF] bg-[#F8FAF9] p-4">
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  <div className="rounded-lg border border-[#DCE4DF] bg-white px-3 py-2.5 text-center">
                    <div className="text-[11px] font-medium text-[#52635A]">Total Obtained</div>
                    <div className="font-mono text-base font-bold tabular-nums text-[#111C16]">
                      {liveActiveSummary.totalObtained} / {liveActiveSummary.totalMarks}
                    </div>
                  </div>
                  <div className="rounded-lg border border-[#DCE4DF] bg-white px-3 py-2.5 text-center">
                    <div className="text-[11px] font-medium text-[#52635A]">Percentage</div>
                    <div className="font-mono text-base font-bold tabular-nums text-[#0D5C3A]">
                      {liveActiveSummary.percentage.toFixed(1)}%
                    </div>
                  </div>
                  <div className="rounded-lg border border-[#DCE4DF] bg-white px-3 py-2.5 text-center">
                    <div className="text-[11px] font-medium text-[#52635A]">Result</div>
                    <div
                      className={`mt-0.5 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold ${
                        liveActiveSummary.passed
                          ? 'bg-[#E6F2EC] text-[#0D5C3A]'
                          : 'bg-[#FDF2F2] text-[#991B1B]'
                      }`}
                    >
                      {liveActiveSummary.passed ? (
                        <CheckCircle2 className="h-3.5 w-3.5" />
                      ) : (
                        <XCircle className="h-3.5 w-3.5" />
                      )}
                      {liveActiveSummary.statusLabel}
                    </div>
                  </div>
                </div>

                {editingIsSem && (
                  <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 border-t border-[#DCE4DF] pt-2 text-[11px] text-[#52635A]">
                    <span>
                      Grand Total:{' '}
                      <strong className="font-mono text-[#111C16]">
                        {liveFormCombined.totalObtained} / {liveFormCombined.totalMarks}
                      </strong>
                    </span>
                    <span>
                      Overall:{' '}
                      <strong className="font-mono text-[#0D5C3A]">
                        {liveFormCombined.percentage.toFixed(1)}%
                      </strong>
                    </span>
                    <span>
                      Status:{' '}
                      <strong
                        className={liveFormCombined.passed ? 'text-[#0D5C3A]' : 'text-[#991B1B]'}
                      >
                        {liveFormCombined.statusLabel}
                      </strong>
                    </span>
                  </div>
                )}

                <a
                  href={buildWhatsAppShareUrl(
                    formatSubjectWiseResultShare({
                      studentName: formName || editingStudent.name,
                      fatherName: formFather,
                      rollNo: Number(formRollNo) || editingStudent.rollNo,
                      classLevel: editingStudent.classLevel,
                      section: editingStudent.section,
                      teacherName: sectionMeta?.teacherName,
                      teacherPhone: sectionMeta?.teacherPhone,
                      dateKey,
                      termLabel: editingIsSem
                        ? modalSemTab === 'sem1'
                          ? '1st Semester'
                          : '2nd Semester'
                        : undefined,
                      subjects: activeSubjectRows,
                      sentByPrincipal: sendAsPrincipal,
                    }),
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() =>
                    showToast(
                      `WhatsApp khul raha hai — ${(formName || editingStudent.name).trim()} ka subject-wise result group mei share karein!`,
                    )
                  }
                  className="btn-wave flex w-full items-center justify-center gap-2 rounded-xl bg-[#25D366] px-4 py-3 text-sm font-bold text-white shadow-sm hover:bg-[#1EB858]"
                >
                  <MessageCircle className="h-4 w-4" />
                  Share to WhatsApp
                </a>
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

      {/* Share Full Result to Student Group Modal (Auto-Splits into 2 Parts when Long) */}
      {showGroupResultModal && selectedClass && selectedSection && (() => {
        const groupStudents =
          selectedResultStudents.length > 0 ? selectedResultStudents : sectionStudents;
        const groupParts = formatFullClassGroupResultParts({
          classLevel: selectedClass,
          section: selectedSection,
          teacherName: sectionMeta?.teacherName,
          teacherPhone: sectionMeta?.teacherPhone,
          dateKey,
          students: groupStudents,
          sentByPrincipal: sendAsPrincipal,
        });

        const handleCopyPart = async (text: string, idx: number) => {
          try {
            await navigator.clipboard.writeText(text);
            setCopiedGroupPartIdx(idx);
            showToast(
              groupParts.length > 1
                ? `Part ${idx + 1} copy ho gaya — WhatsApp Student Group me paste kar dein!`
                : 'Poora Result copy ho gaya — WhatsApp Student Group me paste kar dein!',
            );
            setTimeout(() => setCopiedGroupPartIdx(null), 2500);
          } catch {
            showToast('Text select karke copy karein.');
          }
        };

        return (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1710]/65 p-4 backdrop-blur-[2px]"
            role="dialog"
            aria-modal="true"
          >
            <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[#C0DFCE] bg-white shadow-2xl">
              <div className="h-2 w-full bg-[#25D366]" />
              <div className="flex items-center justify-between border-b border-[#EEF2EF] bg-[#F0FDF4] px-6 py-4">
                <div>
                  <h3 className="font-display text-lg font-bold text-[#14532D]">
                    Share Full Result to Student Group
                  </h3>
                  <p className="text-xs text-[#166534]">
                    Class {selectedClass} — Section {selectedSection} ({groupStudents.length} Students)
                    {groupParts.length > 1
                      ? ' • Message lamba hone ki wajah se 2 hison me bana diya gaya hai'
                      : ' • Poori class ka ek hi WhatsApp message tayar hai'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowGroupResultModal(false)}
                  className="rounded-lg p-1.5 text-[#14532D] hover:bg-white/80"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="portal-scroll flex-1 space-y-4 overflow-y-auto p-6">
                {groupParts.map((part, idx) => (
                  <div
                    key={part.title}
                    className="space-y-2.5 rounded-xl border border-[#DCE4DF] bg-[#F8FAF9] p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="text-sm font-bold text-[#111C16]">{part.title}</div>
                        <div className="text-[11px] text-[#52635A]">
                          {part.studentCount} students • {part.text.length.toLocaleString()} characters
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleCopyPart(part.text, idx)}
                          className="btn-wave inline-flex items-center gap-1.5 rounded-lg border border-[#DCE4DF] bg-white px-3 py-2 text-xs font-bold text-[#111C16] hover:bg-[#EEF2EF]"
                        >
                          {copiedGroupPartIdx === idx ? (
                            <>
                              <Check className="h-3.5 w-3.5 text-[#16A34A]" />
                              Copied!
                            </>
                          ) : (
                            <>
                              <Copy className="h-3.5 w-3.5" />
                              Copy Text
                            </>
                          )}
                        </button>
                        <a
                          href={buildWhatsAppShareUrl(part.text)}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() =>
                            showToast(
                              groupParts.length > 1
                                ? `Part ${idx + 1} WhatsApp pe khul raha hai — Student Group select karke Send karein!`
                                : 'WhatsApp khul raha hai — Student Group select karke Send karein!',
                            )
                          }
                          className="btn-wave inline-flex items-center gap-1.5 rounded-lg bg-[#25D366] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#1EB858]"
                        >
                          <MessageCircle className="h-3.5 w-3.5" />
                          {groupParts.length > 1
                            ? `Share Part ${idx + 1} to WhatsApp`
                            : 'Share to WhatsApp'}
                        </a>
                      </div>
                    </div>

                    <textarea
                      readOnly
                      value={part.text}
                      rows={Math.min(10, Math.max(6, part.studentCount * 2))}
                      className="w-full rounded-lg border border-[#DCE4DF] bg-white p-3 font-mono text-[11px] leading-relaxed text-[#111C16] focus:outline-none"
                    />
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-end border-t border-[#EEF2EF] bg-[#FAFCFB] px-6 py-3.5">
                <button
                  type="button"
                  onClick={() => setShowGroupResultModal(false)}
                  className="btn-wave rounded-lg border border-[#DCE4DF] bg-white px-4 py-2 text-xs font-semibold text-[#111C16] hover:bg-[#F4F7F5]"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        );
      })()}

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
      {/* Add New Section Modal */}
      {addSectionTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1710]/65 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleAddSection}
            className="w-full max-w-md overflow-hidden rounded-2xl border border-[#E3CBD2] bg-white shadow-2xl"
          >
            <div className={`h-2 w-full ${TEACHER_ROOM_THEME.topBarClass}`} />
            <div className="flex items-center justify-between border-b border-[#EEF2EF] bg-[#FAF2F4] px-6 py-4">
              <div>
                <h3 className="font-display text-base font-bold text-[#441825]">
                  Add Section — Class {addSectionTarget}
                </h3>
                <p className="text-xs text-[#6E4954]">
                  Each section saves its own Teacher Name, Subject & Number separately.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAddSectionTarget(null)}
                className="rounded-lg p-1 text-[#6E4954] hover:bg-white/80"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-3.5 p-6">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#111C16]">
                  Section Name (e.g. D, E, Science)
                </label>
                <input
                  type="text"
                  required
                  value={newSecName}
                  onChange={(e) => setNewSecName(e.target.value)}
                  placeholder="D"
                  className="h-10 w-full rounded-lg border border-[#DCE4DF] px-3 text-sm font-bold uppercase focus:border-[#5C2233] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#111C16]">
                  Teacher Ka Naam
                </label>
                <input
                  type="text"
                  required
                  value={newSecTeacher}
                  onChange={(e) => setNewSecTeacher(e.target.value)}
                  placeholder="e.g. Sir Tariq Mahmood"
                  className="h-10 w-full rounded-lg border border-[#DCE4DF] px-3 text-sm focus:border-[#5C2233] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#111C16]">
                  Subject
                </label>
                <input
                  type="text"
                  required
                  value={newSecSubject}
                  onChange={(e) => setNewSecSubject(e.target.value)}
                  placeholder="e.g. Physics"
                  className="h-10 w-full rounded-lg border border-[#DCE4DF] px-3 text-sm focus:border-[#5C2233] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#111C16]">
                  WhatsApp Number
                </label>
                <input
                  type="text"
                  value={newSecPhone}
                  onChange={(e) => setNewSecPhone(e.target.value)}
                  placeholder="0300-XXXXXXX"
                  className="h-10 w-full rounded-lg border border-[#DCE4DF] px-3 font-mono text-sm focus:border-[#5C2233] focus:outline-none"
                />
              </div>
              {newSecError && (
                <div className="rounded-lg border border-[#F1C9C9] bg-[#FDF2F2] px-3 py-2 text-xs text-[#991B1B]">
                  {newSecError}
                </div>
              )}
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAddSectionTarget(null)}
                  className="btn-wave rounded-lg border border-[#DCE4DF] px-4 py-2 text-xs font-semibold text-[#111C16] hover:bg-[#F4F7F5]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn-wave inline-flex items-center gap-1.5 rounded-lg bg-[#0B4F8C] px-5 py-2 text-xs font-bold text-white hover:bg-[#083A68]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Create Section
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
