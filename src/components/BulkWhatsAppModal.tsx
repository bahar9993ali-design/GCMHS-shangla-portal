import { useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  Copy,
  ExternalLink,
  MessageCircle,
  RotateCcw,
  Send,
  Users,
  X,
} from 'lucide-react';
import { DEFAULT_PARENT_WHATSAPP } from '../utils/schoolPortalStore';
import { formatPhoneDisplay, normalizeDigits } from '../utils/whatsapp';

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
  /** Per-recipient personalized queue items (each item gets its OWN phone & OWN message) */
  queueItems: BulkQueueItem[];
  /** Optional combined summary message copy fallback */
  fallbackCopyMessage?: string;
  onClose: () => void;
}

export function BulkWhatsAppModal({
  title,
  subtitle,
  recipientLabel,
  queueItems,
  fallbackCopyMessage,
  onClose,
}: BulkWhatsAppModalProps) {
  // OFF by default so 03492827867 is NEVER applied automatically to everyone!
  const [useDefaultForEmpty, setUseDefaultForEmpty] = useState(false);
  const [queueIndex, setQueueIndex] = useState(0);
  const [copied, setCopied] = useState(false);
  const [statusNotice, setStatusNotice] = useState('');

  // Build deduplicated send queue (skipping empty numbers unless user explicitly enables default toggle)
  const { readyQueue, skippedCount, duplicateCount } = useMemo(() => {
    const seen = new Set<string>();
    const ready: Array<BulkQueueItem & { resolvedPhone: string; usedDefault: boolean }> = [];
    let skipped = 0;
    let duplicates = 0;

    for (const item of queueItems) {
      const clean = normalizeDigits(item.phone || '');
      const hasOwn = clean.length >= 10;
      const resolvedPhone = hasOwn ? clean : useDefaultForEmpty ? DEFAULT_PARENT_WHATSAPP : '';

      if (!resolvedPhone) {
        skipped++;
        continue;
      }

      if (seen.has(resolvedPhone)) {
        duplicates++;
        continue;
      }

      seen.add(resolvedPhone);
      ready.push({
        ...item,
        resolvedPhone,
        usedDefault: !hasOwn && useDefaultForEmpty,
      });
    }

    return { readyQueue: ready, skippedCount: skipped, duplicateCount: duplicates };
  }, [queueItems, useDefaultForEmpty]);

  const safeIndex = readyQueue.length > 0 ? Math.min(queueIndex, readyQueue.length - 1) : 0;
  const activeItem = readyQueue[safeIndex];
  const isFinished = readyQueue.length > 0 && queueIndex >= readyQueue.length;
  const hasNext = readyQueue.length > 1 && queueIndex < readyQueue.length;

  const previewMessage = activeItem?.message || fallbackCopyMessage || queueItems[0]?.message || '';

  const buildUrl = (phone: string, msg: string) =>
    `https://wa.me/${phone}?text=${encodeURIComponent(msg)}`;

  const copyMessage = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleSendCurrent = () => {
    if (!activeItem) return;
    void copyMessage(activeItem.message);
    const pos = queueIndex + 1;
    setQueueIndex((prev) => Math.min(readyQueue.length, prev + 1));
    setStatusNotice(
      `Opened WhatsApp (${pos}/${readyQueue.length}) for ${activeItem.label} → ${formatPhoneDisplay(activeItem.resolvedPhone) || activeItem.resolvedPhone}.`,
    );
  };

  const handleToggleDefault = (checked: boolean) => {
    setUseDefaultForEmpty(checked);
    setQueueIndex(0);
    setStatusNotice(
      checked
        ? `Default number (${formatPhoneDisplay(DEFAULT_PARENT_WHATSAPP)}) enabled ONLY for empty rows.`
        : 'Default number turned OFF. Empty rows will be skipped.',
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1710]/70 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="bulk-wa-modal-title"
    >
      <div className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[#C0DFCE] bg-white shadow-2xl">
        <div className="h-2 w-full bg-gradient-to-r from-[#16A34A] via-[#0D5C3A] to-[#C9A23F]" />

        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#EEF2EF] bg-[#ECFDF3] px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#16A34A] text-white">
              <MessageCircle className="h-5 w-5" />
            </div>
            <div>
              <h3 id="bulk-wa-modal-title" className="font-display text-base font-bold text-[#14532D]">
                {title}
              </h3>
              {subtitle && <p className="text-xs text-[#166534]">{subtitle}</p>}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close popup"
            className="rounded-lg p-1.5 text-[#166534] hover:bg-white/80"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="portal-scroll flex-1 space-y-4 overflow-y-auto px-6 py-5">
          {/* Queue Summary Strip */}
          <div className="grid grid-cols-3 gap-2.5">
            <div className="rounded-xl border border-[#C0DFCE] bg-[#F0FDF4] p-3">
              <div className="text-[10px] font-semibold uppercase tracking-wide text-[#166534]">
                Ready in Queue
              </div>
              <div className="mt-0.5 font-mono text-xl font-bold tabular-nums text-[#14532D]">
                {readyQueue.length}
              </div>
              <div className="text-[10px] text-[#166534]">{recipientLabel}</div>
            </div>

            <div className="rounded-xl border border-[#F5E0A3] bg-[#FDF8E8] p-3">
              <div className="text-[10px] font-semibold uppercase tracking-wide text-[#8F6B13]">
                Skipped (Empty)
              </div>
              <div className="mt-0.5 font-mono text-xl font-bold tabular-nums text-[#8F6B13]">
                {skippedCount}
              </div>
              <div className="text-[10px] text-[#8F6B13]">No number saved</div>
            </div>

            <div className="rounded-xl border border-[#DCE4DF] bg-[#F8FAF9] p-3">
              <div className="text-[10px] font-semibold uppercase tracking-wide text-[#52635A]">
                Duplicates Removed
              </div>
              <div className="mt-0.5 font-mono text-xl font-bold tabular-nums text-[#111C16]">
                {duplicateCount}
              </div>
              <div className="text-[10px] text-[#52635A]">Unique only</div>
            </div>
          </div>

          {/* Optional Use Default Number Toggle (OFF by default!) */}
          <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-[#DCE4DF] bg-[#FAFCFB] px-4 py-2.5 text-xs">
            <span className="font-semibold text-[#111C16]">
              Use Default Number ({formatPhoneDisplay(DEFAULT_PARENT_WHATSAPP)}) ONLY for empty rows
            </span>
            <input
              type="checkbox"
              checked={useDefaultForEmpty}
              onChange={(e) => handleToggleDefault(e.target.checked)}
              className="h-4 w-4 accent-[#0D5C3A]"
            />
          </label>

          {/* Active Queue Target Display */}
          {readyQueue.length > 0 && activeItem ? (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#C0DFCE] bg-[#F5FBF7] px-4 py-3">
              <div className="flex items-center gap-2.5">
                <Users className="h-4 w-4 shrink-0 text-[#0D5C3A]" />
                <div>
                  <div className="text-xs font-bold text-[#14532D]">
                    {isFinished
                      ? `Queue Completed (${readyQueue.length}/${readyQueue.length})`
                      : `Next (${safeIndex + 1} / ${readyQueue.length}): ${activeItem.label}`}
                  </div>
                  {!isFinished && (
                    <div className="font-mono text-[11px] font-semibold text-[#166534]">
                      WhatsApp: {formatPhoneDisplay(activeItem.resolvedPhone) || activeItem.resolvedPhone}
                      {activeItem.usedDefault ? ' (Default)' : ''}
                    </div>
                  )}
                </div>
              </div>
              {readyQueue.length > 1 && (
                <button
                  type="button"
                  onClick={() => {
                    setQueueIndex(0);
                    setStatusNotice('Queue reset back to 1/' + readyQueue.length + '.');
                  }}
                  className="btn-wave inline-flex items-center gap-1 rounded-lg border border-[#DCE4DF] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#52635A] hover:bg-[#ECF7F1]"
                >
                  <RotateCcw className="h-3 w-3" />
                  Reset Queue
                </button>
              )}
            </div>
          ) : (
            <div className="flex items-start gap-2.5 rounded-xl border border-[#F2CDB0] bg-[#FFF4EC] px-4 py-3 text-xs text-[#8F3A06]">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <div>
                <strong>No unique WhatsApp numbers entered yet.</strong> Enter each student&apos;s or
                teacher&apos;s own WhatsApp number in the table rows (so each person gets their own
                message), or turn on <strong>Use Default Number</strong> above.
              </div>
            </div>
          )}

          {/* Live Personalized Message Preview */}
          <div>
            <div className="mb-1.5 flex items-center justify-between text-xs font-bold text-[#14532D]">
              <span>
                {activeItem && !isFinished
                  ? `Message Preview for ${activeItem.label}`
                  : 'Message Preview'}
              </span>
              <span className="font-mono text-[11px] font-medium text-[#52635A]">
                {previewMessage.length} chars
              </span>
            </div>
            <pre className="portal-scroll max-h-56 overflow-y-auto whitespace-pre-wrap rounded-xl border border-[#DCE4DF] bg-[#F8FAF9] p-4 font-mono text-[11px] leading-relaxed text-[#111C16]">
              {previewMessage}
            </pre>
          </div>

          {statusNotice && (
            <div className="flex items-center gap-2 rounded-xl border border-[#C0DFCE] bg-[#ECFDF3] px-3.5 py-2 text-xs font-semibold text-[#166534]">
              <Check className="h-4 w-4 shrink-0" />
              <span>{statusNotice}</span>
            </div>
          )}
        </div>

        {/* Footer: Single Big Green Action + Queue Stepper */}
        <div className="space-y-2.5 border-t border-[#DCFCE7] bg-[#F0FDF4] px-6 py-4">
          {activeItem && !isFinished ? (
            <a
              href={buildUrl(activeItem.resolvedPhone, activeItem.message)}
              target="_blank"
              rel="noopener noreferrer"
              onClick={handleSendCurrent}
              className="btn-wave flex w-full items-center justify-center gap-2.5 rounded-xl bg-[#16A34A] px-5 py-4 text-sm font-bold text-white shadow-md hover:bg-[#15803D] sm:text-base"
            >
              <Send className="h-5 w-5" />
              <span>
                {queueIndex === 0
                  ? `Send To All On WhatsApp (${safeIndex + 1}/${readyQueue.length})`
                  : `Send Next (${safeIndex + 1}/${readyQueue.length}) — ${activeItem.label}`}
              </span>
              <ExternalLink className="h-4 w-4" />
            </a>
          ) : readyQueue.length > 0 && isFinished ? (
            <div className="flex items-center justify-center gap-2 rounded-xl bg-[#DCFCE7] px-5 py-3.5 text-sm font-bold text-[#166534]">
              <Check className="h-5 w-5" />
              All {readyQueue.length} WhatsApp chats opened!
            </div>
          ) : (
            <button
              type="button"
              disabled
              className="flex w-full cursor-not-allowed items-center justify-center gap-2 rounded-xl bg-[#C5D4CB] px-5 py-4 text-sm font-bold text-white"
            >
              <Send className="h-5 w-5" />
              Add WhatsApp Numbers First (0 Ready)
            </button>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => void copyMessage(previewMessage)}
              className="btn-wave inline-flex items-center gap-1.5 rounded-lg border border-[#86EFAC] bg-white px-3.5 py-2 text-xs font-semibold text-[#166534] hover:bg-[#DCFCE7]"
            >
              {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? 'Message Copied!' : 'Copy Message'}
            </button>

            <span className="text-[11px] font-semibold text-[#166534]">
              {hasNext
                ? `Progress: ${queueIndex} / ${readyQueue.length} sent`
                : 'Each recipient gets their own message on their own number.'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
