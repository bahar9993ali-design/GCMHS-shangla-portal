import type { ClassLevel } from '../../shared/types';

export interface ThemePalette {
  id: ClassLevel | 'teacher-room';
  label: string;
  tagline: string;
  accentHex: string;
  cardBorder: string;
  cardHoverBorder: string;
  cardHeaderBg: string;
  topBarClass: string;
  badgeClass: string;
  titleText: string;
  mutedText: string;
  primaryBtn: string;
  secondaryBtn: string;
  iconColor: string;
  inputFocus: string;
  tableHeaderBg: string;
  tableHeaderText: string;
  tabActive: string;
  tabInactive: string;
  rowHover: string;
  modalHeaderBg: string;
  bannerBorder: string;
  softPanelBg: string;
}

export const CLASS_THEMES: Record<ClassLevel, ThemePalette> = {
  '6th': {
    id: '6th',
    label: 'Ocean Blue',
    tagline: 'Junior Foundation · Bright & Welcoming',
    accentHex: '#0B4F8C',
    cardBorder: 'border-[#BDD6EE]',
    cardHoverBorder: 'hover:border-[#0B4F8C]',
    cardHeaderBg: 'bg-[#EBF4FC]',
    topBarClass: 'bg-[#0B4F8C]',
    badgeClass: 'bg-[#DCEBF9] text-[#083A68] border border-[#BDD6EE]',
    titleText: 'text-[#083A68]',
    mutedText: 'text-[#3B5E7D]',
    primaryBtn: 'bg-[#0B4F8C] text-white hover:bg-[#083A68]',
    secondaryBtn: 'border-[#BDD6EE] bg-[#F5FAFF] text-[#083A68] hover:bg-[#EBF4FC]',
    iconColor: 'text-[#0B4F8C]',
    inputFocus: 'focus:border-[#0B4F8C]',
    tableHeaderBg: 'bg-[#EBF4FC]',
    tableHeaderText: 'text-[#083A68]',
    tabActive: 'bg-[#0B4F8C] text-white shadow-xs',
    tabInactive: 'text-[#3B5E7D] hover:bg-[#EBF4FC] hover:text-[#083A68]',
    rowHover: 'hover:bg-[#F5FAFF]',
    modalHeaderBg: 'bg-[#EBF4FC]',
    bannerBorder: 'border-[#BDD6EE]',
    softPanelBg: 'bg-[#F5FAFF] border-[#BDD6EE]',
  },
  '7th': {
    id: '7th',
    label: 'Emerald Green',
    tagline: 'Growth & Discovery · Classic GCMHS',
    accentHex: '#0D5C3A',
    cardBorder: 'border-[#C0DFCE]',
    cardHoverBorder: 'hover:border-[#0D5C3A]',
    cardHeaderBg: 'bg-[#ECF7F1]',
    topBarClass: 'bg-[#0D5C3A]',
    badgeClass: 'bg-[#DDF0E6] text-[#09432A] border border-[#C0DFCE]',
    titleText: 'text-[#09432A]',
    mutedText: 'text-[#3A614E]',
    primaryBtn: 'bg-[#0D5C3A] text-white hover:bg-[#09432A]',
    secondaryBtn: 'border-[#C0DFCE] bg-[#F4FAF7] text-[#09432A] hover:bg-[#ECF7F1]',
    iconColor: 'text-[#0D5C3A]',
    inputFocus: 'focus:border-[#0D5C3A]',
    tableHeaderBg: 'bg-[#ECF7F1]',
    tableHeaderText: 'text-[#09432A]',
    tabActive: 'bg-[#0D5C3A] text-white shadow-xs',
    tabInactive: 'text-[#3A614E] hover:bg-[#ECF7F1] hover:text-[#09432A]',
    rowHover: 'hover:bg-[#F4FAF7]',
    modalHeaderBg: 'bg-[#ECF7F1]',
    bannerBorder: 'border-[#C0DFCE]',
    softPanelBg: 'bg-[#F4FAF7] border-[#C0DFCE]',
  },
  '8th': {
    id: '8th',
    label: 'Science Amber',
    tagline: 'Science Wing · Observe, Experiment & Innovate',
    accentHex: '#C2520B',
    cardBorder: 'border-[#F2CDB0]',
    cardHoverBorder: 'hover:border-[#C2520B]',
    cardHeaderBg: 'bg-[#FFF4EC]',
    topBarClass: 'bg-[#C2520B]',
    badgeClass: 'bg-[#FDE8D7] text-[#9A3F06] border border-[#F2CDB0]',
    titleText: 'text-[#8F3A06]',
    mutedText: 'text-[#7A4B2A]',
    primaryBtn: 'bg-[#C2520B] text-white hover:bg-[#9A3F06]',
    secondaryBtn: 'border-[#F2CDB0] bg-[#FFF9F4] text-[#8F3A06] hover:bg-[#FFF4EC]',
    iconColor: 'text-[#C2520B]',
    inputFocus: 'focus:border-[#C2520B]',
    tableHeaderBg: 'bg-[#FFF4EC]',
    tableHeaderText: 'text-[#8F3A06]',
    tabActive: 'bg-[#C2520B] text-white shadow-xs',
    tabInactive: 'text-[#7A4B2A] hover:bg-[#FFF4EC] hover:text-[#8F3A06]',
    rowHover: 'hover:bg-[#FFF9F4]',
    modalHeaderBg: 'bg-[#FFF4EC]',
    bannerBorder: 'border-[#F2CDB0]',
    softPanelBg: 'bg-[#FFF9F4] border-[#F2CDB0]',
  },
  '9th': {
    id: '9th',
    label: 'Royal Navy',
    tagline: 'Senior Board Track · Focus & Excellence',
    accentHex: '#1E3A6E',
    cardBorder: 'border-[#C4D2EA]',
    cardHoverBorder: 'hover:border-[#1E3A6E]',
    cardHeaderBg: 'bg-[#EEF2FA]',
    topBarClass: 'bg-[#1E3A6E]',
    badgeClass: 'bg-[#DFE8F7] text-[#152A52] border border-[#C4D2EA]',
    titleText: 'text-[#152A52]',
    mutedText: 'text-[#425578]',
    primaryBtn: 'bg-[#1E3A6E] text-white hover:bg-[#152A52]',
    secondaryBtn: 'border-[#C4D2EA] bg-[#F5F8FD] text-[#152A52] hover:bg-[#EEF2FA]',
    iconColor: 'text-[#1E3A6E]',
    inputFocus: 'focus:border-[#1E3A6E]',
    tableHeaderBg: 'bg-[#EEF2FA]',
    tableHeaderText: 'text-[#152A52]',
    tabActive: 'bg-[#1E3A6E] text-white shadow-xs',
    tabInactive: 'text-[#425578] hover:bg-[#EEF2FA] hover:text-[#152A52]',
    rowHover: 'hover:bg-[#F5F8FD]',
    modalHeaderBg: 'bg-[#EEF2FA]',
    bannerBorder: 'border-[#C4D2EA]',
    softPanelBg: 'bg-[#F5F8FD] border-[#C4D2EA]',
  },
  '10th': {
    id: '10th',
    label: 'Prestige Teal',
    tagline: 'Matriculation Board · Pride & Achievement',
    accentHex: '#0F5E59',
    cardBorder: 'border-[#B8DBD8]',
    cardHoverBorder: 'hover:border-[#0F5E59]',
    cardHeaderBg: 'bg-[#ECF6F5]',
    topBarClass: 'bg-gradient-to-r from-[#0F5E59] via-[#0F5E59] to-[#B5841A]',
    badgeClass: 'bg-[#D9ECEA] text-[#0A4441] border border-[#B8DBD8]',
    titleText: 'text-[#0A4441]',
    mutedText: 'text-[#396360]',
    primaryBtn: 'bg-[#0F5E59] text-white hover:bg-[#0A4441]',
    secondaryBtn: 'border-[#B8DBD8] bg-[#F4FAF9] text-[#0A4441] hover:bg-[#ECF6F5]',
    iconColor: 'text-[#0F5E59]',
    inputFocus: 'focus:border-[#0F5E59]',
    tableHeaderBg: 'bg-[#ECF6F5]',
    tableHeaderText: 'text-[#0A4441]',
    tabActive: 'bg-[#0F5E59] text-white shadow-xs',
    tabInactive: 'text-[#396360] hover:bg-[#ECF6F5] hover:text-[#0A4441]',
    rowHover: 'hover:bg-[#F4FAF9]',
    modalHeaderBg: 'bg-[#ECF6F5]',
    bannerBorder: 'border-[#C9A23F]/70',
    softPanelBg: 'bg-[#F4FAF9] border-[#B8DBD8]',
  },
};

