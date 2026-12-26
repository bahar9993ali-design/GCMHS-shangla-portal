import { useEffect } from 'react';
import { Download, Printer, X } from 'lucide-react';
import { SchoolLogo } from './SchoolLogo';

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

interface DmcPrintModalProps {
  dmc: DmcData;
  onClose: () => void;
}

interface CombinedSubjectRow {
  name: string;
  sem1Max: number;
  sem1Obt: number;
  sem2Max: number;
  sem2Obt: number;
  totalMax: number;
  totalObt: number;
  passed: boolean;
}

function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function safePct(value: unknown): string {
  const num = Number(value);
  return Number.isFinite(num) ? num.toFixed(1) : '0.0';
}

function buildCombinedRows(
  sem1Subjects: DmcSubjectRow[],
  sem2Subjects: DmcSubjectRow[],
): CombinedSubjectRow[] {
  const s1List = Array.isArray(sem1Subjects) ? sem1Subjects : [];
  const s2List = Array.isArray(sem2Subjects) ? sem2Subjects : [];
  const count = Math.max(s1List.length, s2List.length);
  const rows: CombinedSubjectRow[] = [];

  for (let i = 0; i < count; i++) {
    const s1 = s1List[i];
    const s2ByName =
      s1 &&
      s2List.find(
        (item) =>
          item?.name?.trim().toLowerCase() === s1.name?.trim().toLowerCase(),
      );
    const s2 = s2ByName || s2List[i];

    const sem1Max = Number(s1?.total) || 100;
    const sem1Obt = Number(s1?.obtained) || 0;
    const sem2Max = Number(s2?.total) || 100;
    const sem2Obt = Number(s2?.obtained) || 0;
    const totalMax = sem1Max + sem2Max;
    const totalObt = sem1Obt + sem2Obt;
    const passed = totalObt >= Math.ceil(totalMax * 0.33);

    rows.push({
      name: s1?.name || s2?.name || `Subject ${i + 1}`,
      sem1Max,
      sem1Obt,
      sem2Max,
      sem2Obt,
      totalMax,
      totalObt,
      passed,
    });
  }
  return rows;
}

function buildRowsHtml(subjects: DmcSubjectRow[]): string {
  const list = Array.isArray(subjects) ? subjects : [];
  return list
    .map((sub, idx) => {
      const total = Number(sub?.total) || 100;
      const obtained = Number(sub?.obtained) || 0;
      const passed = obtained >= Math.ceil(total * 0.33);
      return `
        <tr>
          <td style="text-align:center;">${idx + 1}</td>
          <td><strong>${escapeHtml(sub?.name || `Subject ${idx + 1}`)}</strong></td>
          <td style="text-align:center;">${total}</td>
          <td style="text-align:center;"><strong>${obtained}</strong></td>
          <td style="text-align:center;color:${passed ? '#065f46' : '#991b1b'};font-weight:800;">${passed ? 'PASS' : 'FAIL'}</td>
        </tr>`;
    })
    .join('');
}

function buildCombinedRowsHtml(rows: CombinedSubjectRow[]): string {
  return rows
    .map(
      (row, idx) => `
        <tr>
          <td style="text-align:center;">${idx + 1}</td>
          <td><strong>${escapeHtml(row.name)}</strong></td>
          <td style="text-align:center;color:#1e3a8a;">${row.sem1Obt}</td>
          <td style="text-align:center;color:#065f46;">${row.sem2Obt}</td>
          <td style="text-align:center;color:${row.passed ? '#0c234b' : '#991b1b'};"><strong>${row.totalObt}</strong></td>
        </tr>`,
    )
    .join('');
}

