import { useEffect, useMemo, useState } from 'react';
import { Download, Printer, RotateCcw, Save, X } from 'lucide-react';

export interface DmcSubjectRow {
  name: string;
  total: number;
  obtained: number;
}

export interface DmcSemesterSection {
  subjects: DmcSubjectRow[];
  totalMarks: number;
  obtainedMarks: number;
  percentage: number;
}

export interface DmcData {
  schoolName: string;
  subtitle?: string;
  studentName: string;
  fatherName: string;
  rollNo: string;
  classLabel: string;
  sectionLabel: string;
  teacherName?: string;
  year: string;
  subjectsHeading?: string;
  subjects: DmcSubjectRow[];
  totalMarks: number;
  obtainedMarks: number;
  percentage: number;
  grade: string;
  position?: string;
  statusLabel: 'PASS' | 'FAIL';
  extraSummaryNote?: string;
  sem1?: DmcSemesterSection;
  sem2?: DmcSemesterSection;
}

export interface DmcEightSubjectRow {
  name: string;
  sem1: number;
  sem2: number;
}

interface ComputedDmcRow {
  name: string;
  sem1: number;
  sem2: number;
  total: number;
  obtained: number;
  percentage: number;
  passed: boolean;
}

interface DmcPrintModalProps {
  dmc: DmcData;
  onClose: () => void;
}

export const DMC_EIGHT_SUBJECTS = [
  'Urdu',
  'English',
  'Maths',
  'Science',
  'Islamiat',
  'Pak Study',
  'Computer',
  'Tarjuma Quran',
] as const;

const DMC_OVERRIDE_STORAGE_KEY = 'gcmhs_dmc_8sub_v1';
const DMC_UPDATED_EVENT = 'gcmhs:dmc-8sub-updated';
const DMC_TOTAL_MARKS = DMC_EIGHT_SUBJECTS.length * 200; // 1600

function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function clampMark(value: unknown): number {
  const num = Number(value);
  if (!Number.isFinite(num)) return 0;
  return Math.max(0, Math.min(100, Math.round(num)));
}

function safePct(value: unknown): string {
  const num = Number(value);
  return Number.isFinite(num) ? num.toFixed(1) : '0.0';
}

function getStudentStorageKey(dmc: DmcData): string {
  const cls = String(dmc.classLabel || '').trim().toLowerCase();
  const sec = String(dmc.sectionLabel || '').trim().toLowerCase();
  const roll = String(dmc.rollNo || '').trim().toLowerCase();
  const name = String(dmc.studentName || '').trim().toLowerCase();
  return `${cls}|${sec}|${roll}|${name}`;
}

