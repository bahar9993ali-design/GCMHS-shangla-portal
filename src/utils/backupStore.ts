import { DATA_UPDATED_EVENT } from './finalResultsStore';

export const SCHOOL_STORAGE_KEY = 'gcmhs_final_results_v1';
export const ACADEMY_STORAGE_KEY = 'gcmhs_smart_brain_academy_v1';

export interface PortalBackupPayload {
  app: 'GCMHS - Centennial Model High School Shangla';
  version: 1;
  exportedAt: string;
  schoolResults: Record<string, unknown> | null;
  seniorStudents: unknown[] | null;
}

export function createPortalBackupPayload(): PortalBackupPayload {
  let schoolResults: Record<string, unknown> | null = null;
  let seniorStudents: unknown[] | null = null;

  try {
    const rawSchool = window.localStorage.getItem(SCHOOL_STORAGE_KEY);
    if (rawSchool) {
      const parsed = JSON.parse(rawSchool);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        schoolResults = parsed as Record<string, unknown>;
      }
    }
  } catch {
    schoolResults = null;
  }

  try {
    const rawAcademy = window.localStorage.getItem(ACADEMY_STORAGE_KEY);
    if (rawAcademy) {
      const parsed = JSON.parse(rawAcademy);
      if (Array.isArray(parsed)) {
        seniorStudents = parsed;
      }
    }
  } catch {
    seniorStudents = null;
  }

  return {
    app: 'GCMHS - Centennial Model High School Shangla',
    version: 1,
    exportedAt: new Date().toISOString(),
    schoolResults,
    seniorStudents,
  };
}

export function downloadPortalBackup(): { ok: boolean; message: string } {
  try {
    const payload = createPortalBackupPayload();
    const json = JSON.stringify(payload, null, 2);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const dateStamp = new Date().toISOString().slice(0, 10);
    const a = document.createElement('a');
    a.href = url;
    a.download = `GCMHS_Shangla_Backup_${dateStamp}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    return {
      ok: true,
      message: `Backup downloaded: GCMHS_Shangla_Backup_${dateStamp}.json`,
    };
  } catch {
    return {
      ok: false,
      message: 'Could not download backup file. Please try again.',
    };
  }
}

export function restorePortalBackup(
  rawJsonText: string,
): { ok: boolean; message: string } {
  if (!rawJsonText || !rawJsonText.trim()) {
    return {
      ok: false,
      message: 'Please sahi likhein — backup file is empty.',
    };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJsonText);
  } catch {
    return {
      ok: false,
      message: 'Please sahi likhein — invalid backup file format.',
    };
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return {
      ok: false,
      message: 'Please sahi likhein — not a valid GCMHS backup file.',
    };
  }

  const obj = parsed as Partial<PortalBackupPayload>;
  const hasSchool =
    obj.schoolResults !== undefined &&
    obj.schoolResults !== null &&
    typeof obj.schoolResults === 'object' &&
    !Array.isArray(obj.schoolResults) &&
    typeof (obj.schoolResults as { sections?: unknown }).sections === 'object';
  const hasSenior = Array.isArray(obj.seniorStudents);

  if (!hasSchool && !hasSenior) {
    return {
      ok: false,
      message: 'Please sahi likhein — no student or marks data found in this file.',
    };
  }

  try {
    if (hasSchool && obj.schoolResults) {
      window.localStorage.setItem(
        SCHOOL_STORAGE_KEY,
        JSON.stringify(obj.schoolResults),
      );
    }
    if (hasSenior && Array.isArray(obj.seniorStudents)) {
      window.localStorage.setItem(
        ACADEMY_STORAGE_KEY,
        JSON.stringify(obj.seniorStudents),
      );
    }
    window.dispatchEvent(new CustomEvent(DATA_UPDATED_EVENT));
    return {
      ok: true,
      message: 'Backup restored successfully! All students, marks, and attendance are updated.',
    };
  } catch {
    return {
      ok: false,
      message: 'Could not save backup to browser storage (storage may be full).',
    };
  }
}

export function isValidStudentName(name: string): boolean {
  const clean = name.trim();
  return clean.length >= 2 && clean.length <= 80;
}

export function isValidMarks(value: unknown, max = 100): boolean {
  const num = Number(value);
  return Number.isFinite(num) && num >= 0 && num <= max;
}

export function isValidPhoneInput(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return true; // optional when blank
  const digits = trimmed.replace(/\D+/g, '');
  return digits.length >= 10 && digits.length <= 15;
}