function buildDownloadableDmcHtml(dmc: DmcData): string {
  const hasTwoSemesters = Boolean(dmc.sem1 && dmc.sem2);
  const classText = `${dmc.classLabel}${dmc.sectionLabel ? ` (${dmc.sectionLabel})` : ''}`;
  const combinedRows =
    hasTwoSemesters && dmc.sem1 && dmc.sem2
      ? buildCombinedRows(dmc.sem1.subjects, dmc.sem2.subjects)
      : [];

  const tableSectionHtml =
    hasTwoSemesters && dmc.sem1 && dmc.sem2
      ? `
    <div class="sem-label">1st Semester + 2nd Semester Combined Result</div>
    <table class="marks">
      <thead>
        <tr>
          <th style="width:10%;">S.#</th>
          <th style="text-align:left;width:36%;">Subject</th>
          <th style="width:17%;">1st (100)</th>
          <th style="width:17%;">2nd (100)</th>
          <th style="width:20%;">Obtained (200)</th>
        </tr>
      </thead>
      <tbody>
        ${buildCombinedRowsHtml(combinedRows)}
        <tr class="subtotal">
          <td colspan="2" style="text-align:right;">FINAL TOTAL</td>
          <td style="text-align:center;">${dmc.sem1.obtainedMarks}</td>
          <td style="text-align:center;">${dmc.sem2.obtainedMarks}</td>
          <td style="text-align:center;">${dmc.obtainedMarks}/${dmc.totalMarks}</td>
        </tr>
      </tbody>
    </table>

    <div class="eq-bar">
      1st Sem: <strong>${dmc.sem1.obtainedMarks}</strong> (${safePct(dmc.sem1.percentage)}%)
      &nbsp;+&nbsp;
      2nd Sem: <strong>${dmc.sem2.obtainedMarks}</strong> (${safePct(dmc.sem2.percentage)}%)
      &nbsp;=&nbsp;
      FINAL: <strong>${dmc.obtainedMarks}/${dmc.totalMarks} (${safePct(dmc.percentage)}%)</strong>
    </div>`
      : `
    <table class="marks">
      <thead>
        <tr>
          <th style="width:44px;">S.#</th>
          <th style="text-align:left;">Subject</th>
          <th style="width:120px;">Maximum Marks</th>
          <th style="width:120px;">Obtained Marks</th>
          <th style="width:92px;">Remarks</th>
        </tr>
      </thead>
      <tbody>
        ${buildRowsHtml(dmc.subjects)}
      </tbody>
    </table>`;

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>DMC - ${escapeHtml(dmc.studentName)} (Roll ${escapeHtml(dmc.rollNo)})</title>
  <style>
    * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
    body { font-family: Georgia, 'Times New Roman', serif; background: #e8eef7; margin: 0; padding: 18px; color: #0c234b; }
    .dmc { max-width: 820px; margin: 0 auto; background: #fff; border: 3px solid #0c234b; box-shadow: 0 12px 32px rgba(12,35,75,0.18); position: relative; overflow: hidden; }
    .inner { padding: 0 12px 12px; }
    .logo-wrap { text-align: center; margin-top: -54px; position: relative; z-index: 2; }
    .logo-circle { display: inline-flex; width: 78px; height: 78px; border-radius: 50%; background: #fff; border: 4px solid #d4af37; align-items: center; justify-content: center; box-shadow: 0 4px 12px rgba(12,35,75,0.22); }
    .slogan { margin: 5px 0 8px; font-family: Arial, sans-serif; font-size: 11px; font-weight: 800; letter-spacing: 0.14em; color: #0c234b; text-transform: uppercase; }
    .title-bar { text-align: center; margin: 0 auto 14px; }
    .title-pill { display: inline-block; background: #0c234b; color: #f8e59b; border: 2px solid #d4af37; outline: 2px solid #0c234b; padding: 6px 20px; font-family: Arial, sans-serif; font-size: 12px; font-weight: 900; letter-spacing: 0.06em; border-radius: 4px; }
    .info { width: 100%; border-collapse: collapse; margin-bottom: 12px; font-family: Arial, sans-serif; font-size: 11.5px; }
    .info td { padding: 6px 8px; border: 1px solid #9ab0cf; background: #f8fbff; width: 50%; }
    .info .lbl { color: #0c234b; font-weight: 800; }
    .sem-label { font-family: Arial, sans-serif; font-size: 11px; font-weight: 900; color: #0c234b; text-transform: uppercase; letter-spacing: 0.04em; margin-bottom: 4px; }
    .marks { width: 100%; table-layout: fixed; border-collapse: collapse; font-family: Arial, sans-serif; font-size: 11px; }
    .marks th { background: #0c234b; color: #ffffff; padding: 6px 3px; border: 1px solid #0c234b; font-weight: 800; line-height: 1.2; }
    .marks td { padding: 5px 4px; border: 1px solid #9ab0cf; color: #111827; word-wrap: break-word; }
    .marks tr:nth-child(even) td { background: #f4f8fd; }
    .marks tr.subtotal td { background: #e6effa; font-weight: 800; color: #0c234b; }
    @media (min-width: 640px) { .inner { padding: 0 24px 12px; } .marks { font-size: 12px; } .marks th, .marks td { padding: 6px 7px; } }
    .eq-bar { margin-top: 8px; padding: 7px 10px; background: #fff9e6; border: 1px solid #d4af37; text-align: center; font-family: Arial, sans-serif; font-size: 11px; color: #4a3500; }
    .bottom { display: flex; justify-content: space-between; align-items: stretch; gap: 20px; margin-top: 14px; font-family: Arial, sans-serif; }
    .sum-box { flex: 1.1; background: #e8f1fb; border: 2px solid #7fa3d4; border-radius: 6px; padding: 10px 14px; }
    .sum-row { display: flex; justify-content: space-between; padding: 3px 0; font-size: 12px; border-bottom: 1px dashed #b4cae8; }
    .sum-row:last-child { border-bottom: none; }
    .sum-row strong { color: #0c234b; }
    .sig-col { flex: 0.9; display: flex; flex-direction: column; justify-content: flex-end; }
    .sig-box { height: 74px; border: 2px solid #0c234b; border-radius: 6px; background: #fff; }
    .sig-lbl { margin-top: 5px; text-align: center; font-size: 12px; font-weight: 900; color: #0c234b; letter-spacing: 0.03em; }
    .print-btn { display: block; margin: 16px auto 0; padding: 10px 24px; background: #0c234b; color: #f8e59b; border: 2px solid #d4af37; border-radius: 6px; font-family: Arial, sans-serif; font-weight: 800; cursor: pointer; }
    @page { size: A4; margin: 8mm; }
    @media print { body { background: #fff; padding: 0; } .dmc { box-shadow: none; page-break-after: always; break-inside: avoid; } .print-btn { display: none; } }
  </style>
</head>
<body>
  <div class="dmc">
    <svg viewBox="0 0 800 135" width="100%" style="display:block;" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <path id="topArcHtml" d="M 95,94 Q 400,24 705,94" fill="none" />
        <linearGradient id="goldTop" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="#b8860b" />
          <stop offset="50%" stop-color="#f7df8b" />
          <stop offset="100%" stop-color="#b8860b" />
        </linearGradient>
      </defs>
      <path d="M0,0 H800 V92 Q400,152 0,92 Z" fill="url(#goldTop)" />
      <path d="M0,0 H800 V82 Q400,142 0,82 Z" fill="#0c234b" />
      <text fill="#f7df8b" font-family="Georgia, serif" font-size="30" font-weight="800" letter-spacing="2.2">
        <textPath href="#topArcHtml" startOffset="50%" text-anchor="middle">GCMHS SHANGLA, ALPURI</textPath>
      </text>
    </svg>

    <div class="logo-wrap">
      <div class="logo-circle">
        <svg viewBox="0 0 64 64" width="52" height="52" xmlns="http://www.w3.org/2000/svg">
          <path d="M6 40 L24 18 L34 30 L42 21 L58 40 Z" fill="#0c234b" />
          <path d="M24 18 L29 24 L24 23 L19 25 Z" fill="#f7df8b" />
          <path d="M42 21 L47 27 L42 26 L37 28 Z" fill="#f7df8b" />
          <path d="M12 42 Q22 38 32 43 Q42 38 52 42 V50 Q42 46 32 51 Q22 46 12 50 Z" fill="#d4af37" stroke="#0c234b" stroke-width="2" />
        </svg>
      </div>
      <div class="slogan">Learn • Excel • Serve</div>
    </div>

    <div class="inner">
      <div class="title-bar">
        <span class="title-pill">DETAILED MARKS CERTIFICATE (DMC)</span>
      </div>

      <table class="info">
        <tr>
          <td><span class="lbl">Student Name:</span> ${escapeHtml(dmc.studentName)}</td>
          <td><span class="lbl">Father Name:</span> ${escapeHtml(dmc.fatherName || '—')}</td>
        </tr>
        <tr>
          <td><span class="lbl">Class:</span> ${escapeHtml(classText)}</td>
          <td><span class="lbl">Roll No:</span> ${escapeHtml(dmc.rollNo)}</td>
        </tr>
        <tr>
          <td><span class="lbl">Session:</span> ${escapeHtml(dmc.year)}</td>
          <td><span class="lbl">Result:</span> <strong style="color:${dmc.statusLabel === 'PASS' ? '#065f46' : '#991b1b'};">${dmc.statusLabel}</strong></td>
        </tr>
      </table>

      ${tableSectionHtml}

      <div class="bottom">
        <div class="sum-box">
          <div class="sum-row"><span>Total Marks:</span><strong>${dmc.totalMarks}</strong></div>
          <div class="sum-row"><span>Obtained Marks:</span><strong>${dmc.obtainedMarks}</strong></div>
          <div class="sum-row"><span>Percentage:</span><strong>${safePct(dmc.percentage)}%</strong></div>
          <div class="sum-row"><span>Grade:</span><strong>${escapeHtml(dmc.grade)}${dmc.position ? ` &nbsp;(Pos: ${escapeHtml(dmc.position)})` : ''}</strong></div>
        </div>
        <div class="sig-col">
          <div class="sig-box"></div>
          <div class="sig-lbl">Principal Signature</div>
        </div>
      </div>
    </div>

    <svg viewBox="0 0 800 72" width="100%" style="display:block;" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="goldBot" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="#b8860b" />
          <stop offset="50%" stop-color="#f7df8b" />
          <stop offset="100%" stop-color="#b8860b" />
        </linearGradient>
      </defs>
      <path d="M0,72 V24 Q400,-18 800,24 V72 Z" fill="url(#goldBot)" />
      <path d="M0,72 V34 Q400,-6 800,34 V72 Z" fill="#0c234b" />
      <polygon points="400,22 405,36 420,36 408,45 412,59 400,50 388,59 392,45 380,36 395,36" fill="#f7df8b" stroke="#b8860b" stroke-width="1" />
    </svg>
  </div>
  <button class="print-btn" onclick="window.print()">Print / Save as PDF</button>
</body>
</html>`;
}

export function downloadDmcFile(dmc: DmcData): void {
  try {
    const html = buildDownloadableDmcHtml(dmc);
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
    // ignore download error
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
    window.print();
  }
}

function MarksTable({
  label,
  subjects,
  subtotal,
}: {
  label?: string;
  subjects: DmcSubjectRow[];
  subtotal?: { totalMarks: number; obtainedMarks: number; percentage: number; title: string };
}) {
  const list = Array.isArray(subjects) ? subjects : [];
  return (
    <div className="mt-2.5">
      {label && (
        <p className="mb-1 text-[11px] font-black uppercase tracking-wider text-[#0C234B]">
          {label}
        </p>
      )}
      <div className="overflow-x-auto">
        <table className="w-full border-collapse border border-[#9AB0CF] font-sans text-xs">
          <thead>
            <tr className="bg-[#0C234B] text-white">
              <th className="w-10 border border-[#0C234B] px-2 py-1.5 text-center font-extrabold">
                S.#
              </th>
              <th className="border border-[#0C234B] px-3 py-1.5 text-left font-extrabold">
                Subject
              </th>
              <th className="w-28 border border-[#0C234B] px-2 py-1.5 text-center font-extrabold">
                Maximum Marks
              </th>
              <th className="w-28 border border-[#0C234B] px-2 py-1.5 text-center font-extrabold">
                Obtained Marks
              </th>
              <th className="w-24 border border-[#0C234B] px-2 py-1.5 text-center font-extrabold">
                Remarks
              </th>
            </tr>
          </thead>
          <tbody>
            {list.map((sub, idx) => {
              const total = Number(sub?.total) || 100;
              const obtained = Number(sub?.obtained) || 0;
              const passed = obtained >= Math.ceil(total * 0.33);
              return (
                <tr
                  key={`${sub?.name || 'sub'}-${idx}`}
                  className={idx % 2 === 1 ? 'bg-[#F4F8FD]' : 'bg-white'}
                >
                  <td className="border border-[#9AB0CF] px-2 py-1 text-center font-mono tabular-nums text-[#0C234B]">
                    {idx + 1}
                  </td>
                  <td className="border border-[#9AB0CF] px-3 py-1 font-semibold text-[#111827]">
                    {sub?.name || `Subject ${idx + 1}`}
                  </td>
                  <td className="border border-[#9AB0CF] px-2 py-1 text-center font-mono tabular-nums text-[#111827]">
                    {total}
                  </td>
                  <td className="border border-[#9AB0CF] px-2 py-1 text-center font-mono font-extrabold tabular-nums text-[#0C234B]">
                    {obtained}
                  </td>
                  <td
                    className={`border border-[#9AB0CF] px-2 py-1 text-center font-extrabold ${
                      passed ? 'text-[#065F46]' : 'text-[#991B1B]'
                    }`}
                  >
                    {passed ? 'PASS' : 'FAIL'}
                  </td>
                </tr>
              );
            })}
            {subtotal && (
              <tr className="bg-[#E6EFFA] font-extrabold text-[#0C234B]">
                <td
                  colSpan={2}
                  className="border border-[#9AB0CF] px-3 py-1 text-right"
                >
                  {subtotal.title}
                </td>
                <td className="border border-[#9AB0CF] px-2 py-1 text-center font-mono tabular-nums">
                  {subtotal.totalMarks}
                </td>
                <td className="border border-[#9AB0CF] px-2 py-1 text-center font-mono tabular-nums">
                  {subtotal.obtainedMarks}
                </td>
                <td className="border border-[#9AB0CF] px-2 py-1 text-center font-mono tabular-nums">
                  {safePct(subtotal.percentage)}%
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function DmcCertificateCard({ dmc }: { dmc: DmcData }) {
  const hasTwoSemesters = Boolean(dmc.sem1 && dmc.sem2);
  const classDisplay = `${dmc.classLabel}${dmc.sectionLabel ? ` (${dmc.sectionLabel})` : ''}`;
  const combinedRows =
    hasTwoSemesters && dmc.sem1 && dmc.sem2
      ? buildCombinedRows(dmc.sem1.subjects, dmc.sem2.subjects)
      : [];

  return (
    <div className="dmc-sheet mx-auto w-full overflow-hidden border-[3px] border-[#0C234B] bg-white text-[#0C234B] shadow-lg">
      {/* 1. TOP DARK BLUE + GOLDEN CURVE WITH ARCHED TITLE */}
      <div className="relative bg-white">
        <svg viewBox="0 0 800 132" className="block w-full" aria-hidden="true">
          <defs>
            <path id="dmcTopArc" d="M 90,94 Q 400,22 710,94" fill="none" />
            <linearGradient id="dmcGoldTop" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#B8860B" />
              <stop offset="50%" stopColor="#F7DF8B" />
              <stop offset="100%" stopColor="#B8860B" />
            </linearGradient>
          </defs>
          <path d="M0,0 H800 V92 Q400,152 0,92 Z" fill="url(#dmcGoldTop)" />
          <path d="M0,0 H800 V82 Q400,142 0,82 Z" fill="#0C234B" />
          <text
            fill="#F7DF8B"
            fontFamily="Georgia, serif"
            fontSize="30"
            fontWeight="800"
            letterSpacing="2.2"
          >
            <textPath href="#dmcTopArc" startOffset="50%" textAnchor="middle">
              GCMHS SHANGLA, ALPURI
            </textPath>
          </text>
        </svg>

        {/* Centered School Logo + Learn • Excel • Serve */}
        <div className="-mt-11 flex flex-col items-center sm:-mt-14">
          <div className="rounded-full border-4 border-[#D4AF37] bg-white p-1 shadow-md">
            <SchoolLogo
              sizeClass="h-16 w-16 sm:h-20 sm:w-20"
              alt="GCMHS Shangla, Alpuri"
            />
          </div>
          <p className="mt-1.5 font-sans text-[11px] font-extrabold uppercase tracking-[0.18em] text-[#0C234B]">
            Learn • Excel • Serve
          </p>
        </div>
      </div>

      <div className="px-3.5 pb-3 pt-2 sm:px-7">
        {/* 2. DARK BLUE + GOLDEN BORDER TITLE BANNER */}
        <div className="text-center">
          <div className="inline-block rounded border-2 border-[#D4AF37] bg-[#0C234B] px-5 py-1.5 font-sans text-xs font-black tracking-[0.08em] text-[#F7DF8B] ring-2 ring-[#0C234B] sm:px-8 sm:text-sm">
            DETAILED MARKS CERTIFICATE (DMC)
          </div>
        </div>

        {/* 3. STUDENT INFO (AUTO-FILLED FROM TEACHER RECORDS) */}
        <div className="mt-3.5 grid grid-cols-1 border border-[#9AB0CF] bg-[#F8FBFF] font-sans text-xs sm:grid-cols-2">
          <div className="border-b border-[#9AB0CF] px-3 py-1.5 sm:border-r">
            <span className="font-extrabold text-[#0C234B]">Student Name: </span>
            <strong className="text-[#111827]">{dmc.studentName}</strong>
          </div>
          <div className="border-b border-[#9AB0CF] px-3 py-1.5">
            <span className="font-extrabold text-[#0C234B]">Father Name: </span>
            <strong className="text-[#111827]">{dmc.fatherName || '—'}</strong>
          </div>
          <div className="border-b border-[#9AB0CF] px-3 py-1.5 sm:border-r">
            <span className="font-extrabold text-[#0C234B]">Class: </span>
            <strong className="text-[#111827]">{classDisplay}</strong>
          </div>
          <div className="border-b border-[#9AB0CF] px-3 py-1.5">
            <span className="font-extrabold text-[#0C234B]">Roll No: </span>
            <strong className="font-mono text-[#111827]">{dmc.rollNo}</strong>
          </div>
          <div className="border-b border-[#9AB0CF] px-3 py-1.5 sm:border-b-0 sm:border-r">
            <span className="font-extrabold text-[#0C234B]">Session: </span>
            <strong className="font-mono text-[#111827]">{dmc.year}</strong>
          </div>
          <div className="px-3 py-1.5">
            <span className="font-extrabold text-[#0C234B]">Result: </span>
            <strong
              className={
                dmc.statusLabel === 'PASS'
                  ? 'font-black text-[#065F46]'
                  : 'font-black text-[#991B1B]'
              }
            >
              {dmc.statusLabel}
            </strong>
          </div>
        </div>

        {/* 4. MARKS TABLE: MOBILE-FIT COMBINED 1ST + 2ND SEMESTER */}
        {hasTwoSemesters && dmc.sem1 && dmc.sem2 ? (
          <div className="mt-3">
            <p className="mb-1 text-[11px] font-black uppercase tracking-wider text-[#0C234B]">
              1st Semester + 2nd Semester Combined Result
            </p>
            <div className="w-full overflow-hidden rounded-sm">
              <table className="w-full table-fixed border-collapse border border-[#9AB0CF] font-sans text-[11px] sm:text-xs">
                <thead>
                  <tr className="bg-[#0C234B] text-white">
                    <th className="w-[10%] border border-[#0C234B] px-1 py-1.5 text-center font-extrabold leading-tight sm:px-1.5">
                      S.#
                    </th>
                    <th className="w-[34%] border border-[#0C234B] px-1.5 py-1.5 text-left font-extrabold leading-tight sm:px-2.5">
                      Subject
                    </th>
                    <th className="w-[17%] border border-[#0C234B] px-1 py-1.5 text-center font-extrabold leading-tight sm:px-1.5">
                      1st (100)
                    </th>
                    <th className="w-[17%] border border-[#0C234B] px-1 py-1.5 text-center font-extrabold leading-tight sm:px-1.5">
                      2nd (100)
                    </th>
                    <th className="w-[22%] border border-[#0C234B] px-1 py-1.5 text-center font-extrabold leading-tight sm:px-1.5">
                      Obtained (200)
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {combinedRows.map((row, idx) => (
                    <tr
                      key={`${row.name}-${idx}`}
                      className={idx % 2 === 1 ? 'bg-[#F4F8FD]' : 'bg-white'}
                    >
                      <td className="border border-[#9AB0CF] px-1 py-1 text-center font-mono tabular-nums text-[#0C234B]">
                        {idx + 1}
                      </td>
                      <td className="truncate border border-[#9AB0CF] px-1.5 py-1 font-semibold text-[#111827] sm:px-2.5">
                        {row.name}
                      </td>
                      <td className="border border-[#9AB0CF] px-1 py-1 text-center font-mono font-bold tabular-nums text-[#1E3A8A]">
                        {row.sem1Obt}
                      </td>
                      <td className="border border-[#9AB0CF] px-1 py-1 text-center font-mono font-bold tabular-nums text-[#065F46]">
                        {row.sem2Obt}
                      </td>
                      <td
                        className={`border border-[#9AB0CF] px-1 py-1 text-center font-mono font-black tabular-nums ${
                          row.passed ? 'text-[#0C234B]' : 'text-[#991B1B]'
                        }`}
                      >
                        {row.totalObt}
                      </td>
                    </tr>
                  ))}
                  <tr className="bg-[#E6EFFA] font-extrabold text-[#0C234B]">
                    <td
                      colSpan={2}
                      className="border border-[#9AB0CF] px-1.5 py-1.5 text-right sm:px-2.5"
                    >
                      FINAL TOTAL
                    </td>
                    <td className="border border-[#9AB0CF] px-1 py-1.5 text-center font-mono tabular-nums text-[#1E3A8A]">
                      {dmc.sem1.obtainedMarks}
                    </td>
                    <td className="border border-[#9AB0CF] px-1 py-1.5 text-center font-mono tabular-nums text-[#065F46]">
                      {dmc.sem2.obtainedMarks}
                    </td>
                    <td className="border border-[#9AB0CF] px-1 py-1.5 text-center font-mono font-black tabular-nums text-[#0C234B]">
                      {dmc.obtainedMarks}/{dmc.totalMarks}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="mt-2 rounded border border-[#D4AF37] bg-[#FFF9E6] px-2.5 py-1.5 text-center font-sans text-[11px] font-bold text-[#4A3500]">
              1st Sem:{' '}
              <strong className="text-[#1E3A8A]">{dmc.sem1.obtainedMarks}</strong>{' '}
              ({safePct(dmc.sem1.percentage)}%)
              <span className="mx-1 text-[#B8860B]">+</span>
              2nd Sem:{' '}
              <strong className="text-[#065F46]">{dmc.sem2.obtainedMarks}</strong>{' '}
              ({safePct(dmc.sem2.percentage)}%)
              <span className="mx-1 text-[#B8860B]">=</span>
              FINAL:{' '}
              <strong className="text-[#0C234B]">
                {dmc.obtainedMarks}/{dmc.totalMarks} ({safePct(dmc.percentage)}%)
              </strong>
            </div>
          </div>
        ) : (
          <MarksTable subjects={dmc.subjects} />
        )}

        {/* 5. BOTTOM: LEFT LIGHT-BLUE SUMMARY BOX | RIGHT BLANK PRINCIPAL SIGNATURE BOX */}
        <div className="mt-4 grid grid-cols-1 gap-4 font-sans sm:grid-cols-2 sm:items-end">
          <div className="rounded-lg border-2 border-[#7FA3D4] bg-[#E8F1FB] px-4 py-2.5 text-xs">
            <div className="flex items-center justify-between border-b border-dashed border-[#B4CAE8] py-1">
              <span className="font-bold text-[#1E3A5F]">Total Marks:</span>
              <strong className="font-mono text-sm font-black tabular-nums text-[#0C234B]">
                {dmc.totalMarks}
              </strong>
            </div>
            <div className="flex items-center justify-between border-b border-dashed border-[#B4CAE8] py-1">
              <span className="font-bold text-[#1E3A5F]">Obtained Marks:</span>
              <strong className="font-mono text-sm font-black tabular-nums text-[#0C234B]">
                {dmc.obtainedMarks}
              </strong>
            </div>
            <div className="flex items-center justify-between border-b border-dashed border-[#B4CAE8] py-1">
              <span className="font-bold text-[#1E3A5F]">Percentage:</span>
              <strong className="font-mono text-sm font-black tabular-nums text-[#0C234B]">
                {safePct(dmc.percentage)}%
              </strong>
            </div>
            <div className="flex items-center justify-between py-1">
              <span className="font-bold text-[#1E3A5F]">Grade:</span>
              <strong className="text-sm font-black text-[#0C234B]">
                {dmc.grade}
                {dmc.position ? ` · Position ${dmc.position}` : ''}
              </strong>
            </div>
          </div>

          {/* Blank Principal Signature Box */}
          <div className="flex flex-col justify-end">
            <div
              className="h-[76px] w-full rounded-lg border-2 border-[#0C234B] bg-white"
              aria-label="Principal Signature Box"
            />
            <div className="mt-1.5 text-center text-xs font-black tracking-wide text-[#0C234B]">
              Principal Signature
            </div>
          </div>
        </div>
      </div>

      {/* 6. BOTTOM DARK BLUE + GOLDEN CURVE WITH CENTER GOLDEN STAR */}
      <svg viewBox="0 0 800 68" className="mt-2 block w-full" aria-hidden="true">
        <defs>
          <linearGradient id="dmcGoldBot" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#B8860B" />
            <stop offset="50%" stopColor="#F7DF8B" />
            <stop offset="100%" stopColor="#B8860B" />
          </linearGradient>
        </defs>
        <path d="M0,68 V22 Q400,-18 800,22 V68 Z" fill="url(#dmcGoldBot)" />
        <path d="M0,68 V32 Q400,-6 800,32 V68 Z" fill="#0C234B" />
        <polygon
          points="400,20 405,34 420,34 408,43 412,57 400,48 388,57 392,43 380,34 395,34"
          fill="#F7DF8B"
          stroke="#B8860B"
          strokeWidth="1"
        />
      </svg>
    </div>
  );
}

export function DmcPrintModal({ dmc, onClose }: DmcPrintModalProps) {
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

  return (
    <div
      className="dmc-modal-backdrop fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/65 p-3 backdrop-blur-xs sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="DMC Print View"
    >
      <div className="my-auto flex max-h-[95vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[#CBD5E1] bg-white shadow-2xl">
        {/* Top Action Bar (hidden when printing) */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D4AF37] bg-[#0C234B] px-4 py-3 text-white print:hidden">
          <span className="font-display text-sm font-extrabold text-[#F7DF8B]">
            DMC — {dmc.studentName} (Roll #{dmc.rollNo})
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => downloadDmcFile(dmc)}
              className="btn-wave inline-flex items-center gap-1.5 rounded-lg bg-[#D4AF37] px-3 py-1.5 text-xs font-extrabold text-[#0C234B] hover:bg-[#F7DF8B] whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5" />
              Download DMC
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="btn-wave inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-xs font-extrabold text-[#0C234B] hover:bg-[#EAF2FC] whitespace-nowrap"
            >
              <Printer className="h-3.5 w-3.5" />
              Print DMC
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close DMC"
              className="rounded-lg p-1.5 text-white/90 hover:bg-white/15"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Printable DMC Certificate */}
        <div className="portal-scroll flex-1 overflow-y-auto bg-[#E8EEF7] p-3 sm:p-5">
          <DmcCertificateCard dmc={dmc} />
        </div>
      </div>
    </div>
  );
}
