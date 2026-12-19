import { useMemo, useState } from 'react';
import {
  Check,
  ChevronRight,
  Copy,
  Download,
  MessageSquare,
  Send,
  Users,
  X,
} from 'lucide-react';
import { buildWhatsAppHref, formatPhoneDisplay } from '../utils/whatsapp';
import { GCMHS_LOGO_URL, SchoolLogo } from './SchoolLogo';

export interface DispatchRecipient {
  id: string;
  name: string;
  subtitle?: string;
  phone: string;
}

interface WhatsAppDispatchModalProps {
  title: string;
  subtitle: string;
  formattedLetter: string;
  recipients: DispatchRecipient[];
  onClose: () => void;
  onConfirmSent?: () => void;
}

export function WhatsAppDispatchModal({
  title,
  subtitle,
  formattedLetter,
  recipients,
  onClose,
  onConfirmSent,
}: WhatsAppDispatchModalProps) {
  const [sentIds, setSentIds] = useState<Set<string>>(() => new Set());
  const [currentIndex, setCurrentIndex] = useState(0);
  const [copiedLetter, setCopiedLetter] = useState(false);
  const [copiedNumbers, setCopiedNumbers] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  const isSingle = recipients.length === 1;
  const activeRecipient = recipients[currentIndex] || recipients[0];

  const filteredRecipients = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return recipients;
    return recipients.filter(
      (r) =>
        r.name.toLowerCase().includes(q) ||
        (r.subtitle && r.subtitle.toLowerCase().includes(q)) ||
        r.phone.includes(q),
    );
  }, [recipients, searchTerm]);

  const copyText = async (text: string, mode: 'letter' | 'numbers') => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    if (mode === 'letter') {
      setCopiedLetter(true);
      setTimeout(() => setCopiedLetter(false), 1800);
    } else {
      setCopiedNumbers(true);
      setTimeout(() => setCopiedNumbers(false), 1800);
    }
  };

  const handleMarkDispatched = (id: string) => {
    setSentIds((prev) => {
      const next = new Set(prev);
      next.add(id);
      return next;
    });
    if (onConfirmSent && sentIds.size === 0) {
      onConfirmSent();
    }
    if (!isSingle && currentIndex < recipients.length - 1) {
      setCurrentIndex((prev) => Math.min(prev + 1, recipients.length - 1));
    }
  };

  const allNumbersList = recipients.map((r) => formatPhoneDisplay(r.phone)).join(', ');

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1710]/60 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="wa-modal-title"
    >
      <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-xl border border-[#DCE4DF] bg-white shadow-xl">
        <div className="flex items-start justify-between gap-4 border-b border-[#DCE4DF] bg-[#F1F7F4] px-6 py-4">
          <div className="min-w-0">
            <h2
              id="wa-modal-title"
              className="font-display text-lg font-semibold text-[#111C16]"
            >
              {title}
            </h2>
            <p className="mt-0.5 text-sm text-[#52635A]">{subtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#DCE4DF] bg-white text-[#52635A] transition-colors hover:bg-[#F4F7F5] hover:text-[#111C16]"
            aria-label="Close WhatsApp letter window"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="portal-scroll grid flex-1 gap-6 overflow-y-auto p-6 lg:grid-cols-12">
          <div className={isSingle ? 'lg:col-span-12' : 'lg:col-span-6'}>
            <div className="flex items-center justify-between gap-2 pb-2">
              <span className="text-xs font-semibold text-[#0D5C3A]">
                Formatted WhatsApp Letter
              </span>
              <div className="flex items-center gap-1.5">
                <a
                  href={GCMHS_LOGO_URL}
                  download="GCMHS-Shangla-Logo.jpg"
                  className="inline-flex items-center gap-1 rounded-md border border-[#DCE4DF] bg-white px-2.5 py-1 text-xs font-medium text-[#111C16] transition-colors hover:bg-[#F4F7F5]"
                >
                  <Download className="h-3 w-3 text-[#0D5C3A]" />
                  Logo
                </a>
                <button
                  type="button"
                  onClick={() => copyText(formattedLetter, 'letter')}
                  className="inline-flex items-center gap-1.5 rounded-md border border-[#DCE4DF] bg-white px-2.5 py-1 text-xs font-medium text-[#111C16] transition-colors hover:bg-[#F4F7F5]"
                >
                  {copiedLetter ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-[#0D5C3A]" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Copy Letter
                    </>
                  )}
                </button>
              </div>
            </div>

            <div className="rounded-lg border border-[#C8DBD0] bg-[#ECF7F0] p-5">
              <div className="rounded-lg border border-[#D4E6DA] bg-white p-4 shadow-xs">
                <div className="mb-3 flex items-center gap-2.5 border-b border-[#E5EFE9] pb-3">
                  <SchoolLogo
                    sizeClass="h-11 w-11"
                    alt="GCMHS Shangla Official Emblem"
                  />
                  <div className="min-w-0">
                    <div className="font-display text-sm font-bold leading-snug text-[#0D5C3A]">
                      Government Centennial Model High School Shangla
                    </div>
                    <div className="text-[11px] font-medium text-[#52635A]">
                      Official GCMHS Notice · Shangla, Pakistan
                    </div>
                  </div>
                </div>
                <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed text-[#111C16]">
                  {formattedLetter}
                </pre>
              </div>
            </div>

            {isSingle && activeRecipient && (
              <div className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-lg border border-[#DCE4DF] bg-[#F8FAF9] px-4 py-3.5">
                <div>
                  <div className="text-sm font-semibold text-[#111C16]">
                    {activeRecipient.name}
                  </div>
                  <div className="mt-0.5 text-xs text-[#52635A] tabular-nums">
                    {activeRecipient.subtitle ? `${activeRecipient.subtitle} · ` : ''}
                    {formatPhoneDisplay(activeRecipient.phone)}
                  </div>
                </div>
                <a
                  href={buildWhatsAppHref(activeRecipient.phone, formattedLetter)}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => handleMarkDispatched(activeRecipient.id)}
                  className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg bg-[#16A34A] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#15803D]"
                >
                  <MessageSquare className="h-4 w-4" />
                  Send on WhatsApp
                </a>
              </div>
            )}

            {!isSingle && (
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => copyText(allNumbersList, 'numbers')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#DCE4DF] bg-white px-3.5 py-2 text-xs font-medium text-[#111C16] transition-colors hover:bg-[#F4F7F5]"
                >
                  {copiedNumbers ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-[#0D5C3A]" />
                      Copied All {recipients.length} Numbers
                    </>
                  ) : (
                    <>
                      <Users className="h-3.5 w-3.5" />
                      Copy All Numbers ({recipients.length})
                    </>
                  )}
                </button>
              </div>
            )}
          </div>

          {!isSingle && (
            <div className="flex flex-col lg:col-span-6">
              <div className="mb-3 rounded-lg border border-[#C8DBD0] bg-[#F1F7F4] p-4">
                <div className="flex items-center justify-between gap-2 text-xs text-[#52635A]">
                  <span>Quick One-Click Queue</span>
                  <span className="font-mono tabular-nums text-[#0D5C3A]">
                    {sentIds.size} / {recipients.length} opened
                  </span>
                </div>
                {activeRecipient && (
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="truncate text-sm font-semibold text-[#111C16]">
                        {currentIndex + 1}. {activeRecipient.name}
                      </div>
                      <div className="text-xs text-[#52635A] tabular-nums">
                        {formatPhoneDisplay(activeRecipient.phone)}
                      </div>
                    </div>
                    <a
                      href={buildWhatsAppHref(activeRecipient.phone, formattedLetter)}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => handleMarkDispatched(activeRecipient.id)}
                      className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#16A34A] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#15803D]"
                    >
                      <Send className="h-3.5 w-3.5" />
                      {sentIds.has(activeRecipient.id) ? 'Send Again' : 'Open WhatsApp & Next'}
                      <ChevronRight className="h-3.5 w-3.5" />
                    </a>
                  </div>
                )}
              </div>

              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search recipient name or number..."
                className="mb-2.5 w-full rounded-lg border border-[#DCE4DF] bg-white px-3 py-2 text-sm text-[#111C16] placeholder:text-[#7A8C82] focus:border-[#0D5C3A] focus:outline-none"
              />

              <div className="portal-scroll max-h-64 divide-y divide-[#EEF2EF] overflow-y-auto rounded-lg border border-[#DCE4DF]">
                {filteredRecipients.map((recipient) => {
                  const isSent = sentIds.has(recipient.id);
                  const originalIdx = recipients.findIndex((r) => r.id === recipient.id);
                  return (
                    <div
                      key={recipient.id}
                      className={`flex items-center justify-between gap-3 px-3.5 py-2.5 transition-colors ${
                        originalIdx === currentIndex ? 'bg-[#F1F7F4]' : 'hover:bg-[#F8FAF9]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setCurrentIndex(originalIdx)}
                        className="min-w-0 flex-1 text-left"
                      >
                        <div className="truncate text-sm font-medium text-[#111C16]">
                          {recipient.name}
                        </div>
                        <div className="truncate text-xs text-[#52635A] tabular-nums">
                          {recipient.subtitle ? `${recipient.subtitle} · ` : ''}
                          {formatPhoneDisplay(recipient.phone)}
                        </div>
                      </button>
                      <a
                        href={buildWhatsAppHref(recipient.phone, formattedLetter)}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => handleMarkDispatched(recipient.id)}
                        className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                          isSent
                            ? 'border border-[#C8DBD0] bg-[#E6F2EC] text-[#0D5C3A]'
                            : 'bg-[#16A34A] text-white hover:bg-[#15803D]'
                        }`}
                      >
                        {isSent ? (
                          <>
                            <Check className="h-3 w-3" />
                            Opened
                          </>
                        ) : (
                          'Send'
                        )}
                      </a>
                    </div>
                  );
                })}
                {filteredRecipients.length === 0 && (
                  <div className="px-4 py-6 text-center text-sm text-[#52635A]">
                    No recipients matched your search.
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-[#DCE4DF] bg-[#F8FAF9] px-6 py-3.5">
          <div className="text-xs text-[#52635A]">
            {isSingle
              ? 'Ready to dispatch via WhatsApp Web or mobile app.'
              : `Total recipients ready: ${recipients.length} numbers`}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[#DCE4DF] bg-white px-4 py-2 text-sm font-medium text-[#111C16] transition-colors hover:bg-[#F4F7F5]"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