export const TEACHER_ROOM_THEME: ThemePalette = {
  id: 'teacher-room',
  label: 'Faculty Burgundy',
  tagline: 'Faculty Lounge · Official Staff Directory & Notices',
  accentHex: '#5C2233',
  cardBorder: 'border-[#E3CBD2]',
  cardHoverBorder: 'hover:border-[#5C2233]',
  cardHeaderBg: 'bg-[#FAF2F4]',
  topBarClass: 'bg-gradient-to-r from-[#5C2233] via-[#5C2233] to-[#B5841A]',
  badgeClass: 'bg-[#F2E1E6] text-[#441825] border border-[#E3CBD2]',
  titleText: 'text-[#441825]',
  mutedText: 'text-[#6E4954]',
  primaryBtn: 'bg-[#5C2233] text-white hover:bg-[#441825]',
  secondaryBtn: 'border-[#E3CBD2] bg-[#FCF7F8] text-[#441825] hover:bg-[#FAF2F4]',
  iconColor: 'text-[#5C2233]',
  inputFocus: 'focus:border-[#5C2233]',
  tableHeaderBg: 'bg-[#FAF2F4]',
  tableHeaderText: 'text-[#441825]',
  tabActive: 'bg-[#5C2233] text-white shadow-xs',
  tabInactive: 'text-[#6E4954] hover:bg-[#FAF2F4] hover:text-[#441825]',
  rowHover: 'hover:bg-[#FCF7F8]',
  modalHeaderBg: 'bg-[#FAF2F4]',
  bannerBorder: 'border-[#E3CBD2]',
  softPanelBg: 'bg-[#FCF7F8] border-[#E3CBD2]',
};