function readSavedDmcOverrides(): Record<string, DmcEightSubjectRow[]> {
  try {
    if (typeof window === 'undefined') return {};
    const raw = window.localStorage.getItem(DMC_OVERRIDE_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    return parsed as Record<string, DmcEightSubjectRow[]>;
  } catch {
    return {};
  }
}

function saveDmcOverride(key: string, rows: DmcEightSubjectRow[]): boolean {
  try {
    if (typeof window === 'undefined') return false;
    const all = readSavedDmcOverrides();
    all[key] = rows.map((r) => ({
      name: r.name,
      sem1: clampMark(r.sem1),
      sem2: clampMark(r.sem2),
    }));
    window.localStorage.setItem(DMC_OVERRIDE_STORAGE_KEY, JSON.stringify(all));
    window.dispatchEvent(new CustomEvent(DMC_UPDATED_EVENT));
    return true;
  } catch {
    return false;
  }
}

function clearDmcOverride(key: string): void {
  try {
    if (typeof window === 'undefined') return;
    const all = readSavedDmcOverrides();
    if (key in all) {
      delete all[key];
      window.localStorage.setItem(DMC_OVERRIDE_STORAGE_KEY, JSON.stringify(all));
      window.dispatchEvent(new CustomEvent(DMC_UPDATED_EVENT));
    }
  } catch {
    // ignore storage errors
  }
}

function normalizeSubjectKey(name: string): string {
  const clean = String(name || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
  if (clean.startsWith('urdu')) return 'urdu';
  if (clean.startsWith('eng')) return 'english';
  if (clean.startsWith('math')) return 'maths';
  if (clean.startsWith('sci') || clean.startsWith('bio') || clean.startsWith('phy')) {
    return 'science';
  }
  if (clean.startsWith('islam')) return 'islamiat';
  if (clean.includes('pak') && (clean.includes('stud') || clean === 'pak st')) {
    return 'pak study';
  }
  if (clean.startsWith('comp')) return 'computer';
  if (clean.includes('tarjum') || clean.includes('tarjam') || clean.includes('quran')) {
    return 'tarjuma quran';
  }
  return clean;
}

function findSubjectMark(list: DmcSubjectRow[] | undefined, targetName: string): number | null {
  if (!Array.isArray(list) || list.length === 0) return null;
  const targetKey = normalizeSubjectKey(targetName);
  const exact = list.find(
    (s) => String(s?.name || '').trim().toLowerCase() === targetName.toLowerCase(),
  );
  if (exact) return clampMark(exact.obtained);

  const fuzzy = list.find((s) => normalizeSubjectKey(s?.name || '') === targetKey);
  if (fuzzy) return clampMark(fuzzy.obtained);

  return null;
}

function buildInitialEightSubjects(
  dmc: DmcData,
  ignoreSavedOverride = false,
): DmcEightSubjectRow[] {
  if (!ignoreSavedOverride) {
    const saved = readSavedDmcOverrides()[getStudentStorageKey(dmc)];
    if (Array.isArray(saved) && saved.length === DMC_EIGHT_SUBJECTS.length) {
      return DMC_EIGHT_SUBJECTS.map((subName, idx) => ({
        name: subName,
        sem1: clampMark(saved[idx]?.sem1),
        sem2: clampMark(saved[idx]?.sem2),
      }));
    }
  }

  const sem1Source = dmc.sem1?.subjects ?? dmc.subjects;
  const sem2Source = dmc.sem2?.subjects;

  return DMC_EIGHT_SUBJECTS.map((subName) => {
    const m1 = findSubjectMark(sem1Source, subName);
    const m2 = findSubjectMark(sem2Source, subName);
    return {
      name: subName,
      sem1: m1 !== null ? m1 : 0,
      sem2: m2 !== null ? m2 : 0,
    };
  });
}

function computeDmcMetrics(rows: DmcEightSubjectRow[]) {
  const safeRows: ComputedDmcRow[] = DMC_EIGHT_SUBJECTS.map((name, idx) => {
    const source = rows[idx];
    const sem1 = clampMark(source?.sem1);
    const sem2 = clampMark(source?.sem2);
    const total = 200;
    const obtained = sem1 + sem2;
    const percentage = (obtained / total) * 100;
    const passed = obtained >= 66; // 33% of 200
    return { name, sem1, sem2, total, obtained, percentage, passed };
  });

  const totalSem1 = safeRows.reduce((sum, r) => sum + r.sem1, 0);
  const totalSem2 = safeRows.reduce((sum, r) => sum + r.sem2, 0);
  const totalObtained = safeRows.reduce((sum, r) => sum + r.obtained, 0);
  const percentage = (totalObtained / DMC_TOTAL_MARKS) * 100;
  const hasFailedSubject = safeRows.some((r) => !r.passed);
  const passed = totalObtained > 0 && percentage >= 33 && !hasFailedSubject;

  let grade = 'F';
  if (!passed) grade = 'F';
  else if (percentage >= 80) grade = 'A+';
  else if (percentage >= 70) grade = 'A';
  else if (percentage >= 60) grade = 'B';
  else if (percentage >= 50) grade = 'C';
  else if (percentage >= 40) grade = 'D';
  else grade = 'E';

  return {
    rows: safeRows,
    totalSem1,
    totalSem2,
    totalMarks: DMC_TOTAL_MARKS,
    totalObtained,
    percentage,
    grade,
    passed,
    resultLabel: passed ? ('PASS' as const) : ('FAIL' as const),
  };
}

/**
 * Pure HTML/CSS 11x11 QR-style verification matrix (no image, no SVG).
 */
function buildQrMatrix(seed: string): boolean[][] {
  const size = 11;
  const grid: boolean[][] = Array.from({ length: size }, () =>
    Array.from({ length: size }, () => false),
  );

  const drawFinder = (r0: number, c0: number) => {
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        grid[r0 + r][c0 + c] = true;
      }
    }
    grid[r0 + 1][c0 + 1] = false;
  };

  drawFinder(0, 0);
  drawFinder(0, size - 3);
  drawFinder(size - 3, 0);

  // Simple deterministic string hash for data modules
  let hash = 2166136261;
  const text = seed || 'GCMHS-SHANGLA';
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const inTopLeft = r < 4 && c < 4;
      const inTopRight = r < 4 && c >= size - 4;
      const inBottomLeft = r >= size - 4 && c < 4;
      if (inTopLeft || inTopRight || inBottomLeft) continue;

      hash ^= (r + 1) * 31 + (c + 1) * 17;
      hash = Math.imul(hash, 16777619);
      grid[r][c] = (Math.abs(hash) % 10) < 5;
    }
  }

  return grid;
}

