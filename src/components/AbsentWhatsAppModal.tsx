import { useState } from 'react';
import { Check, Copy, ExternalLink, MessageCircle, Send, X } from 'lucide-react';
import type { ClassLevel, SectionLetter } from '../../shared/types';
import {
  buildWhatsAppSendUrl,
  formatAllAbsentWhatsApp,
  formatReadableDatePK,
  formatSingleAbsentWhatsApp,
  type PortalStudentRecord,
} from '../utils/schoolPortalStore';
import { formatPhoneDisplay } from '../utils/whatsapp';

interface AbsentWhatsAppModalProps {
  classLevel: ClassLevel;
  section: SectionLetter;
  dateKey: string;
  absentStudents: PortalStudentRecord[];
  onClose: () => void;
}

export function AbsentWhatsAppModal({
  classLevel,
  section,
  dateKey,
  absentStudents,
  onClose,
}: AbsentWhatsAppModalProps) {
  const [copied, setCopied] = useState(false);
  const [sentIds, setSentIds] = useState<string[]>([]);

  const combinedMessage = formatAllAbsentWhatsApp({
    classLevel,
    section,
    dateKey,
    absentStudents,
  });

  const combinedUrl = `https://wa.me/?text=${encodeURIComponent(combinedMessage)}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(combinedMessage);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // ignore clipboard errors
    }
  };

  const markOpened = (id: string) => {
    setSentIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
  };

  const nextUnsent = absentStudents.find((st) => !sentIds.includes(st.id));

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1710]/65 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="absent-wa-title"
    >
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[#C8DBD0] bg-white shadow-2xl">
        <div className="h-2 w-full bg-[#15803D]" />

        <div className="flex items-center justify-between border-b border-[#EEF2EF] bg-[#ECFDF3] px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#16A34A] text-white">
              <MessageCircle className="h-5 w-5" />
            </div>
            <div>
              <h3 id="absent-wa-title" className="font-display text-base font-bold text-[#14532D]">
                Send Absent Message To All — Class {classLevel} ({section})
              </h3>
              <p className="text-xs text-[#166534]">
                Date: {formatReadableDatePK(dateKey)} · {absentStudents.length} Absent Student
                {absentStudents.length === 1 ? '' : 's'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-[#166534] hover:bg-white/80"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="portal-scroll flex-1 space-y-5 overflow-y-auto p-6">
          {/* Primary Combined One-Click Send */}
          <div className="rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-sm font-bold text-[#14532D]">
                  All Absent Students — Single Combined Message
                </div>
                <p className="mt-0.5 text-xs text-[#166534]">
                  Includes Name, Class, Section, Date, and &ldquo;Aaj Absent Hai&rdquo; for all{' '}
                  {absentStudents.length} absent students.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#86EFAC] bg-white px-3 py-2 text-xs font-semibold text-[#166534] hover:bg-[#DCFCE7]"
                >
                  {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  {copied ? 'Copied' : 'Copy Text'}
                </button>
                <a
                  href={combinedUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-lg bg-[#16A34A] px-4 py-2 text-xs font-bold text-white shadow-xs transition-colors hover:bg-[#15803D]"
                >
                  <Send className="h-3.5 w-3.5" />
                  Send All in One WhatsApp
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            </div>

            <pre className="mt-3 max-h-44 overflow-y-auto whitespace-pre-wrap rounded-lg border border-[#DCFCE7] bg-white p-3 font-sans text-xs leading-relaxed text-[#111C16]">
              {combinedMessage}
            </pre>
          </div>

          {/* Individual Parent Messages Queue */}
          <div>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-sm font-bold text-[#111C16]">
                  Individual Parent WhatsApp Messages ({sentIds.length}/{absentStudents.length} opened)
                </div>
                <p className="text-xs text-[#52635A]">
                  Send each absent student&apos;s personal notice directly to their parent&apos;s WhatsApp.
                </p>
              </div>

              {nextUnsent && (
                <a
                  href={buildWhatsAppSendUrl(
                    nextUnsent.parentWhatsapp,
                    formatSingleAbsentWhatsApp({
                      studentName: nextUnsent.name,
                      fatherName: nextUnsent.fatherName,
                      classLevel,
                      section,
                      dateKey,
                    }),
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => markOpened(nextUnsent.id)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#0D5C3A] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#09432A]"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  Send Next ({nextUnsent.name})
                </a>
              )}
            </div>

            <div className="divide-y divide-[#EEF2EF] overflow-hidden rounded-xl border border-[#DCE4DF]">
              {absentStudents.map((st) => {
                const msg = formatSingleAbsentWhatsApp({
                  studentName: st.name,
                  fatherName: st.fatherName,
                  classLevel,
                  section,
                  dateKey,
                });
                const href = buildWhatsAppSendUrl(st.parentWhatsapp, msg);
                const opened = sentIds.includes(st.id);

                return (
                  <div
                    key={st.id}
                    className={`flex flex-wrap items-center justify-between gap-3 px-4 py-3 ${
                      opened ? 'bg-[#F0FDF4]' : 'bg-white'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-semibold text-[#52635A] tabular-nums">
                          #{String(st.rollNo).padStart(3, '0')}
                        </span>
                        <span className="truncate text-sm font-bold text-[#111C16]">{st.name}</span>
                        {opened && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#DCFCE7] px-2 py-0.5 text-[10px] font-bold text-[#166534]">
                            <Check className="h-3 w-3" /> Opened
                          </span>
                        )}
                      </div>
                      <div className="mt-0.5 text-xs text-[#52635A]">
                        Father: {st.fatherName || '—'} · WhatsApp:{' '}
                        <span className="font-mono tabular-nums">
                          {formatPhoneDisplay(st.parentWhatsapp) || st.parentWhatsapp}
                        </span>
                      </div>
                    </div>

                    <a
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => markOpened(st.id)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#16A34A] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#15803D]"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      {opened ? 'Send Again' : 'WhatsApp Parent'}
                    </a>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end border-t border-[#EEF2EF] bg-[#FAFCFB] px-6 py-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[#DCE4DF] bg-white px-4 py-2 text-xs font-semibold text-[#111C16] hover:bg-[#F4F7F5]"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
