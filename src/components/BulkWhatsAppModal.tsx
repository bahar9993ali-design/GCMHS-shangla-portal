import { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  MessageSquare,
  RotateCcw,
  Users,
  X,
} from 'lucide-react';
import { buildBulkSmsUrl, buildSmsSendUrl } from '../utils/schoolPortalStore';
import { normalizeDigits } from '../utils/whatsapp';

export interface BulkQueueItem {
  id: string;
  label: string;
  phone: string;
  message: string;
}

interface BulkWhatsAppModalProps {
  title: string;
  subtitle?: string;
  recipientLabel: string;
  /** Class teacher name shown in the From header */
  senderName?: string;
  /** Class teacher's mobile / WhatsApp number (display only — sent via SMS) */
  senderPhone?: string;
  /** True when Principal is sending on behalf of a class teacher */
  sentByPrincipal?: boolean;
  /** When true, NEVER merge messages — each student gets ONLY their own separate SMS */
  personalizedMode?: boolean;
  /** Recipients & messages */
  queueItems: BulkQueueItem[];
  /** Optional fallback copy text (ONLY used in non-personalized broadcast mode) */
  fallbackCopyMessage?: string;
  onClose: () => void;
}

export function BulkWhatsAppModal({
  title,
  subtitle,
  recipientLabel,
  senderName,
  senderPhone,
  sentByPrincipal,
  personalizedMode = false,
  queueItems,
  fallbackCopyMessage,
  onClose,
}: BulkWhatsAppModalProps) {
  const cleanSender = normalizeDigits(senderPhone || '');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [sentIds, setSentIds] = useState<string[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [statusNotice, setStatusNotice] = useState('');

  // Collect ready recipients.
  // In personalizedMode (Results / Attendance): NEVER drop a student if another sibling shares the phone.
  // Each selected student MUST keep their own separate SMS with ONLY their own result/attendance.
  const { readyQueue, skippedItems, duplicateCount, sharedPhoneCounts } = useMemo(() => {
    const seen = new Set<string>();
    const phoneCounts: Record<string, number> = {};
    const ready: Array<BulkQueueItem & { resolvedPhone: string }> = [];
    const skipped: BulkQueueItem[] = [];
    let duplicates = 0;

    for (const item of queueItems) {
      const clean = normalizeDigits(item.phone || '');
      if (clean.length < 10) {
        skipped.push(item);
        continue;
      }
      if (!personalizedMode) {
        if (seen.has(clean)) {
          duplicates++;
          continue;
        }
        seen.add(clean);
      } else {
        phoneCounts[clean] = (phoneCounts[clean] || 0) + 1;
      }
      ready.push({
        ...item,
        resolvedPhone: clean,
      });
    }

    return {
      readyQueue: ready,
      skippedItems: skipped,
      duplicateCount: duplicates,
      sharedPhoneCounts: phoneCounts,
    };
  }, [queueItems, personalizedMode]);

  const sentSet = useMemo(() => new Set(sentIds), [sentIds]);

  const activeItem =
    personalizedMode && readyQueue.length > 0
      ? readyQueue[Math.min(currentIndex, readyQueue.length - 1)]
      : null;

  const allSent =
    personalizedMode && readyQueue.length > 0 && sentIds.length >= readyQueue.length;

  // Broadcast (non-personalized) single message — used strictly for identical Letters only
  const bulkSmsMessage = useMemo(() => {
    if (personalizedMode) return '';
    if (readyQueue.length === 0) return fallbackCopyMessage || queueItems[0]?.message || '';
    const uniqueMessages = Array.from(new Set(readyQueue.map((item) => item.message)));
    if (uniqueMessages.length === 1) return uniqueMessages[0];
    if (fallbackCopyMessage) return fallbackCopyMessage;
    return queueItems[0]?.message || '';
  }, [personalizedMode, readyQueue, fallbackCopyMessage, queueItems]);

  const bulkSmsUrl = useMemo(
    () =>
      personalizedMode
        ? ''
        : buildBulkSmsUrl(
            readyQueue.map((item) => item.resolvedPhone),
            bulkSmsMessage,
          ),
    [personalizedMode, readyQueue, bulkSmsMessage],
  );

  const copyMessage = async (text: string, id: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const markItemOpened = (item: BulkQueueItem & { resolvedPhone: string }, idx: number) => {
    setSentIds((prev) => (prev.includes(item.id) ? prev : [...prev, item.id]));
    const nextUnopenedIdx = readyQueue.findIndex(
      (candidate, cIdx) => cIdx > idx && !sentSet.has(candidate.id),
    );
    const anyUnopenedIdx =
      nextUnopenedIdx >= 0
        ? nextUnopenedIdx
        : readyQueue.findIndex(
            (candidate) => candidate.id !== item.id && !sentSet.has(candidate.id),
          );
    if (anyUnopenedIdx >= 0) {
      setCurrentIndex(anyUnopenedIdx);
    }
    setStatusNotice(
      `SMS opened for ${item.label} (${item.resolvedPhone}) — sirf usi ka apna message hai.`,
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1710]/70 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="bulk-sms-modal-title"
    >
      <div className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[#BBD6F2] bg-white shadow-2xl">
        <div className="h-2 w-full bg-gradient-to-r from-[#0B4F8C] via-[#0D5C3A] to-[#C9A23F]" />

        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#EEF2EF] bg-[#EBF4FC] px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#0B4F8C] text-white">
              <MessageSquare className="h-5 w-5" />
            </div>
            <div>
              <h3 id="bulk-sms-modal-title" className="font-display text-base font-bold text-[#083A68]">
                {title}
              </h3>
              {subtitle && <p className="text-xs text-[#0B4F8C]">{subtitle}</p>}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close popup"
            className="rounded-lg p-1.5 text-[#083A68] hover:bg-white/80"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="portal-scroll flex-1 space-y-4 overflow-y-auto px-6 py-5">
          {/* Summary Strip */}
          <div className="grid grid-cols-3 gap-2.5">
            <div className="rounded-xl border border-[#BBD6F2] bg-[#EBF4FC] p-3">
              <div className="text-[10px] font-semibold uppercase tracking-wide text-[#0B4F8C]">
                {personalizedMode ? 'Alag SMS Ready' : 'SMS Ready'}
              </div>
              <div className="mt-0.5 font-mono text-xl font-bold tabular-nums text-[#083A68]">
                {readyQueue.length}
              </div>
              <div className="text-[10px] text-[#0B4F8C]">{recipientLabel}</div>
            </div>

            <div className="rounded-xl border border-[#F5E0A3] bg-[#FDF8E8] p-3">
              <div className="text-[10px] font-semibold uppercase tracking-wide text-[#8F6B13]">
                Skipped (No #)
              </div>
              <div className="mt-0.5 font-mono text-xl font-bold tabular-nums text-[#8F6B13]">
                {skippedItems.length}
              </div>
              <div className="text-[10px] text-[#8F6B13]">No number saved</div>
            </div>

            <div className="rounded-xl border border-[#DCE4DF] bg-[#F8FAF9] p-3">
              <div className="text-[10px] font-semibold uppercase tracking-wide text-[#52635A]">
                {personalizedMode ? 'Opened / Sent' : 'Duplicates Removed'}
              </div>
              <div className="mt-0.5 font-mono text-xl font-bold tabular-nums text-[#0D5C3A]">
                {personalizedMode ? `${sentIds.length}/${readyQueue.length}` : duplicateCount}
              </div>
              <div className="text-[10px] text-[#52635A]">
                {personalizedMode ? 'Har ek ko apna SMS' : 'Unique only'}
              </div>
            </div>
          </div>

          {/* Class Teacher Sender Header */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E3CBD2] bg-[#FAF2F4] px-4 py-2.5 text-xs">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <span className="font-semibold text-[#6E4954]">Teacher Header:</span>
              {senderName && <span className="font-bold text-[#441825]">{senderName}</span>}
              <span className="font-mono font-bold text-[#441825]">
                {cleanSender || '(No number saved)'}
              </span>
              {sentByPrincipal && (
                <span className="rounded bg-[#5C2233] px-1.5 py-0.5 text-[10px] font-bold text-white">
                  Sent by Principal
                </span>
              )}
            </div>
            <span className="inline-flex items-center gap-1 font-semibold text-[#0B4F8C]">
              <Users className="h-3.5 w-3.5" />
              Free SIM SMS (No API Key)
            </span>
          </div>

          {readyQueue.length === 0 ? (
            <div className="flex items-start gap-2.5 rounded-xl border border-[#F2CDB0] bg-[#FFF4EC] px-4 py-3 text-xs text-[#8F3A06]">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <div>
                <strong>No mobile numbers entered yet.</strong> Pehle student row me parent ka
                mobile number save karein taake SMS usi ke number par khul sake.
              </div>
            </div>
          ) : personalizedMode ? (
            /* ── PERSONALIZED SEPARATE SMS MODE (NO COMBINED SHEET EVER!) ── */
            <div className="space-y-3">
              <div className="rounded-xl border border-[#C0DFCE] bg-[#ECF7F1] px-4 py-2.5 text-xs font-semibold text-[#09432A]">
                Har student ko <strong>ALAG ALAG SMS</strong> sirf uske apne number par jayega.
                Kisi ko dusre student ka result nahi milega.
              </div>

              <div className="space-y-2.5">
                {readyQueue.map((item, idx) => {
                  const isSent = sentSet.has(item.id);
                  const isCurrent = activeItem?.id === item.id;
                  const smsHref = buildSmsSendUrl(item.resolvedPhone, item.message);
                  const isSharedPhone = (sharedPhoneCounts[item.resolvedPhone] || 0) > 1;

                  return (
                    <div
                      key={item.id}
                      className={`rounded-xl border p-3.5 transition ${
                        isSent
                          ? 'border-[#86EFAC] bg-[#F0FDF4]'
                          : isCurrent
                            ? 'border-[#0B4F8C] bg-[#F5F9FE] ring-2 ring-[#0B4F8C]/20'
                            : 'border-[#DCE4DF] bg-white'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-[#111C16]">
                            <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#EBF4FC] px-1.5 font-mono text-[10px] font-bold text-[#083A68]">
                              {idx + 1}
                            </span>
                            <span className="truncate">{item.label}</span>
                            {isSent && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-[#DCFCE7] px-2 py-0.5 text-[10px] font-bold text-[#166534]">
                                <CheckCircle2 className="h-3 w-3" />
                                Opened
                              </span>
                            )}
                          </div>
                          <div className="mt-0.5 flex flex-wrap items-center gap-2 font-mono text-[11px] font-semibold text-[#0B4F8C]">
                            <span>To: {item.resolvedPhone}</span>
                            <span className="text-[#52635A]">· {item.message.length} chars</span>
                            {isSharedPhone && (
                              <span className="rounded bg-[#FDF8E8] px-1.5 py-0.5 font-sans text-[10px] font-bold text-[#8F6B13]">
                                Same parent #
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => void copyMessage(item.message, item.id)}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#DCE4DF] bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#52635A] hover:bg-[#F4F7F5]"
                            title="Copy this student's SMS"
                          >
                            {copiedId === item.id ? (
                              <Check className="h-3 w-3 text-[#0D5C3A]" />
                            ) : (
                              <Copy className="h-3 w-3" />
                            )}
                          </button>
                          <a
                            href={smsHref}
                            onClick={() => markItemOpened(item, idx)}
                            className={`btn-wave inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold text-white shadow-xs ${
                              isSent
                                ? 'bg-[#0D5C3A] hover:bg-[#09432A]'
                                : 'bg-[#0B4F8C] hover:bg-[#083A68]'
                            }`}
                          >
                            <MessageSquare className="h-3.5 w-3.5" />
                            {isSent ? 'Send Again' : 'SMS'}
                          </a>
                        </div>
                      </div>

                      <pre className="mt-2.5 whitespace-pre-wrap rounded-lg border border-[#E6ECE8] bg-[#FAFCFB] px-3 py-2 font-mono text-[11px] leading-snug text-[#111C16]">
                        {item.message}
                      </pre>
                    </div>
                  );
                })}
              </div>

              {skippedItems.length > 0 && (
                <div className="rounded-xl border border-[#F5E0A3] bg-[#FDF8E8] px-4 py-2.5 text-[11px] text-[#8F6B13]">
                  <strong>Skipped ({skippedItems.length} students bina number):</strong>{' '}
                  {skippedItems.map((s) => s.label).join(', ')}
                </div>
              )}
            </div>
          ) : (
            /* ── BROADCAST LETTER MODE (Identical text to all recipients) ── */
            <>
              <div className="rounded-xl border border-[#DCE4DF] bg-[#F8FAF9] px-4 py-2.5 text-[11px] text-[#52635A]">
                <div className="mb-1 font-bold text-[#083A68]">
                  To ({readyQueue.length} numbers comma-separated):
                </div>
                <div className="break-all font-mono font-semibold text-[#111C16]">
                  {readyQueue.map((item) => item.resolvedPhone).join(', ')}
                </div>
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between text-xs font-bold text-[#083A68]">
                  <span>SMS Message Preview (Pre-filled)</span>
                  <span className="font-mono text-[11px] font-medium text-[#52635A]">
                    {bulkSmsMessage.length} chars
                  </span>
                </div>
                <pre className="portal-scroll max-h-56 overflow-y-auto whitespace-pre-wrap rounded-xl border border-[#DCE4DF] bg-[#F8FAF9] p-4 font-mono text-[11px] leading-relaxed text-[#111C16]">
                  {bulkSmsMessage}
                </pre>
              </div>
            </>
          )}

          {statusNotice && (
            <div className="flex items-center gap-2 rounded-xl border border-[#BBD6F2] bg-[#EBF4FC] px-3.5 py-2 text-xs font-semibold text-[#083A68]">
              <Check className="h-4 w-4 shrink-0" />
              <span>{statusNotice}</span>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="space-y-2.5 border-t border-[#BBD6F2] bg-[#EBF4FC] px-6 py-4">
          {readyQueue.length === 0 ? (
            <button
              type="button"
              disabled
              className="flex w-full cursor-not-allowed items-center justify-center gap-2 rounded-xl bg-[#C5D4CB] px-5 py-4 text-sm font-bold text-white"
            >
              <MessageSquare className="h-5 w-5" />
              Add Numbers First (0 Ready)
            </button>
          ) : personalizedMode ? (
            allSent ? (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="btn-wave flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#0D5C3A] px-5 py-3.5 text-sm font-bold text-white hover:bg-[#09432A]"
                >
                  <CheckCircle2 className="h-5 w-5" />
                  <span>Done — All {readyQueue.length} SMS Opened!</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSentIds([]);
                    setCurrentIndex(0);
                    setStatusNotice('');
                  }}
                  className="btn-wave inline-flex items-center gap-1.5 rounded-xl border border-[#BBD6F2] bg-white px-4 py-3.5 text-xs font-bold text-[#083A68] hover:bg-[#EBF4FC]"
                >
                  <RotateCcw className="h-4 w-4" />
                  Reset
                </button>
              </div>
            ) : activeItem ? (
              <a
                href={buildSmsSendUrl(activeItem.resolvedPhone, activeItem.message)}
                onClick={() => markItemOpened(activeItem, currentIndex)}
                className="btn-wave flex w-full items-center justify-center gap-2.5 rounded-xl bg-[#0B4F8C] px-5 py-4 text-sm font-bold text-white shadow-md hover:bg-[#083A68] sm:text-base"
              >
                <MessageSquare className="h-5 w-5 shrink-0" />
                <span>
                  {readyQueue.length === 1
                    ? `Send SMS to ${activeItem.label}`
                    : `Send Next SMS (${sentIds.length + 1}/${readyQueue.length}): ${activeItem.label}`}
                </span>
                <ArrowRight className="h-4 w-4 shrink-0" />
              </a>
            ) : null
          ) : (
            <a
              href={bulkSmsUrl}
              onClick={() => {
                void copyMessage(bulkSmsMessage, 'bulk');
                setStatusNotice(
                  `SMS app opened with all ${readyQueue.length} numbers in "To" — tap Send once!`,
                );
              }}
              className="btn-wave flex w-full items-center justify-center gap-2.5 rounded-xl bg-[#0B4F8C] px-5 py-4 text-sm font-bold text-white shadow-md hover:bg-[#083A68] sm:text-base"
            >
              <MessageSquare className="h-5 w-5 shrink-0" />
              <span>SMS - Send To All ({readyQueue.length})</span>
            </a>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2">
            {!personalizedMode ? (
              <button
                type="button"
                onClick={() => void copyMessage(bulkSmsMessage, 'bulk')}
                className="btn-wave inline-flex items-center gap-1.5 rounded-lg border border-[#BBD6F2] bg-white px-3.5 py-2 text-xs font-semibold text-[#083A68] hover:bg-[#EBF4FC]"
              >
                {copiedId === 'bulk' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copiedId === 'bulk' ? 'SMS Copied!' : 'Copy Message'}
              </button>
            ) : (
              <span className="text-[11px] font-bold text-[#083A68]">
                {readyQueue.length === 1
                  ? 'Sirf isi 1 student ka result jayega.'
                  : 'Button dabate jayen: har student ko apna alag SMS khulega.'}
              </span>
            )}

            <span className="text-[11px] font-semibold text-[#083A68]">
              Short single SMS (Free SIM SMS, no API Key)
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