function buildDownloadableDmcHtml(dmc: DmcData, rows: DmcEightSubjectRow[]): string {
  const metrics = computeDmcMetrics(rows);
  const classDisplay = `${dmc.classLabel}${dmc.sectionLabel ? ` (${dmc.sectionLabel})` : ''}`;
  const verifyCode = `GCMHS-${String(dmc.rollNo || '0').replace(/[^a-zA-Z0-9]/g, '') || '001'}`;
  const qrSeed = `${verifyCode}|${dmc.studentName}|${dmc.classLabel}|${metrics.totalObtained}/${metrics.totalMarks}`;
  const qrMatrix = buildQrMatrix(qrSeed);

  const tableRowsHtml = metrics.rows
    .map(
      (r, idx) => `
        <tr class="${idx % 2 === 1 ? 'alt' : ''}">
          <td class="sub-col">${escapeHtml(r.name)}</td>
          <td class="num-col">${r.sem1}</td>
          <td class="num-col">${r.sem2}</td>
          <td class="num-col muted-col">${r.total}</td>
          <td class="num-col obt-col ${r.passed ? 'ok' : 'fail'}">${r.obtained}</td>
          <td class="num-col pct-col">${safePct(r.percentage)}%</td>
        </tr>`,
    )
    .join('');

  const qrCellsHtml = qrMatrix
    .flat()
    .map((on) => `<span class="${on ? 'on' : 'off'}"></span>`)
    .join('');

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>DMC - ${escapeHtml(dmc.studentName)} (Roll ${escapeHtml(dmc.rollNo)})</title>
  <style>
    * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
    body { margin: 0; padding: 16px; background: #e6efe9; font-family: Arial, Helvetica, sans-serif; color: #0f5132; }
    .dmc { max-width: 820px; margin: 0 auto; background: #ffffff; border: 5px solid #0f5132; padding: 8px; box-shadow: 0 12px 30px rgba(15,81,50,0.22); }
    .frame { border: 3px solid #d4af37; outline: 1px solid #0f5132; background: #fffdf7; }
    .header { background: #0f5132; background-image: linear-gradient(180deg, #146c43 0%, #0f5132 70%, #0a3622 100%); color: #f6e08b; text-align: center; padding: 18px 14px 14px; border-bottom: 4px solid #d4af37; }
    .crest { width: 54px; height: 54px; margin: 0 auto 8px; border-radius: 50%; border: 3px solid #d4af37; background: #0a3622; display: flex; align-items: center; justify-content: center; font-family: Georgia, serif; font-size: 11px; font-weight: 900; letter-spacing: 0.08em; color: #f6e08b; box-shadow: inset 0 0 0 2px #f6e08b55; }
    .school { margin: 0; font-family: Georgia, 'Times New Roman', serif; font-size: 24px; font-weight: 900; letter-spacing: 0.06em; color: #f6e08b; }
    .motto { margin: 4px 0 10px; font-size: 11px; font-weight: 800; letter-spacing: 0.24em; color: #ffffff; text-transform: uppercase; }
    .title-band { display: inline-block; padding: 5px 18px; border: 2px solid #d4af37; background: #082f1d; color: #f6e08b; font-size: 12px; font-weight: 900; letter-spacing: 0.1em; border-radius: 3px; }
    .body { padding: 14px 14px 18px; }
    .info-grid { display: grid; grid-template-columns: 1fr 1fr; border: 1.5px solid #0f5132; background: #ffffff; margin-bottom: 12px; font-size: 12px; }
    .info-cell { padding: 7px 10px; border-bottom: 1px solid #c5d9cd; border-right: 1px solid #c5d9cd; }
    .info-cell:nth-child(even) { border-right: none; }
    .info-cell.full { grid-column: 1 / -1; border-bottom: none; border-right: none; }
    .lbl { font-weight: 800; color: #0f5132; margin-right: 4px; }
    .val { font-weight: 700; color: #111827; }
    .table-wrap { width: 100%; overflow-x: auto; }
    table { width: 100%; border-collapse: collapse; font-size: 11.5px; background: #fff; }
    th { background: #0f5132; color: #f6e08b; border: 1px solid #0f5132; border-bottom: 2.5px solid #d4af37; padding: 7px 5px; font-weight: 800; text-align: center; line-height: 1.25; }
    th.sub-col { text-align: left; padding-left: 8px; width: 24%; }
    td { border: 1px solid #b7cec0; padding: 6px 5px; text-align: center; color: #111827; }
    td.sub-col { text-align: left; padding-left: 8px; font-weight: 700; color: #0f5132; }
    td.muted-col { color: #374151; font-weight: 700; }
    td.obt-col { font-weight: 900; }
    td.obt-col.ok { color: #0f5132; }
    td.obt-col.fail { color: #991b1b; }
    td.pct-col { font-weight: 700; color: #0a3622; }
    tr.alt td { background: #f2f8f4; }
    tr.tot-row td { background: #e6f2ea; border-top: 2px solid #0f5132; font-weight: 900; color: #0f5132; }
    .summary { display: grid; grid-template-columns: repeat(5, 1fr); gap: 0; margin-top: 12px; border: 2px solid #d4af37; background: #0f5132; color: #fff; }
    .sum-item { padding: 8px 6px; text-align: center; border-right: 1px solid #d4af37aa; }
    .sum-item:last-child { border-right: none; }
    .sum-lbl { font-size: 9.5px; text-transform: uppercase; letter-spacing: 0.06em; color: #f6e08b; font-weight: 800; margin-bottom: 3px; }
    .sum-val { font-size: 14px; font-weight: 900; color: #ffffff; }
    .sum-val.pass { color: #86efac; }
    .sum-val.fail { color: #fca5a5; }
    .footer-row { display: grid; grid-template-columns: 1fr 1fr 1fr; align-items: end; gap: 14px; margin-top: 18px; padding-top: 8px; }
    .qr-wrap { text-align: left; }
    .qr-box { display: inline-block; padding: 5px; border: 2px solid #0f5132; background: #ffffff; }
    .qr-grid { display: grid; grid-template-columns: repeat(11, 5px); grid-template-rows: repeat(11, 5px); gap: 1px; }
    .qr-grid .on { background: #0f5132; }
    .qr-grid .off { background: #ffffff; }
    .qr-cap { font-size: 10px; font-weight: 800; color: #0f5132; margin-top: 4px; }
    .qr-id { font-size: 8.5px; color: #475569; font-weight: 700; }
    .sig-wrap { text-align: center; padding-bottom: 4px; }
    .sig-line { height: 54px; border-bottom: 2px solid #0f5132; width: 88%; margin: 0 auto 6px; }
    .sig-lbl { font-size: 11px; font-weight: 900; color: #0f5132; letter-spacing: 0.03em; }
    .seal-wrap { text-align: right; }
    .seal { display: inline-flex; flex-direction: column; align-items: center; justify-content: center; width: 88px; height: 88px; border-radius: 50%; border: 3px solid #b8860b; background: radial-gradient(circle at 35% 30%, #fff2b2 0%, #e5be49 48%, #b8860b 100%); box-shadow: inset 0 0 0 3px #0f5132, inset 0 0 0 5px #f6e08b; color: #0a3622; text-align: center; padding: 6px; font-weight: 900; line-height: 1.1; }
    .seal-sm { font-size: 7.5px; letter-spacing: 0.08em; }
    .seal-main { font-size: 9px; letter-spacing: 0.04em; margin: 2px 0; border-top: 1px solid #0f5132; border-bottom: 1px solid #0f5132; padding: 2px 3px; }
    .print-btn { display: block; margin: 16px auto 0; padding: 10px 26px; background: #0f5132; color: #f6e08b; border: 2px solid #d4af37; border-radius: 6px; font-weight: 800; cursor: pointer; }
    .gold-bar { height: 8px; background: linear-gradient(90deg, #b8860b 0%, #f6e08b 50%, #b8860b 100%); border-top: 2px solid #0f5132; }
    @media (max-width: 560px) {
      .info-grid { grid-template-columns: 1fr; }
      .info-cell { border-right: none; }
      .summary { grid-template-columns: repeat(2, 1fr); }
      .footer-row { grid-template-columns: 1fr; text-align: center; }
      .qr-wrap, .seal-wrap { text-align: center; }
    }
    @page { size: A4; margin: 8mm; }
    @media print { body { background: #fff; padding: 0; } .dmc { box-shadow: none; break-inside: avoid; } .print-btn { display: none; } }
  </style>
</head>
<body>
  <div class="dmc">
    <div class="frame">
      <div class="header">
        <div class="crest">GCMHS</div>
        <h1 class="school">GCMHS SHANGLA ALPURI</h1>
        <p class="motto">LEARN EXCEL SERVE</p>
        <div class="title-band">DETAILED MARKS CERTIFICATE</div>
      </div>

      <div class="body">
        <div class="info-grid">
          <div class="info-cell"><span class="lbl">Student Name:</span><span class="val">${escapeHtml(dmc.studentName || '—')}</span></div>
          <div class="info-cell"><span class="lbl">Father Name:</span><span class="val">${escapeHtml(dmc.fatherName || '—')}</span></div>
          <div class="info-cell"><span class="lbl">Class:</span><span class="val">${escapeHtml(classDisplay)}</span></div>
          <div class="info-cell"><span class="lbl">Roll No:</span><span class="val">${escapeHtml(dmc.rollNo || '—')}</span></div>
          <div class="info-cell full"><span class="lbl">Session:</span><span class="val">${escapeHtml(dmc.year || String(new Date().getFullYear()))}</span></div>
        </div>

        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th class="sub-col">Subject</th>
                <th>1st Semester Marks</th>
                <th>2nd Semester Marks</th>
                <th>Total Marks (200)</th>
                <th>Obtained Marks</th>
                <th>Percentage %</th>
              </tr>
            </thead>
            <tbody>
              ${tableRowsHtml}
              <tr class="tot-row">
                <td class="sub-col">GRAND TOTAL</td>
                <td>${metrics.totalSem1}</td>
                <td>${metrics.totalSem2}</td>
                <td>${metrics.totalMarks}</td>
                <td>${metrics.totalObtained}</td>
                <td>${safePct(metrics.percentage)}%</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="summary">
          <div class="sum-item"><div class="sum-lbl">Total Marks</div><div class="sum-val">${metrics.totalMarks}</div></div>
          <div class="sum-item"><div class="sum-lbl">Obtained Marks</div><div class="sum-val">${metrics.totalObtained}</div></div>
          <div class="sum-item"><div class="sum-lbl">Percentage</div><div class="sum-val">${safePct(metrics.percentage)}%</div></div>
          <div class="sum-item"><div class="sum-lbl">Grade</div><div class="sum-val">${escapeHtml(metrics.grade)}</div></div>
          <div class="sum-item"><div class="sum-lbl">Result</div><div class="sum-val ${metrics.passed ? 'pass' : 'fail'}">${metrics.resultLabel}</div></div>
        </div>

        <div class="footer-row">
          <div class="qr-wrap">
            <div class="qr-box"><div class="qr-grid">${qrCellsHtml}</div></div>
            <div class="qr-cap">Scan to Verify</div>
            <div class="qr-id">${escapeHtml(verifyCode)}</div>
          </div>
          <div class="sig-wrap">
            <div class="sig-line"></div>
            <div class="sig-lbl">Principal Signature</div>
          </div>
          <div class="seal-wrap">
            <div class="seal">
              <span class="seal-sm">★ GCMHS ★</span>
              <span class="seal-main">GCMHS OFFICIAL SEAL</span>
              <span class="seal-sm">ALPURI</span>
            </div>
          </div>
        </div>
      </div>

      <div class="gold-bar"></div>
    </div>
  </div>
  <button class="print-btn" onclick="window.print()">Print / Save as PDF</button>
</body>
</html>`;
}

export function downloadDmcFile(dmc: DmcData, rows?: DmcEightSubjectRow[]): void {
  try {
    const resolvedRows =
      Array.isArray(rows) && rows.length === DMC_EIGHT_SUBJECTS.length
        ? rows
        : buildInitialEightSubjects(dmc);
    const html = buildDownloadableDmcHtml(dmc, resolvedRows);
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const safeName = String(dmc.studentName || 'Student').replace(
      /[^a-zA-Z0-9_-]+/g,
      '_',
    );
    const a = document.createElement('a');
    a.href = url;
    a.download = `DMC_${safeName}_Roll_${dmc.rollNo || '0'}.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  } catch {
    // ignore download error safely
  }
}

export function printOnlyDmc(): void {
  try {
    document.body.classList.add('dmc-print-active');
    const cleanup = () => {
      document.body.classList.remove('dmc-print-active');
      window.removeEventListener('afterprint', cleanup);
    };
    window.addEventListener('afterprint', cleanup);
    window.print();
    setTimeout(cleanup, 1200);
  } catch {
    try {
      window.print();
    } catch {
      // ignore
    }
  }
}

interface DmcCertificateCardProps {
  dmc: DmcData;
  rows?: DmcEightSubjectRow[];
  editable?: boolean;
  onChangeMark?: (index: number, field: 'sem1' | 'sem2', rawValue: string) => void;
}

export function DmcCertificateCard({
  dmc,
  rows: externalRows,
  editable = false,
  onChangeMark,
}: DmcCertificateCardProps) {
  const [syncVersion, setSyncVersion] = useState(0);

  useEffect(() => {
    if (externalRows) return;
    const handleSync = () => setSyncVersion((v) => v + 1);
    window.addEventListener(DMC_UPDATED_EVENT, handleSync);
    window.addEventListener('storage', handleSync);
    return () => {
      window.removeEventListener(DMC_UPDATED_EVENT, handleSync);
      window.removeEventListener('storage', handleSync);
    };
  }, [externalRows]);

  const activeRows = useMemo(() => {
    void syncVersion;
    if (Array.isArray(externalRows) && externalRows.length === DMC_EIGHT_SUBJECTS.length) {
      return externalRows;
    }
    return buildInitialEightSubjects(dmc);
  }, [dmc, externalRows, syncVersion]);

  const metrics = useMemo(() => computeDmcMetrics(activeRows), [activeRows]);
  const classDisplay = `${dmc.classLabel}${dmc.sectionLabel ? ` (${dmc.sectionLabel})` : ''}`;
  const verifyCode = `GCMHS-${String(dmc.rollNo || '0').replace(/[^a-zA-Z0-9]/g, '') || '001'}`;
  const qrMatrix = useMemo(
    () =>
      buildQrMatrix(
        `${verifyCode}|${dmc.studentName}|${dmc.classLabel}|${metrics.totalObtained}/${metrics.totalMarks}`,
      ),
    [verifyCode, dmc.studentName, dmc.classLabel, metrics.totalObtained, metrics.totalMarks],
  );

  return (
    <div className="dmc-sheet mx-auto w-full bg-white p-1.5 font-sans text-[#0F5132] shadow-xl border-[5px] border-[#0F5132] sm:p-2">
      {/* Inner Gold Double Border (Pure HTML/CSS, zero images) */}
      <div className="relative border-[3px] border-[#D4AF37] bg-[#FFFDF7] outline-1 outline-[#0F5132]">
        {/* Decorative Gold Corner Accents (Pure CSS) */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-1 top-1 h-3.5 w-3.5 border-l-2 border-t-2 border-[#D4AF37]"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-1 top-1 h-3.5 w-3.5 border-r-2 border-t-2 border-[#D4AF37]"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-3 left-1 h-3.5 w-3.5 border-b-2 border-l-2 border-[#D4AF37]"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-3 right-1 h-3.5 w-3.5 border-b-2 border-r-2 border-[#D4AF37]"
        />

        {/* 1. HEADER: Green #0F5132 + Gold Border, Pure CSS Emblem */}
        <header className="border-b-4 border-[#D4AF37] bg-gradient-to-b from-[#146C43] via-[#0F5132] to-[#0A3622] px-4 pb-4 pt-5 text-center text-[#F6E08B]">
          {/* Pure CSS circular monogram (NO image, NO SVG) */}
          <div className="mx-auto mb-2 flex h-14 w-14 items-center justify-center rounded-full border-[3px] border-[#D4AF37] bg-[#0A3622] shadow-inner ring-2 ring-[#F6E08B]/40">
            <span className="font-serif text-[11px] font-black tracking-wider text-[#F6E08B]">
              GCMHS
            </span>
          </div>

          <h1 className="font-serif text-xl font-black tracking-[0.06em] text-[#F6E08B] sm:text-2xl">
            GCMHS SHANGLA ALPURI
          </h1>

          <p className="mt-1 text-[11px] font-extrabold uppercase tracking-[0.22em] text-white">
            LEARN EXCEL SERVE
          </p>

          <div className="mt-2.5 inline-block rounded-sm border-2 border-[#D4AF37] bg-[#082F1D] px-4 py-1 text-[11px] font-black uppercase tracking-[0.1em] text-[#F6E08B] sm:px-6 sm:text-xs">
            DETAILED MARKS CERTIFICATE
          </div>
        </header>

        <div className="px-3 pb-4 pt-3 sm:px-5 sm:pb-5">
          {/* 2. STUDENT DETAILS FIELDS */}
          <div className="grid grid-cols-1 border-[1.5px] border-[#0F5132] bg-white text-xs sm:grid-cols-2">
            <div className="border-b border-[#C5D9CD] px-3 py-2 sm:border-r">
              <span className="font-extrabold text-[#0F5132]">Student Name: </span>
              <strong className="font-bold text-[#111827]">{dmc.studentName || '—'}</strong>
            </div>
            <div className="border-b border-[#C5D9CD] px-3 py-2">
              <span className="font-extrabold text-[#0F5132]">Father Name: </span>
              <strong className="font-bold text-[#111827]">{dmc.fatherName || '—'}</strong>
            </div>
            <div className="border-b border-[#C5D9CD] px-3 py-2 sm:border-r">
              <span className="font-extrabold text-[#0F5132]">Class: </span>
              <strong className="font-bold text-[#111827]">{classDisplay}</strong>
            </div>
            <div className="border-b border-[#C5D9CD] px-3 py-2">
              <span className="font-extrabold text-[#0F5132]">Roll No: </span>
              <strong className="font-mono font-bold text-[#111827]">{dmc.rollNo || '—'}</strong>
            </div>
            <div className="px-3 py-2 sm:col-span-2">
              <span className="font-extrabold text-[#0F5132]">Session: </span>
              <strong className="font-mono font-bold text-[#111827]">
                {dmc.year || String(new Date().getFullYear())}
              </strong>
            </div>
          </div>

          {/* 3. MARKS TABLE (8 Subjects, 6 Columns, Auto-Calculating) */}
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[520px] border-collapse border border-[#0F5132] bg-white text-[11px] sm:text-xs">
              <thead>
                <tr className="bg-[#0F5132] text-[#F6E08B]">
                  <th className="w-[24%] border border-[#0F5132] border-b-[2.5px] border-b-[#D4AF37] px-2.5 py-2 text-left font-extrabold leading-tight">
                    Subject
                  </th>
                  <th className="w-[16%] border border-[#0F5132] border-b-[2.5px] border-b-[#D4AF37] px-1.5 py-2 text-center font-extrabold leading-tight">
                    1st Semester Marks
                  </th>
                  <th className="w-[16%] border border-[#0F5132] border-b-[2.5px] border-b-[#D4AF37] px-1.5 py-2 text-center font-extrabold leading-tight">
                    2nd Semester Marks
                  </th>
                  <th className="w-[14%] border border-[#0F5132] border-b-[2.5px] border-b-[#D4AF37] px-1.5 py-2 text-center font-extrabold leading-tight">
                    Total Marks (200)
                  </th>
                  <th className="w-[15%] border border-[#0F5132] border-b-[2.5px] border-b-[#D4AF37] px-1.5 py-2 text-center font-extrabold leading-tight">
                    Obtained Marks
                  </th>
                  <th className="w-[15%] border border-[#0F5132] border-b-[2.5px] border-b-[#D4AF37] px-1.5 py-2 text-center font-extrabold leading-tight">
                    Percentage %
                  </th>
                </tr>
              </thead>
              <tbody>
                {metrics.rows.map((row, idx) => (
                  <tr
                    key={row.name}
                    className={idx % 2 === 1 ? 'bg-[#F2F8F4]' : 'bg-white'}
                  >
                    <td className="border border-[#B7CEC0] px-2.5 py-1.5 text-left font-bold text-[#0F5132]">
                      {row.name}
                    </td>

                    <td className="border border-[#B7CEC0] px-1 py-1 text-center font-mono font-bold tabular-nums text-[#111827]">
                      {editable && onChangeMark ? (
                        <>
                          <input
                            type="number"
                            min={0}
                            max={100}
                            step={1}
                            value={row.sem1}
                            onFocus={(e) => e.target.select()}
                            onChange={(e) => onChangeMark(idx, 'sem1', e.target.value)}
                            aria-label={`${row.name} 1st Semester Marks`}
                            className="h-7 w-14 rounded border border-[#0F5132]/40 bg-[#FFFDF7] text-center font-mono text-xs font-extrabold tabular-nums text-[#0F5132] focus:border-[#0F5132] focus:bg-white focus:outline-none print:hidden"
                          />
                          <span className="hidden print:inline">{row.sem1}</span>
                        </>
                      ) : (
                        row.sem1
                      )}
                    </td>

                    <td className="border border-[#B7CEC0] px-1 py-1 text-center font-mono font-bold tabular-nums text-[#111827]">
                      {editable && onChangeMark ? (
                        <>
                          <input
                            type="number"
                            min={0}
                            max={100}
                            step={1}
                            value={row.sem2}
                            onFocus={(e) => e.target.select()}
                            onChange={(e) => onChangeMark(idx, 'sem2', e.target.value)}
                            aria-label={`${row.name} 2nd Semester Marks`}
                            className="h-7 w-14 rounded border border-[#0F5132]/40 bg-[#FFFDF7] text-center font-mono text-xs font-extrabold tabular-nums text-[#0F5132] focus:border-[#0F5132] focus:bg-white focus:outline-none print:hidden"
                          />
                          <span className="hidden print:inline">{row.sem2}</span>
                        </>
                      ) : (
                        row.sem2
                      )}
                    </td>

                    <td className="border border-[#B7CEC0] px-1.5 py-1.5 text-center font-mono font-bold tabular-nums text-[#374151]">
                      {row.total}
                    </td>

                    <td
                      className={`border border-[#B7CEC0] px-1.5 py-1.5 text-center font-mono font-black tabular-nums ${
                        row.passed ? 'text-[#0F5132]' : 'text-[#991B1B]'
                      }`}
                    >
                      {row.obtained}
                    </td>

                    <td className="border border-[#B7CEC0] px-1.5 py-1.5 text-center font-mono font-bold tabular-nums text-[#0A3622]">
                      {safePct(row.percentage)}%
                    </td>
                  </tr>
                ))}

                <tr className="bg-[#E6F2EA] font-black text-[#0F5132]">
                  <td className="border border-[#0F5132] px-2.5 py-2 text-left">
                    GRAND TOTAL
                  </td>
                  <td className="border border-[#0F5132] px-1.5 py-2 text-center font-mono tabular-nums">
                    {metrics.totalSem1}
                  </td>
                  <td className="border border-[#0F5132] px-1.5 py-2 text-center font-mono tabular-nums">
                    {metrics.totalSem2}
                  </td>
                  <td className="border border-[#0F5132] px-1.5 py-2 text-center font-mono tabular-nums">
                    {metrics.totalMarks}
                  </td>
                  <td className="border border-[#0F5132] px-1.5 py-2 text-center font-mono tabular-nums">
                    {metrics.totalObtained}
                  </td>
                  <td className="border border-[#0F5132] px-1.5 py-2 text-center font-mono tabular-nums">
                    {safePct(metrics.percentage)}%
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* 4. BOTTOM SUMMARY STRIP: Total Marks 1600 | Obtained | Percentage | Grade | Result */}
          <div className="mt-3 grid grid-cols-2 border-2 border-[#D4AF37] bg-[#0F5132] text-center text-white sm:grid-cols-5">
            <div className="border-b border-r border-[#D4AF37]/60 px-2 py-2 sm:border-b-0">
              <div className="text-[9.5px] font-extrabold uppercase tracking-wider text-[#F6E08B]">
                Total Marks
              </div>
              <div className="font-mono text-sm font-black tabular-nums sm:text-base">
                {metrics.totalMarks}
              </div>
            </div>

            <div className="border-b border-[#D4AF37]/60 px-2 py-2 sm:border-b-0 sm:border-r">
              <div className="text-[9.5px] font-extrabold uppercase tracking-wider text-[#F6E08B]">
                Obtained Marks
              </div>
              <div className="font-mono text-sm font-black tabular-nums sm:text-base">
                {metrics.totalObtained}
              </div>
            </div>

            <div className="border-b border-r border-[#D4AF37]/60 px-2 py-2 sm:border-b-0">
              <div className="text-[9.5px] font-extrabold uppercase tracking-wider text-[#F6E08B]">
                Percentage
              </div>
              <div className="font-mono text-sm font-black tabular-nums sm:text-base">
                {safePct(metrics.percentage)}%
              </div>
            </div>

            <div className="border-b border-[#D4AF37]/60 px-2 py-2 sm:border-b-0 sm:border-r">
              <div className="text-[9.5px] font-extrabold uppercase tracking-wider text-[#F6E08B]">
                Grade
              </div>
              <div className="text-sm font-black sm:text-base">{metrics.grade}</div>
            </div>

            <div className="col-span-2 px-2 py-2 sm:col-span-1">
              <div className="text-[9.5px] font-extrabold uppercase tracking-wider text-[#F6E08B]">
                Result
              </div>
              <div
                className={`text-sm font-black tracking-wide sm:text-base ${
                  metrics.passed ? 'text-[#86EFAC]' : 'text-[#FCA5A5]'
                }`}
              >
                {metrics.resultLabel}
              </div>
            </div>
          </div>

          {/* 5. BOTTOM ROW: Left QR Code Box | Center Principal Signature | Right Golden Round Seal */}
          <div className="mt-5 grid grid-cols-1 items-end gap-5 pt-2 sm:grid-cols-3">
            {/* Left: Pure CSS QR Code Box */}
            <div className="flex flex-col items-center sm:items-start">
              <div
                className="border-2 border-[#0F5132] bg-white p-1.5 shadow-2xs"
                aria-label="QR Code Verification Box"
              >
                <div className="grid grid-cols-11 gap-[1px]">
                  {qrMatrix.flat().map((on, i) => (
                    <span
                      key={i}
                      className={`block h-[5px] w-[5px] ${
                        on ? 'bg-[#0F5132]' : 'bg-white'
                      }`}
                    />
                  ))}
                </div>
              </div>
              <span className="mt-1 text-[10px] font-extrabold text-[#0F5132]">
                Scan to Verify
              </span>
              <span className="font-mono text-[8.5px] font-bold text-[#475569]">
                {verifyCode}
              </span>
            </div>

            {/* Center: Principal Signature Blank Line */}
            <div className="flex flex-col items-center pb-1">
              <div
                className="h-12 w-full max-w-[190px] border-b-2 border-[#0F5132]"
                aria-label="Principal Signature Line"
              />
              <span className="mt-1.5 text-[11px] font-black tracking-wide text-[#0F5132]">
                Principal Signature
              </span>
            </div>

            {/* Right: Pure CSS Golden Round Seal */}
            <div className="flex justify-center sm:justify-end">
              <div
                className="flex h-[90px] w-[90px] flex-col items-center justify-center rounded-full border-[3px] border-[#B8860B] bg-[radial-gradient(circle_at_35%_30%,#FFF2B2_0%,#E5BE49_48%,#B8860B_100%)] p-1.5 text-center text-[#0A3622] shadow-md"
                style={{
                  boxShadow:
                    'inset 0 0 0 3px #0F5132, inset 0 0 0 5px #F6E08B, 0 3px 8px rgba(15,81,50,0.22)',
                }}
                aria-label="GCMHS Official Seal"
              >
                <span className="text-[7px] font-black tracking-wider">★ GCMHS ★</span>
                <span className="my-0.5 border-y border-[#0F5132] px-1 py-0.5 text-[8.5px] font-black leading-tight tracking-tight">
                  GCMHS OFFICIAL SEAL
                </span>
                <span className="text-[7px] font-extrabold tracking-widest">ALPURI</span>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Gold Finish Bar (Pure CSS) */}
        <div className="h-2 border-t-2 border-[#0F5132] bg-gradient-to-r from-[#B8860B] via-[#F6E08B] to-[#B8860B]" />
      </div>
    </div>
  );
}

export function DmcPrintModal({ dmc, onClose }: DmcPrintModalProps) {
  const storageKey = useMemo(() => getStudentStorageKey(dmc), [dmc]);
  const [rows, setRows] = useState<DmcEightSubjectRow[]>(() =>
    buildInitialEightSubjects(dmc),
  );
  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'error'; text: string } | null>(
    null,
  );

  useEffect(() => {
    setRows(buildInitialEightSubjects(dmc));
    setStatusMsg(null);
  }, [dmc]);

  useEffect(() => {
    try {
      document.body.classList.add('dmc-print-active');
    } catch {
      // ignore
    }
    return () => {
      try {
        document.body.classList.remove('dmc-print-active');
      } catch {
        // ignore
      }
    };
  }, []);

  useEffect(() => {
    if (!statusMsg) return;
    const timer = setTimeout(() => setStatusMsg(null), 3200);
    return () => clearTimeout(timer);
  }, [statusMsg]);

  const handleChangeMark = (index: number, field: 'sem1' | 'sem2', rawValue: string) => {
    if (rawValue === '') {
      setRows((prev) =>
        prev.map((row, idx) => (idx === index ? { ...row, [field]: 0 } : row)),
      );
      return;
    }

    const num = Number(rawValue);
    if (!Number.isFinite(num) || num < 0 || num > 100) {
      setStatusMsg({
        type: 'error',
        text: 'Please sahi likhein — Marks must be a number between 0 and 100.',
      });
      return;
    }

    setRows((prev) =>
      prev.map((row, idx) =>
        idx === index ? { ...row, [field]: Math.round(num) } : row,
      ),
    );
  };

  const handleSaveMarks = () => {
    const saved = saveDmcOverride(storageKey, rows);
    if (saved) {
      setStatusMsg({
        type: 'ok',
        text: `DMC marks saved for ${dmc.studentName}. Total, Obtained & % updated!`,
      });
    } else {
      setStatusMsg({
        type: 'error',
        text: 'Could not save DMC marks in browser storage.',
      });
    }
  };

  const handleResetMarks = () => {
    clearDmcOverride(storageKey);
    setRows(buildInitialEightSubjects(dmc, true));
    setStatusMsg({
      type: 'ok',
      text: 'Reset DMC marks to student class record.',
    });
  };

  return (
    <div
      className="dmc-modal-backdrop fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/65 p-2.5 backdrop-blur-xs sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="DMC Print View"
    >
      <div className="my-auto flex max-h-[96vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border-2 border-[#D4AF37] bg-white shadow-2xl">
        {/* Top Action Bar (hidden when printing) */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#D4AF37] bg-[#0F5132] px-4 py-3 text-white print:hidden">
          <span className="text-sm font-black italic tracking-wide text-[#FFE082]">
            DMC — {dmc.studentName} (Roll #{dmc.rollNo})
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleSaveMarks}
              className="btn-wave inline-flex items-center gap-1.5 rounded-[20px] bg-gradient-to-r from-emerald-500 via-green-600 to-teal-600 px-3.5 py-1.5 text-xs font-extrabold italic text-white border border-white/40 hover:opacity-95 whitespace-nowrap"
            >
              <Save className="h-3.5 w-3.5" />
              Save Marks
            </button>
            <button
              type="button"
              onClick={handleResetMarks}
              className="btn-wave inline-flex items-center gap-1.5 rounded-[20px] border border-white/60 bg-white/20 px-3 py-1.5 text-xs font-bold italic text-white hover:bg-white/30 whitespace-nowrap"
              title="Reset to class record marks"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
            <button
              type="button"
              onClick={() => downloadDmcFile(dmc, rows)}
              className="btn-wave inline-flex items-center gap-1.5 rounded-[20px] bg-gradient-to-r from-orange-500 via-pink-500 to-purple-600 px-3.5 py-1.5 text-xs font-extrabold italic text-white border border-[#D4AF37] hover:opacity-95 whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5" />
              Download DMC
            </button>
            <button
              type="button"
              onClick={printOnlyDmc}
              className="btn-wave inline-flex items-center gap-1.5 rounded-[20px] bg-gradient-to-r from-pink-500 via-purple-600 to-blue-600 px-3.5 py-1.5 text-xs font-extrabold italic text-white border border-white/40 hover:opacity-95 whitespace-nowrap"
            >
              <Printer className="h-3.5 w-3.5" />
              Print DMC
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close DMC"
              className="rounded-[20px] border border-white/50 bg-white/15 p-1.5 text-white hover:bg-white/25"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Teacher Helper + Status Alert (hidden when printing) */}
        <div className="border-b border-[#D4AF37]/40 bg-[#F2F8F4] px-4 py-2 text-xs font-semibold text-[#0F5132] print:hidden">
          {statusMsg ? (
            <span
              className={
                statusMsg.type === 'error'
                  ? 'font-extrabold text-[#991B1B]'
                  : 'font-extrabold text-[#0F5132]'
              }
            >
              {statusMsg.text}
            </span>
          ) : (
            <span>
              Teacher can enter <strong>1st Semester</strong> and{' '}
              <strong>2nd Semester</strong> marks (0–100) directly inside the table —
              Total (200), Obtained, Percentage %, Grade &amp; Result auto-calculate.
            </span>
          )}
        </div>

        {/* Printable DMC Certificate */}
        <div className="portal-scroll flex-1 overflow-y-auto bg-[#E6EFE9] p-3 sm:p-5">
          <DmcCertificateCard
            dmc={dmc}
            rows={rows}
            editable={true}
            onChangeMark={handleChangeMark}
          />
        </div>
      </div>
    </div>
  );
}
